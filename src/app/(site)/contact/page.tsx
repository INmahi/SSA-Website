import type { Metadata } from "next";
import { PageHead } from "@/components/site/page-head";
import { ContactForm } from "@/components/site/contact-form";

export const metadata: Metadata = { title: "Contact", description: "Get in touch with SUST Science Arena." };

export default function ContactPage() {
  return (
    <main className="pb-24">
      <PageHead n="03" kicker="Contact" title="Say hello." intro="Invite us to your school, propose a talk, partner on a festival, or ask about the magazine." />
      <div className="mx-auto mt-16 grid max-w-[1440px] gap-12 px-5 md:grid-cols-12 md:px-10">
        <aside className="space-y-8 md:col-span-3">
          <div className="border-t border-ink pt-3">
            <p className="eyebrow">Address</p>
            <p className="mt-2 text-[15px] leading-relaxed">
              SUST Science Arena
              <br />
              Shahjalal University of Science and Technology
              <br />
              Sylhet 3114, Bangladesh
            </p>
          </div>
          <div className="border-t border-ink pt-3">
            <p className="eyebrow">Facebook</p>
            <a className="mt-2 block text-[15px] underline underline-offset-4 hover:text-signal" href="https://www.facebook.com/SUSTScienceArena" target="_blank" rel="noopener noreferrer">
              /SUSTScienceArena ↗
            </a>
          </div>
        </aside>
        <div className="md:col-span-7 md:col-start-5">
          <ContactForm />
        </div>
      </div>
    </main>
  );
}
