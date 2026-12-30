import type { EmailBrand } from "./account";
import { greeting } from "./greeting";
import { buildEmail } from "./layout";

type Inquiry = { name: string; email: string; phone: string | null; subject: string; message: string; course: string | null };

export function inquiryStaffEmail(brand: EmailBrand, inquiry: Inquiry) {
  return buildEmail({
    ...brand,
    subject: `New enquiry: ${inquiry.subject}`,
    preview: `From ${inquiry.name}`,
    heading: "New enquiry",
    paragraphs: ["Reply to this email to answer the visitor directly."],
    details: [
      { label: "Name", value: inquiry.name },
      { label: "Email", value: inquiry.email },
      ...(inquiry.phone ? [{ label: "Phone", value: inquiry.phone }] : []),
      ...(inquiry.course ? [{ label: "Course", value: inquiry.course }] : []),
      { label: "Subject", value: inquiry.subject },
      { label: "Message", value: inquiry.message },
    ],
  });
}

/** Does not repeat the message: otherwise the form could be used to send someone else an advert in our name. */
export function inquiryReceivedEmail(brand: EmailBrand, data: { name: string; course: string | null }) {
  return buildEmail({
    ...brand,
    subject: "We have your enquiry",
    preview: "Thank you for writing to us.",
    heading: "Thank you for writing to us",
    paragraphs: [greeting(data.name), `We have received your enquiry${data.course ? ` about ${data.course}` : ""} and will reply by email.`, "If you want to add something, reply to this message."],
    note: "If you did not write to us, someone may have typed your address by mistake. You can ignore this email.",
  });
}
