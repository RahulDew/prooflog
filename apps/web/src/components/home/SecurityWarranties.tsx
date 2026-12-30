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
    "You can run the API and worker yourself. If you only need to keep audit data in your own Neon Postgres database, the Node.js SDK can write and verify entries directly.",
  ],
];

export function SecurityWarranties() {
  return (
    <section className="landing-wrap landing-split security">
      <div>
        <span className="journey-tag">FAQ</span>
        <h2>Common questions</h2>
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
