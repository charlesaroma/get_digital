/* Page transition for the public site. On every new page a yellow scan line sweeps across the top
   while the old page fades and softly blurs out, then the new one rises in. The outgoing page keeps
   its own content while it leaves (useOutlet freezes it). Only the path counts: a ?query or #hash
   change on the same page doesn't animate. The page is scrolled to the top between the two, so the
   old one never jumps. Reduced motion: a plain fade, no scan line. */
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Suspense, useRef, useState } from "react";
import { useLocation, useOutlet } from "react-router-dom";

import { isBootActive } from "@/utils/bootLoader";
import { EASE } from "./ease";
import LogoLoader from "./LogoLoader";

/** While a page's code loads: the boot loader on first visit, a scanning bar after that. */
function RouteLoading() {
  const [boot] = useState(isBootActive);
  if (boot) return <LogoLoader />;
  return (
    <div role="status" className="min-h-[60vh]">
      <span className="gd-scanbar fixed inset-x-0 top-0 z-60 h-0.5" aria-hidden="true" />
      <span className="sr-only">Loading page</span>
    </div>
  );
}

function ScanLine() {
  return (
    <span aria-hidden="true" className="gd-scanline pointer-events-none fixed inset-x-0 top-0 z-60 h-0.5">
      <span className="gd-scanline__beam" />
    </span>
  );
}

export default function PageTransition() {
  const { pathname, hash } = useLocation();
  const outlet = useOutlet();
  const reduce = useReducedMotion();
  const page = useRef(null);

  return (
    <>
      {!reduce && <ScanLine key={pathname} />}
      <AnimatePresence
        mode="wait"
        initial={false}
        onExitComplete={() => {
          if (!hash) window.scrollTo(0, 0);
        }}
      >
        <motion.div
          ref={page}
          key={pathname}
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: 14, filter: "blur(6px)" }}
          animate={reduce ? { opacity: 1 } : { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.38, ease: EASE } }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, y: -6, filter: "blur(4px)", transition: { duration: 0.2, ease: [0.4, 0, 1, 1] } }}
          // Drop the filter once settled, so it never creates a containing block for sticky or fixed children.
          onAnimationComplete={(def) => {
            if (def?.opacity === 1) page.current?.style.removeProperty("filter");
          }}
        >
          <Suspense fallback={<RouteLoading />}>{outlet}</Suspense>
        </motion.div>
      </AnimatePresence>
    </>
  );
}
