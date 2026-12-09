"use client";
import Link from "next/link";
import { useEffect,useState } from "react";
import { useRouter } from "next/navigation";
import { useCart } from "@/components/cart-provider";

type Account={id:string;name:string;email:string;phone:string;createdAt:string};
export default function CustomerAccountPage(){
  const router=useRouter(); const {count}=useCart(); const [account,setAccount]=useState<Account|null>(null); const [loading,setLoading]=useState(true); const [error,setError]=useState("");
  useEffect(()=>{let active=true;fetch("/api/customer/me",{cache:"no-store"}).then(async r=>{const d=await r.json();if(!r.ok)throw new Error("Please sign in to view your account.");return d.account as Account;}).then(a=>{if(active)setAccount(a);}).catch(e=>{if(active)setError(e.message);}).finally(()=>{if(active)setLoading(false);});return()=>{active=false;};},[]);
  async function logout(){await fetch("/api/customer/logout",{method:"POST"});router.replace("/customer/login");router.refresh();}
  return <main style={{minHeight:"100svh",background:"#f7f4ee",color:"#25231f"}}>
    <header style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"22px clamp(20px,5vw,72px)",borderBottom:"1px solid #e6dfd4"}}><Link href="/" style={{color:"inherit",textDecoration:"none",fontWeight:700,letterSpacing:".08em"}}>YOU &amp; I GROUP</Link><Link href="/customer" style={{color:"inherit"}}>Customer portal</Link></header>
    <section style={{maxWidth:900,margin:"0 auto",padding:"clamp(36px,7vw,72px) 22px"}}>
      <p style={{color:"#9a7845",letterSpacing:".16em",fontSize:11,fontWeight:700}}>YOUR ACCOUNT</p><h1 style={{font:"400 clamp(38px,6vw,58px)/1.08 Georgia,serif",margin:"12px 0 28px"}}>Account overview</h1>
      {loading?<p>Loading your account…</p>:error?<div style={{background:"#fffdf9",padding:24,border:"1px solid #e6dfd4"}}><p>{error}</p><Link href="/customer/login" style={{color:"#8a6938"}}>Sign in</Link></div>:account&&<>
        <section style={{background:"#fffdf9",border:"1px solid #e6dfd4",padding:"clamp(22px,4vw,34px)"}}>
          <h2 style={{font:"400 28px Georgia,serif",marginTop:0}}>{account.name}</h2>
          <p style={{color:"#68635b"}}>{account.email}</p><p style={{color:"#68635b"}}>{account.phone}</p>
          <button onClick={logout} style={{marginTop:12,padding:"12px 18px",background:"transparent",border:"1px solid #b8ad9e",color:"#292720"}}>Sign out</button>
        </section>
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,220px),1fr))",gap:14,marginTop:18}}>
          <Link href="/customer#track-order" style={{background:"#fffdf9",border:"1px solid #e6dfd4",padding:22,color:"inherit",textDecoration:"none"}}><strong>Orders &amp; requests</strong><p style={{color:"#68635b"}}>Track purchases and service activity.</p>View updates →</Link>
          <Link href="/cart" style={{background:"#fffdf9",border:"1px solid #e6dfd4",padding:22,color:"inherit",textDecoration:"none"}}><strong>My cart</strong><p style={{color:"#68635b"}}>{count} item(s) currently in your cart.</p>View cart →</Link>
          <Link href="/wishlist" style={{background:"#fffdf9",border:"1px solid #e6dfd4",padding:22,color:"inherit",textDecoration:"none"}}><strong>My wishlist</strong><p style={{color:"#68635b"}}>Your saved products.</p>View wishlist →</Link>
        </div>
      </>}
    </section>
  </main>;
}
