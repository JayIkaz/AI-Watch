// Delivery times for the weekly brief. People choose a day and an hour in UK
// time, so 8am stays 8am when the clocks change.

export const SEND_DAYS = [1, 2, 3, 4, 5] as const; // Monday to Friday
export const SEND_HOURS = [8, 12, 17] as const;
// No brief goes out before this Monday.
const FIRST_WEEK = "2027-01-04";

const ZONE = "Europe/London";
const DAY_MS = 24 * 60 * 60 * 1000;
const parts = new Intl.DateTimeFormat("en-GB", {
  timeZone: ZONE, hourCycle: "h23",
  year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit",
});

function ukClock(at: Date) {
  const p = Object.fromEntries(parts.formatToParts(at).map(({ type, value }) => [type, Number(value)]));
  return { year: p.year!, month: p.month!, day: p.day!, hour: p.hour!, minute: p.minute!, second: p.second! };
}

// Today's date in the UK, as YYYY-MM-DD.
export function ukDate(at: Date): string {
  const c = ukClock(at);
  return `${c.year}-${String(c.month).padStart(2, "0")}-${String(c.day).padStart(2, "0")}`;
}

// The hour in the UK, 0 to 23.
export const ukHour = (at: Date): number => ukClock(at).hour;

const addDays = (date: string, days: number) => new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);

// 1 is Monday, 7 is Sunday.
const weekday = (date: string) => new Date(`${date}T00:00:00Z`).getUTCDay() || 7;

// The Monday of the UK week that contains this time.
export function weekOf(at: Date): string {
  const today = ukDate(at);
  return addDays(today, 1 - weekday(today));
}

function ukTime(date: string, hour: number): Date {
  const guess = new Date(`${date}T${String(hour).padStart(2, "0")}:00:00Z`);
  const c = ukClock(guess);
  const offset = Date.UTC(c.year, c.month - 1, c.day, c.hour, c.minute, c.second) - guess.getTime();
  return new Date(guess.getTime() - offset);
}

// The first chosen day and hour after the given time.
export function nextSlot(day: number, hour: number, after: Date): Date {
  let monday = weekOf(after);
  if (monday < FIRST_WEEK) monday = FIRST_WEEK;
  const slot = ukTime(addDays(monday, day - 1), hour);
  return slot > after ? slot : ukTime(addDays(monday, day + 6), hour);
}

// The last moment of the UK week that contains this time.
export const endOfWeek = (at: Date) => new Date(ukTime(addDays(weekOf(at), 7), 0).getTime() - 1);

// For example "Tuesday 5 January at 8:00am (UK time)".
export function describeSlot(at: Date): string {
  const date = new Intl.DateTimeFormat("en-GB", { timeZone: ZONE, weekday: "long", day: "numeric", month: "long" }).format(at).replace(",", "");
  const { hour, minute } = ukClock(at);
  const time = hour === 12 && minute === 0 ? "12 noon" : `${hour % 12 || 12}:${String(minute).padStart(2, "0")}${hour < 12 ? "am" : "pm"}`;
  return `${date} at ${time} (UK time)`;
}
