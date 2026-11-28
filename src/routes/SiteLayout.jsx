/* Site Shell: skip link, header, page (with the page transition), footer. */
import ScrollManager from "@/components/layout/ScrollManager";
import SiteFooter from "@/components/layout/SiteFooter";
import SiteHeader from "@/components/layout/SiteHeader";
import PageTransition from "@/components/motion/PageTransition";
import { useNavigation } from "@/store/tanstackStore/queries/site";

export default function SiteLayout() {
  const { main, cta } = useNavigation();
  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-secondary focus:px-5 focus:py-3 focus:font-semibold focus:text-secondary-foreground"
      >
        Skip to main content
      </a>
      <ScrollManager />
      {/* Links marked inHeader: false (Partners, already on the home page) stay in the footer only. */}
      <SiteHeader items={main.filter((item) => item.inHeader !== false)} cta={cta} />
      <main id="main" tabIndex={-1} className="outline-none">
        <PageTransition />
      </main>
      <SiteFooter items={main} cta={cta} />
    </>
  );
}
