import { MagazineHeader } from "@/components/magazine/mag-header";
import { SiteFooter } from "@/components/site/footer";

export default function MagazineLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <MagazineHeader />
      {children}
      <SiteFooter />
    </>
  );
}
