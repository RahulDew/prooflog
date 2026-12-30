import { useState } from "react";
import { RELEASES } from "../constants/changelog.constants";
import { SEO } from "../components/SEO";
import { NAVBAR_CONTENT } from "../constants/navbar.constants";

export default function Changelog() {
  const [filter, setFilter] = useState("all");
  const releases = RELEASES.filter(
    (item) => filter === "all" || item.type === filter,
  );
  return (
    <main className="paper-page">
      <SEO
        title="Changelog — ProofLog"
        description="Release notes for ProofLog and its SDK."
        canonicalPath="/changelog"
      />
      <div className="release-column">
        <header className="page-intro">
          <span>Release notes</span>
          <h1>Changelog</h1>
        </header>
        <div
          className="release-tabs"
          role="group"
          aria-label="Filter by release type"
        >
          {["all", "major", "minor", "patch"].map((type) => (
            <button
              key={type}
              aria-pressed={filter === type}
              onClick={() => setFilter(type)}
            >
              {type === "all" ? "All releases" : type}
            </button>
          ))}
        </div>
        {releases.length === 0 && (
          <p role="status" className="py-12">
            No {filter} releases yet.{" "}
            <button className="underline" onClick={() => setFilter("all")}>
              Show all releases
            </button>
          </p>
        )}
        {releases.map((release) => (
          <article className="release-entry" key={release.version}>
            <div>
              <time>{release.date}</time>
              <code>{release.version}</code>
            </div>
            <div>
              <h2>{release.title}</h2>
              <p>{release.description}</p>
              <ul>
                {release.changes.map((change) => (
                  <li key={change}>{change}</li>
                ))}
              </ul>
            </div>
          </article>
        ))}
        <a
          className="page-link"
          href={NAVBAR_CONTENT.githubUrl + "/commits/main/"}
        >
          Browse commit history →
        </a>
      </div>
    </main>
  );
}
