import { ArrowUpRight, Plus } from "lucide-react";

const questions = [
  [
    "How does ProofLog detect edits?",
    "Each entry includes a hash derived from its contents and the previous hash. Verification recalculates those values and reports mismatches. Keep a trusted copy of the latest hash if you also need to detect a rewritten or truncated history.",
  ],
  [
    "Which hash algorithms can I use?",
    "ProofLog uses SHA-384 by default. You can also select SHA-512 when recording an event.",
  ],
  [
    "What happens if a request is retried?",
    "Give each action a unique idempotency key and reuse it when retrying that action. ProofLog can then return the existing entry without recording it twice.",
  ],
  [
    "Can I host ProofLog myself?",
    "Yes. ProofLog is open source. You can run the API and database in your own infrastructure and keep your audit records under your control.",
  ],
];

export function SecurityWarranties() {
  return (
    <section className="landing-wrap landing-split security">
      <div>
        <span className="journey-tag">Security</span>
        <h2>Trust and verification</h2>
        <a
          className="landing-link"
          href="https://github.com/RahulDew/prooflog/blob/main/docs/cryptography-policy.md"
        >
          Read the cryptography policy <ArrowUpRight size={16} />
        </a>
      </div>
      <div>
        {questions.map(([question, answer]) => (
          <details key={question}>
            <summary>
              {question}
              <Plus size={18} aria-hidden="true" />
            </summary>
            <p>{answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
