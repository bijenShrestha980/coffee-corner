import type { EmailBrand } from "./account";
import { greeting } from "./greeting";
import { buildEmail } from "./layout";

const methods = { email: "Email", phone: "Phone call", whatsapp: "WhatsApp" } as const;

type Appointment = { name: string; email: string; phone: string | null; contactMethod: keyof typeof methods; message: string; status: string; type: string; when: string };

export function appointmentStaffEmail(brand: EmailBrand, appointment: Appointment) {
  const confirmed = appointment.status === "confirmed";
  return buildEmail({
    ...brand,
    subject: `${confirmed ? "New appointment" : "Appointment request"}: ${appointment.when}`,
    preview: `${appointment.name}, ${appointment.type}`,
    heading: confirmed ? "New appointment" : "New appointment request",
    paragraphs: [confirmed ? "It was confirmed automatically." : "The visitor has been told that the time is not confirmed yet."],
    details: [
      { label: "Time", value: appointment.when },
      { label: "For", value: appointment.type },
      { label: "Name", value: appointment.name },
      { label: "Email", value: appointment.email },
      ...(appointment.phone ? [{ label: "Phone", value: appointment.phone }] : []),
      { label: "Contact by", value: methods[appointment.contactMethod] },
      ...(appointment.message ? [{ label: "Message", value: appointment.message }] : []),
    ],
  });
}

const changes = {
  confirmed: { subject: "Your appointment is confirmed", line: "Your appointment is confirmed. We look forward to seeing you." },
  rescheduled: { subject: "Your appointment has a new time", line: "We have moved your appointment to a new time." },
  cancelled: { subject: "Your appointment is cancelled", line: "Your appointment has been cancelled." },
  rejected: { subject: "We cannot offer this appointment", line: "We are sorry, but we cannot offer you this appointment." },
} as const;
export type AppointmentChange = keyof typeof changes;

/** Tells the visitor what staff decided. `message` is written by staff. */
export function appointmentChangedEmail(brand: EmailBrand, data: { change: AppointmentChange; name: string; type: string; when: string; previous?: string; message?: string }) {
  const { subject, line } = changes[data.change];
  const takesPlace = data.change === "confirmed" || data.change === "rescheduled";
  return buildEmail({
    ...brand,
    subject,
    preview: data.when,
    heading: subject,
    paragraphs: [greeting(data.name), line, ...(data.message ? data.message.split(/\n\s*\n/) : [])],
    details: [
      { label: data.previous ? "New time" : "Time", value: `${data.when} (Nepal time)` },
      ...(data.previous ? [{ label: "Before", value: data.previous }] : []),
      { label: "For", value: data.type },
      ...(takesPlace ? [{ label: "Place", value: brand.address }] : []),
    ],
    action: takesPlace ? undefined : { label: "Choose another time", url: `${brand.siteUrl}/book` },
    note: takesPlace ? "If this time does not suit you, reply to this email." : "Reply to this email if you have a question.",
  });
}

export function appointmentVisitorEmail(brand: EmailBrand, data: { name: string; type: string; when: string; confirmed: boolean }) {
  return buildEmail({
    ...brand,
    subject: data.confirmed ? "Your appointment is confirmed" : "We have your appointment request",
    preview: data.when,
    heading: data.confirmed ? "Your appointment is confirmed" : "We have your request",
    paragraphs: [
      greeting(data.name),
      data.confirmed ? "We look forward to seeing you." : "We are holding this time for you. It is not confirmed yet: we will check it and email you.",
    ],
    details: [
      { label: "Time", value: `${data.when} (Nepal time)` },
      { label: "For", value: data.type },
      { label: "Place", value: brand.address },
    ],
    note: "If you cannot come, or did not ask for this, reply to this email and we will free the time.",
  });
}
