import { useState } from "react";
import { ArrowRight, Check, ChevronDown, Ellipsis } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";

import "./journey.css";

const examples = [
  {
    name: "Change role",
    question: "Who gave Sarah",
    subject: "admin access?",
    title: "Team members",
    rows: [
      ["SC", "Sarah Chen", "Admin"],
      ["JL", "Jordan Lee", "Editor"],
      ["RP", "Riley Park", "Member"],
    ],
    event: "user.role.changed",
    summary: "Alex changed Sarah’s role",
    detail: "Member → Admin",
  },
  {
    name: "Revoke key",
    question: "Who revoked",
    subject: "our CI key?",
    title: "API keys",
    rows: [
      ["CI", "CI pipeline", "Revoked"],
      ["ST", "Staging", "Active"],
      ["PR", "Production", "Active"],
    ],
    event: "key.revoked",
    summary: "Alex revoked the CI key",
    detail: "CI pipeline · Write access",
  },
  {
    name: "Export data",
    question: "Who exported",
    subject: "customer data?",
    title: "Data exports",
    rows: [
      ["CU", "Customers", "Exported"],
      ["TM", "Team members", "Ready"],
      ["PR", "Projects", "Ready"],
    ],
    event: "data.exported",
    summary: "Alex exported customer data",
    detail: "Customer list · CSV",
  },
];

function Journey({ event }: { event: string }) {
  return (
    <div className="journey-art">
      <svg viewBox="0 0 600 280" aria-hidden="true">
        <path
          pathLength="100"
          id="app-route"
          d="M-6 135 Q16 135 16 152 V174 Q16 191 33 191 H75"
        />
        <path
          pathLength="100"
          id="db-route"
          d="M310 124 C358 119 358 59 290 59"
        />
        <image href="/svg/audit-hardware.svg" width="600" height="280" />
        <path
          pathLength="100"
          id="log-route"
          d="M258 175 C350 205 366 251 415 159"
        />
        <path
          pathLength="100"
          id="trail-route"
          d="M543 112 H566 Q581 112 581 96 V91 Q581 73 606 73"
        />
        {["app", "db", "log", "trail"].map((id) => (
          <use key={id} className={"pulse " + id} href={"#" + id + "-route"} />
        ))}
      </svg>
      <code>{event}</code>
    </div>
  );
}

export function HeroSection() {
  const navigate = useNavigate();
  const [index, setIndex] = useState(0);
  const example = examples[index];
  return (
    <section className="journey" aria-labelledby="journey-head">
      <span className="journey-tag">Verifiable audit logs for your app</span>
      <h1 id="journey-head">
        {example.question} <span>{example.subject}</span>
      </h1>
      <p>
        Send events from your backend to ProofLog. Your team can see who did
        what, when it happened and whether the record has changed since.
      </p>
      <div className="journey-links">
        <button type="button" onClick={() => navigate("/docs#quickstart")}>
          Get started <ArrowRight size={15} />
        </button>
        <Link to="/how-it-works">How it works</Link>
      </div>
      <div className="journey-stage" key={example.event}>
        <div className="journey-card workspace">
          <header>
            Acme Workspace <Ellipsis aria-hidden="true" />
          </header>
          <h2>{example.title}</h2>
          {example.rows.map(([initial, name, state]) => (
            <div className="member" key={initial}>
              <span>{initial}</span>
              {name}
              <small>{state}</small>
              <ChevronDown size={12} aria-hidden="true" />
            </div>
          ))}
        </div>
        <Journey event={example.event} />
        <div className="journey-card trail">
          <header>
            ProofLog / Audit trail <Ellipsis aria-hidden="true" />
          </header>
          <div className="records">
            <div className="latest" aria-live="polite">
              <small>14:37:09 UTC · #1042</small>
              <strong>{example.summary}</strong>
              {example.detail}
              <b>
                <Check size={14} />
                Integrity verified
              </b>
            </div>
            <div>
              Jordan created a project <span>2m</span>
            </div>
            <div>
              Riley signed in <span>8m</span>
            </div>
          </div>
        </div>
      </div>
      <div className="journey-labels">
        <span>01 / Your application</span>
        <span>02 / Your backend</span>
        <span>03 / Link the event</span>
        <span>04 / Check the record</span>
      </div>
      <div className="journey-controls">
        <div role="group" aria-label="Example event">
          {examples.map(({ name }, i) => (
            <button
              key={name}
              aria-pressed={index === i}
              onClick={() => {
                setIndex(i);
              }}
            >
              {name}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
