import { SITE_URL } from "../constants/config.constants";
import { useTheme } from "../context/ThemeContext";
import "../components/home/sections.css";
import { SEO } from "../components/SEO";
import { HeroSection } from "../components/home/HeroSection";
import { AuditLifecycle } from "../components/home/AuditLifecycle";
import { QuickStartIntegration } from "../components/home/QuickStartIntegration";
import { LiveIngestionStream } from "../components/home/LiveIngestionStream";
import { SecurityWarranties } from "../components/home/SecurityWarranties";
import { HeroCtaBanner } from "../components/home/HeroCtaBanner";

const homeJsonLd = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "ProofLog Engine",
  applicationCategory: "DeveloperApplication",
  operatingSystem: "Cloud, Linux, macOS, Windows",
  description:
    "Zero-trust audit logging engine with SHA-384 cryptographic hash chaining for high-scale applications.",
  url: SITE_URL,
  author: {
    "@type": "Organization",
    name: "ProofLog",
  },
};

export default function Home() {
  const { isDark } = useTheme();
  return (
    <div
      id="page-top"
      className={`min-h-screen transition-colors duration-300 font-sans selection:bg-orange-700 selection:text-white overflow-x-clip ${
        isDark ? "bg-[#161719] text-zinc-100" : "bg-[#ffffff] text-zinc-900"
      }`}
    >
      <SEO
        title="ProofLog — Immutable Zero-Trust Audit Logging"
        description="ProofLog is a zero-trust audit logging engine designed for high-concurrency cloud applications with SHA-384 cryptographic hash chaining."
        canonicalPath="/"
        jsonLd={homeJsonLd}
      />
      <HeroSection />
      <div className="landing-sections">
        <AuditLifecycle />
        <QuickStartIntegration />
        <LiveIngestionStream />
        <SecurityWarranties />
        <HeroCtaBanner />
      </div>
    </div>
  );
}
