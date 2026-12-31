import { useEffect, useRef, useState } from "react";
import { fetchApiAuditEntries } from "../lib/api";
import { useDashboard } from "./DashboardContext";

type Page = Awaited<ReturnType<typeof fetchApiAuditEntries>>;

export function useLedgerPage(enabled: boolean) {
  const { org, token, live, setLive, summary } = useDashboard();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [cursors, setCursors] = useState<number[]>([]);
  const [page, setPage] = useState<Page>();
  const [categories, setCategories] = useState<string[]>(
    () => summary?.categories ?? [],
  );
  const [attempt, retry] = useState(0);
  const cursor = cursors.at(-1);
  const loadedSummary = useRef(Boolean(summary));

  useEffect(() => {
    if (!enabled || !org) return;
    const id = org.id;
    let cancelled = false;
    let timer: number;
    async function load() {
      try {
        const result = await fetchApiAuditEntries(id, await token(), {
          q: query.trim(),
          category,
          cursor,
          summary:
            !loadedSummary.current &&
            !category &&
            !query &&
            cursor === undefined,
        });
        if (cancelled) return;
        if (!result.success) throw new Error("Unavailable");
        setPage(result);
        if (result.summary) loadedSummary.current = true;
        setCategories((old) => {
          const types = new Set(result.summary?.categories ?? old);
          for (const event of result.data)
            types.add(event.action.split(".")[0]);
          return !result.summary && types.size === old.length
            ? old
            : [...types].sort();
        });
        if (live) timer = window.setTimeout(poll, 5000);
      } catch {
        if (!cancelled) {
          setPage({ success: false, data: [], hasMore: false });
          setLive(false);
        }
      }
    }
    function poll() {
      if (document.hidden) timer = window.setTimeout(poll, 5000);
      else void load();
    }
    timer = window.setTimeout(load, query ? 250 : 0);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [enabled, org, token, live, setLive, query, category, cursor, attempt]);

  function navigate(next: number[]) {
    setPage(undefined);
    setCursors(next);
  }
  function filter(text: string, type: string) {
    setQuery(text);
    setCategory(type);
    navigate([]);
  }
  return {
    page,
    query,
    category,
    categories,
    filter,
    live,
    refresh: () => retry((n) => n + 1),
    toggle: () => {
      if (cursor !== undefined) navigate([]);
      setLive(!live);
    },
    hasNewer: cursors.length > 0,
    newer: () => navigate(cursors.slice(0, -1)),
    older: () => {
      const last = page?.data.at(-1);
      if (!last || !page?.hasMore) return;
      setLive(false);
      navigate([...cursors, last.sequence]);
    },
  };
}
