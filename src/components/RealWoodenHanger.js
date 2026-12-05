'use client';

export default function RealWoodenHanger({ className = '' }) {
  return (
    <svg
      viewBox="0 0 220 135"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`select-none pointer-events-none ${className}`}
      aria-hidden="true"
    >
      <defs>
        {/* Kilau Logam Stainless Kawat Pengait */}
        <linearGradient id="wireChrome" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#64748b" />
          <stop offset="35%" stopColor="#f8fafc" />
          <stop offset="65%" stopColor="#475569" />
          <stop offset="100%" stopColor="#cbd5e1" />
        </linearGradient>

        {/* Tekstur Kayu Cokelat Hangat (Warm Cedar / Mahogany) */}
        <linearGradient id="naturalWood" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#A65E32" />
          <stop offset="28%" stopColor="#8C4820" />
          <stop offset="55%" stopColor="#B86B3B" />
          <stop offset="82%" stopColor="#7A3B16" />
          <stop offset="100%" stopColor="#5C2B0E" />
        </linearGradient>

        {/* Highlight Cahaya pada Pundak Atas Kayu */}
        <linearGradient id="woodTopRim" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#E39A6B" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#8C4820" stopOpacity="0" />
        </linearGradient>

        {/* Bayangan Halus Gantungan */}
        <filter id="hangerShadow" x="-15%" y="-15%" width="130%" height="140%">
          <feDropShadow dx="0" dy="5" stdDeviation="4" floodColor="#0f172a" floodOpacity="0.28" />
        </filter>
      </defs>

      <g filter="url(#hangerShadow)">
        {/* Kait Kawat Baja Melingkar Memeluk Pipa */}
        <path
          d="M110 51 L110 14 C110 4, 125 4, 125 14 C125 20, 121 23, 117 24"
          stroke="url(#wireChrome)"
          strokeWidth="3.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Ring Leher Logam Kecil */}
        <rect
          x="105.5"
          y="47"
          width="9"
          height="5"
          rx="2"
          fill="#64748b"
        />

        {/* Badan Kayu Melengkung Realistis */}
        <path
          d="M110 51 C96 51, 88 61, 68 72 L15 100 C8 104, 8 113, 16 115 L36 119 C42 120, 47 117, 52 113 L92 84 C103 76, 117 76, 128 84 L168 113 C173 117, 178 120, 184 119 L204 115 C212 113, 212 104, 205 100 L152 72 C132 61, 124 51, 110 51 Z"
          fill="url(#naturalWood)"
          stroke="#4A2109"
          strokeWidth="1.2"
        />

        {/* Pantulan Cahaya Atas Pundak Kayu */}
        <path
          d="M110 52.5 C97 52.5, 89 62, 69 73 L17 101"
          stroke="url(#woodTopRim)"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M110 52.5 C123 52.5, 131 62, 151 73 L203 101"
          stroke="url(#woodTopRim)"
          strokeWidth="2"
          strokeLinecap="round"
        />

        {/* Garis Serat Kayu Halus */}
        <path
          d="M65 82 Q110 64 155 82"
          stroke="#4A2109"
          strokeOpacity="0.3"
          strokeWidth="1.1"
          fill="none"
        />
        <path
          d="M45 96 Q110 71 175 96"
          stroke="#4A2109"
          strokeOpacity="0.22"
          strokeWidth="1"
          fill="none"
        />
      </g>
    </svg>
  );
}