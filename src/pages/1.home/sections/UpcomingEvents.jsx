/* The next events with seats on sale, soonest first. */
import { ArrowRight, CalendarDays } from "lucide-react";

import { Stagger, StaggerItem, Reveal } from "@/components/motion/Reveal";
import EventCard from "@/components/tickets/EventCard";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import SectionHeading from "@/components/ui/SectionHeading";
import Skeleton from "@/components/ui/Skeleton";
import { useEvents, usePageCopy, useTicketTypes } from "@/store/tanstackStore/queries/site";
import useNow from "@/utils/useNow";

export default function UpcomingEvents() {
  const { events: copy } = usePageCopy("home");
  const { data: events = [], isPending } = useEvents();
  const { data: types = [] } = useTicketTypes();
  const now = useNow();
  const upcoming = events
    .filter((e) => e.status === "published" && Date.parse(e.endsAt) > now)
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
    .slice(0, 3);

  return (
    <section aria-labelledby="events-title" className="py-16 sm:py-20 lg:py-28">
      <div className="container-gd">
        <Reveal>
          <SectionHeading
            id="events-title"
            number="05"
            eyebrow={copy.eyebrow}
            title={copy.title}
            text={copy.text}
            action={
              <Button to="/tickets" variant="outline" iconRight={ArrowRight}>
                {copy.cta}
              </Button>
            }
          />
        </Reveal>
        <div className="mt-10 lg:mt-14">
          {isPending ? (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3" aria-busy="true">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="aspect-[4/5] rounded-2xl" />
              ))}
            </div>
          ) : upcoming.length ? (
            <Stagger as="ul" className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
              {upcoming.map((e) => (
                <StaggerItem as="li" key={e.id}>
                  <EventCard event={e} types={types.filter((t) => t.eventId === e.id)} />
                </StaggerItem>
              ))}
            </Stagger>
          ) : (
            <EmptyState icon={CalendarDays} title="No events on sale right now" text={copy.empty} />
          )}
        </div>
      </div>
    </section>
  );
}
