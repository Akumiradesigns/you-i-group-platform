"use client";
import {useRouter} from "next/navigation";
import {authClient} from "@/lib/auth/client";
export default function SignOut(){const router=useRouter();return <button onClick={async()=>{await authClient.signOut();router.replace("/auth/sign-in");router.refresh();}} style={{padding:"9px 13px",border:"1px solid #ddd",background:"#fff",borderRadius:8,fontWeight:700,cursor:"pointer"}}>Sign out</button>;}