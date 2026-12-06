"use client";
import {useState} from "react";
import DirectAutosGalleryUploads from "./direct-gallery-uploads";
type Gallery="brand"|"foreign"|"nigerian"|"all"|"films";
const tabs:{id:Gallery;title:string;description:string}[]=[
{id:"brand",title:"Brand New & Pre-Order",description:"Upload photos directly to the Brand New & Pre-Order gallery."},
{id:"foreign",title:"Foreign Used",description:"Upload photos directly to the Foreign Used gallery."},
{id:"nigerian",title:"Nigerian Used",description:"Upload photos directly to the Nigerian Used gallery."},
{id:"all",title:"Full Car Collection",description:"Upload photos directly to the Full Car Collection."},
{id:"films",title:"Auto Film Collection",description:"Upload videos directly to the Auto Film Collection."}
];
export default function AutosGalleryManager(){
 const [tab,setTab]=useState<Gallery>("brand");
 const current=tabs.find(x=>x.id===tab)!;
 return <section>
  <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(165px,1fr))",gap:9,marginBottom:20}}>
   {tabs.map(item=><button key={item.id} type="button" onClick={()=>setTab(item.id)} style={{border:"1px solid "+(tab===item.id?"#171717":"#ddd"),borderRadius:9,padding:"12px 13px",background:tab===item.id?"#171717":"#fff",color:tab===item.id?"#fff":"#222",textAlign:"left",cursor:"pointer"}}>
    <strong style={{display:"block",fontSize:13}}>{item.title}</strong><span style={{display:"block",fontSize:11,opacity:.75,marginTop:5}}>{item.id==="films"?"Video gallery":"Photo gallery"}</span>
   </button>)}
  </div>
  <header style={{marginBottom:14}}><h2 style={{fontSize:21,margin:"0 0 5px"}}>{current.title}</h2><p style={{color:"#666",fontSize:13,margin:0,lineHeight:1.5}}>{current.description}</p></header>
  <DirectAutosGalleryUploads tab={tab}/>
 </section>;
}
