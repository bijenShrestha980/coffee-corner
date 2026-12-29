import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";

import { ForgotForm } from "@/features/account/forgot-form";

export const metadata: Metadata = { title: "Forgot password" };

export default async function ForgotPasswordPage() {
  await connection(); // rendered per request, so its scripts carry the page's nonce
  return (
    <>
      <h1 className="text-[2.5rem] leading-none tracking-[-0.035em]">Forgot password</h1>
      <p className="mt-4 mb-8">Enter your staff email and we will send you a link to choose a new password.</p>
      <ForgotForm />
      <Link href="/login" className="mt-6 inline-flex min-h-12 items-center underline underline-offset-4 hover:decoration-2">
        Back to sign-in
      </Link>
    </>
  );
}
