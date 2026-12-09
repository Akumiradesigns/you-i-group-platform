"use client";
import Link from "next/link";
import { useEffect,useState } from "react";
import { useRouter } from "next/navigation";
import { useCart } from "@/components/cart-provider";

type Account={id:string;name:string;email:string;phone:string;createdAt:string};
type Order={
  id:string;reference:string;status:string;currency:string;subtotalKobo:string;deliveryKobo:string;totalKobo:string;
  deliveryAddress:string|null;createdAt:string;updatedAt:string;business:{name:string;slug:string};
  items:{id:string;productName:string;quantity:number;unitPriceKobo:string;lineTotalKobo:string}[];
  statusUpdates:{id:string;status:string;note:string|null;createdAt:string}[];
};
const statusLabels:Record<string,string>={
  PENDING_PAYMENT:"Awaiting payment",PAID:"Payment confirmed",PROCESSING:"Being prepared",
  DISPATCHED:"Dispatched",DELIVERED:"Delivered",CANCELLED:"Cancelled",
  REFUND_PENDING:"Refund in progress",REFUNDED:"Refunded"
};
const money=(value:string,currency:string)=>new Intl.NumberFormat("en-NG",{style:"currency",currency:currency||"NGN",maximumFractionDigits:0}).format(Number(value)/100);

