/* Blogs page: a featured lead guide, then a grid the reader shapes. Category filter, search, and
   a Columns control (Auto, or 1 to 4 a row). The choice is capped by the screen: phones offer 1
   or 2, tablets up to 3, laptops up to 4. It's remembered in this browser. */
import { BookOpen, RotateCcw, Search, X } from "lucide-react";
import { LayoutGroup, motion } from "motion/react";
import { useDeferredValue, useState } from "react";

import { EASE } from "@/components/motion/ease";
import { Reveal } from "@/components/motion/Reveal";
import { GridGuide, GuidesSkeleton, LeadGuide } from "@/components/site/GuideCards";
import PageHeader from "@/components/site/PageHeader";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import usePageMeta from "@/seo/usePageMeta";
import { useBlogCategories, useBlogs, usePageCopy } from "@/store/tanstackStore/queries/site";
import { cn } from "@/utils/cn";
import useMediaQuery from "@/utils/useMediaQuery";

const KEY = "gd-blog-columns";
const readChoice = () => {
  try {
    const v = localStorage.getItem(KEY);
    return v === "auto" || ["1", "2", "3", "4"].includes(v) ? v : "auto";
  } catch {
    return "auto";
  }
};

/** How many columns fit, and the comfortable default, for this screen. */
function useColumnLimits() {
  const md = useMediaQuery("(min-width: 48rem)");
  const lg = useMediaQuery("(min-width: 64rem)");
  if (lg) return { max: 4, auto: 3 };
  if (md) return { max: 3, auto: 2 };
  return { max: 2, auto: 1 };
}

/** A tiny picture of n columns, for the view control. */
function ColumnsIcon({ n }) {
  return (
    <span aria-hidden="true" className="flex h-4 w-5 gap-[2px]">
      {Array.from({ length: n }, (_, i) => (
        <span key={i} className="flex-1 rounded-[2px] bg-current" />
      ))}
    </span>
  );
}

