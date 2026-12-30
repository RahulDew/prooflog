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
  ) => (
    <g transform={`translate(${x} ${y}) skewY(6)`}>
      <rect x="6" y="-5" width="146" height="110" rx="11" fill={silver} />
      <rect width="146" height="110" rx="10" fill={face} stroke="#acb5c5" />
      <rect x="13" y="15" width="8" height="8" rx="4" fill={accent} />
      <text x="28" y="24" fontSize="13" fontWeight="600">
        {title}
      </text>
      <path stroke="#bbc3d0" d="M14 39H132" />
      <text x="14" y="65" fontSize="15">
        {desc}
      </text>
      {Array.from({ length: 32 }, (_, i) => (
        <path
          key={i}
          d={`M${15 + i * 3.7} 80v16`}
          strokeWidth={(i % 3) + 0.6}
          stroke="#515969"
        />
      ))}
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
          {ticket(315, 68, "EVENT", "orange", "Member → Admin")}
        </>
      )}
      {scene === "gate" && (
        <>
          {ticket(34, 85, "WORKSPACE", "#2059da", "Write access")}
          {line("M175 154 H330")}
          <path
            d="M268 71L356 35 444 71V127Q444 195 356 239Q268 195 268 127Z"
            fill={silver}
            stroke="#9da5b3"
          />
          <path
            d="M280 80L356 49 432 80V127Q432 187 356 223Q280 187 280 127Z"
            fill={face}
            stroke="white"
            strokeWidth="2"
          />
          <path
            d="M320 132l25 25 49-56"
            stroke="#176245"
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
            <g key={i} transform={`translate(${55 + i * 120} ${97 - i * 18})`}>
              {ticket(
                0,
                0,
                "QUEUED",
                i === 2 ? "#ef7516" : "#215ddd",
                ["Sign-in", "Export", "Role change"][i],
              )}
            </g>
          ))}
        </>
      )}
      {scene === "chain" && (
        <>
          {ticket(28, 59, "ENTRY 1041", "#215ddd", "Hash  6b2…")}
          {line("M171 112C254 112 235 177 331 177")}
          {ticket(318, 108, "ENTRY 1042", "#f58424", "Prev  6b2…")}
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
              fontSize="42"
              fontWeight="700"
              textAnchor="middle"
            >
              SDK
            </text>
          </g>
        </>
      )}
      {scene === "verify" && (
        <>
          {ticket(50, 74, "ENTRY 1041", "#215ddd", "6b2…")}
          {ticket(192, 54, "ENTRY 1042", "#f58424", "e8f…")}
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
            fill="#eaf4ff"
            fillOpacity=".88"
            stroke={silver}
            strokeWidth="14"
          />
          <path
            d="M246 121l22 22 42-45"
            stroke="#12674e"
            strokeWidth="12"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </>
      )}
    </svg>
  );
}
