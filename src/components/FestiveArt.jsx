import React from 'react';

/**
 * Rama de pino con esferas colgantes que se mecen suavemente (inspirada en Ref. 3)
 */
export function HangingOrnaments({ className = '' }) {
  return (
    <svg
      className={`art-hanging-ornaments ${className}`}
      viewBox="0 0 260 190"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Rama principal */}
      <path
        d="M-10 42 C 55 44, 120 34, 215 16"
        stroke="#8B5A2B"
        strokeWidth="5"
        strokeLinecap="round"
      />
      {/* Agujas de pino */}
      <g stroke="#1B9C5A" strokeWidth="3" strokeLinecap="round">
        <path d="M22 40 L8 18 M34 39 L24 14 M48 38 L42 12 M64 36 L60 10 M80 34 L78 8" />
        <path d="M98 31 L100 6 M116 28 L122 4 M136 25 L146 3 M158 22 L170 4 M182 19 L196 6" />
        <path d="M30 42 L20 62 M54 40 L48 60 M82 36 L80 56 M112 32 L114 52 M146 26 L152 46" />
      </g>
      <g stroke="#34D399" strokeWidth="2" strokeLinecap="round" opacity="0.75">
        <path d="M28 39 L18 22 M58 36 L52 16 M90 32 L90 12 M126 26 L134 10 M168 20 L180 8" />
      </g>

      {/* Esfera 1 - Roja con rayas */}
      <g className="ornament-sway sway-1">
        <line x1="48" y1="39" x2="48" y2="88" stroke="#F7D06B" strokeWidth="1.8" />
        <rect x="43" y="85" width="10" height="6" rx="2" fill="#F5A623" />
        <circle cx="48" cy="112" r="22" fill="#E63946" />
        <path d="M28 106 Q48 114 68 106" stroke="#F7D06B" strokeWidth="3" fill="none" />
        <path d="M28 118 Q48 126 68 118" stroke="#FFFFFF" strokeWidth="2.5" fill="none" opacity="0.85" />
        <circle cx="41" cy="102" r="4" fill="#FFFFFF" opacity="0.35" />
      </g>

      {/* Esfera 2 - Dorada con estrella */}
      <g className="ornament-sway sway-2">
        <line x1="112" y1="30" x2="112" y2="112" stroke="#F7D06B" strokeWidth="1.8" />
        <rect x="107" y="109" width="10" height="6" rx="2" fill="#E63946" />
        <ellipse cx="112" cy="136" rx="18" ry="22" fill="#F5A623" />
        <path d="M112 123 L115 132 L124 132 L117 137 L119 146 L112 141 L105 146 L107 137 L100 132 L109 132 Z" fill="#FFF8E1" />
      </g>

      {/* Esfera 3 - Azul celeste */}
      <g className="ornament-sway sway-3">
        <line x1="176" y1="22" x2="176" y2="76" stroke="#F7D06B" strokeWidth="1.8" />
        <rect x="171" y="73" width="10" height="6" rx="2" fill="#F5A623" />
        <circle cx="176" cy="96" r="18" fill="#38BDF8" />
        <circle cx="176" cy="96" r="9" stroke="#FFFFFF" strokeWidth="2.5" strokeDasharray="3 4" fill="none" />
        <circle cx="170" cy="88" r="3.5" fill="#FFFFFF" opacity="0.45" />
      </g>
    </svg>
  );
}

/**
 * Campanas doradas con muérdago y hojas (inspirada en Ref. 1)
 */
export function FestiveBells({ className = '' }) {
  return (
    <svg
      className={`art-festive-bells ${className}`}
      viewBox="0 0 140 76"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Hojas verdes laterales */}
      <path d="M70 24 C45 6, 20 12, 8 28 C26 32, 48 34, 70 24 Z" fill="#16A34A" />
      <path d="M70 24 C95 6, 120 12, 132 28 C114 32, 92 34, 70 24 Z" fill="#16A34A" />
      <path d="M70 26 C48 22, 30 30, 18 44 C36 44, 54 38, 70 26 Z" fill="#22C55E" />
      <path d="M70 26 C92 22, 110 30, 122 44 C104 44, 86 38, 70 26 Z" fill="#22C55E" />

      {/* Campana izquierda */}
      <g transform="rotate(-14 56 36)">
        <path
          d="M42 54 C42 36, 48 26, 58 26 C68 26, 74 36, 74 54 L78 60 L38 60 Z"
          fill="#F59E0B"
        />
        <path d="M48 54 C48 40, 52 32, 57 30" stroke="#FDE68A" strokeWidth="3" strokeLinecap="round" />
        <circle cx="58" cy="63" r="5" fill="#D97706" />
      </g>

      {/* Campana derecha */}
      <g transform="rotate(14 84 36)">
        <path
          d="M66 54 C66 36, 72 26, 82 26 C92 26, 98 36, 98 54 L102 60 L62 60 Z"
          fill="#FBBF24"
        />
        <path d="M73 54 C73 40, 77 32, 82 30" stroke="#FEF3C7" strokeWidth="3" strokeLinecap="round" />
        <circle cx="82" cy="63" r="5" fill="#D97706" />
      </g>

      {/* Moño rojo y bayas centrales */}
      <circle cx="62" cy="24" r="6" fill="#E63946" />
      <circle cx="78" cy="24" r="6" fill="#E63946" />
      <circle cx="70" cy="19" r="7" fill="#DC2626" />
      <circle cx="68" cy="17" r="2" fill="#FCA5A5" />
    </svg>
  );
}

