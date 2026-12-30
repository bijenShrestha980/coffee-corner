/* Words for the values stored in the database. */

export const inquiryStatusLabels = { new: "New", in_progress: "In progress", answered: "Answered", closed: "Closed", spam: "Spam" } as const;
export const appointmentStatusLabels = { pending: "Waiting for approval", confirmed: "Confirmed", rescheduled: "New time set", completed: "Completed", cancelled: "Cancelled", rejected: "Rejected" } as const;
export const contactMethodLabels = { email: "Email", phone: "Phone call", whatsapp: "WhatsApp" } as const;

export type InquiryStatus = keyof typeof inquiryStatusLabels;
export type AppointmentStatus = keyof typeof appointmentStatusLabels;

/** Which statuses staff may choose next. Moving to another time is a separate step. */
export const appointmentSteps: Record<AppointmentStatus, readonly ("confirmed" | "completed" | "cancelled" | "rejected")[]> = {
  pending: ["confirmed", "rejected", "cancelled"],
  confirmed: ["completed", "cancelled"],
  rescheduled: ["completed", "cancelled"],
  // Ways back from a mistake.
  completed: ["confirmed"],
  cancelled: ["confirmed"],
  rejected: ["confirmed"],
};

const emailNames: Record<string, string> = {
  "inquiry-staff": "Notice to the school",
  "inquiry-received": "Acknowledgement to the visitor",
  "appointment-staff": "Notice to the school",
  "appointment-received": "Acknowledgement to the visitor",
  "appointment-confirmed": "Confirmation to the visitor",
  "appointment-rejected": "Rejection to the visitor",
  "appointment-cancelled": "Cancellation to the visitor",
  "appointment-rescheduled": "New time to the visitor",
  "staff-invite": "Staff invitation",
  "password-reset": "Password reset",
  "verify-email": "Email confirmation",
  "test": "Test email",
};
export const emailName = (template: string) => emailNames[template] ?? template;
export const emailStatusLabels = { sending: "Sending", sent: "Sent", failed: "Failed" } as const;
