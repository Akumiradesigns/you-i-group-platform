"use client";
import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth/client";

export default function ResetPasswordPage() {
  const router=useRouter();
  const [token,setToken]=useState("");
  const [password,setPassword]=useState("");
  const [confirm,setConfirm]=useState("");
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  useEffect(()=>{setToken(new URLSearchParams(window.location.search).get("token")||"");},[]);
  async function submit(e:FormEvent) {
    e.preventDefault(); setError("");
    if(password.length<8){setError("Use at least 8 characters for your new password.");return;}
    if(password!==confirm){setError("The passwords do not match.");return;}
    if(!token){setError("This reset link is missing its security token. Request a new one.");return;}
    setBusy(true);
    try {
      const result=await authClient.resetPassword({newPassword:password,token});
      if(result.error) throw new Error(result.error.message||"The reset link could not be accepted.");
      router.replace("/auth/sign-in?passwordReset=1");
    } catch(err) {setError(err instanceof Error?err.message:"Unable to reset password.");}
    finally {setBusy(false);}
  }
  const field={width:"100%",boxSizing:"border-box" as const,padding:13,border:"1px solid #ddd",borderRadius:8,fontSize:15};
  return <main style={{minHeight:"100vh",display:"grid",placeItems:"center",padding:22}}><section style={{width:"100%",maxWidth:420,background:"#fff",padding:30,borderRadius:16,boxShadow:"0 12px 40px rgba(0,0,0,.06)"}}>
    <p style={{fontSize:11,letterSpacing:2,color:"#b91c1c",fontWeight:800}}>PRIVATE ADMINISTRATION</p><h1 style={{fontSize:26,margin:"8px 0"}}>Choose a new password</h1>
    <form onSubmit={submit} style={{display:"grid",gap:14,marginTop:22}}>
      <label style={{display:"grid",gap:7,fontSize:13,fontWeight:700}}>New password<input type="password" required minLength={8} autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)} style={field}/></label>
      <label style={{display:"grid",gap:7,fontSize:13,fontWeight:700}}>Confirm new password<input type="password" required minLength={8} autoComplete="new-password" value={confirm} onChange={e=>setConfirm(e.target.value)} style={field}/></label>
      {error&&<p role="alert" style={{color:"#a32121",fontSize:13}}>{error}</p>}
      <button disabled={busy||!token} style={{padding:14,border:0,borderRadius:8,background:"#b91c1c",color:"#fff",fontWeight:800}}>{busy?"Updating…":"Set new password"}</button>
    </form><p style={{textAlign:"center",marginTop:20,fontSize:13}}><a href="/auth/sign-in" style={{color:"#b91c1c",fontWeight:700}}>Back to sign in</a></p>
  </section></main>;
}
