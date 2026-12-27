import { useId, useState } from "react";
import { Loader2 } from "lucide-react";
import { deliveryPreferences, type DeliveryPreferencesInputHour, type SubscriberStatus } from "@workspace/api-client-react";

const DAYS = [[1, "Monday"], [2, "Tuesday"], [3, "Wednesday"], [4, "Thursday"], [5, "Friday"]] as const;
const HOURS = [[8, "8:00am"], [12, "12 noon"], [17, "5:00pm"]] as const;

// For example "Tuesday 5 January at 8:00am (UK time)".
export function describeDelivery(iso: string): string {
  const at = new Date(iso);
  const date = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", weekday: "long", day: "numeric", month: "long" }).format(at).replace(",", "");
  const time = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", hour: "numeric", minute: "2-digit", hour12: true }).format(at).replace(/\s/g, "").toLowerCase().replace("12:00pm", "12 noon");
  return `${date} at ${time} (UK time)`;
}

const select = "w-full h-11 px-3 rounded-lg bg-background border border-border text-base sm:text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary";

export function DeliveryPreferences({ token, current }: { token: string; current: SubscriberStatus }) {
  const id = useId();
  const [saved, setSaved] = useState(current);
  const [day, setDay] = useState(current.day ?? 2);
  const [hour, setHour] = useState(current.hour ?? 8);
  const [state, setState] = useState<"idle" | "saving" | "saved" | "failed">("idle");

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (state === "saving") return;
    setState("saving");
    try {
      setSaved(await deliveryPreferences({ token, day, hour: hour as DeliveryPreferencesInputHour }));
      setState("saved");
    } catch {
      setState("failed");
    }
  };

  return (
    <form onSubmit={save} className="mt-6 bg-card border border-border rounded-2xl p-5">
      <h2 className="text-base font-display font-bold text-foreground">When would you like it?</h2>
      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor={`${id}-day`} className="block text-sm font-medium text-foreground mb-1.5">Day</label>
          <select id={`${id}-day`} value={day} onChange={e => { setDay(Number(e.target.value)); setState("idle"); }} className={select}>
            {DAYS.map(([value, name]) => <option key={value} value={value}>{name}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor={`${id}-hour`} className="block text-sm font-medium text-foreground mb-1.5">Time (UK)</label>
          <select id={`${id}-hour`} value={hour} onChange={e => { setHour(Number(e.target.value)); setState("idle"); }} className={select}>
            {HOURS.map(([value, name]) => <option key={value} value={value}>{name}</option>)}
          </select>
        </div>
      </div>
      <button
        type="submit"
        aria-disabled={state === "saving"}
        className="mt-4 h-11 px-5 rounded-lg bg-primary text-primary-foreground text-sm font-semibold inline-flex items-center gap-2 hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
      >
        {state === "saving" && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
        Save day and time
      </button>
      <p role="status" className="mt-3 text-sm text-muted-foreground">
        {state === "saved" ? "Saved. " : ""}
        {saved.nextSendAt ? `Your next brief is due on ${describeDelivery(saved.nextSendAt)}.` : ""}
      </p>
      {state === "failed" && <p role="alert" className="mt-2 text-sm font-medium text-raspberry">Your choice was not saved. Check your connection and try again.</p>}
    </form>
  );
}
