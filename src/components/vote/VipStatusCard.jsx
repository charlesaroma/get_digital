/* A signed-in VIP voter's pass on the campaign page: package, whose daily votes, progress, ticket. */
import { Crown, Ticket } from "lucide-react";

import { formatCount, formatShortDay, formatTime } from "@/utils/format";

export default function VipStatusCard({ pass }) {
  return (
    <div className="gd-grid-bg relative overflow-hidden rounded-2xl bg-gd-navy-950 p-4 text-white ring-1 ring-gd-yellow-500/40">
      <div className="relative flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="flex items-center gap-2 font-bold">
            <Crown aria-hidden="true" size={18} strokeWidth={1.75} className="text-gd-yellow-400" />
            You're a VIP voter · {pass.packageName}
          </p>
          <p className="mt-1 text-small text-gd-navy-300">
            {pass.running ? (
              <>
                {pass.dailyVotes} votes a day go to <strong className="text-white">{pass.nomineeName ?? "your nominee"}</strong> · {formatCount(pass.votesGiven)} so far
                {pass.nextCreditAt && ` · next ${formatShortDay(pass.nextCreditAt)} ${formatTime(pass.nextCreditAt)}`}
              </>
            ) : (
              <>Voting has closed. {formatCount(pass.votesGiven)} votes given.</>
            )}
          </p>
        </div>
        {pass.ticketCode && (
          <p className="flex shrink-0 items-center gap-2 rounded-xl bg-white/5 px-3 py-2 ring-1 ring-white/10">
            <Ticket aria-hidden="true" size={15} strokeWidth={1.75} className="text-gd-yellow-400" />
            <span className="font-mono text-small font-bold tracking-wider text-gd-yellow-400">{pass.ticketCode}</span>
          </p>
        )}
      </div>
    </div>
  );
}
