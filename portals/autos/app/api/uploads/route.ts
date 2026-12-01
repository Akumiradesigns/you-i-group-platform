import {NextRequest,NextResponse} from "next/server";
import {S3Client,PutObjectCommand} from "@aws-sdk/client-s3";
import {randomUUID} from "node:crypto";
import {auth} from "@/lib/auth/server";
export const runtime="nodejs";
export const dynamic="force-dynamic";
const admins=(process.env.AUTOS_ADMIN_EMAILS||"").split(",").map(x=>x.trim().toLowerCase()).filter(Boolean);
const s3=new S3Client({region:process.env.AWS_REGION,endpoint:process.env.AWS_ENDPOINT_URL_S3,forcePathStyle:true,credentials:{accessKeyId:process.env.AWS_ACCESS_KEY_ID||"",secretAccessKey:process.env.AWS_SECRET_ACCESS_KEY||""}});
export async function POST(req:NextRequest){
 try{
  const {data}=await auth.getSession(),email=data?.user?.email?.toLowerCase()||"";
  if(!email||!admins.includes(email))return NextResponse.json({error:"Not authorised"},{status:403});
  const form=await req.formData(),file=form.get("file");
  if(!(file instanceof File))return NextResponse.json({error:"Choose an image to upload."},{status:400});
  if(!file.type.startsWith("image/")||!["image/jpeg","image/png","image/webp","image/avif","image/heic","image/heif"].includes(file.type))return NextResponse.json({error:"Please choose a JPG, PNG, WEBP, HEIC or AVIF image."},{status:400});
  if(file.size>12*1024*1024)return NextResponse.json({error:"Each vehicle photo must be 12 MB or smaller."},{status:400});
  const ext=({ "image/jpeg":"jpg","image/png":"png","image/webp":"webp","image/avif":"avif","image/heic":"heic","image/heif":"heif"} as Record<string,string>)[file.type];
  const key="vehicles/"+randomUUID()+"."+ext,bucket=process.env.AUTOS_IMAGE_BUCKET||"";
  if(!bucket||!process.env.AWS_ACCESS_KEY_ID||!process.env.AWS_SECRET_ACCESS_KEY||!process.env.AWS_ENDPOINT_URL_S3)throw new Error("Image storage is not configured.");
  await s3.send(new PutObjectCommand({Bucket:bucket,Key:key,Body:Buffer.from(await file.arrayBuffer()),ContentType:file.type,CacheControl:"public, max-age=31536000, immutable"}));
  const url=process.env.AWS_ENDPOINT_URL_S3!.replace(/\/$/,"")+"/"+bucket+"/"+key;
  return NextResponse.json({url},{status:201});
 }catch(e){console.error("Autos image upload failed",e);return NextResponse.json({error:e instanceof Error?e.message:"Could not upload vehicle photo."},{status:500});}
}