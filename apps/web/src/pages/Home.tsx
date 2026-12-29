import { useState, useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { useTheme } from "../context/ThemeContext";
import { INITIAL_LIVE_LOGS } from "../constants/home.constants";
import type { LiveLog } from "../constants/home.constants";

import { SEO } from "../components/SEO";
import { HeroSection } from "../components/home/HeroSection";
import { AuditLifecycle } from "../components/home/AuditLifecycle";
import { QuickStartIntegration } from "../components/home/QuickStartIntegration";
import { LiveIngestionStream } from "../components/home/LiveIngestionStream";
import { SecurityWarranties } from "../components/home/SecurityWarranties";
import { HeroCtaBanner } from "../components/home/HeroCtaBanner";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

const homeJsonLd = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "ProofLog Engine",
  applicationCategory: "DeveloperApplication",
  operatingSystem: "Cloud, Linux, macOS, Windows",
  description:
    "Zero-trust, open-source audit logging engine with SHA-384 cryptographic hash chaining for high-scale applications.",
  url: "https://prooflog.dev",
  author: {
    "@type": "Organization",
    name: "ProofLog",
  },
};

export default function Home() {
  const { isDark } = useTheme();
  const [logs, setLogs] = useState<LiveLog[]>(INITIAL_LIVE_LOGS);
  const containerRef = useRef<HTMLDivElement>(null);

  // Simulate sequential live audit logs for preview
  useEffect(() => {
    const interval = setInterval(() => {
      const actions = [
        "auth.mfa_enabled",
        "apiKey.created",
        "tenant.config_updated",
        "billing.plan_upgraded",
        "user.password_reset",
        "role.permissions_updated",
        "webhook.endpoint_added",
      ];
      const randomAction = actions[Math.floor(Math.random() * actions.length)];
      const randomHash = `sha384_${Math.random().toString(36).substring(2, 8)}...${Math.random().toString(36).substring(2, 5)}`;
      const randomReq = `req_${Math.random().toString(36).substring(2, 7)}`;

      setLogs((prev) => {
        const nextSequence = (prev[0]?.sequence ?? 1042) + 1;
        const newLog: LiveLog = {
          sequence: nextSequence,
          action: randomAction,
          idempotencyKey: randomReq,
          hash: randomHash,
          status: "Verified",
          timestamp: "Just now",
        };
        return [newLog, ...prev.slice(0, 4)];
      });
    }, 3500);

    return () => clearInterval(interval);
  }, []);

  useGSAP(
    () => {
      gsap.utils.toArray<HTMLElement>(".gsap-reveal").forEach((el) => {
        gsap.fromTo(
          el,
          { opacity: 0, y: 30 },
          {
            opacity: 1,
            y: 0,
            duration: 0.8,
            ease: "power2.out",
            scrollTrigger: {
              trigger: el,
              start: "top 85%",
              toggleActions: "play none none reverse",
            },
          },
        );
      });
    },
    { scope: containerRef },
  );

  return (
    <div
      ref={containerRef}
      className={`min-h-screen transition-colors duration-300 font-sans selection:bg-orange-500 selection:text-white overflow-x-clip ${
        isDark ? "bg-[#050505] text-zinc-100" : "bg-[#ffffff] text-zinc-900"
      }`}
    >
      <SEO
        title="ProofLog — Immutable Zero-Trust Audit Logging"
        description="ProofLog is a zero-trust, open-source audit logging engine designed for high-concurrency cloud applications with SHA-384 cryptographic hash chaining."
        canonicalPath="/"
        jsonLd={homeJsonLd}
      />
      <HeroSection />
      <div className="pb-20 max-w-7xl mx-auto px-6">
        <AuditLifecycle />
        <QuickStartIntegration />
        <LiveIngestionStream logs={logs} />
        <SecurityWarranties />
        <HeroCtaBanner />
      </div>
    </div>
  );
}
