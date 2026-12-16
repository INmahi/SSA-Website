/** Small line icons for the "What we do" cards. Pick one by name in the admin. */
const P = { fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round" } as const;

export const TOPIC_ICONS = ["circle", "talk", "school", "code", "telescope", "festival", "atom"] as const;

export function TopicIcon({ name, className }: { name?: string; className?: string }) {
  const c = className ?? "h-7 w-7";
  switch (name) {
    case "circle": // people around one idea
      return (
        <svg viewBox="0 0 32 32" className={c} aria-hidden {...P}>
          <circle cx="16" cy="16" r="3.2" />
          <circle cx="16" cy="5" r="2.2" /><circle cx="26" cy="20.5" r="2.2" /><circle cx="6" cy="20.5" r="2.2" />
          <path d="M16 7.5v5.2M23.8 19.3l-4.6-2M8.2 19.3l4.6-2" />
          <path d="M5 11.5a12 12 0 0 1 6-6.2M27 11.5a12 12 0 0 0-6-6.2M11 27.3a12 12 0 0 0 10 0" strokeDasharray="1.5 2.5" />
        </svg>
      );
    case "talk": // microphone with sound waves
      return (
        <svg viewBox="0 0 32 32" className={c} aria-hidden {...P}>
          <rect x="12" y="4" width="8" height="14" rx="4" />
          <path d="M8 15a8 8 0 0 0 16 0M16 23v5M11.5 28h9" />
          <path d="M4.5 10.5a14 14 0 0 0 0 7M27.5 10.5a14 14 0 0 1 0 7" />
        </svg>
      );
    case "school": // building with flag
      return (
        <svg viewBox="0 0 32 32" className={c} aria-hidden {...P}>
          <path d="M4 28h24M6 28V14l10-6 10 6v14" />
          <path d="M13 28v-6h6v6M16 8V3l5 1.6L16 6" />
          <circle cx="16" cy="15" r="2.2" />
        </svg>
      );
    case "code": // brackets with a spark
      return (
        <svg viewBox="0 0 32 32" className={c} aria-hidden {...P}>
          <path d="M10 9l-6 7 6 7M22 9l6 7-6 7M18.5 6l-5 20" />
        </svg>
      );
    case "telescope":
      return (
        <svg viewBox="0 0 32 32" className={c} aria-hidden {...P}>
          <path d="M5 15.5l17-7 2.6 6.2-17 7z" />
          <path d="M24.6 7.6l2.8-1.2 2.6 6.2-2.8 1.2M14 19.5l-4.5 9M16.5 18.5l4.5 10" />
          <path d="M6 5.5v3M4.5 7h3M12 3.5v1.5" />
        </svg>
      );
    case "festival": // pennant flags
      return (
        <svg viewBox="0 0 32 32" className={c} aria-hidden {...P}>
          <path d="M3 7c6 4 20 4 26 0" />
          <path d="M7 8.8l1.6 6 3-5.2M14.2 9.9l1.8 5.9 2-5.9M20.6 9.7l3 5.1 1.4-6" />
          <path d="M9 22l1 2.6 2.6 1-2.6 1-1 2.6-1-2.6-2.6-1 2.6-1zM22 19.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z" />
        </svg>
      );
    default: // atom
      return (
        <svg viewBox="0 0 32 32" className={c} aria-hidden {...P}>
          <circle cx="16" cy="16" r="1.8" />
          <ellipse cx="16" cy="16" rx="13" ry="5" />
          <ellipse cx="16" cy="16" rx="13" ry="5" transform="rotate(60 16 16)" />
          <ellipse cx="16" cy="16" rx="13" ry="5" transform="rotate(-60 16 16)" />
        </svg>
      );
  }
}
