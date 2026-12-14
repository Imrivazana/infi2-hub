import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import SignInButton from "./SignInButton";

export const metadata = { title: "כניסה · אינפי 2" };

export default function SignInPage({ searchParams }: PageProps<"/signin">) {
  return (
    <main className="band graph grid min-h-dvh place-items-center">
      <div className="card w-full max-w-md">
        <p className="lab">חשבון אינפיניטסימלי 2 · 20475</p>
        <h1 className="text-[clamp(34px,6vw,46px)] font-black">מרכז הקורס</h1>
        <p className="muted mt-3 mb-6">
          כניסה עם חשבון Google. היומן משמש רק כדי לזהות אם היום יש משמרת, ונקרא לקריאה בלבד.
        </p>
        <Suspense fallback={<SignInButton />}>
          <SignedInRedirect searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

async function SignedInRedirect({ searchParams }: { searchParams: PageProps<"/signin">["searchParams"] }) {
  if (await getCurrentUser()) redirect("/");
  const { error } = await searchParams;
  return (
    <>
      <SignInButton />
      {error && (
        <p role="alert" className="mt-4 rounded-[10px] bg-[var(--red2)] px-3 py-2 text-[var(--red)]">
          {/forbidden|not.allowed|unable_to_create_user/i.test(String(error))
            ? "החשבון הזה לא מורשה להיכנס לאתר."
            : "הכניסה לא הצליחה. אפשר לנסות שוב."}
        </p>
      )}
    </>
  );
}
