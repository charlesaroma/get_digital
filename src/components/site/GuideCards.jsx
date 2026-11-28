/* Magazine style guide cards: a large lead story and compact follow ups. Whole card is clickable. */
import { Clock } from "lucide-react";
import { Link } from "react-router-dom";

import Badge from "@/components/ui/Badge";
import Skeleton from "@/components/ui/Skeleton";
import { cn } from "@/utils/cn";
import { coverOf, formatDate, readMinutesOf } from "@/utils/format";
import PhotoFrame from "./PhotoFrame";

function Meta({ post, className }) {
  return (
    <p className={cn("flex flex-wrap items-center gap-x-3 gap-y-1 text-small text-muted", className)}>
      <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>
      {post.readMinutes || post.body?.length ? (
        <span className="flex items-center gap-1.5">
          <Clock aria-hidden="true" size={14} strokeWidth={1.75} />
          {post.readMinutes ?? readMinutesOf(post.body)} min read
        </span>
      ) : null}
    </p>
  );
}

/** The lead story. `wide`: photo beside the text from 1024px (the blogs page). */
export function LeadGuide({ post, category, wide = false }) {
  return (
    <article className={cn("group relative flex h-full flex-col overflow-hidden rounded-[1.75rem] bg-surface-muted", wide && "lg:flex-row")}>
      <div className={cn("overflow-hidden", wide && "lg:w-[58%] lg:shrink-0")}>
        <PhotoFrame
          src={coverOf(post)}
          alt=""
          caption={`Cover photo for: ${post.title}`}
          ratio="16 / 10"
          className={cn("rounded-none ring-0 transition-transform duration-500 ease-brand group-hover:scale-[1.02]", wide && "lg:h-full lg:[aspect-ratio:auto]!")}
        />
      </div>
      <div className={cn("flex flex-1 flex-col p-6 sm:p-8", wide && "lg:p-10")}>
        {wide && <p className="mb-3 font-mono text-label uppercase text-subtle">Latest guide</p>}
        {category && <Badge tone="primary" className="self-start">{category}</Badge>}
        <h3 className={cn("mt-4", wide ? "text-h2" : "text-h3")}>
          <Link to={`/blogs/${post.slug}`} className="after:absolute after:inset-0 after:content-['']">
            {post.title}
          </Link>
        </h3>
        <p className="mt-3 max-w-[60ch] text-muted">{post.excerpt}</p>
        <Meta post={post} className="mt-auto pt-6" />
      </div>
    </article>
  );
}

export function CompactGuide({ post, category }) {
  return (
    <article className="group relative flex gap-4 rounded-2xl p-3 transition-colors duration-200 hover:bg-surface sm:gap-5 sm:p-4">
      <PhotoFrame src={coverOf(post)} alt="" ratio="1 / 1" className="w-24 shrink-0 rounded-xl sm:w-28 [&_figcaption]:hidden [&_span.font-mono]:hidden" />
      <div className="min-w-0 py-1">
        {category && <p className="eyebrow text-link">{category}</p>}
        <h3 className="mt-1.5 font-sans text-[1.0625rem] font-bold leading-snug text-foreground">
          <Link to={`/blogs/${post.slug}`} className="after:absolute after:inset-0 after:rounded-2xl after:content-['']">
            {post.title}
          </Link>
        </h3>
        <Meta post={post} className="mt-2" />
      </div>
    </article>
  );
}

/**
 * A guide in the blogs grid. `columns` is how many share the row: one is a wide row with the photo
 * beside the text, four is a denser card.
 */
export function GridGuide({ post, category, columns = 3 }) {
  const row = columns === 1;
  const dense = columns >= 4;
  return (
    <article
      className={cn(
        "group relative flex h-full overflow-hidden rounded-2xl bg-surface ring-1 ring-inset ring-border transition-[transform,box-shadow] duration-300 ease-brand hover:-translate-y-1 hover:shadow-lift hover:ring-gd-yellow-500/60",
        row ? "flex-col sm:flex-row" : "flex-col",
      )}
    >
      <div className={cn("relative overflow-hidden", row && "sm:w-2/5 sm:shrink-0")}>
        <PhotoFrame
          src={coverOf(post)}
          alt=""
          caption={`Cover photo for: ${post.title}`}
          ratio={row ? "16 / 10" : dense ? "4 / 3" : "16 / 10"}
          className={cn("rounded-none ring-0 transition-transform duration-500 ease-brand group-hover:scale-[1.03]", row && "sm:h-full sm:[aspect-ratio:auto]!")}
        />
        <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-0.5 origin-left scale-x-0 bg-primary transition-transform duration-500 ease-brand group-hover:scale-x-100" />
      </div>
      <div className={cn("flex flex-1 flex-col", dense ? "p-4" : row ? "p-6 sm:p-8" : "p-5 sm:p-6")}>
        {category && (
          <p className="flex items-center gap-2 font-mono text-label uppercase text-gd-yellow-800 dark:text-gd-yellow-400">
            <span aria-hidden="true" className="gd-hex size-2.5 bg-primary" />
            {category}
          </p>
        )}
        <h3 className={cn("mt-3 font-sans font-bold leading-snug text-foreground", dense ? "text-body" : row ? "text-h3" : "text-h4")}>
          <Link to={`/blogs/${post.slug}`} className="after:absolute after:inset-0 after:content-['']">
            {post.title}
          </Link>
        </h3>
        {!dense && <p className={cn("mt-2 text-muted", row ? "line-clamp-4 max-w-[60ch]" : "line-clamp-3")}>{post.excerpt}</p>}
        {row && post.tags?.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-1.5">
            {post.tags.map((t) => (
              <li key={t} className="rounded-md bg-surface-muted px-2 py-0.5 text-label text-muted ring-1 ring-inset ring-border">
                {t}
              </li>
            ))}
          </ul>
        )}
        <Meta post={post} className={dense ? "mt-auto pt-3" : "mt-auto pt-5"} />
      </div>
    </article>
  );
}

export function GuidesSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12" aria-busy="true" aria-label="Loading guides">
      <div className="overflow-hidden rounded-[1.75rem] border border-border bg-surface lg:col-span-7">
        <Skeleton className="aspect-[16/10] w-full rounded-none" />
        <div className="flex flex-col gap-3 p-8">
          <Skeleton className="h-6 w-32 rounded-full" />
          <Skeleton className="h-8 w-4/5" />
          <Skeleton className="h-4 w-full" />
        </div>
      </div>
      <div className="flex flex-col gap-3 lg:col-span-5">
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex gap-4 p-4">
            <Skeleton className="size-24 shrink-0 rounded-xl sm:size-28" />
            <div className="flex flex-1 flex-col gap-2 py-1">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-5 w-full" />
              <Skeleton className="h-4 w-28" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
