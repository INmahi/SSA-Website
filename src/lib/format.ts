const TZ = "Asia/Dhaka";

export function formatDate(iso: string | null | undefined, opts: Intl.DateTimeFormatOptions = {}) {
  if (!iso) return "";
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: TZ, ...opts }).format(
    new Date(iso),
  );
}

export function formatDateRange(start: string | null, end: string | null) {
  if (!start) return "Date to be announced";
  if (!end) return formatDate(start);
  const a = new Date(start);
  const b = new Date(end);
  const sameDay = formatDate(start) === formatDate(end);
  if (sameDay) return formatDate(start);
  if (a.getUTCFullYear() === b.getUTCFullYear()) {
    return `${formatDate(start, { year: undefined })} – ${formatDate(end)}`;
  }
  return `${formatDate(start)} – ${formatDate(end)}`;
}

export function formatTime(iso: string | null) {
  if (!iso) return "";
  return new Intl.DateTimeFormat("en-GB", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: TZ }).format(new Date(iso));
}

export function year(iso: string | null) {
  return iso ? new Intl.DateTimeFormat("en-GB", { year: "numeric", timeZone: TZ }).format(new Date(iso)) : "";
}

export function slugify(input: string) {
  const base = input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9ঀ-৿]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 70);
  return base || "article";
}

export function readingMinutes(html: string) {
  const text = html.replace(/<[^>]+>/g, " ");
  const words = text.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 220));
}

export function excerptFrom(html: string, max = 220) {
  const text = html.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
  return text.length > max ? `${text.slice(0, max).replace(/\s+\S*$/, "")}…` : text;
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}
