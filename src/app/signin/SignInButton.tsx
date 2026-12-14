"use client";

import { useState } from "react";
import { signInWithGoogle } from "@/lib/auth-client";

export default function SignInButton() {
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      className="btn solid w-full"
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