/**
 * Paisaje invernal inferior: colinas de nieve blanca, pinos flat-vector y regalos (Refs. 1 y 3)
 */
export function WinterLandscape({ className = '' }) {
  return (
    <div className={`winter-landscape ${className}`} aria-hidden="true">
      <svg
        viewBox="0 0 1440 210"
        preserveAspectRatio="none"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Colina trasera celeste suave */}
        <path
          d="M0 135 Q 240 75, 520 125 T 1040 115 T 1440 130 L 1440 210 L 0 210 Z"
          fill="#D6ECFA"
          opacity="0.32"
        />

        {/* Pinos izquierda */}
        <g transform="translate(54, 48)">
          <polygon points="34,0 64,52 4,52" fill="#15803D" />
          <polygon points="34,26 70,84 -2,84" fill="#166534" />
          <polygon points="34,54 76,118 -8,118" fill="#14532D" />
          <circle cx="24" cy="48" r="4" fill="#FBBF24" />
          <circle cx="46" cy="70" r="4.5" fill="#E63946" />
          <circle cx="26" cy="96" r="4.5" fill="#38BDF8" />
          <circle cx="48" cy="102" r="4" fill="#FBBF24" />
          <polygon points="34,-10 37,-2 45,-2 39,3 41,11 34,6 27,11 29,3 23,-2 31,-2" fill="#FBBF24" />
        </g>

        {/* Pino pequeño izquierda */}
        <g transform="translate(148, 88)">
          <polygon points="22,0 44,44 0,44" fill="#16A34A" />
          <polygon points="22,24 48,74 -4,74" fill="#15803D" />
        </g>

        {/* Regalo rojo/amarillo derecha */}
        <g transform="translate(1210, 102)">
          <rect x="0" y="14" width="44" height="38" rx="5" fill="#E63946" />
          <rect x="18" y="14" width="8" height="38" fill="#FBBF24" />
          <rect x="-3" y="10" width="50" height="9" rx="3" fill="#DC2626" />
          <path d="M22 10 C12 -2, 6 6, 16 10 M22 10 C32 -2, 38 6, 28 10" stroke="#FBBF24" strokeWidth="3.5" strokeLinecap="round" />
        </g>

        {/* Pinos derecha */}
        <g transform="translate(1285, 38)">
          <polygon points="40,0 74,56 6,56" fill="#16A34A" />
          <polygon points="40,30 82,92 -2,92" fill="#15803D" />
          <polygon points="40,62 90,128 -10,128" fill="#166534" />
          <circle cx="32" cy="48" r="4.5" fill="#E63946" />
          <circle cx="54" cy="76" r="4.5" fill="#FBBF24" />
          <circle cx="24" cy="102" r="5" fill="#FBBF24" />
          <circle cx="58" cy="108" r="4.5" fill="#38BDF8" />
          <polygon points="40,-10 43,-2 51,-2 45,3 47,11 40,6 33,11 35,3 29,-2 37,-2" fill="#FBBF24" />
        </g>

        {/* Colina frontal de nieve blanca nítida */}
        <path
          d="M0 162 Q 300 118, 680 156 T 1440 144 L 1440 210 L 0 210 Z"
          fill="#FFFFFF"
        />
      </svg>
    </div>
  );
}

/**
 * Ilustración de regalo navideño limpio para el hero y tarjetas
 */
export function GiftBoxIcon({ size = 44, color = '#E63946', ribbon = '#FBBF24' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <rect x="10" y="24" width="44" height="32" rx="7" fill={color} />
      <rect x="6" y="17" width="52" height="11" rx="4" fill={color} />
      <rect x="6" y="17" width="52" height="11" rx="4" fill="#FFFFFF" opacity="0.16" />
      <rect x="28" y="17" width="8" height="39" fill={ribbon} />
      <rect x="10" y="36" width="44" height="6" fill={ribbon} opacity="0.85" />
      <path
        d="M32 17 C22 4, 12 10, 22 17 M32 17 C42 4, 52 10, 42 17"
        stroke={ribbon}
        strokeWidth="4.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Personajes animados minimalistas generados con Nano Banana (PNG transparentes)
 */
export function SantaCharacter({ size = 120, className = '' }) {
  return (
    <img
      src="/characters/santa.png"
      alt="Santa Claus"
      width={size}
      height={size}
      className={`char-art char-santa ${className}`}
      draggable="false"
    />
  );
}

export function GrinchCharacter({ size = 120, className = '' }) {
  return (
    <img
      src="/characters/grinch.png"
      alt="El Grinch"
      width={size}
      height={size}
      className={`char-art char-grinch ${className}`}
      draggable="false"
    />
  );
}
