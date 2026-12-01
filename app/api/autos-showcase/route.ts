import {NextResponse} from "next/server";
export const dynamic="force-dynamic";
export async function GET(){
 const endpoint=process.env.AUTOS_SHOWCASE_API_URL;
 if(!endpoint)return NextResponse.json({url:""},{headers:{"Cache-Control":"no-store"}});
 try{
  const response=await fetch(endpoint,{cache:"no-store"});
  if(!response.ok)return NextResponse.json({url:""},{headers:{"Cache-Control":"no-store"}});
  const data=await response.json();
  const url=typeof data.url==="string"&&/^https:\/\//i.test(data.url)?data.url:"";
  return NextResponse.json({url},{headers:{"Cache-Control":"no-store, max-age=0"}});
 }catch{return NextResponse.json({url:""},{headers:{"Cache-Control":"no-store"}});}
}