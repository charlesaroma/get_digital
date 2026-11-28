/* The latest press releases, newest first. Hidden when there are none. */
import { ArrowRight, Clock, MapPin } from "lucide-react";
import { Link } from "react-router-dom";

import { Reveal, Stagger, StaggerItem } from "@/components/motion/Reveal";
import Button from "@/components/ui/Button";
import SectionHeading from "@/components/ui/SectionHeading";
import { usePageCopy, usePress } from "@/store/tanstackStore/queries/site";
import { formatDate } from "@/utils/format";

export default function InTheNews() {
  const { news } = usePageCopy("home");
  const { data = [] } = usePress();
  const items = [...data].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)).slice(0, 3);
  if (!items.length) return null;

  return (
    <section aria-labelledby="news-title" className="border-t border-border bg-gd-stone-100 py-16 sm:py-20 lg:py-28 dark:bg-gd-navy-900">
      <div className="container-gd">
        <Reveal>
          <SectionHeading
            id="news-title"
            number="06"
            eyebrow={news.eyebrow}
            title={news.title}
            text={news.text}
            action={
              <Button to="/press" variant="outline" iconRight={ArrowRight}>
                {news.cta}
              </Button>
            }
          />
        </Reveal>
        <Stagger as="ol" className={`mt-10 grid grid-cols-1 gap-5 lg:mt-14 ${items.length > 2 ? "lg:grid-cols-3" : "md:grid-cols-2"}`}>
          {items.map((p, i) => (
            <StaggerItem as="li" key={p.id}>
              <article className="group relative flex h-full flex-col gap-4 rounded-2xl bg-surface p-6 ring-1 ring-inset ring-border transition-[box-shadow,transform] duration-300 ease-brand hover:-translate-y-1 hover:shadow-lift sm:p-7">
                <div className="flex items-center justify-between gap-3">
                  <span className="rounded-md bg-gd-navy-900 px-2 py-1 font-mono text-label uppercase text-gd-yellow-400">{p.kind ?? "Press release"}</span>
                  <span className="font-mono text-label text-subtle">{String(i + 1).padStart(2, "0")}</span>
                </div>
                <h3 className="text-h4">
                  <Link to={`/press/${p.slug}`} className="after:absolute after:inset-0">
                    {p.title}
                  </Link>
                </h3>
                <p className="line-clamp-3 text-muted">{p.summary}</p>
                <p className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-border pt-4 text-small text-muted">
                  <time dateTime={p.publishedAt} className="font-semibold text-foreground">
                    {formatDate(p.publishedAt)}
                  </time>
                  <span className="flex items-center gap-1.5">
                    <MapPin aria-hidden="true" size={14} strokeWidth={1.75} />
                    {p.location}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Clock aria-hidden="true" size={14} strokeWidth={1.75} />
                    {p.readMinutes} min
                  </span>
                </p>
              </article>
            </StaggerItem>
          ))}
        </Stagger>
      </div>
    </section>
  );
}
