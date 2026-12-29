import { type Html, html } from "./html";

export type EmailContent = { subject: string; html: string; text: string };

type EmailLayout = {
  subject: string;
  /** Shown by mail apps next to the subject. */
  preview: string;
  heading: string;
  paragraphs: string[];
  /** Rows of details, such as the date and time of an appointment. */
  details?: { label: string; value: string }[];
  action?: { label: string; url: string };
  /** Smaller text under the button. */
  note?: string;
  siteName: string;
  siteUrl: string;
  address: string;
};

/* Mail apps ignore style sheets and custom fonts, so styles are inline and layout uses tables. */
const font = "font-family:Poppins,'Segoe UI',Helvetica,Arial,sans-serif;";

export function buildEmail(email: EmailLayout): EmailContent {
  const { subject, preview, heading, paragraphs, details = [], action, note, siteName, siteUrl, address } = email;

  const page = html`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<meta name="color-scheme" content="light">
<title>${subject}</title>
</head>
<body style="margin:0;padding:0;background:#ece1d6;">
<div style="display:none;max-height:0;overflow:hidden;">${preview}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ece1d6;">
<tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;">
<tr><td style="background:#431b16;padding:28px 32px;">
<a href="${siteUrl}" style="${font}color:#ffffff;font-size:20px;font-weight:600;text-decoration:none;"><img src="${siteUrl}/brand/logo-email.png" width="180" alt="${siteName}" style="display:block;border:0;width:180px;height:auto;"></a>
</td></tr>
<tr><td style="${font}color:#431b16;font-size:16px;line-height:1.6;padding:36px 32px 40px;">
<h1 style="margin:0 0 20px;font-size:26px;line-height:1.2;font-weight:600;letter-spacing:-0.02em;">${heading}</h1>
${paragraphs.map((text) => html`<p style="margin:0 0 16px;">${text}</p>`)}
${details.length > 0 && html`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0 20px;">${details.map(
    ({ label, value }) => html`<tr><td style="${font}padding:10px 16px 10px 0;border-top:1px solid #ece1d6;font-size:14px;color:#65443d;vertical-align:top;width:34%;">${label}</td><td style="${font}padding:10px 0;border-top:1px solid #ece1d6;font-size:15px;color:#431b16;white-space:pre-line;">${value}</td></tr>`,
  )}</table>`}
${action && html`<table role="presentation" cellpadding="0" cellspacing="0" style="margin:28px 0 8px;"><tr><td style="background:#431b16;"><a href="${action.url}" style="${font}display:inline-block;padding:14px 28px;color:#ffffff;font-size:16px;font-weight:600;text-decoration:none;">${action.label}</a></td></tr></table>`}
${note && html`<p style="margin:20px 0 0;font-size:14px;color:#65443d;">${note}</p>`}
</td></tr>
<tr><td style="${font}padding:20px 32px 28px;border-top:1px solid #ece1d6;font-size:13px;line-height:1.6;color:#65443d;">${siteName}, ${address}</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;

  const text = [
    heading,
    ...paragraphs,
    details.map(({ label, value }) => `${label}: ${value}`).join("\n"),
    action && `${action.label}: ${action.url}`,
    note,
    `${siteName}, ${address}`,
  ]
    .filter(Boolean)
    .join("\n\n");

  return { subject, html: (page satisfies Html).value, text };
}
