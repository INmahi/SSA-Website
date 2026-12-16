import Link from "next/link";
import { MagazineMark, SiteWordmark } from "@/components/brand/marks";

export function SiteFooter() {
  return (
    <footer className="relative z-10 border-t border-ink bg-paper">
      <div className="mx-auto grid max-w-[1440px] gap-10 px-5 py-14 md:grid-cols-12 md:px-10">
        <div className="md:col-span-5">
          <SiteWordmark compact />
          <p className="mt-4 max-w-sm text-[15px] leading-relaxed text-ink-2">
            SUST Science Arena is a student science club at Shahjalal University of Science and Technology, Sylhet.
          </p>
        </div>
        <div className="md:col-span-2">
          <p className="eyebrow mb-3">Club</p>
          <ul className="space-y-2 text-[14px]">
            <li><Link className="hover:text-signal" href="/events">Events</Link></li>
            <li><Link className="hover:text-signal" href="/team">Team</Link></li>
            <li><Link className="hover:text-signal" href="/contact">Contact</Link></li>
          </ul>
        </div>
        <div className="md:col-span-2">
          <p className="eyebrow mb-3">Magazine</p>
          <ul className="space-y-2 text-[14px]">
            <li><Link className="hover:text-signal" href="/magazine">Latest</Link></li>
            <li><Link className="hover:text-signal" href="/magazine/write">Write for us</Link></li>
            <li><Link className="hover:text-signal" href="/auth/signup">Create account</Link></li>
          </ul>
        </div>
        <div className="md:col-span-3">
          <p className="eyebrow mb-3">Elsewhere</p>
          <ul className="space-y-2 text-[14px]">
            <li>
              <a className="hover:text-signal" href="https://www.facebook.com/SUSTScienceArena" target="_blank" rel="noopener noreferrer">
                Facebook ↗
              </a>
            </li>
          </ul>
          <Link href="/magazine" className="mt-6 inline-block">
            <MagazineMark size="sm" />
          </Link>
        </div>
      </div>
      <div className="mx-auto flex max-w-[1440px] flex-wrap justify-between gap-3 border-t border-line px-5 py-5 md:px-10">
        <p className="eyebrow">© {new Date().getFullYear()} SUST Science Arena</p>
        <p className="eyebrow">Sylhet 3114, Bangladesh</p>
      </div>
    </footer>
  );
}
