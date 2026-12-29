import type { Metadata } from "next";

import { ButtonLink } from "@/components/ui/button-link";
import { ResetForm } from "@/features/account/reset-form";

export const metadata: Metadata = { title: "Choose a password", referrer: "no-referrer" };

export default async function ResetPasswordPage({ searchParams }: PageProps<"/reset-password">) {
  const { token, new: isNew } = await searchParams;
  if (typeof token !== "string" || !token) {
    return (
      <>
        <h1 className="text-[2.5rem] leading-none tracking-[-0.035em]">This link is incomplete</h1>
        <p className="mt-4 mb-8">Open the full link from the email, or ask for a new one.</p>
        <ButtonLink tone="dark" href="/forgot-password">
          Get a new link
        </ButtonLink>
      </>
    );
  }
  return (
    <>
      <h1 className="mb-8 text-[2.5rem] leading-none tracking-[-0.035em]">{isNew ? "Set your password" : "Choose a new password"}</h1>
      <ResetForm token={token} />
    </>
  );
}
