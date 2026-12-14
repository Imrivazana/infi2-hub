"use client";

import { useState } from "react";
import { signInWithGoogle } from "@/lib/auth-client";

export default function SignInButton() {
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      className="h-12 w-full rounded-[12px] bg-accent text-[16px] font-semibold text-accent-ink transition-[filter] hover:brightness-110 disabled:opacity-60"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        const r = await signInWithGoogle("/");
        if (r?.error) setBusy(false);
      }}
    >
      {busy ? "מעביר ל-Google…" : "כניסה עם Google"}
    </button>
  );
}
