import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { Play, Pause, Maximize2, ArrowUpRight, Code2, BookOpen } from "lucide-react";

gsap.registerPlugin(useGSAP);

export function FormaShowcaseSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  useGSAP(
    () => {
      const prefersReducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;
      if (prefersReducedMotion) return;

      gsap.from(".forma-stagger", {
        opacity: 0,
        y: 16,
        duration: 0.35,
        stagger: 0.08,
        ease: "power2.out",
      });

      gsap.from(".forma-video-frame", {
        opacity: 0,
        y: 16,
        scale: 0.98,
        duration: 0.4,
        ease: "power2.out",
      });
    },
    { scope: sectionRef }
  );

  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  };

  const handleFullscreen = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.requestFullscreen) {
      video.requestFullscreen().catch(() => {});
    }
  };

  const mp4Url =
    (import.meta.env.VITE_WALKTHROUGH_MP4_URL as string | undefined) ||
    "https://cdn.sanity.io/files/zq7o4gbn/production/fc20ebb73e52cb10acf413ecd259b3423a81d98a.mp4";
  const webmUrl =
    (import.meta.env.VITE_WALKTHROUGH_WEBM_URL as string | undefined) ||
    "/forma-walkthrough.webm";
  const posterUrl =
    (import.meta.env.VITE_WALKTHROUGH_POSTER_URL as string | undefined) ||
    "/forma-walkthrough-poster.png";

  return (
    <section
      ref={sectionRef}
      className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-20"
      aria-labelledby="forma-showcase-heading"
    >
      <div className="mx-auto max-w-3xl text-center">
        <p className="forma-stagger text-xs font-medium uppercase tracking-wider text-orange-600 dark:text-orange-400">
          Sample integration · Forma
        </p>
        <h2
          id="forma-showcase-heading"
          className="forma-stagger mt-2 text-2xl font-semibold tracking-tight sm:text-3xl"
        >
          See what happens after an order is placed.
        </h2>
        <p className="forma-stagger mt-3 text-base text-zinc-600 dark:text-zinc-400">
          Follow an order from checkout to fulfillment. See how ProofLog
          records each change and helps your team verify its history.
        </p>
      </div>

      <div className="forma-video-frame mt-10 overflow-hidden rounded-xl border border-zinc-200 bg-zinc-950 shadow-sm dark:border-zinc-800">
        <div className="flex items-center justify-between border-b border-zinc-800 bg-zinc-900/90 px-4 py-2.5 text-xs text-zinc-400">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-zinc-700" />
            <span className="h-2.5 w-2.5 rounded-full bg-zinc-700" />
            <span className="h-2.5 w-2.5 rounded-full bg-zinc-700" />
            <span className="ml-2 font-mono text-[11px] text-zinc-400">
              forma-prooflog.vercel.app
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={togglePlay}
              aria-label={isPlaying ? "Pause walkthrough" : "Play walkthrough"}
              className="inline-flex items-center gap-1 rounded-md border border-zinc-700 bg-zinc-800 px-2 py-1 text-[11px] font-medium text-zinc-200 hover:bg-zinc-700"
            >
              {isPlaying ? <Pause size={12} /> : <Play size={12} />}
              <span>{isPlaying ? "Pause" : "Play"}</span>
            </button>
            <button
              type="button"
              onClick={handleFullscreen}
              aria-label="Fullscreen video"
              className="inline-flex items-center rounded-md border border-zinc-700 bg-zinc-800 p-1 text-zinc-200 hover:bg-zinc-700"
            >
              <Maximize2 size={12} />
            </button>
          </div>
        </div>

        <div className="relative aspect-video w-full bg-zinc-950">
          <video
            ref={videoRef}
            onClick={togglePlay}
            className="h-full w-full cursor-pointer object-cover"
            playsInline
            muted
            loop
            preload="none"
            poster={posterUrl}
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
          >
            <source src={webmUrl} type="video/webm" />
            <source src={mp4Url} type="video/mp4" />
          </video>
        </div>
      </div>

      <div className="forma-stagger mt-6 flex flex-wrap items-center justify-center gap-3">
        <a
          href="https://forma-prooflog.vercel.app"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 rounded-lg bg-orange-600 px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90"
        >
          <span>Try the sample store</span>
          <ArrowUpRight size={15} />
        </a>
        <a
          href="https://github.com/RahulDew/mini-ecommers"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
        >
          <Code2 size={15} />
          <span>View integration source</span>
        </a>
        <Link
          to="/docs"
          className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
        >
          <BookOpen size={15} />
          <span>Documentation</span>
        </Link>
      </div>
    </section>
  );
}
