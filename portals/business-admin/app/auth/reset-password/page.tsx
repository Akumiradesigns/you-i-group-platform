"use client";
import { FormEvent, useEffect, useState } from "react";
import { authClient } from "@/lib/auth/client";

export default function ResetPasswordPage() {
  const [password,setPassword]=useState(""); const [confirm,setConfirm]=useState("");
  const [busy,setBusy]=useState(false); const [ready,setReady]=useState(false);
  const [message,setMessage]=useState(""); const [error,setError]=useState("");
  useEffect(()=>{ (async()=>{
    const code=new URLSearchParams(window.location.search).get("code");
    if(code){const {error}=await authClient.auth.exchangeCodeForSession(code);if(error)setError("This reset link has expired or is invalid. Request a new one.");else setReady(true);}
    else {const {data,error}=await authClient.auth.getSession();if(error||!data.session)setError("This reset link is invalid or has expired. Request a new one.");else setReady(true);}
  })(); },[]);
  async function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();setMessage("");setError("");
    if(password!==confirm){setError("The passwords do not match.");return;}
    setBusy(true);
    try{const {error}=await authClient.auth.updateUser({password});if(error)throw error;setMessage("Your administrator password has been updated. You can now sign in.");setPassword("");setConfirm("");}
    catch(e){setError(e instanceof Error?e.message:"Unable to reset the password.");}
    finally{setBusy(false);}
  }
  const input:React.CSSProperties={width:"100%",boxSizing:"border-box",padding:13,border:"1px solid #d5d5d5",borderRadius:8,fontSize:16};
  return <main style={{minHeight:"100vh",display:"grid",placeItems:"center",padding:22}}><section style={{width:"100%",maxWidth:430,background:"#fff",padding:30,borderRadius:16}}>
    <p style={{fontSize:12,letterSpacing:2,color:"#777",fontWeight:700}}>PRIVATE ADMINISTRATION</p><h1>Create a new password</h1>
    <form onSubmit={submit} style={{display:"grid",gap:14}}>
      <label style={{display:"grid",gap:7}}>New password<input type="password" required minLength={8} value={password} onChange={e=>setPassword(e.target.value)} style={input}/></label>
      <label style={{display:"grid",gap:7}}>Confirm password<input type="password" required minLength={8} value={confirm} onChange={e=>setConfirm(e.target.value)} style={input}/></label>
      {message&&<p role="status" style={{color:"#18794e"}}>{message}</p>}{error&&<p role="alert" style={{color:"#b42318"}}>{error}</p>}
      <button disabled={busy||!ready} style={{padding:14,border:0,borderRadius:8,background:"#171717",color:"#fff",fontWeight:700}}>{busy?"Saving…":"Update password"}</button>
    </form><p style={{marginTop:18,fontSize:13}}><a href="/auth/sign-in">Back to sign in</a></p>
  </section></main>;
}