/** Cards per row. Highlights what the page is showing now, so an untouched page still reads correctly. */
function ColumnsControl({ columns, max, onChange }) {
  return (
    <div className="flex items-center gap-3">
      <span id="blog-columns-label" className="hidden text-small text-muted sm:inline">
        Cards per row
      </span>
      <div role="radiogroup" aria-labelledby="blog-columns-label" aria-label="Cards per row" className="inline-flex items-center gap-0.5 rounded-full bg-surface-muted p-1">
        {Array.from({ length: max }, (_, i) => i + 1).map((n) => {
          const on = n === columns;
          return (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={on}
              aria-label={`${n} ${n === 1 ? "card" : "cards"} a row`}
              title={`${n} a row`}
              onClick={() => onChange(String(n))}
              className={cn("relative grid size-10 place-items-center rounded-full transition-colors", on ? "text-gd-navy-900" : "text-muted hover:text-foreground")}
            >
              {on && <motion.span layoutId="blog-columns-pill" className="absolute inset-0 rounded-full bg-primary shadow-card" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
              <span className="relative">
                <ColumnsIcon n={n} />
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function BlogsPage() {
  const copy = usePageCopy("blogs");
  usePageMeta({ title: copy.title, description: copy.text });
  const [category, setCategory] = useState("all");
  const [query, setQuery] = useState("");
  const q = useDeferredValue(query.trim().toLowerCase());
  const [choice, setChoice] = useState(readChoice);
  const { max, auto } = useColumnLimits();
  const columns = choice === "auto" ? auto : Math.min(Number(choice), max);
  const { data, isPending, isError, refetch } = useBlogs();
  const { data: categories = [] } = useBlogCategories();
  const nameOf = (id) => categories.find((c) => c.id === id)?.name;

  const choose = (o) => {
    setChoice(o);
    try {
      localStorage.setItem(KEY, o);
    } catch {
      /* this visit only */
    }
  };

  const published = (data ?? []).filter((p) => p.status === "published").sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  const inCategory = category === "all" ? published : published.filter((p) => p.categoryId === category);
  const posts = q ? inCategory.filter((p) => [p.title, p.excerpt, ...(p.tags ?? [])].join(" ").toLowerCase().includes(q)) : inCategory;
  // The newest guide leads when nothing is filtered; the rest fill the grid.
  const lead = category === "all" && !q && posts.length > 3 ? posts[0] : null;
  const grid = lead ? posts.slice(1) : posts;
  const countFor = (id) => (id === "all" ? published.length : published.filter((p) => p.categoryId === id).length);
  // Categories with no guides yet stay hidden, so every filter leads somewhere.
  const filters = [{ id: "all", name: "All guides" }, ...[...categories].sort((a, b) => a.position - b.position).filter((c) => countFor(c.id) > 0)];
  const reset = () => {
    setCategory("all");
    setQuery("");
  };

  return (
    <>
      <PageHeader eyebrow="Guides" title={copy.title} text={copy.text} />
      <section aria-label="Guides" className="pb-10 sm:pb-14 lg:pb-16">
        {/* Find a guide: categories and search. Sticks under the header while the grid scrolls. */}
        <div className="sticky top-16 z-20 border-y border-border bg-background/90 backdrop-blur-md lg:top-[4.5rem]">
          <div className="container-gd flex flex-col gap-3 py-3 lg:flex-row lg:items-center lg:justify-between lg:gap-8">
            <div className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0">
              <ul className="flex w-max gap-1" aria-label="Filter guides by category">
                {filters.map((f) => {
                  const active = f.id === category;
                  return (
                    <li key={f.id}>
                      <button
                        type="button"
                        aria-pressed={active}
                        onClick={() => setCategory(f.id)}
                        className={cn(
                          "relative inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-body font-semibold whitespace-nowrap transition-colors duration-200",
                          active ? "text-white dark:text-gd-navy-900" : "text-foreground/70 hover:bg-surface-muted hover:text-foreground",
                        )}
                      >
                        {active && <motion.span layoutId="blog-filter-pill" className="absolute inset-0 rounded-full bg-secondary" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
                        <span className="relative">{f.name}</span>
                        <span className={cn("relative text-small font-medium tabular-nums", active ? "text-gd-yellow-400 dark:text-gd-navy-700" : "text-muted")}>{countFor(f.id)}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
            <label className="flex h-11 min-w-0 items-center gap-2.5 rounded-full bg-surface px-4 ring-1 ring-inset ring-border-strong transition-shadow focus-within:ring-2 focus-within:ring-gd-yellow-500 lg:w-80 lg:flex-none">
              <Search aria-hidden="true" size={17} className="shrink-0 text-muted" />
              <span className="sr-only">Search guides</span>
              <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search guides" className="w-full min-w-0 bg-transparent text-body text-foreground placeholder:text-subtle focus:outline-none [&::-webkit-search-cancel-button]:hidden" />
              {query && (
                <button type="button" onClick={() => setQuery("")} aria-label="Clear search" className="-mr-2 grid size-8 shrink-0 place-items-center rounded-full text-muted hover:bg-surface-muted hover:text-foreground">
                  <X aria-hidden="true" size={15} />
                </button>
              )}
            </label>
          </div>
        </div>

        <div className="container-gd">
          <div className="mt-6 flex items-center justify-between gap-4">
            <p aria-live="polite" className="text-body text-muted">
              {isPending ? "Loading guides" : `${posts.length} ${posts.length === 1 ? "guide" : "guides"}${q ? ` matching “${query.trim()}”` : ""}`}
            </p>
            <ColumnsControl columns={columns} max={max} onChange={choose} />
          </div>

          <div className="mt-4">
            {isPending ? (
              <GuidesSkeleton />
            ) : isError ? (
              <EmptyState
                tone="error"
                icon={BookOpen}
                title="We could not load the guides"
                text="Check your internet connection and try again."
                action={
                  <Button variant="outline" icon={RotateCcw} onClick={() => refetch()}>
                    Try again
                  </Button>
                }
              />
            ) : !posts.length ? (
              <EmptyState
                icon={BookOpen}
                title={q ? "No guides match that search" : copy.empty}
                text="Try another word or category, or see all guides."
                action={
                  <Button variant="outline" onClick={reset}>
                    Show all guides
                  </Button>
                }
              />
            ) : (
              <>
                {lead && (
                  <Reveal className="mb-6">
                    <LeadGuide post={lead} category={nameOf(lead.categoryId)} wide />
                  </Reveal>
                )}
                <LayoutGroup>
                  <motion.ul layout className="grid gap-5 lg:gap-6" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
                    {grid.map((post, i) => (
                      <motion.li
                        key={post.id}
                        layout
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.4, ease: EASE, delay: Math.min(i, 8) * 0.04, layout: { duration: 0.45, ease: EASE } }}
                      >
                        <GridGuide post={post} category={nameOf(post.categoryId)} columns={columns} />
                      </motion.li>
                    ))}
                  </motion.ul>
                </LayoutGroup>
              </>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
