import {unlink} from "node:fs/promises";
import path from "node:path";
import {NextResponse} from "next/server";
import {headers} from "next/headers";
import {auth} from "@/lib/auth";
import {prisma} from "@/lib/prisma";
export const runtime="nodejs";
export async function DELETE(_request:Request,{params}:{params:Promise<{id:string}>}){
 const session=await auth.api.getSession({headers:await headers()});
 if(!session)return NextResponse.json({error:"请先登录。"},{status:401});
 const {id}=await params;
 const job=await prisma.removalJob.findFirst({where:{id,userId:session.user.id}});
 if(!job)return NextResponse.json({error:"记录不存在。"},{status:404});
 if(job.status==="processing")return NextResponse.json({error:"图片仍在处理中，请稍后再删除。"},{status:409});
 await prisma.removalJob.delete({where:{id}});
 for(const relative of [job.originalPath,job.maskPath,job.resultPath]){
  if(!relative)continue;const p=relative.split("/");
  if(p.length===2&&["uploads","results"].includes(p[0])&&!p[1].includes("..")){
   try{await unlink(path.join(process.env.NOBE_DATA_DIR||"/app/data",p[0],p[1]));}catch{}
  }
 }
 return NextResponse.json({ok:true});
}
