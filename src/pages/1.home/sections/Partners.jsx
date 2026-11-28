/* Partners on the home page: one quiet strip of logos (in colour on hover), straight under the
   hero. The full list with descriptions lives on /partners. */
import { ArrowRight } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";

import { usePageCopy, usePartners } from "@/store/tanstackStore/queries/site";

function Logo({ partner }) {
  const [failed, setFailed] = useState(false);
  if (!partner.logo || failed) return <span className="font-display text-small font-semibold text-muted">{partner.name}</span>;
  return <img src={partner.logo} alt={partner.name} loading="lazy" onError={() => setFailed(true)} className="h-10 w-auto max-w-[8.5rem] object-contain opacity-60 grayscale transition duration-300 group-hover:opacity-100 group-hover:grayscale-0 dark:invert-[0.1]" />;
}

export default function Partners() {
  const { partners: copy } = usePageCopy("home");
  const { data = [] } = usePartners();
  const list = data.filter((p) => p.active).sort((a, b) => a.position - b.position);
  if (!list.length) return null;

  return (
    <section aria-labelledby="partners-title" className="border-y border-border bg-surface">
      <div className="container-gd flex flex-col gap-6 py-8 lg:flex-row lg:items-center lg:gap-10">
        <div className="flex shrink-0 items-center justify-between gap-4 lg:block lg:w-48">
          <h2 id="partners-title" className="font-mono text-label uppercase text-muted">
            {copy.eyebrow} · {list.length}
          </h2>
          <Link to="/partners" className="inline-flex min-h-11 items-center gap-1 text-small font-semibold text-foreground hover:text-link lg:mt-1">
            All partners <ArrowRight aria-hidden="true" size={15} />
          </Link>
        </div>
        <ul className="flex flex-1 flex-wrap items-center justify-center gap-x-10 gap-y-6 lg:justify-between">
          {list.map((p) => (
            <li key={p.id}>
              <a href={p.url} target="_blank" rel="noopener noreferrer" className="group flex min-h-11 items-center" title={p.name}>
                <Logo partner={p} />
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
