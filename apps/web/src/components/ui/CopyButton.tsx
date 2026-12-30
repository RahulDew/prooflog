import { useEffect, useRef, useState } from "react";
import { Check, Copy, AlertCircle } from "lucide-react";

interface CopyButtonProps {
  text: string;
  label?: string;
  description?: string;
}

export function CopyButton({
  text,
  label = "Copy",
  description = label,
}: CopyButtonProps) {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");
  const reset = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(reset.current), []);

  async function copy() {
    window.clearTimeout(reset.current);
    try {
      await navigator.clipboard.writeText(text);
      setStatus("copied");
    } catch {
      setStatus("failed");
    }
    reset.current = window.setTimeout(() => setStatus("idle"), 2000);
  }

  const Icon =
    status === "copied" ? Check : status === "failed" ? AlertCircle : Copy;
  const feedback = status === "copied" ? "Copied" : "Failed";
  return (
    <button
      type="button"
      onClick={copy}
      title={
        status === "failed"
          ? "Copy failed. Check clipboard permissions."
          : description
      }
      aria-label={description}
      className="inline-grid h-8 shrink-0 place-items-center whitespace-nowrap rounded-lg border border-border bg-card px-2.5 font-sans text-xs font-medium tracking-normal text-zinc-700 hover:border-blue-500 hover:text-blue-700 focus-visible:outline-blue-500 dark:text-zinc-200 dark:hover:text-blue-300"
    >
      <span
        aria-hidden="true"
        className="invisible col-start-1 row-start-1 pl-5"
      >
        {label.length > 6 ? label : "Copied"}
      </span>
      <span
        className="col-start-1 row-start-1 inline-flex items-center gap-1"
        role="status"
      >
        <Icon
          size={14}
          aria-hidden="true"
          className={
            status === "copied"
              ? "text-emerald-600 dark:text-emerald-400"
              : status === "failed"
                ? "text-red-500"
                : ""
          }
        />
        {status === "idle" ? label : feedback}
      </span>
    </button>
  );
}
