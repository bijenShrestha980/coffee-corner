/** Where the school is. Public dates are shown in this zone wherever the visitor or server is. */
const schoolZone = "Asia/Kathmandu";

const long = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: schoolZone });
export const formatDate = (date: Date | string) => long.format(new Date(date));
