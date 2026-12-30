import { permissionCatalogue, roleCatalogue } from "@/auth/permissions";
import { isRecordKind, recordKinds } from "./kinds";
import { type AppointmentStatus, appointmentStatusLabels, emailName, type InquiryStatus, inquiryStatusLabels } from "./labels";
import { formatDateTime } from "@/lib/dates";

const labels: Record<string, string> = {
  "auth.signed_in": "Signed in",
  "auth.sign_in_failed": "Failed sign-in attempt",
  "auth.password_reset": "Set a new password",
  "auth.password_changed": "Changed their password",
  "auth.name_changed": "Changed their name",
  "staff.invited": "Invited a staff member",
  "staff.invited_again": "Sent an invitation again",
  "staff.role_changed": "Changed a staff member’s role",
  "staff.disabled": "Disabled a staff account",
  "staff.enabled": "Enabled a staff account",
  "role.permissions_changed": "Changed what a role may do",
  "media.uploaded": "Uploaded an image",
  "media.updated": "Changed the description of an image",
  "media.deleted": "Deleted an image",
  "settings.changed": "Changed settings",
  "settings.email_tested": "Sent a test email",
  "page.updated": "Changed the text of a page",
  "inquiry.status_changed": "Changed the status",
  "inquiry.note_added": "Added a note to an enquiry",
  "inquiry.archived": "Archived an enquiry",
  "inquiry.restored": "Took an enquiry out of the archive",
  "inquiry.deleted": "Deleted an enquiry for good",
  "inquiry.exported": "Exported enquiries",
  "inquiry.email_resent": "Sent an email again",
  "appointment.requested": "Asked for an appointment",
  "appointment.status_changed": "Changed the status",
  "appointment.rescheduled": "Moved an appointment",
  "appointment.note_added": "Added a note to an appointment",
  "appointment.archived": "Archived an appointment",
  "appointment.restored": "Took an appointment out of the archive",
  "appointment.deleted": "Deleted an appointment for good",
  "availability.hours_changed": "Changed the bookable hours",
  "availability.dates_closed": "Closed days for appointments",
  "availability.date_reopened": "Opened a closed day again",
};

const verbs: Record<string, string> = { created: "Added a", updated: "Changed a", published: "Published a", trashed: "Moved to the trash: a", restored: "Restored a", deleted: "Deleted a", reordered: "Changed the order of a" };

export function activityLabel(action: string) {
  if (labels[action]) return labels[action];
  const [kind, verb] = action.split(".");
  if (!isRecordKind(kind) || !verb || !verbs[verb]) return action;
  const noun = recordKinds[kind].one;
  return /^[aeiou]/.test(noun) ? `${verbs[verb].replace(/ a$/, " an")} ${noun}` : `${verbs[verb]} ${noun}`;
}

const roleName = (key: string) => (Object.hasOwn(roleCatalogue, key) ? roleCatalogue[key as keyof typeof roleCatalogue].name : key);
const permissionName = (key: string) => (Object.hasOwn(permissionCatalogue, key) ? permissionCatalogue[key as keyof typeof permissionCatalogue].description : key);

/** The part that says what exactly changed, or an empty string. */
export function activityDetail({ action, details }: { action: string; details: Record<string, unknown> }) {
  const text = (key: string) => (typeof details[key] === "string" ? (details[key] as string) : "");
  const list = (key: string) => (Array.isArray(details[key]) ? (details[key] as string[]) : []);
  switch (action) {
    case "inquiry.status_changed":
      return `${inquiryStatusLabels[text("from") as InquiryStatus]} to ${inquiryStatusLabels[text("to") as InquiryStatus]}`;
    case "appointment.status_changed":
      return `${appointmentStatusLabels[text("from") as AppointmentStatus]} to ${appointmentStatusLabels[text("to") as AppointmentStatus]}`;
    case "appointment.rescheduled":
      return `${formatDateTime(text("from"))} to ${formatDateTime(text("to"))}`;
    case "inquiry.email_resent":
      return emailName(text("template"));
    case "inquiry.exported":
      return `${String(details.count)} rows`;
    case "galleryImage.created":
      return details.count ? `${String(details.count)} photos` : text("title");
    case "role.permissions_changed":
      return [list("added").length > 0 && `added “${list("added").map(permissionName).join("”, “")}”`, list("removed").length > 0 && `removed “${list("removed").map(permissionName).join("”, “")}”`].filter(Boolean).join("; ");
    case "staff.role_changed":
      return `${list("from").map(roleName).join(", ")} to ${roleName(text("to"))}`;
    case "availability.dates_closed":
      return text("from") === text("to") ? text("from") : `${text("from")} to ${text("to")}`;
    default:
      return text("title") || text("name") || text("section") || text("date") || (text("role") && `as ${roleName(text("role"))}`);
  }
}
