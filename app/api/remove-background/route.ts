import { randomUUID } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
const DATA_ROOT = process.env.NOBE_DATA_DIR || "/app/data";
const MAX_BYTES = Number(process.env.MAX_UPLOAD_MB || 20) * 1024 * 1024;
const allowed = new Map([["image/png","png"],["image/jpeg","jpg"],["image/webp","webp"]]);

function dataPath(folder:"uploads"|"results", name:string) {
  if (!/^[a-zA-Z0-9._-]+$/.test(name) || name.includes("..")) throw new Error("INVALID_FILE_PATH");
  return path.join(DATA_ROOT,folder,name);
}
async function refund(jobId:string,userId:string) {
  await prisma.$transaction(async tx=>{
    const prior=await tx.creditTransaction.findUnique({where:{idempotencyKey:`refund:${jobId}`},select:{id:true}});
    if(prior)return;
    await tx.user.update({where:{id:userId},data:{credits:{increment:1}}});
    await tx.creditTransaction.create({data:{userId,amount:1,type:"background_removal_refund",description:"抠图失败，退还积分",jobId,idempotencyKey:`refund:${jobId}`}});
    await tx.removalJob.updateMany({where:{id:jobId,userId},data:{status:"failed"}});
  });
}

export async function POST(request:NextRequest) {
  const session=await auth.api.getSession({headers:await headers()});
  if(!session)return NextResponse.json({error:"请先登录后再使用工作台。"},{status:401});
  const key=process.env.PHOTOROOM_API_KEY;
  if(!key)return NextResponse.json({error:"抠图服务尚未配置，请联系管理员。"},{status:503});
  let originalPath:string|undefined,maskPath:string|undefined,jobId:string|undefined,reserved=false;
  try {
    const form=await request.formData();const file=form.get("image");
    if(!(file instanceof File))return NextResponse.json({error:"请选择一张图片。"},{status:400});
    const ext=allowed.get(file.type);if(!ext)return NextResponse.json({error:"仅支持 PNG、JPG、WebP。"},{status:415});
    if(file.size<=0||file.size>MAX_BYTES)return NextResponse.json({error:"图片为空或超过大小限制。"},{status:413});
    const originalBytes=Buffer.from(await file.arrayBuffer());
    const validPng=file.type==="image/png"&&originalBytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]));
    const validJpeg=file.type==="image/jpeg"&&originalBytes[0]===255&&originalBytes[1]===216&&originalBytes[2]===255;
    const validWebp=file.type==="image/webp"&&originalBytes.toString("ascii",0,4)==="RIFF"&&originalBytes.toString("ascii",8,12)==="WEBP";
    if(!validPng&&!validJpeg&&!validWebp)return NextResponse.json({error:"图片文件内容与格式不匹配。"},{status:415});
    const idem=request.headers.get("x-idempotency-key")||randomUUID();
    if(!/^[a-zA-Z0-9_-]{12,100}$/.test(idem))return NextResponse.json({error:"无效的请求标识。"},{status:400});
    const debitKey=`remove:${session.user.id}:${idem}`;
    const previous=await prisma.creditTransaction.findUnique({where:{idempotencyKey:debitKey},select:{jobId:true}});
    if(previous?.jobId){
      const job=await prisma.removalJob.findFirst({where:{id:previous.jobId,userId:session.user.id}});
      if(job?.status==="completed"&&job.maskPath){
        const bytes=await readFile(dataPath("results",path.basename(job.maskPath)));
        const account=await prisma.user.findUnique({where:{id:session.user.id},select:{credits:true}});
        return new NextResponse(Uint8Array.from(bytes).buffer as ArrayBuffer,{headers:{"Content-Type":"image/png","Cache-Control":"no-store","X-Nobe-Job-Id":job.id,"X-Nobe-Credits-Remaining":String(account?.credits??0)}});
      }
      return NextResponse.json({error:"该图片请求正在处理或此前处理失败，请重新选择后再试。"},{status:409});
    }
    const currentJobId=randomUUID();
    jobId=currentJobId;
    await mkdir(path.join(DATA_ROOT,"uploads"),{recursive:true});
    await mkdir(path.join(DATA_ROOT,"results"),{recursive:true});
    const originalName=`${currentJobId}-original.${ext}`;
    originalPath=dataPath("uploads",originalName);
    await writeFile(originalPath,originalBytes,{flag:"wx"});
    const relativeOriginal=`uploads/${originalName}`;
    await prisma.$transaction(async tx=>{
      // Serialize jobs per user so parallel requests cannot bypass the in-flight limit.
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${session.user.id}, 0))`;
      const now=new Date();
      const pending=await tx.removalJob.count({where:{userId:session.user.id,status:"processing",createdAt:{gte:new Date(now.getTime()-10*60*1000)}}});
      const recent=await tx.removalJob.count({where:{userId:session.user.id,createdAt:{gte:new Date(now.getTime()-60*1000)}}});
      if(pending>=1)throw new Error("USER_JOB_IN_PROGRESS");
      if(recent>=5)throw new Error("USER_RATE_LIMIT");
      const debit=await tx.user.updateMany({where:{id:session.user.id,credits:{gte:1}},data:{credits:{decrement:1}}});
      if(debit.count!==1)throw new Error("INSUFFICIENT_CREDITS");
      await tx.creditTransaction.create({data:{userId:session.user.id,amount:-1,type:"background_removal",description:"AI 背景移除",idempotencyKey:debitKey,jobId:currentJobId}});
      await tx.removalJob.create({data:{id:currentJobId,userId:session.user.id,originalName:file.name.slice(0,255),originalPath:relativeOriginal,resultPath:null,maskPath:null,mimeType:file.type,status:"processing",provider:"photoroom"}});
    });
    reserved=true;
    const upstream=new FormData();
    upstream.append("image_file",file,file.name);
    upstream.append("format","png");
    upstream.append("channels","alpha");
    const response=await fetch(process.env.PHOTOROOM_API_URL||"https://sdk.photoroom.com/v1/segment",{
      method:"POST",headers:{"x-api-key":key},body:upstream,cache:"no-store",signal:AbortSignal.timeout(90000)
    });
    if(!response.ok){
      const detail=await response.text().catch(()=>"");
      console.error("Photoroom API error",response.status,detail.slice(0,400));
      throw new Error(response.status===429?"UPSTREAM_RATE_LIMIT":"UPSTREAM_FAILED");
    }
    const output=await response.arrayBuffer();
    const outputBytes=Buffer.from(output);
    if(outputBytes.length<24||outputBytes[0]!==0x89||outputBytes[1]!==0x50||outputBytes[2]!==0x4e||outputBytes[3]!==0x47)throw new Error("INVALID_UPSTREAM_IMAGE");
    const maskName=`${currentJobId}-mask.png`;
    maskPath=dataPath("results",maskName);
    await writeFile(maskPath,outputBytes,{flag:"wx"});
    await prisma.removalJob.update({where:{id:currentJobId},data:{maskPath:`results/${maskName}`,status:"completed"}});
    const account=await prisma.user.findUnique({where:{id:session.user.id},select:{credits:true}});
    return new NextResponse(output,{headers:{"Content-Type":"image/png","Content-Disposition":'attachment; filename="nobe-alpha-mask.png"',"Cache-Control":"no-store","X-Nobe-Job-Id":currentJobId,"X-Nobe-Credits-Remaining":String(account?.credits??0)}});
  } catch(error) {
    if(jobId&&reserved){
      try{await refund(jobId,session.user.id);}catch(refundError){console.error("Credit refund failed",jobId,refundError);}
    }
    if(originalPath){try{await unlink(originalPath);}catch{}}
    if(maskPath){try{await unlink(maskPath);}catch{}}
    console.error("remove-background failed",error);
    if(error instanceof Error&&error.message==="INSUFFICIENT_CREDITS")return NextResponse.json({error:"积分不足，请刷新后重试。"},{status:402});
    if(error instanceof Error&&error.message==="USER_JOB_IN_PROGRESS")return NextResponse.json({error:"已有图片正在处理，请稍候。"},{status:409});
    if(error instanceof Error&&error.message==="USER_RATE_LIMIT")return NextResponse.json({error:"操作过于频繁，请一分钟后再试。"},{status:429});
    if(error instanceof Error&&error.message==="UPSTREAM_RATE_LIMIT")return NextResponse.json({error:"服务繁忙，请稍后再试，积分已退还。"},{status:429});
    if(error instanceof Error&&error.message==="UPSTREAM_FAILED")return NextResponse.json({error:"图片处理失败，积分已退还。"},{status:502});
    if(error instanceof Error&&error.name==="TimeoutError")return NextResponse.json({error:"处理超时，积分已退还。"},{status:504});
    return NextResponse.json({error:"服务器处理失败，如已扣除积分将自动退还。"},{status:500});
  }
}
