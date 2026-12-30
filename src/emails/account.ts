import { buildEmail } from "./layout";

export type EmailBrand = { siteName: string; siteUrl: string; address: string };

export function passwordResetEmail(brand: EmailBrand, data: { name: string; url: string }) {
  return buildEmail({
    ...brand,
    subject: `Reset your ${brand.siteName} password`,
    preview: "The link works for one hour.",
    heading: "Reset your password",
    paragraphs: [`Hello ${data.name},`, "Use the button below to choose a new password. You will be signed out on every device."],
    action: { label: "Choose a new password", url: data.url },
    note: "The link works once, for one hour. If you did not ask for this, ignore this email and your password stays the same.",
  });
}

export function staffInviteEmail(brand: EmailBrand, data: { name: string; url: string; roleName: string; days: number }) {
  return buildEmail({
    ...brand,
    subject: `Your ${brand.siteName} staff account`,
    preview: "Set a password to get started.",
    heading: "Set up your account",
    paragraphs: [
      `Hello ${data.name},`,
      `An account has been made for you to manage the ${brand.siteName} website. Your role is ${data.roleName}.`,
      "Set a password to get started.",
    ],
    action: { label: "Set your password", url: data.url },
    note: `The link works once, for ${data.days} days. After that, use “Forgot password” on the sign-in page to get a new one.`,
  });
}

export function verifyEmailEmail(brand: EmailBrand, data: { name: string; url: string }) {
  return buildEmail({
    ...brand,
    subject: `Confirm your email for ${brand.siteName}`,
    preview: "Confirm this address to sign in.",
    heading: "Confirm your email address",
    paragraphs: [`Hello ${data.name},`, "Confirm that this address belongs to you. Then you can sign in."],
    action: { label: "Confirm my email", url: data.url },
    note: "The link works for one hour. If you do not have an account with us, ignore this email.",
  });
}

export function testEmail(brand: EmailBrand, name: string) {
  return buildEmail({
    ...brand,
    subject: "Test email from the website",
    preview: "Email is working.",
    heading: "Email is working",
    paragraphs: [`${name} sent this from the settings page. New enquiries and appointment requests arrive at this address.`],
  });
}
