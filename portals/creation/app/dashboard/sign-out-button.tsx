"use client";

import { useState } from "react";
import { authClient } from "@/lib/auth/client";

export default function SignOutButton() {
  const [busy, setBusy] = useState(false);
  async function signOut() {
    setBusy(true);
    try {
      await authClient.signOut();
      window.location.replace("/auth/sign-in");
    } finally {
      setBusy(false);
    }
  }
  return <button onClick={signOut} disabled={busy} style={{ marginTop: 24, padding: "10px 16px", border: "1px solid #ccc", borderRadius: 8, background: "#fff" }}>{busy ? "Signing out…" : "Sign out"}</button>;
}
