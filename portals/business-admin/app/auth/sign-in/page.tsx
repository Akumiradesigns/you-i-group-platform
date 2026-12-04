"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth/client";

const field: React.CSSProperties = { width:"100%", boxSizing:"border-box", padding:13, border:"1px solid #d5d5d5", borderRadius:8, fontSize:16, background:"#fff" };
const button: React.CSSProperties = { padding:14, border:0, borderRadius:8, background:"#171717", color:"#fff", fontWeight:700, cursor:"pointer" };

function isVerificationError(reason: string) {
  return /not verified|email.*verif|verify.*email|verification required/i.test(reason);
}

export default function SignInPage() {
  const router = useRouter();
  const [email,setEmail] = useState(""); const [password,setPassword] = useState("");
  const [otp,setOtp] = useState(""); const [otpMode,setOtpMode] = useState(false);
  const [resetMode,setResetMode] = useState(false); const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState(""); const [error,setError] = useState("");

  async function startVerification(address: string) {
    const sent = await authClient.emailOtp.sendVerificationOtp({ email: address, type: "email-verification" });
    if (sent.error) throw new Error(sent.error.message || "Unable to send a verification code.");
    setOtpMode(true);
    setMessage("A fresh 6-digit verification code has been sent. Enter the newest code below.");
  }

  async function signIn(e:FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setError(""); setMessage("");
    const address = email.trim();
    try {
      const result = await authClient.signIn.email({ email: address, password });
      if (result.error) {
        const reason = result.error.message || "";
        if (isVerificationError(reason)) { await startVerification(address); return; }
        throw new Error(reason || "Sign-in failed. Check your details.");
      }
      router.replace("/dashboard"); router.refresh();
    } catch(err) {
      const reason = err instanceof Error ? err.message : "Unable to sign in.";
      if (isVerificationError(reason)) {
        try { await startVerification(address); }
        catch(sendErr) { setError(sendErr instanceof Error ? sendErr.message : "Unable to send verification code."); }
      } else setError(reason);
    } finally { setBusy(false); }
  }

  async function sendMagicLink() {
    const address = email.trim();
    if (!address) { setError("Enter your login email first."); return; }
    setBusy(true); setError(""); setMessage("");
    try {
      const result = await authClient.signIn.magicLink({
        email: address,
        callbackURL: `${window.location.origin}/dashboard`,
      });
      if (result.error) throw new Error(result.error.message || "Unable to send a secure sign-in link.");
      setMessage("If this email belongs to an existing account, a secure sign-in link has been sent. Check your inbox.");
    } catch(err) {
      setError(err instanceof Error ? err.message : "Unable to send a secure sign-in link.");
    } finally { setBusy(false); }
  }

  async function verify(e:FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setError(""); setMessage("");
    try {
      const result = await authClient.emailOtp.verifyEmail({ email:email.trim(), otp:otp.trim() });
      if (result.error) throw new Error(result.error.message || "That verification code could not be accepted.");
      const session = await authClient.getSession();
      if (session.error || !session.data?.user) {
        const retry = await authClient.signIn.email({ email:email.trim(), password });
        if (retry.error) throw new Error(retry.error.message || "Email verified, but sign-in did not complete. Please sign in again.");
      }
      router.replace("/dashboard"); router.refresh();
    } catch(err) { setError(err instanceof Error ? err.message : "Unable to verify email."); }
    finally { setBusy(false); }
  }

  async function reset(e:FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setError(""); setMessage("");
    try {
      const result=await authClient.requestPasswordReset({email:email.trim(),redirectTo:`${window.location.origin}/auth/reset-password`});
      if(result.error) throw new Error(result.error.message || "Unable to request password reset.");
      setMessage("If this account is eligible, a secure password-reset email has been sent.");
    } catch(err) { setError(err instanceof Error ? err.message : "Unable to send reset email."); }
    finally { setBusy(false); }
  }

  const submit = otpMode ? verify : resetMode ? reset : signIn;
  return <main style={{minHeight:"100vh",display:"grid",placeItems:"center",padding:22}}><section style={{width:"100%",maxWidth:430,background:"#fff",padding:30,borderRadius:16,boxShadow:"0 12px 40px rgba(0,0,0,.06)"}}>
    <p style={{fontSize:12,letterSpacing:2,color:"#777",fontWeight:700}}>PRIVATE ADMINISTRATION</p><h1 style={{fontSize:27,marginBottom:8}}>YOU &amp; I GROUP</h1><p style={{color:"#666",lineHeight:1.5}}>Each business uses its own dedicated email and password. The Group Owner has separate access to all five business workspaces.</p>
    <form onSubmit={submit} style={{display:"grid",gap:14,marginTop:24}}>
      <label style={{display:"grid",gap:7,fontSize:14,fontWeight:600}}>Business login email<input type="email" required autoComplete="username" value={email} onChange={e=>setEmail(e.target.value)} style={field} readOnly={otpMode}/></label>
      {!resetMode && !otpMode && <label style={{display:"grid",gap:7,fontSize:14,fontWeight:600}}>Password<input type="password" required autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} style={field}/></label>}
      {otpMode && <label style={{display:"grid",gap:7,fontSize:14,fontWeight:600}}>Email verification code<input inputMode="numeric" autoComplete="one-time-code" required value={otp} onChange={e=>setOtp(e.target.value)} style={field} placeholder="Enter the 6-digit code"/></label>}
      {message && <p role="status" style={{color:"#18794e",fontSize:14}}>{message}</p>}{error && <p role="alert" style={{color:"#b42318",fontSize:14}}>{error}</p>}
      <button disabled={busy} style={button}>{busy?(otpMode?"Verifying…":resetMode?"Sending…":"Signing in…"):(otpMode?"Verify email":resetMode?"Send password-reset email":"Sign in securely")}</button>
    </form>
    {!resetMode && !otpMode && <button type="button" disabled={busy} onClick={()=>void sendMagicLink()} style={{display:"block",width:"100%",marginTop:12,padding:12,border:"1px solid #d5d5d5",borderRadius:8,background:"#fff",fontWeight:600,color:"#222"}}>Email me a secure sign-in link</button>}
    <button type="button" onClick={()=>{setResetMode(v=>!v);setOtpMode(false);setOtp("");setError("");setMessage("");}} style={{display:"block",margin:"16px auto 0",border:0,background:"transparent",textDecoration:"underline",fontSize:13,color:"#333"}}>{resetMode || otpMode?"Back to sign in":"Forgot password?"}</button>
    <p style={{color:"#777",fontSize:12,lineHeight:1.5,marginTop:20}}>Public registration is disabled. Only provisioned accounts with active group or business permissions can access the portal.</p>
  </section></main>;
}
