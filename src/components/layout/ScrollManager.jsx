/* Scrolls to the #section in the address (for example /#free-ai-course). Scrolling to the top on a
   page change happens in PageTransition, between the old page leaving and the new one arriving. */
import { useEffect } from "react";
import { useLocation } from "react-router-dom";

export default function ScrollManager() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (!hash) return undefined;
    const id = decodeURIComponent(hash.slice(1));
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let tries = 0;
    let timer;
    const go = () => {
      const el = document.getElementById(id);
      if (el) el.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "start" });
      else if (tries++ < 30) timer = setTimeout(go, 100);
    };
    go();
    return () => clearTimeout(timer);
  }, [pathname, hash]);

  return null;
}
