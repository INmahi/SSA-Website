/** Event registration: shared types and helpers (safe for client and server). */

export type RegFieldType = "short" | "long" | "email" | "phone" | "number" | "date" | "choice" | "multi" | "dropdown";
export type RegField = { id: string; type: RegFieldType; label: string; help?: string; required: boolean; options?: string[] };
export type RegMode = "off" | "members" | "anyone";

export const FIELD_TYPES: Record<RegFieldType, string> = {
  short: "Short answer",
  long: "Paragraph",
  email: "Email",
  phone: "Phone",
  number: "Number",
  date: "Date",
  choice: "Multiple choice (pick one)",
  multi: "Checkboxes (pick any)",
  dropdown: "Dropdown",
};
export const HAS_OPTIONS: RegFieldType[] = ["choice", "multi", "dropdown"];

export type RegSettings = {
  reg_mode: RegMode;
  reg_opens_at: string | null;
  reg_closes_at: string | null;
  reg_capacity: number | null;
  reg_intro: string | null;
  reg_fields: RegField[];
  reg_payment: boolean;
};

export type RegState = "off" | "upcoming" | "open" | "closed";

export function regState(e: Pick<RegSettings, "reg_mode" | "reg_opens_at" | "reg_closes_at">, now = Date.now()): RegState {
  if (!e.reg_mode || e.reg_mode === "off") return "off";
  if (e.reg_opens_at && now < Date.parse(e.reg_opens_at)) return "upcoming";
  if (e.reg_closes_at && now > Date.parse(e.reg_closes_at)) return "closed";
  return "open";
}

export const REG_STATUS: Record<string, string> = {
  pending: "Payment to verify",
  confirmed: "Confirmed",
  attended: "Attended",
  cancelled: "Cancelled",
};

/** Turns database error codes from register_for_event into friendly text. */
export function regErrorText(msg: string): string {
  if (msg.includes("REG_REQUIRED:")) return `Please answer “${msg.split("REG_REQUIRED:")[1].split("\n")[0].trim()}”.`;
  const map: Record<string, string> = {
    REG_CLOSED: "Registration for this event is closed.",
    REG_NOT_OPEN: "Registration hasn't opened yet.",
    REG_SIGN_IN: "Please sign in to register for this event.",
    REG_NAME: "Please enter your full name.",
    REG_EMAIL: "Please enter a valid email address.",
    REG_ANSWERS: "Something was wrong with your answers. Please try again.",
    REG_TXID: "Please enter your bKash transaction ID.",
    REG_FULL: "Sorry, this event is full.",
    REG_DUPLICATE: "You've already registered for this event with this email.",
  };
  for (const k of Object.keys(map)) if (msg.includes(k)) return map[k];
  return "Couldn't submit your registration. Please try again.";
}

export function answerText(v: unknown): string {
  if (Array.isArray(v)) return v.join(", ");
  if (v === null || v === undefined) return "";
  return String(v);
}
