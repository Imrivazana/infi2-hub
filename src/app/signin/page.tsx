import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import SignInButton from "./SignInButton";

export const metadata = { title: "כניסה" };

export default function SignInPage({ searchParams }: PageProps<"/signin">) {
  return (
    <main className="grid min-h-dvh place-items-center bg-bg p-4">
      <div className="w-full max-w-md overflow-hidden rounded-[22px] border border-line bg-surface">
        <div className="bg-hero p-8 text-hero-ink">
          <span aria-hidden className="block text-[64px] leading-none">∫</span>
          <h1 className="mt-4 text-[40px] leading-none font-bold">אינפי 2</h1>
          <p className="mt-2 text-hero-muted">חשבון אינפיניטסימלי 2 · 20475 · מרכז הקורס</p>
        </div>
        <div className="p-8">
          <p className="mb-6 text-muted">
            כניסה עם חשבון Google. היומן נקרא לקריאה בלבד, רק כדי לזהות אם היום יש משמרת.
          </p>
          <Suspense fallback={<SignInButton />}>
            <SignedInRedirect searchParams={searchParams} />
          </Suspense>
        </div>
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
        <p role="alert" className="mt-4 rounded-[10px] bg-danger-soft px-3 py-2 text-danger">
          {/forbidden|not.allowed|unable_to_create_user/i.test(String(error))
            ? "החשבון הזה לא מורשה להיכנס לאתר."
            : "הכניסה לא הצליחה. אפשר לנסות שוב."}
        </p>
      )}
    </>
  );
}