export default function CustomerAccountPage(){
  const router=useRouter(); const {count}=useCart();
  const [account,setAccount]=useState<Account|null>(null);
  const [orders,setOrders]=useState<Order[]>([]);
  const [loading,setLoading]=useState(true);
  const [ordersLoading,setOrdersLoading]=useState(true);
  const [error,setError]=useState("");
  const [ordersError,setOrdersError]=useState("");
  const [editing,setEditing]=useState(false);
  const [profileDraft,setProfileDraft]=useState({name:"",email:"",phone:""});
  const [profileSaving,setProfileSaving]=useState(false);
  const [profileMessage,setProfileMessage]=useState("");
  const [profileError,setProfileError]=useState("");
  useEffect(()=>{
    let active=true;
    (async()=>{
      try{
        const response=await fetch("/api/customer/me",{cache:"no-store"});
        const data=await response.json();
        if(!response.ok)throw new Error("Please sign in to view your account.");
        if(active){
          setAccount(data.account as Account);
          setProfileDraft({name:data.account.name,email:data.account.email,phone:data.account.phone});
        }
        try{
          const orderResponse=await fetch("/api/customer/orders",{cache:"no-store"});
          const orderData=await orderResponse.json();
          if(!orderResponse.ok)throw new Error(orderData.error||"Could not load your orders.");
          if(active)setOrders(orderData.orders as Order[]);
        }catch(e){
          if(active)setOrdersError(e instanceof Error?e.message:"Could not load your orders.");
        }
      }catch(e){
        if(active)setError(e instanceof Error?e.message:"Something went wrong.");
      }finally{
        if(active){setLoading(false);setOrdersLoading(false);}
      }
    })();
    return()=>{active=false;};
  },[]);
  async function saveProfile(event:React.FormEvent<HTMLFormElement>){
    event.preventDefault();setProfileSaving(true);setProfileError("");setProfileMessage("");
    try{
      const response=await fetch("/api/customer/me",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify(profileDraft)});
      const data=await response.json();
      if(!response.ok)throw new Error(data.error||"Could not update your profile.");
      setAccount(data.account as Account);setProfileDraft({name:data.account.name,email:data.account.email,phone:data.account.phone});
      setEditing(false);setProfileMessage("Your account details have been updated.");
    }catch(e){setProfileError(e instanceof Error?e.message:"Could not update your profile.");}
    finally{setProfileSaving(false);}
  }
  async function logout(){await fetch("/api/customer/logout",{method:"POST"});router.replace("/customer/login");router.refresh();}
  return <main style={{minHeight:"100svh",background:"#f7f4ee",color:"#25231f"}}>
    <header style={{position:"relative",top:"auto",left:"auto",right:"auto",height:"auto",minHeight:76,zIndex:1,display:"flex",justifyContent:"space-between",alignItems:"center",gap:16,flexWrap:"wrap",padding:"20px clamp(20px,5vw,72px)",borderBottom:"1px solid #e6dfd4",background:"#f7f4ee",color:"#25231f",boxSizing:"border-box",width:"100%"}}><Link href="/" style={{color:"inherit",textDecoration:"none",fontWeight:700,letterSpacing:".08em"}}>YOU &amp; I GROUP</Link><Link href="/customer" style={{color:"inherit"}}>Customer portal</Link></header>
    <section style={{maxWidth:1000,margin:"0 auto",padding:"clamp(36px,7vw,72px) 22px"}}>
      <p style={{color:"#9a7845",letterSpacing:".16em",fontSize:11,fontWeight:700}}>YOUR ACCOUNT</p><h1 style={{font:"400 clamp(38px,6vw,58px)/1.08 Georgia,serif",margin:"12px 0 28px"}}>Account overview</h1>
      {loading?<p>Loading your account…</p>:error?<div style={{background:"#fffdf9",padding:24,border:"1px solid #e6dfd4"}}><p>{error}</p><Link href="/customer/login" style={{color:"#8a6938"}}>Sign in</Link></div>:account&&<>
        <section style={{background:"#fffdf9",border:"1px solid #e6dfd4",padding:"clamp(22px,4vw,34px)"}}>
          {editing?<form onSubmit={saveProfile} style={{display:"grid",gap:13,maxWidth:520}}>
            <label style={{display:"grid",gap:6,fontSize:13,fontWeight:600}}>Full name<input required minLength={2} value={profileDraft.name} onChange={e=>setProfileDraft({...profileDraft,name:e.target.value})} style={{padding:13,border:"1px solid #cfc5b7",background:"#fff",font:"inherit"}}/></label>
            <label style={{display:"grid",gap:6,fontSize:13,fontWeight:600}}>Email address<input required type="email" value={profileDraft.email} onChange={e=>setProfileDraft({...profileDraft,email:e.target.value})} style={{padding:13,border:"1px solid #cfc5b7",background:"#fff",font:"inherit"}}/></label>
            <label style={{display:"grid",gap:6,fontSize:13,fontWeight:600}}>Phone number<input required type="tel" value={profileDraft.phone} onChange={e=>setProfileDraft({...profileDraft,phone:e.target.value})} style={{padding:13,border:"1px solid #cfc5b7",background:"#fff",font:"inherit"}}/></label>
            {profileError&&<p role="alert" style={{color:"#a33b2d",margin:0}}>{profileError}</p>}
            <div style={{display:"flex",gap:10,flexWrap:"wrap"}}><button type="submit" disabled={profileSaving} style={{padding:"12px 18px",background:"#292720",border:0,color:"#fff"}}>{profileSaving?"Saving…":"Save changes"}</button><button type="button" onClick={()=>{setEditing(false);setProfileDraft({name:account.name,email:account.email,phone:account.phone});setProfileError("");}} style={{padding:"12px 18px",background:"transparent",border:"1px solid #b8ad9e",color:"#292720"}}>Cancel</button></div>
          </form>:<>
            <h2 style={{font:"400 28px Georgia,serif",marginTop:0}}>{account.name}</h2>
            <p style={{color:"#68635b"}}>{account.email}</p><p style={{color:"#68635b"}}>{account.phone}</p>
            <button onClick={()=>{setEditing(true);setProfileMessage("");}} style={{marginTop:12,padding:"12px 18px",background:"transparent",border:"1px solid #b8ad9e",color:"#292720"}}>Edit profile</button>
          </>}
          {profileMessage&&<p role="status" style={{color:"#3b7548",marginBottom:0}}>{profileMessage}</p>}
          <button onClick={logout} style={{marginTop:12,padding:"12px 18px",background:"transparent",border:"1px solid #b8ad9e",color:"#292720"}}>Sign out</button>
        </section>
        <section style={{marginTop:34}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"baseline",gap:12,flexWrap:"wrap"}}>
            <h2 style={{font:"400 30px Georgia,serif",margin:"0 0 16px"}}>Your orders</h2>
            <Link href="/customer#track-order" style={{color:"#8a6938"}}>Track a guest order →</Link>
          </div>
          {ordersLoading?<p>Loading your order history…</p>:ordersError?<p role="alert" style={{color:"#a33b2d"}}>{ordersError}</p>:orders.length===0?
            <div style={{background:"#fffdf9",border:"1px solid #e6dfd4",padding:24}}>
              <p style={{marginTop:0}}>No purchases are linked to this account yet.</p>
              <Link href="/#companies" style={{color:"#8a6938"}}>Explore our businesses →</Link>
            </div>:
            <div style={{display:"grid",gap:14}}>
              {orders.map(order=><article key={order.id} style={{background:"#fffdf9",border:"1px solid #e6dfd4",padding:"22px clamp(18px,3vw,28px)"}}>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",gap:16,flexWrap:"wrap"}}>
                  <div><p style={{color:"#9a7845",fontSize:11,letterSpacing:".12em",fontWeight:700,margin:"0 0 7px"}}>{order.business.name}</p><h3 style={{fontSize:17,margin:"0 0 6px"}}>{order.reference}</h3><p style={{color:"#68635b",fontSize:13,margin:0}}>{new Date(order.createdAt).toLocaleDateString("en-NG",{day:"numeric",month:"long",year:"numeric"})}</p></div>
                  <div style={{textAlign:"right"}}><strong>{money(order.totalKobo,order.currency)}</strong><p style={{margin:"7px 0 0",fontSize:13,color:"#8a6938"}}>{statusLabels[order.status]||order.status.replaceAll("_"," ")}</p></div>
                </div>
                <div style={{borderTop:"1px solid #eee8df",marginTop:17,paddingTop:13}}>
                  {order.items.map(item=><p key={item.id} style={{display:"flex",justifyContent:"space-between",gap:12,fontSize:14,color:"#555047",margin:"7px 0"}}><span>{item.productName} × {item.quantity}</span><span>{money(item.lineTotalKobo,order.currency)}</span></p>)}
                  {order.statusUpdates.length>0&&<div style={{marginTop:16,paddingTop:13,borderTop:"1px solid #eee8df"}}>
                    <p style={{fontSize:11,letterSpacing:".12em",fontWeight:700,color:"#9a7845",margin:"0 0 10px"}}>ORDER UPDATES</p>
                    {order.statusUpdates.map(update=><div key={update.id} style={{padding:"0 0 12px 13px",marginBottom:10,borderLeft:"2px solid #c7b18d"}}>
                      <strong style={{fontSize:13}}>{statusLabels[update.status]||update.status.replaceAll("_"," ")}</strong>
                      {update.note&&<p style={{fontSize:13,color:"#68635b",lineHeight:1.55,margin:"5px 0"}}>{update.note}</p>}
                      <small style={{color:"#888176"}}>{new Date(update.createdAt).toLocaleString("en-NG")}</small>
                    </div>)}
                  </div>}
                  {order.deliveryAddress&&<p style={{fontSize:13,color:"#68635b",margin:"14px 0 0"}}>Delivery address: {order.deliveryAddress}</p>}
                  <div style={{display:"flex",gap:18,flexWrap:"wrap",marginTop:13}}><Link href={`/customer#track-order`} style={{color:"#8a6938",fontSize:13}}>View tracking details →</Link><Link href={`/business/${order.business.slug}/support`} style={{color:"#8a6938",fontSize:13}}>Contact {order.business.name} support →</Link></div>
                </div>
              </article>)}
            </div>
          }
        </section>
        
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,220px),1fr))",gap:14,marginTop:24}}>
          <Link href="/cart" style={{background:"#fffdf9",border:"1px solid #e6dfd4",padding:22,color:"inherit",textDecoration:"none"}}><strong>My cart</strong><p style={{color:"#68635b"}}>{count} item(s) currently in your cart.</p>View cart →</Link>
          <Link href="/wishlist" style={{background:"#fffdf9",border:"1px solid #e6dfd4",padding:22,color:"inherit",textDecoration:"none"}}><strong>My wishlist</strong><p style={{color:"#68635b"}}>Your saved products.</p>View wishlist →</Link>
        </div>
      </>}
    </section>
  </main>;
}
