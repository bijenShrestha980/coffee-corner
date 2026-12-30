/** Where the school is. Public dates are shown in this zone wherever the visitor or server is. */
export const schoolZone = "Asia/Kathmandu";

const long = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: schoolZone });
const withTime = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true, timeZone: schoolZone });
export const formatDateTime = (date: Date | string) => withTime.format(new Date(date));

const localInput = new Intl.DateTimeFormat("sv-SE", { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: schoolZone });
/** For a date and time box: "2027-01-10T09:30", in Nepal time. */
export const toLocalInput = (date: Date | null) => (date ? localInput.format(date).replace(" ", "T") : "");

export const formatDate = (date: Date | string) => long.format(new Date(date));
