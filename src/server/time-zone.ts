import "server-only";

const clocks = new Map<string, Intl.DateTimeFormat>();

/** Kept for reuse, because making one is slow and the booking page needs hundreds of conversions. */
function clockOf(timeZone: string) {
  let clock = clocks.get(timeZone);
  if (!clock) {
    clock = new Intl.DateTimeFormat("en-US", {
      timeZone,
      hourCycle: "h23",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
    });
    clocks.set(timeZone, clock);
  }
  return clock;
}

/** How far the zone is ahead of UTC at that moment, in milliseconds. */
function offsetAt(moment: number, timeZone: string) {
  const parts = clockOf(timeZone).formatToParts(moment);
  const part = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find((p) => p.type === type)!.value);
  const local = Date.UTC(part("year"), part("month") - 1, part("day"), part("hour"), part("minute"), part("second"));
  return local - Math.floor(moment / 1000) * 1000;
}

/** The moment when clocks in the zone show this date ("2027-01-10") and time ("10:00"). */
export function zonedMoment(date: string, time: string, timeZone: string) {
  const asUtc = Date.parse(`${date}T${time.slice(0, 5)}:00Z`);
  const guess = asUtc - offsetAt(asUtc, timeZone);
  // A second pass is right on days when the clocks change.
  return new Date(asUtc - offsetAt(guess, timeZone));
}

/** The calendar date in the zone, as "2027-01-10". */
export const zonedDate = (moment: Date, timeZone: string) => new Intl.DateTimeFormat("en-CA", { timeZone, dateStyle: "short" }).format(moment);

export function addDays(date: string, days: number) {
  const moment = new Date(`${date}T00:00:00Z`);
  moment.setUTCDate(moment.getUTCDate() + days);
  return moment.toISOString().slice(0, 10);
}

/** 0 is Sunday. */
export const weekdayOf = (date: string) => new Date(`${date}T00:00:00Z`).getUTCDay();
