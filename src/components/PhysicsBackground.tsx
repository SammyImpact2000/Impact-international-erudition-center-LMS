import React from "react";

export function PhysicsBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      style={{
        background:
          "linear-gradient(145deg, #061854 0%, #08206E 48%, #0B2A8F 100%)",
      }}
    >
      {/* Subtle radial glow accents */}
      <div
        className="absolute -top-32 -left-24 h-96 w-96 rounded-full opacity-20 blur-3xl"
        style={{
          background: "radial-gradient(circle, #FACC15 0%, transparent 70%)",
        }}
      />
      <div
        className="absolute -bottom-32 -right-24 h-[28rem] w-[28rem] rounded-full opacity-15 blur-3xl"
        style={{
          background: "radial-gradient(circle, #38BDF8 0%, transparent 70%)",
        }}
      />

      {/* Low-opacity STEM motifs (Physics, Biology, Chemistry & Mathematics) */}
      <svg
        className="absolute inset-0 h-full w-full opacity-[0.075]"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Physics: Atom motif (top-right) */}
        <g
          transform="translate(1238, 130) scale(1.15)"
          stroke="#FACC15"
          fill="none"
          strokeWidth="1.6"
        >
          <ellipse rx="56" ry="20" />
          <ellipse rx="56" ry="20" transform="rotate(60)" />
          <ellipse rx="56" ry="20" transform="rotate(120)" />
          <circle r="7" fill="#FACC15" />
          <circle cx="56" cy="0" r="3.5" fill="#FFFFFF" stroke="none" />
          <circle cx="-28" cy="48" r="3.5" fill="#FFFFFF" stroke="none" />
        </g>

        {/* Chemistry: Benzene ring + bonds (top-left) */}
        <g
          transform="translate(145, 165) rotate(-14)"
          stroke="#FFFFFF"
          fill="none"
          strokeWidth="2.4"
        >
          <polygon points="0,-42 36,-21 36,21 0,42 -36,21 -36,-21" />
          <circle r="22" stroke="#FACC15" strokeWidth="1.6" strokeDasharray="5 4" />
          <line x1="0" y1="-42" x2="0" y2="-66" />
          <line x1="36" y1="21" x2="58" y2="34" />
          <line x1="-36" y1="21" x2="-58" y2="34" />
          <text
            x="-12"
            y="-72"
            fill="#FACC15"
            stroke="none"
            fontFamily="sans-serif"
            fontWeight="700"
            fontSize="16"
          >
            OH
          </text>
        </g>

        {/* Biology: DNA Double Helix (bottom-left) */}
        <g
          transform="translate(135, 650) rotate(24)"
          stroke="#FFFFFF"
          fill="none"
          strokeWidth="2.2"
        >
          <path d="M -22 -85 C 26 -55, -26 -15, 22 15 C 58 38, -26 65, 22 95" />
          <path
            d="M 22 -85 C -26 -55, 26 -15, -22 15 C -58 38, 26 65, -22 95"
            stroke="#FACC15"
          />
          <line x1="-12" y1="-65" x2="12" y2="-65" strokeWidth="1.6" />
          <line x1="-16" y1="-35" x2="16" y2="-35" strokeWidth="1.6" />
          <line x1="-12" y1="-5" x2="12" y2="-5" strokeWidth="1.6" />
          <line x1="-16" y1="25" x2="16" y2="25" strokeWidth="1.6" />
          <line x1="-14" y1="55" x2="14" y2="55" strokeWidth="1.6" />
        </g>

        {/* Chemistry: Erlenmeyer Flask (bottom-right) */}
        <g
          transform="translate(1265, 710) rotate(12)"
          stroke="#FACC15"
          fill="none"
          strokeWidth="2.4"
          strokeLinejoin="round"
        >
          <path d="M -14 -52 L -14 -18 L -42 36 Q -46 44 -36 44 L 36 44 Q 46 44 42 36 L 14 -18 L 14 -52" />
          <line x1="-20" y1="-52" x2="20" y2="-52" />
          <path d="M -27 14 Q 0 22 27 14" stroke="#FFFFFF" strokeWidth="1.6" />
          <circle cx="-8" cy="28" r="3" fill="#FACC15" stroke="none" />
          <circle cx="10" cy="34" r="2.5" fill="#FFFFFF" stroke="none" />
        </g>

        {/* Physics / Math / Chemistry Formulas */}
        <text
          x="195"
          y="465"
          fill="#FFFFFF"
          fontFamily="Georgia, serif"
          fontStyle="italic"
          fontWeight="700"
          fontSize="42"
          transform="rotate(-10 195 465)"
        >
          E = mc²
        </text>
        <text
          x="1050"
          y="420"
          fill="#FACC15"
          fontFamily="Georgia, serif"
          fontStyle="italic"
          fontWeight="700"
          fontSize="34"
        >
          ∫ f(x) dx = π
        </text>
        <text
          x="930"
          y="805"
          fill="#FFFFFF"
          fontFamily="Georgia, serif"
          fontStyle="italic"
          fontWeight="700"
          fontSize="28"
        >
          H₂O • ATP • ∑x²
        </text>
        <text
          x="395"
          y="195"
          fill="#FACC15"
          fontFamily="Georgia, serif"
          fontStyle="italic"
          fontWeight="700"
          fontSize="26"
        >
          a² + b² = c²
        </text>

        {/* Parabolic Curve / Graph Arc */}
        <path
          d="M 280 790 Q 520 570 760 790"
          stroke="#FACC15"
          strokeWidth="1.5"
          strokeDasharray="6 6"
          fill="none"
        />
      </svg>
    </div>
  );
}
