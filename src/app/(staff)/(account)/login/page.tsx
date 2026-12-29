import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { getStaff } from "@/auth/staff";
import { Notice } from "@/components/ui/field";
import { LoginForm } from "@/features/account/login-form";

export const metadata: Metadata = { title: "Staff sign-in" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  if (await getStaff()) redirect("/admin");
  const { reset, verified, error } = await searchParams;
  return (
    <>
      <h1 className="mb-8 text-[2.5rem] leading-none tracking-[-0.035em]">Staff sign-in</h1>
      <div className="mb-6 empty:hidden">
        {error ? (
          <Notice tone="danger">That link has expired. Sign in and we will send you a new one.</Notice>
        ) : reset ? (
          <Notice tone="success">Your password is saved. Sign in to continue.</Notice>
        ) : verified ? (
          <Notice tone="success">Your email is confirmed. Sign in to continue.</Notice>
        ) : null}
      </div>
      <LoginForm />
    </>
  );
}
