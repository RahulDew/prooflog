import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, CheckCircle } from "lucide-react";
import { LIVE_FEED_CONTENT } from "../../constants/home.constants";
import type { LiveLog } from "../../constants/home.constants";

export interface LiveIngestionStreamProps {
  logs: LiveLog[];
}

export function LiveIngestionStream({ logs }: LiveIngestionStreamProps) {
  return (
    <section className="py-20 gsap-reveal">
      <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="section-tag-blue">{LIVE_FEED_CONTENT.tag}</span>
            <span className="px-2 py-0.5 rounded-[4px] border border-amber-500/30 bg-amber-500/10 text-amber-500 text-[10px] font-mono font-bold uppercase tracking-wider">
              {LIVE_FEED_CONTENT.badge}
            </span>
          </div>
          <h2 className="text-3xl font-extrabold">{LIVE_FEED_CONTENT.title}</h2>
          <p className="text-sm mt-1 max-w-xl text-muted-adaptive">
            {LIVE_FEED_CONTENT.description}
          </p>
        </div>

        <Link
          to={LIVE_FEED_CONTENT.verifyLinkHref}
          className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-orange-500 hover:underline shrink-0"
        >
          <span>{LIVE_FEED_CONTENT.verifyLinkText}</span>
          <ArrowRight size={13} strokeWidth={2} />
        </Link>
      </div>

      <div className="card-surface p-0 overflow-hidden min-h-[280px]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-mono table-fixed">
            <thead>
              <tr className="border-b border-zinc-200 bg-zinc-50 text-zinc-600 dark:border-zinc-800 dark:bg-black/40 dark:text-zinc-400">
                <th className="py-3.5 px-4 font-semibold w-24">
                  {LIVE_FEED_CONTENT.headers[0]}
                </th>
                <th className="py-3.5 px-4 font-semibold w-48">
                  {LIVE_FEED_CONTENT.headers[1]}
                </th>
                <th className="py-3.5 px-4 font-semibold w-36">
                  {LIVE_FEED_CONTENT.headers[2]}
                </th>
                <th className="py-3.5 px-4 font-semibold w-48">
                  {LIVE_FEED_CONTENT.headers[3]}
                </th>
                <th className="py-3.5 px-4 font-semibold w-28">
                  {LIVE_FEED_CONTENT.headers[4]}
                </th>
              </tr>
            </thead>
            <tbody>
              <AnimatePresence initial={false} mode="popLayout">
                {logs.map((log) => (
                  <motion.tr
                    key={log.sequence}
                    layout
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.3 }}
                    className="border-b border-zinc-100 hover:bg-zinc-50 dark:border-zinc-800/60 dark:hover:bg-white/[0.02] h-12 transition-colors"
                  >
                    <td className="py-3.5 px-4 font-bold text-orange-500">
                      #{log.sequence}
                    </td>
                    <td className="py-3.5 px-4 font-medium truncate">
                      {log.action}
                    </td>
                    <td className="py-3.5 px-4 truncate text-muted-adaptive">
                      {log.idempotencyKey}
                    </td>
                    <td className="py-3.5 px-4 truncate text-muted-adaptive">
                      {log.hash}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="badge-emerald">
                        <CheckCircle size={16} strokeWidth={2} />
                        {log.status}
                      </span>
                    </td>
                  </motion.tr>
                ))}
              </AnimatePresence>
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
