import { SITE_URL } from "../constants/config.constants";
import { useTheme } from "../context/ThemeContext";
import "../components/home/sections.css";
import { SEO } from "../components/SEO";
import { HeroSection } from "../components/home/HeroSection";
import { FormaShowcaseSection } from "../components/home/FormaShowcaseSection";
import { HomeStory } from "../components/home/HomeStory";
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
    "Record changes in your application and check the history for edits.",
  url: SITE_URL,
  author: {
    "@type": "Organization",
    name: "ProofLog",
  },
};

export default function Home() {
  const { isDark } = useTheme();
  return (
    <main
      id="page-top"
      className={`min-h-screen transition-colors duration-300 font-sans selection:bg-orange-700 selection:text-white overflow-x-clip ${
        isDark ? "bg-[#161719] text-zinc-100" : "bg-[#ffffff] text-zinc-900"
      }`}
    >
      <SEO
        title="ProofLog — Verifiable audit logs for your application"
        description="Add verifiable audit logging to your application. Trace changes across APIs and background jobs, then check the history for edits."
        canonicalPath="/"
        jsonLd={homeJsonLd}
      />
      <HeroSection />
      <FormaShowcaseSection />
      <div className="landing-sections">
        <HomeStory />
        <LiveIngestionStream />
        <QuickStartIntegration />
        <SecurityWarranties />
        <HeroCtaBanner />
      </div>
    </main>
  );
}
