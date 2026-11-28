/* Home page: one file per real section in sections/. Each section is a way into a page, never a
   copy of one: the full mission cards, partner list and contact form live on their own pages. */
import usePageMeta from "@/seo/usePageMeta";
import { usePageCopy } from "@/store/tanstackStore/queries/site";
import AiCohort from "./sections/AiCohort";
import FeaturedGuides from "./sections/FeaturedGuides";
import Hero from "./sections/Hero";
import InTheNews from "./sections/InTheNews";
import LiveVoting from "./sections/LiveVoting";
import Partners from "./sections/Partners";
import UpcomingEvents from "./sections/UpcomingEvents";
import WhatWeDo from "./sections/WhatWeDo";

export default function HomePage() {
  const { hero } = usePageCopy("home");
  usePageMeta({ description: hero.text });
  return (
    <>
      <Hero />
      <Partners />
      <WhatWeDo />
      <AiCohort />
      <FeaturedGuides />
      <LiveVoting />
      <UpcomingEvents />
      <InTheNews />
    </>
  );
}
