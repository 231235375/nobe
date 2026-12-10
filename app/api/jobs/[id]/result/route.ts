import {mkdir,writeFile} from "node:fs/promises";
import path from "node:path";
import {NextRequest,NextResponse} from "next/server";
import {headers} from "next/headers";
import {auth} from "@/lib/auth";
import {prisma} from "@/lib/prisma";
export const runtime="nodejs";
const ROOT=process.env.NOBE_DATA_DIR||"/app/data";
export async function POST(request:NextRequest,{params}:{params:Promise<{id:string}>}){
 const session=await auth.api.getSession({headers:await headers()});
 if(!session)return NextResponse.json({error:"请先登录。"},{status:401});
 const {id}=await params;
 const job=await prisma.removalJob.findFirst({where:{id,userId:session.user.id,status:"completed"}});
 if(!job)return NextResponse.json({error:"处理记录不存在。"},{status:404});
 const type=request.headers.get("content-type")||"";
 if(!type.includes("image/png"))return NextResponse.json({error:"只接受 PNG 图片。"},{status:415});
 const bytes=Buffer.from(await request.arrayBuffer());
 if(bytes.length<24||bytes.length>80*1024*1024||bytes[0]!==0x89||bytes[1]!==0x50||bytes[2]!==0x4e||bytes[3]!==0x47)return NextResponse.json({error:"PNG 文件无效或超过大小限制。"},{status:400});
 await mkdir(path.join(ROOT,"results"),{recursive:true});
 const name=`${id}-edited.png`;
 await writeFile(path.join(ROOT,"results",name),bytes);
 await prisma.removalJob.update({where:{id},data:{resultPath:`results/${name}`}});
 return NextResponse.json({ok:true});
}
