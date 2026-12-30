type Scene =
  | "capture"
  | "gate"
  | "queue"
  | "checkout"
  | "chain"
  | "ledger"
  | "verify"
  | "direct";

// Reuse the metalwork, ports and processor from the home page journey.
function Hardware({
  part,
  x,
  y,
  width,
}: {
  part: "server" | "database" | "processor";
  x: number;
  y: number;
  width: number;
}) {
  const [left, top, size, height] = {
    server: [70, 0, 278, 235],
    database: [167, 0, 129, 138],
    processor: [410, 68, 136, 140],
  }[part];
  return (
    <g transform={`translate(${x} ${y}) scale(${width / size})`}>
      <ellipse
        cx={size / 2}
        cy={height + 4}
        rx={size * 0.46}
        ry="8"
        fill="#17131a"
        opacity=".24"
        style={{ filter: "blur(8px)" }}
      />
      <use href={`/svg/audit-hardware.svg#${part}`} x={-left} y={-top} />
    </g>
  );
}

function Route({ d, blue = false }: { d: string; blue?: boolean }) {
  return (
    <g fill="none" strokeLinecap="round" strokeWidth="3">
      <path d={d} stroke={blue ? "#316fff" : "#f5810b"} />
      <path
        className="trace"
        d={d}
        pathLength="100"
        stroke={blue ? "#accaff" : "#ffe2a6"}
        strokeDasharray="12 100"
      />
    </g>
  );
}

function Panel({
  x,
  y,
  title,
  label,
  value,
  width = 213,
  stack = false,
  verified = false,
}: {
  x: number;
  y: number;
  title: string;
  label: string;
  value: string;
  width?: number;
  stack?: boolean;
  verified?: boolean;
}) {
  const frame = (
    <rect
      width={width}
      height="132"
      rx="11"
      fill="var(--card)"
      stroke="var(--border)"
      strokeWidth="1.5"
    />
  );
  return (
    <g
      transform={`translate(${x} ${y})`}
      style={{ filter: "drop-shadow(0 6px 9px #1017290c)" }}
    >
      {stack && (
        <>
          <g transform="translate(24 -24)">{frame}</g>
          <g transform="translate(12 -12)">{frame}</g>
        </>
      )}
      {frame}
      <path d={`M0 43H${width}`} stroke="var(--border)" />
      <text x="15" y="28" fontSize="17" fontWeight="600">
        {title}
      </text>
      <path
        d={`M${width - 35} 22h20`}
        stroke="var(--quiet)"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeDasharray=".1 8"
        opacity=".65"
      />
      <text x="15" y="75" fontSize="16" fill="var(--quiet)">
        {label}
      </text>
      {verified && (
        <path
          d="M16 102l5 5 10-12"
          fill="none"
          stroke="var(--link)"
          strokeWidth="2.5"
        />
      )}
      <text
        x={verified ? 38 : 15}
        y="108"
        fontWeight="550"
        fontSize="17"
        fill="var(--link)"
      >
        {value}
      </text>
    </g>
  );
}

function Queue({ event }: { event: string }) {
  return (
    <>
      <Route d="M158 102 H190 Q210 102 210 122 V148 Q210 168 230 168 H249" />
      <Hardware part="processor" x={16} y={57} width={146} />
      <Panel
        x={246}
        y={82}
        title="Processing queue"
        label="202 Accepted"
        value={event}
        stack
      />
    </>
  );
}

const scenes = {
  capture: (
    <>
      <Hardware part="server" x={14} y={37} width={213} />
      <Route d="M165 172 C244 207 232 134 271 134" />
      <Panel
        x={271}
        y={69}
        title="Role change"
        label="Alex updated Sarah"
        value="Member → Admin"
      />
    </>
  ),
  gate: (
    <>
      <Route
        blue
        d="M229 166 H252 Q274 166 274 144 V132 Q274 110 296 110 H329"
      />
      <Panel
        x={16}
        y={66}
        title="API request"
        label="user.role.changed"
        value="Write allowed"
        verified
      />
      <Hardware part="processor" x={324} y={51} width={158} />
    </>
  ),
  queue: <Queue event="user.role.changed" />,
  checkout: <Queue event="order.confirmed" />,
  chain: (
    <>
      <Route blue d="M162 116 H208" />
      <Route d="M292 151 H338" />
      <Panel
        x={10}
        y={49}
        width={153}
        title="Entry #1041"
        label="Event hash"
        value="6b2…4f1"
      />
      <Hardware part="processor" x={201} y={83} width={98} />
      <Panel
        x={337}
        y={85}
        width={153}
        title="Entry #1042"
        label="Previous hash"
        value="6b2…4f1"
      />
    </>
  ),
  ledger: (
    <>
      <Route d="M229 161 C286 161 261 104 319 104" />
      <Panel
        x={16}
        y={66}
        title="Entry #1042"
        label="user.role.changed"
        value="Hash   a91…c02"
      />
      <Hardware part="database" x={314} y={45} width={160} />
    </>
  ),
  verify: (
    <>
      <Route blue d="M180 104 C236 104 212 161 271 161" />
      <Hardware part="database" x={23} y={45} width={160} />
      <Panel
        x={270}
        y={66}
        title="Verification"
        label="Through entry #1042"
        value="Hashes match"
        verified
      />
    </>
  ),
  direct: (
    <>
      <Hardware part="server" x={15} y={33} width={221} />
      <Route blue d="M171 173 C284 222 256 107 333 107" />
      <Hardware part="database" x={330} y={48} width={152} />
      <text x="125" y="257" textAnchor="middle">
        Your server
      </text>
      <text x="406" y="257" textAnchor="middle">
        Your Postgres
      </text>
    </>
  ),
};

export function AuditArt({ scene }: { scene: Scene }) {
  return (
    <svg
      className="audit-art"
      aria-hidden="true"
      viewBox="0 0 500 280"
      fill="var(--foreground)"
      fontFamily="Outfit, sans-serif"
      fontSize="17"
    >
      {scenes[scene]}
    </svg>
  );
}
