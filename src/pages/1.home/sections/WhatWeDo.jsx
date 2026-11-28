/* What we do: the four ways GetDigital helps, each with a live figure from the site and a way in.
   Replaces the mission cards on the home page; those live on /about. */
import { ArrowRight, ArrowUpRight, BookOpen, CalendarDays, GraduationCap, Vote } from "lucide-react";
import { Link } from "react-router-dom";

import { Reveal, Stagger, StaggerItem } from "@/components/motion/Reveal";
import Button from "@/components/ui/Button";
import SectionHeading from "@/components/ui/SectionHeading";
import { useBlogs, useEvents, useNominees, usePageCopy, usePolls } from "@/store/tanstackStore/queries/site";
import { cn } from "@/utils/cn";
import { formatCount, pollPhase } from "@/utils/format";
import useNow from "@/utils/useNow";

export default function WhatWeDo() {
  const { about, freeAi } = usePageCopy("home");
  const { data: blogs = [] } = useBlogs();
  const { data: events = [] } = useEvents();
  const { data: polls = [] } = usePolls();
  const { data: nominees = [] } = useNominees();
  const now = useNow();
  const guides = blogs.filter((b) => b.status === "published").length;
  const upcoming = events.filter((e) => e.status === "published" && Date.parse(e.endsAt) > now).length;
  const live = polls.find((p) => pollPhase(p) === "open");
  const votes = live ? nominees.filter((n) => n.pollId === live.id).reduce((s, n) => s + n.votes, 0) : 0;
  const start = new Date(`${freeAi.startsOn}T09:00:00`);
  const startLabel = start.toLocaleDateString("en-GB", { day: "numeric", month: "short" });

  const tiles = [
    { Icon: BookOpen, value: guides || "–", unit: "guides", title: "Plain English guides", text: "Phones, apps, AI and online safety, written for beginners.", to: "/blogs", cta: "Read the guides" },
    { Icon: GraduationCap, value: startLabel, unit: "next cohort", title: "Free AI course", text: "Four weeks of practical AI, online and on any phone.", to: "/#free-ai-course", cta: "Join free", dark: true },
    { Icon: Vote, value: live ? formatCount(votes) : "Soon", unit: live ? "votes cast" : "next awards", title: "GetDigital Awards", text: "Celebrating the people making tech work for Ugandans.", to: "/vote", cta: live ? "Vote now" : "See campaigns" },
    { Icon: CalendarDays, value: upcoming || "–", unit: upcoming === 1 ? "upcoming event" : "upcoming events", title: "Events and clinics", text: "Hands-on mornings for learners and small businesses.", to: "/tickets", cta: "Get tickets" },
  ];

  return (
    <section aria-labelledby="what-title" className="pt-16 pb-20 sm:pt-20 lg:pt-28 lg:pb-28">
      <div className="container-gd">
        <Reveal>
          <SectionHeading
            id="what-title"
            number="01"
            eyebrow={about.eyebrow}
            title="What we do"
            text={about.text}
            action={
              <Button to="/about" variant="outline" iconRight={ArrowRight}>
                More about us
              </Button>
            }
          />
        </Reveal>
        <Stagger as="ul" className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:mt-14 lg:grid-cols-4">
          {tiles.map(({ Icon, value, unit, title, text, to, cta, dark }, i) => (
            <StaggerItem as="li" key={title}>
              <Link
                to={to}
                className={cn(
                  "group relative flex h-full flex-col overflow-hidden rounded-2xl p-6 ring-1 ring-inset transition-[transform,box-shadow] duration-300 ease-brand hover:-translate-y-1 hover:shadow-lift",
                  dark ? "bg-gd-navy-950 text-white ring-gd-navy-800" : "bg-surface ring-border hover:ring-gd-yellow-500/60",
                )}
              >
                {dark && <span aria-hidden="true" className="gd-grid-bg pointer-events-none absolute inset-0 opacity-70" />}
                <span className="relative flex items-center justify-between">
                  <span className={cn("gd-hex grid h-10 w-11 place-items-center", dark ? "bg-primary text-gd-navy-900" : "bg-gd-navy-900 text-gd-yellow-400")}>
                    <Icon aria-hidden="true" size={18} strokeWidth={1.75} />
                  </span>
                  <span className={cn("font-mono text-label", dark ? "text-gd-navy-400" : "text-subtle")}>{String(i + 1).padStart(2, "0")}</span>
                </span>
                <span className="relative mt-8 block">
                  <span className={cn("block font-mono text-h2 font-bold leading-none tabular-nums", dark ? "text-gd-yellow-400" : "text-foreground")}>{value}</span>
                  <span className={cn("mt-1 block font-mono text-label uppercase", dark ? "text-gd-navy-300" : "text-muted")}>{unit}</span>
                </span>
                <span className={cn("relative mt-6 block border-t pt-5", dark ? "border-white/10" : "border-border")}>
                  <span className="block font-sans text-body font-bold">{title}</span>
                  <span className={cn("mt-1 block text-small", dark ? "text-gd-navy-200" : "text-muted")}>{text}</span>
                </span>
                <span className={cn("relative mt-auto flex items-center gap-1.5 pt-6 text-small font-semibold", dark ? "text-gd-yellow-400" : "text-foreground")}>
                  {cta}
                  <ArrowUpRight aria-hidden="true" size={16} className="transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </span>
              </Link>
            </StaggerItem>
          ))}
        </Stagger>
      </div>
    </section>
  );
}
