import { redirect } from "next/navigation";
import Link from "next/link";
import { neon } from "@neondatabase/serverless";
import { getBusinessForSlug } from "@/lib/auth/business-access";
import CreationProductsManager from "./products-manager";
export const dynamic="force-dynamic";
export default async function CreationProductsPage(){
 const access=await getBusinessForSlug("creation");
 if(!access.ok){if(access.status===401)redirect("/auth/sign-in");redirect("/dashboard");}
 if(!process.env.DATABASE_URL)return <main style={{maxWidth:900,margin:"0 auto",padding:24}}><h1>Creation product catalogue</h1><p>Database is not configured.</p></main>;
 const sql=neon(process.env.DATABASE_URL);
 const rows=await sql`SELECT p."id",p."name",p."sku",p."description",p."priceKobo",p."stock",p."isActive",c."name" AS "categoryName",
 COALESCE((SELECT json_agg(json_build_object('id',v."id",'size',v."size",'color',v."color",'priceKobo',v."priceKobo",'stock',v."stock") ORDER BY v."createdAt") FROM public."ProductVariant" v WHERE v."productId"=p."id" AND v."isActive"=true),'[]'::json) AS variants,
 COALESCE((SELECT json_agg(json_build_object('id',a."id",'fileName',a."fileName",'contentType',a."contentType") ORDER BY a."createdAt") FROM public."BusinessAttachment" a WHERE a."businessId"=p."businessId" AND a."relatedEntityType"='Product' AND a."relatedEntityId"=p."id" AND a."category"='image'),'[]'::json) AS images,
 COALESCE((SELECT json_agg(json_build_object('id',a."id",'fileName',a."fileName",'contentType',a."contentType") ORDER BY a."createdAt") FROM public."BusinessAttachment" a WHERE a."businessId"=p."businessId" AND a."relatedEntityType"='Product' AND a."relatedEntityId"=p."id" AND a."category"='video'),'[]'::json) AS videos
 FROM public."Product" p LEFT JOIN public."Category" c ON c."id"=p."categoryId" WHERE p."businessId"=${access.business.id} ORDER BY p."createdAt" DESC LIMIT 300`;
 const categories=await sql`SELECT "name" FROM public."Category" WHERE "businessId"=${access.business.id} ORDER BY "name"`;
 const products=rows.map((p:any)=>({id:String(p.id),name:String(p.name),sku:String(p.sku),description:String(p.description||""),priceKobo:Number(p.priceKobo),stock:Number(p.stock),isActive:Boolean(p.isActive),category:String(p.categoryName||""),variants:Array.isArray(p.variants)?p.variants.map((v:any)=>({...v,id:String(v.id),priceKobo:Number(v.priceKobo),stock:Number(v.stock)})):[],images:Array.isArray(p.images)?p.images:[],videos:Array.isArray(p.videos)?p.videos:[]}));
 return <main style={{maxWidth:1120,margin:"0 auto",padding:"30px 18px 60px"}}>
 <p><Link href="/dashboard?business=creation" style={{color:"#555"}}>← You &amp; I Creation workspace</Link></p>
 <header style={{margin:"20px 0 24px"}}><p style={{color:"#777",letterSpacing:1.5,fontSize:11,fontWeight:700}}>YOU &amp; I CREATION · PRIVATE CATALOGUE</p><h1 style={{fontSize:29,margin:"0 0 8px"}}>Products, variants &amp; stock</h1><p style={{color:"#666",lineHeight:1.6}}>Create products, manage stock and choose whether each product is published. Active products appear on the customer website immediately; drafts remain private in your admin catalogue.</p></header>
 <CreationProductsManager products={products} categories={categories.map((c:any)=>String(c.name))}/>
 </main>;
}
