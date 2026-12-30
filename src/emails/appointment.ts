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
