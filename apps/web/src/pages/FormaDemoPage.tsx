import { SEO } from "../components/SEO";
import { FormaShowcaseSection } from "../components/home/FormaShowcaseSection";
import { useTheme } from "../context/ThemeContext";

export default function FormaDemoPage() {
  const { isDark } = useTheme();

  return (
    <main
      className={`min-h-screen transition-colors duration-300 font-sans ${
        isDark ? "bg-[#161719] text-zinc-100" : "bg-[#ffffff] text-zinc-900"
      }`}
    >
      <SEO
        title="Forma × ProofLog — Interactive Ecommerce Demo"
        description="Explore how Forma records orders, inventory updates, and price changes in ProofLog's verifiable audit trail."
        canonicalPath="/forma-demo"
      />
      <FormaShowcaseSection />
    </main>
  );
}
