import {readFile} from "node:fs/promises";
import path from "node:path";
import {NextRequest,NextResponse} from "next/server";
import {headers} from "next/headers";
import {auth} from "@/lib/auth";
import {prisma} from "@/lib/prisma";
export const runtime="nodejs";
export async function GET(request:NextRequest,{params}:{params:Promise<{id:string}>}){
 const session=await auth.api.getSession({headers:await headers()});
 if(!session)return NextResponse.json({error:"请先登录。"},{status:401});
 const {id}=await params;const type=request.nextUrl.searchParams.get("type")||"result";
 if(!["original","mask","result"].includes(type))return NextResponse.json({error:"无效文件类型。"},{status:400});
 const job=await prisma.removalJob.findFirst({where:{id,userId:session.user.id}});
 if(!job)return NextResponse.json({error:"记录不存在。"},{status:404});
 const relative=type==="original"?job.originalPath:type==="mask"?job.maskPath:job.resultPath;
 if(!relative)return NextResponse.json({error:"该文件尚未生成。"},{status:404});
 const parts=relative.split("/");
 if(parts.length!==2||!["uploads","results"].includes(parts[0])||parts[1].includes(".."))return NextResponse.json({error:"文件路径无效。"},{status:500});
 try{
  const bytes=await readFile(path.join(process.env.NOBE_DATA_DIR||"/app/data",parts[0],parts[1]));
  const mime=type==="original"?job.mimeType:"image/png";
  const name=type==="original"?job.originalName:`nobe-${type}.png`;
  return new NextResponse(Uint8Array.from(bytes).buffer as ArrayBuffer,{headers:{"Content-Type":mime,"Content-Disposition":`attachment; filename="${encodeURIComponent(name)}"`,"Cache-Control":"private, no-store"}});
 }catch{return NextResponse.json({error:"文件暂时无法读取。"},{status:404});}
}
