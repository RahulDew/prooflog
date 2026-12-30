import { useId } from "react";

type Scene =
  | "capture"
  | "gate"
  | "queue"
  | "chain"
  | "ledger"
  | "verify"
  | "direct";

// All drawings use the same 500 × 280 stage and light source.
export function AuditArt({ scene }: { scene: Scene }) {
  const uid = useId().replace(/:/g, "");
  const paint = (key: string) => "url(#" + uid + key + ")";
  const silver = paint("metal"),
    gold = paint("gold"),
    face = paint("face");
  const line = (d: string) => (
    <g fill="none" strokeWidth="3" strokeLinecap="round">
      <path d={d} stroke="#688de8" strokeWidth="10" opacity=".12" />
      <path d={d} stroke="#5986fa" />
      <path className="trace" d={d} stroke="#ff892f" strokeDasharray="16 480" />
    </g>
  );
  const ticket = (
    x: number,
    y: number,
    title: string,
    accent: string,
    desc: string,
    meta: string,
  ) => (
    <g transform={`translate(${x} ${y}) skewY(5)`}>
      <rect x="4" y="-4" width="150" height="122" rx="13" fill={silver} />
      <rect width="150" height="122" rx="12" fill={face} stroke="#9ca7b9" />
      <rect
        x="2"
        y="2"
        width="146"
        height="118"
        rx="10"
        fill="none"
        stroke="white"
      />
      <path d="M14 39H136" stroke="#cdd4df" />
      <circle cx="18" cy="21" r="6" fill={accent} opacity=".2" />
      <circle cx="18" cy="21" r="3.5" fill={accent} />
      <text x="30" y="26" fontSize="14" fontWeight="600">
        {title}
      </text>
      <text x="14" y="67" fontSize="16" fontWeight="550">
        {desc}
      </text>
      <rect
        x="12"
        y="80"
        width="126"
        height="28"
        rx="6"
        fill="#ffffff"
        stroke="#c3cddd"
      />
      <text x="21" y="99" fontSize="13" fontFamily="monospace" fill="#294877">
        {meta}
      </text>
    </g>
  );
  const disk = (x: number, y: number) => (
    <g transform={`translate(${x} ${y})`}>
      {[88, 44, 0].map((n) => (
        <g key={n} transform={`translate(0 ${n})`}>
          <path
            d="M0 0V38a75 21 0 0 0 150 0V0Z"
            fill={silver}
            stroke="#9199a7"
          />
          <path
            d="M0 34a75 21 0 0 0 150 0"
            stroke="#215ddd"
            strokeWidth="5"
            fill="none"
          />
          <ellipse cx="75" rx="75" ry="21" fill={face} stroke="#adb5c2" />
          <circle cx="121" cy="29" r="3" fill="#137450" />
        </g>
      ))}
    </g>
  );
  return (
    <svg
      className="audit-art"
      aria-hidden="true"
      viewBox="0 0 500 280"
      fill="#192031"
      fontFamily="Outfit, sans-serif"
    >
      <defs>
        <linearGradient id={uid + "metal"}>
          {[
            "#717987",
            "#fafcff",
            "#a8adbd",
            "#808699",
            "#f2f4fc",
            "#616978",
          ].map((c, i) => (
            <stop key={c} offset={i / 5} stopColor={c} />
          ))}
        </linearGradient>
        <linearGradient id={uid + "face"} x2=".3" y2="1">
          <stop stopColor="white" />
          <stop offset="1" stopColor="#d8deea" />
        </linearGradient>
        <linearGradient id={uid + "gold"} x2=".7" y2="1">
          <stop stopColor="#a34a05" />
          <stop offset=".24" stopColor="#ffb44d" />
          <stop offset=".46" stopColor="#fff0cf" />
          <stop offset=".7" stopColor="#df7716" />
          <stop offset="1" stopColor="#a64400" />
        </linearGradient>
        <linearGradient id={uid + "shield"} x2=".5" y2="1">
          <stop stopColor="#87baff" />
          <stop offset=".52" stopColor="#235bd1" />
          <stop offset="1" stopColor="#103476" />
        </linearGradient>
        <linearGradient id={uid + "lens"} x2=".65" y2="1">
          <stop stopColor="#fff" />
          <stop offset=".48" stopColor="#e7f6ff" />
          <stop offset="1" stopColor="#a9cbe4" />
        </linearGradient>
        <radialGradient id={uid + "shadow"}>
          <stop stopColor="#151727" stopOpacity=".24" />
          <stop offset="1" stopColor="#151727" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="251" cy="226" rx="218" ry="32" fill={paint("shadow")} />
      {scene === "capture" && (
        <>
          <image
            href="/svg/audit-hardware.svg"
            width="480"
            height="224"
            x="7"
            y="24"
            clipPath={paint("crop")}
          />
          <defs>
            <clipPath id={uid + "crop"}>
              <rect width="300" height="270" />
            </clipPath>
          </defs>
          {line("M213 164C267 191 285 172 334 139")}
          {ticket(
            315,
            68,
            "ROLE CHANGE",
            "#ed7716",
            "Member → Admin",
            "Alex → Sarah",
          )}
        </>
      )}
      {scene === "gate" && (
        <>
          {ticket(34, 85, "API KEY", "#2059da", "Write access", "logs:write")}
          {line("M175 154 H330")}
          <path
            d="M268 71L356 35 444 71V127Q444 195 356 239Q268 195 268 127Z"
            fill={silver}
            stroke="#9da5b3"
          />
          <path
            d="M280 80L356 49 432 80V127Q432 187 356 223Q280 187 280 127Z"
            fill={paint("shield")}
            stroke="white"
            strokeWidth="2"
          />
          <path
            d="M320 132l25 25 49-56"
            stroke="#fff"
            strokeWidth="15"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </>
      )}
      {scene === "queue" && (
        <>
          {line("M18 148H480")}
          {[0, 1, 2].map((i) => (
            <g key={i} transform={`translate(${15 + i * 157} ${97 - i * 18})`}>
              {ticket(
                0,
                0,
                "JOB 0" + (i + 1),
                i === 2 ? "#ef7516" : "#215ddd",
                ["Sign-in", "Export", "Role change"][i],
                ["14:34:20", "14:36:18", "14:37:09"][i],
              )}
            </g>
          ))}
        </>
      )}
      {scene === "chain" && (
        <>
          {ticket(21, 53, "ENTRY 1041", "#215ddd", "Event hash", "6b2…4f1")}
          {line("M171 112C254 112 235 177 331 177")}
          {ticket(
            325,
            104,
            "ENTRY 1042",
            "#f58424",
            "Previous hash",
            "6b2…4f1",
          )}
          <g
            transform="translate(251 142) rotate(-38)"
            fill="none"
            strokeWidth="13"
          >
            <rect
              x="-24"
              y="-63"
              width="48"
              height="75"
              rx="24"
              stroke={silver}
            />
            <rect
              x="-24"
              y="-12"
              width="48"
              height="75"
              rx="24"
              stroke={gold}
            />
            <path d="M-20 -1Q-6 21 14 7" stroke={silver} />
          </g>
        </>
      )}
      {scene === "ledger" && (
        <>
          {disk(297, 69)}
          {line("M162 139H296")}
          {[0, 1, 2].map((i) => (
            <g key={i}>
              {ticket(
                47 + i * 15,
                111 - i * 24,
                "ENTRY " + (1040 + i),
                i === 2 ? "#f58424" : "#215ddd",
                ["Sign-in", "Export", "Role change"][i],
                ["8af…d37", "6b2…4f1", "e8f…a9b"][i],
              )}
            </g>
          ))}
        </>
      )}
      {scene === "direct" && (
        <>
          {disk(310, 67)}
          {line("M160 148H310")}
          <g transform="translate(42 58) skewY(6)">
            <rect x="10" y="-7" width="141" height="141" rx="23" fill={gold} />
            <rect
              width="141"
              height="141"
              rx="20"
              stroke="#db7c13"
              fill="#fff6e7"
            />
            <text
              x="70"
              y="82"
              fontSize="39"
              fontWeight="700"
              textAnchor="middle"
            >
              SDK
            </text>
            <text
              x="70"
              y="111"
              fontSize="15"
              fill="#854018"
              textAnchor="middle"
            >
              Node.js
            </text>
            <path
              d="M44 30H96"
              stroke="#e6aa64"
              strokeWidth="3"
              strokeLinecap="round"
            />
          </g>
        </>
      )}
      {scene === "verify" && (
        <>
          {ticket(44, 68, "ENTRY 1042", "#215ddd", "Stored hash", "e8f…a9b")}
          {line("M192 160H240")}
          <path
            d="M323 159L402 232"
            stroke={gold}
            strokeWidth="25"
            strokeLinecap="round"
          />
          <circle
            cx="278"
            cy="121"
            r="67"
            fill={paint("lens")}
            stroke={silver}
            strokeWidth="14"
          />
          <path
            d="M255 109l16 16 31-34"
            stroke="#12674e"
            strokeWidth="10"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
          <path
            d="M222 114a57 57 0 0 1 51-49"
            stroke="white"
            strokeWidth="4"
            strokeLinecap="round"
            fill="none"
          />
          <text
            x="278"
            y="154"
            textAnchor="middle"
            fontFamily="monospace"
            fontSize="17"
          >
            e8f…a9b
          </text>
        </>
      )}
    </svg>
  );
}
