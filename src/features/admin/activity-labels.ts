const labels: Record<string, string> = {
  "auth.signed_in": "Signed in",
  "auth.sign_in_failed": "Failed sign-in attempt",
  "auth.password_reset": "Set a new password",
  "staff.invited": "Invited a staff member",
  "staff.role_changed": "Changed a staff member’s role",
  "staff.disabled": "Disabled a staff account",
  "staff.enabled": "Enabled a staff account",
  "media.uploaded": "Uploaded an image",
  "media.deleted": "Deleted an image",
  "settings.changed": "Changed website settings",
};

export const activityLabel = (action: string) => labels[action] ?? action;
