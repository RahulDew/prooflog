import { SITE_URL } from "../constants/config.constants";
import { CopyButton } from "../components/ui/CopyButton";
import { docMarkdown } from "../lib/docMarkdown";
import { useState, useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { Info, AlertTriangle, Lightbulb } from "lucide-react";
import {
  DOC_CATEGORIES,
  DOC_SECTIONS,
  type DocSection,
} from "../constants/docs.constants";
import { useTheme } from "../context/ThemeContext";
import { CodeBlock } from "../components/CodeBlock";
import { PackageManagerInstall } from "../components/PackageManagerInstall";
import { SEO } from "../components/SEO";
import { cn } from "../lib/utils";

const ALL_SECTION_IDS = DOC_SECTIONS.map((s) => s.id);

const docsJsonLd = {
  "@context": "https://schema.org",
  "@type": "TechArticle",
  headline: "ProofLog Engine Documentation & API Reference",
  description:
    "Complete developer guide, Node.js SDK documentation, REST API endpoints, and cryptographic verification specifications for ProofLog.",
  url: `${SITE_URL}/docs`,
  author: {
    "@type": "Organization",
    name: "ProofLog",
  },
};

export default function Docs() {
  const { isDark } = useTheme();
  const [activeSection, setActiveSection] = useState<string>(
    ALL_SECTION_IDS[0],
  );
  const observerRef = useRef<IntersectionObserver | null>(null);
  const { hash } = useLocation();

  useEffect(() => {
    const id = hash.slice(1);
    if (ALL_SECTION_IDS.includes(id))
      document.getElementById(id)?.scrollIntoView();
  }, [hash]);

  useEffect(() => {
    const visibleSections = new Map<string, number>();

    observerRef.current = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            visibleSections.set(entry.target.id, entry.intersectionRatio);
          } else {
            visibleSections.delete(entry.target.id);
          }
        });

        if (visibleSections.size === 0) return;
        let topId = "";
        let topRatio = 0;
        visibleSections.forEach((ratio, id) => {
          if (ratio > topRatio) {
            topRatio = ratio;
            topId = id;
          }
        });
        if (topId) setActiveSection(topId);
      },
      { rootMargin: "-20% 0px -60% 0px", threshold: [0, 0.25, 0.5, 1] },
    );

    ALL_SECTION_IDS.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observerRef.current?.observe(el);
    });

    return () => observerRef.current?.disconnect();
  }, []);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView();
      setActiveSection(id);
    }
  };

  return (
    <div className="paper-page docs-page">
      <SEO
        title="Documentation & API Reference — ProofLog Engine"
        description="Complete developer guide, Node.js SDK documentation, REST API endpoints, and cryptographic verification specifications for ProofLog."
        canonicalPath="/docs"
        jsonLd={docsJsonLd}
      />
      <div className="mobile-docs">
        <select
          aria-label="Documentation section"
          value={activeSection}
          onChange={(e) => scrollToSection(e.target.value)}
        >
          {DOC_CATEGORIES.map((cat) => (
            <optgroup key={cat.title} label={cat.title}>
              {cat.links.map((link) => (
                <option key={link.id} value={link.id}>
                  {link.name}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </div>
      <div className="docs-layout">
        {/* DESKTOP Sidebar */}
        <aside aria-label="Documentation contents">
          {DOC_CATEGORIES.map((cat) => (
            <div key={cat.title}>
              <h2>{cat.title}</h2>
              {cat.links.map((link) => (
                <button
                  type="button"
                  key={link.id}
                  aria-current={
                    activeSection === link.id ? "location" : undefined
                  }
                  onClick={() => scrollToSection(link.id)}
                >
                  {link.name}
                </button>
              ))}
            </div>
          ))}
        </aside>
        <main className="min-w-0">
          {DOC_SECTIONS.map((section: DocSection) => (
            <section
              key={section.id}
              id={section.id}
              className="scroll-mt-36 md:scroll-mt-28"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                {section.id === "introduction" ? (
                  <header className="page-intro">
                    <span>Documentation</span>
                    <h1>{section.title}</h1>
                  </header>
                ) : (
                  <h2>{section.title}</h2>
                )}
                <CopyButton
                  text={docMarkdown(section)}
                  label="Copy MD"
                  description={`Copy Markdown for ${section.title}`}
                />
              </div>
              <p className="doc-summary">{section.description}</p>
              {section.callout && (
                <div
                  className={cn(
                    "p-4 mb-6 rounded-xl border flex items-start gap-3 text-xs leading-relaxed transition-colors duration-300",
                    section.callout.type === "important"
                      ? isDark
                        ? "bg-red-500/10 border-red-500/30 text-red-300"
                        : "bg-red-50 border-red-200 text-red-800"
                      : section.callout.type === "tip"
                        ? isDark
                          ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                          : "bg-emerald-50 border-emerald-200 text-emerald-800"
                        : isDark
                          ? "bg-blue-500/10 border-blue-500/30 text-blue-300"
                          : "bg-blue-50 border-blue-200 text-blue-800",
                  )}
                >
                  {section.callout.type === "important" ? (
                    <AlertTriangle className="w-4 h-4 shrink-0 text-red-500 mt-0.5" />
                  ) : section.callout.type === "tip" ? (
                    <Lightbulb className="w-4 h-4 shrink-0 text-emerald-500 mt-0.5" />
                  ) : (
                    <Info className="w-4 h-4 shrink-0 text-blue-500 mt-0.5" />
                  )}
                  <div>
                    <span className="font-bold uppercase font-mono mr-1">
                      {section.callout.type}:
                    </span>
                    <span>{section.callout.text}</span>
                  </div>
                </div>
              )}

              {section.table && (
                <div
                  className={cn(
                    "mb-6 rounded-xl border overflow-hidden transition-colors duration-300",
                    isDark
                      ? "bg-[#1e1f22] border-border"
                      : "bg-white border-border",
                  )}
                >
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs font-mono">
                      <thead>
                        <tr
                          className={cn(
                            "border-b transition-colors duration-300",
                            isDark
                              ? "border-border bg-secondary text-zinc-400"
                              : "border-zinc-200 bg-zinc-50 text-zinc-600",
                          )}
                        >
                          {section.table.headers.map((h, i) => (
                            <th key={i} className="py-3 px-4 font-semibold">
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody
                        className={cn(
                          "divide-y transition-colors duration-300",
                          isDark ? "divide-zinc-800/60" : "divide-zinc-200",
                        )}
                      >
                        {section.table.rows.map((row, rIdx) => (
                          <tr
                            key={rIdx}
                            className={cn(
                              "transition-colors duration-300",
                              isDark
                                ? "hover:bg-white/[0.02]"
                                : "hover:bg-zinc-50",
                            )}
                          >
                            {row.map((cell, cIdx) => (
                              <td
                                key={cIdx}
                                className={cn(
                                  "py-3 px-4 transition-colors duration-300",
                                  cIdx === 0
                                    ? "font-bold text-orange-800 dark:text-orange-400"
                                    : isDark
                                      ? "text-zinc-300"
                                      : "text-zinc-700",
                                )}
                              >
                                {cell}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {section.id === "installation" ? (
                <PackageManagerInstall />
              ) : (
                section.codeBlock && (
                  <CodeBlock
                    code={section.codeBlock}
                    language={section.codeLanguage || "typescript"}
                  />
                )
              )}
            </section>
          ))}
        </main>
      </div>
    </div>
  );
}
