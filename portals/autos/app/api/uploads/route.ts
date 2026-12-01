import {NextRequest,NextResponse} from "next/server";
import {S3Client,PutObjectCommand,PutBucketCorsCommand} from "@aws-sdk/client-s3";
import {getSignedUrl} from "@aws-sdk/s3-request-presigner";
import {randomUUID} from "node:crypto";
import {auth} from "@/lib/auth/server";
export const runtime="nodejs";
export const dynamic="force-dynamic";
const admins=(process.env.AUTOS_ADMIN_EMAILS||"").split(",").map(x=>x.trim().toLowerCase()).filter(Boolean);
const s3=new S3Client({region:process.env.AWS_REGION,endpoint:process.env.AWS_ENDPOINT_URL_S3,forcePathStyle:true,credentials:{accessKeyId:process.env.AWS_ACCESS_KEY_ID||"",secretAccessKey:process.env.AWS_SECRET_ACCESS_KEY||""}});
const imageTypes:Record<string,string>={"image/jpeg":"jpg","image/png":"png","image/webp":"webp","image/avif":"avif","image/heic":"heic","image/heif":"heif"};
const videoTypes:Record<string,string>={"video/mp4":"mp4","video/webm":"webm","video/quicktime":"mov","video/x-m4v":"m4v","video/3gpp":"3gp","video/x-matroska":"mkv"};
const documentTypes:Record<string,string>={"application/pdf":"pdf","image/jpeg":"jpg","image/png":"png"};
export async function POST(req:NextRequest){
 try{
  const {data}=await auth.getSession(),email=data?.user?.email?.toLowerCase()||"";
  if(!email||!admins.includes(email))return NextResponse.json({error:"Not authorised"},{status:403});
  const body=await req.json(),contentType=String(body.contentType||""),size=Number(body.size||0),kind=String(body.kind||"");
  const ext=(kind==="video"?videoTypes:kind==="image"?imageTypes:kind==="document"?documentTypes:null)?.[contentType];
  if(!ext)return NextResponse.json({error:kind==="video"?"Choose an MP4, WEBM, MOV, M4V, 3GP or MKV video.":kind==="document"?"Choose a PDF, JPG or PNG document.":"Choose a JPG, PNG, WEBP, HEIC or AVIF photo."},{status:400});
  const max=kind==="video"?200*1024*1024:kind==="document"?20*1024*1024:12*1024*1024;
  if(!Number.isFinite(size)||size<=0||size>max)return NextResponse.json({error:kind==="video"?"Each video must be 200 MB or smaller.":kind==="document"?"Each document must be 20 MB or smaller.":"Each photo must be 12 MB or smaller."},{status:400});
  const bucket=process.env.AUTOS_IMAGE_BUCKET||"";
  if(!bucket||!process.env.AWS_ACCESS_KEY_ID||!process.env.AWS_SECRET_ACCESS_KEY||!process.env.AWS_ENDPOINT_URL_S3)throw new Error("Vehicle media storage is not configured.");
  const key=(kind==="document"?"documents/":"vehicles/"+(kind==="video"?"videos/":"photos/"))+randomUUID()+"."+ext;
  await s3.send(new PutBucketCorsCommand({Bucket:bucket,CORSConfiguration:{CORSRules:[{AllowedOrigins:["https://you-i-autos-private-admin.vercel.app","https://you-i-autos-private-admin-qyxogi5s3.vercel.app"],AllowedMethods:["PUT","GET","HEAD"],AllowedHeaders:["*"],ExposeHeaders:["ETag"],MaxAgeSeconds:3600}]}}));
  const command=new PutObjectCommand({Bucket:bucket,Key:key,ContentType:contentType});
  const uploadUrl=await getSignedUrl(s3,command,{expiresIn:600});
  const url=process.env.AWS_ENDPOINT_URL_S3!.replace(/\/$/,"")+"/"+bucket+"/"+key;
  return NextResponse.json({uploadUrl,url,key,mediaType:kind,contentType},{status:201});
 }catch(e){console.error("Autos media presign failed",e);return NextResponse.json({error:e instanceof Error?e.message:"Could not prepare vehicle media upload."},{status:500});}
}
