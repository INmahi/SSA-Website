import Link from "next/link";
import { SiteWordmark } from "@/components/brand/marks";

const COLS: { title: string; links: [string, string][] }[] = [
  { title: "Club", links: [["Events", "/events"], ["Team", "/team"], ["Alumni", "/alumni"], ["Contact", "/contact"]] },
  { title: "Magazine", links: [["Latest", "/magazine"], ["Write", "/magazine/write"], ["Sign up", "/auth/signup"]] },
  { title: "Follow", links: [["Facebook ↗", "https://www.facebook.com/SUSTScienceArena"]] },
];

export function SiteFooter() {
  return (
    <footer className="relative z-10 border-t border-ink bg-paper">
      <div className="mx-auto grid max-w-[1440px] gap-6 px-5 py-8 md:grid-cols-[1.2fr_2fr] md:gap-10 md:px-10 md:py-10">
        <div>
          <SiteWordmark compact />
          <p className="mt-2 max-w-xs text-[13px] leading-snug text-mute">Student science club of Shahjalal University of Science and Technology, Sylhet.</p>
        </div>
        <div className="grid grid-cols-3 gap-4">
          {COLS.map((c) => (
            <div key={c.title}>
              <p className="eyebrow mb-2">{c.title}</p>
              <ul className="space-y-1.5 text-[13.5px]">
                {c.links.map(([label, href]) =>
                  href.startsWith("http") ? (
                    <li key={href}>
                      <a className="hover:text-signal" href={href} target="_blank" rel="noopener noreferrer">{label}</a>
                    </li>
                  ) : (
                    <li key={href}>
                      <Link className="hover:text-signal" href={href}>{label}</Link>
                    </li>
                  ),
                )}
              </ul>
            </div>
          ))}
        </div>
      </div>
      <div className="mx-auto flex max-w-[1440px] flex-wrap justify-between gap-2 border-t border-line px-5 py-3 md:px-10">
        <p className="text-[12px] text-mute">© {new Date().getFullYear()} SUST Science Arena</p>
        <p className="text-[12px] text-mute">Sylhet 3114, Bangladesh</p>
      </div>
    </footer>
  );
}
