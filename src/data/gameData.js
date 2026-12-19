// ============================================================================
// DATOS DEL JUEGO: "EL TALLER SABOTEADO" — 3 MODOS (ESCRIBIR, DIBUJAR, FOTO)
// Cada reto tiene:
//   - prompt: La consigna exacta que ven los Duendes (y que sale en TV al revelar).
//   - hint:   La pista indirecta que recibe el Grinch para que tenga que improvisar.
// ============================================================================

export const GAME_MODES = {
  TEXT: 'TEXT',
  DRAW: 'DRAW',
  PHOTO: 'PHOTO',
};

export const MODE_ORDER = [GAME_MODES.TEXT, GAME_MODES.DRAW, GAME_MODES.PHOTO];

export const MODE_META = {
  TEXT: {
    label: 'Escribir',
    title: 'Regalo Escrito',
    tvHint: 'Todos están escribiendo su regalo en secreto...',
  },
  DRAW: {
    label: 'Dibujo',
    title: 'Reto de Dibujo',
    tvHint: 'Todos están dibujando en su celular...',
  },
  PHOTO: {
    label: 'Foto',
    title: 'Reto de Gesto en Foto',
    tvHint: 'Todos se están tomando una foto haciendo un gesto...',
  },
};

export const TEXT_PROMPTS = [
  {
    prompt: 'El tío que siempre pregunta "¿y la novia/el novio?" pide un regalo para la cena.',
    hint: 'Pista: Escribe un regalo gracioso para un familiar incómodo en la cena.',
  },
  {
    prompt: 'Un niño pidió algo que haga enojar a sus papás en menos de 5 minutos.',
    hint: 'Pista: Escribe un regalo ruidoso, molesto o caótico para regalar en Navidad.',
  },
  {
    prompt: 'Un regalo perfecto para el intercambio de $100 pesos que parezca de $10,000.',
    hint: 'Pista: Escribe un regalo barato o ingenioso para un intercambio.',
  },
  {
    prompt: 'Alguien que llega crudo a la comida de Navidad pide un kit de supervivencia.',
    hint: 'Pista: Escribe un regalo relacionado con fiesta, comida o recuperación.',
  },
  {
    prompt: 'El jefe que te manda mensajes el 24 de diciembre a las 11 PM espera su regalo.',
    hint: 'Pista: Escribe un regalo pasivo-agresivo para alguien del trabajo.',
  },
  {
    prompt: 'Un regalo para la persona de esta sala que SIEMPRE llega tarde.',
    hint: 'Pista: Escribe un regalo para alguien despistado o impuntual.',
  },
  {
    prompt: 'El perro de la casa que se robó los tamales merece su propio regalo.',
    hint: 'Pista: Escribe un regalo gracioso relacionado con comida navideña o mascotas.',
  },
  {
    prompt: 'Un regalo de último minuto comprado en el OXXO el 24 a las 9 de la noche.',
    hint: 'Pista: Escribe un regalo improvisado de tienda de conveniencia.',
  },
  {
    prompt: 'Un regalo que jamás, bajo ninguna circunstancia, le darías a tu suegra.',
    hint: 'Pista: Escribe un regalo pésimo o muy arriesgado para alguien exigente.',
  },
  {
    prompt: 'Tu ex te mandó "Feliz Navidad" y Santa te ayuda a mandarle un regalito.',
    hint: 'Pista: Escribe un regalo sarcástico para alguien de tu pasado.',
  },
  {
    prompt: 'El amigo que siempre dice "yo invito" pero nunca saca la cartera pide algo.',
    hint: 'Pista: Escribe un regalo relacionado con dinero o ahorros.',
  },
  {
    prompt: 'Santa se quedó sin presupuesto; inventa un regalo con cosas de la cocina.',
    hint: 'Pista: Escribe un regalo hecho con objetos caseros.',
  },
];

export const DRAW_PROMPTS = [
  {
    prompt: 'Dibuja un reno atrapado en el tráfico del 24 de diciembre.',
    hint: 'Pista: Dibuja algo con un animal navideño o un vehículo.',
  },
  {
    prompt: 'Dibuja a Santa Claus haciendo dieta después de comerse 12 tamales.',
    hint: 'Pista: Dibuja a un personaje navideño con comida.',
  },
  {
    prompt: 'Dibuja el peor suéter navideño de la historia.',
    hint: 'Pista: Dibuja una prenda de ropa invernal muy llamativa.',
  },
  {
    prompt: 'Dibuja una piñata que cobró vida y está persiguiendo a los invitados.',
    hint: 'Pista: Dibuja algo de una posada mexicana con mucha acción.',
  },
  {
    prompt: 'Dibuja un muñeco de nieve derritiéndose en la playa.',
    hint: 'Pista: Dibuja algo que mezcle frío navideño con calor.',
  },
  {
    prompt: 'Dibuja un árbol de Navidad decorado con puras cosas raras.',
    hint: 'Pista: Dibuja una decoración navideña clásica pero muy rara.',
  },
  {
    prompt: 'Dibuja al Grinch intentando colarse por una chimenea muy apretada.',
    hint: 'Pista: Dibuja a alguien entrando a una casa en Navidad.',
  },
  {
    prompt: 'Dibuja el regalo misterioso más sospechoso debajo del pino.',
    hint: 'Pista: Dibuja una caja o paquete navideño con algo raro.',
  },
  {
    prompt: 'Dibuja a alguien bailando después de tomarse 4 vasos de ponche con piquete.',
    hint: 'Pista: Dibuja una persona festejando en una fiesta navideña.',
  },
  {
    prompt: 'Dibuja a Santa entregando regalos en motoneta porque se descompuso el trineo.',
    hint: 'Pista: Dibuja un transporte navideño improvisado.',
  },
];

// En PHOTO_PROMPTS, "{PLAYER}" se reemplaza automáticamente por el nombre de alguien de la sala
export const PHOTO_PROMPTS = [
  {
    prompt: 'Vas al baño y descubres que {PLAYER} está ahí sentado, y pones la siguiente cara...',
    hint: 'Pista: Tómate una foto poniendo cara de susto extremo o incomodidad total.',
  },
  {
    prompt: 'Abres el regalo del intercambio que te dio {PLAYER} y son unos calcetines usados. Tu cara:',
    hint: 'Pista: Tómate una foto fingiendo felicidad pero con decepción por dentro.',
  },
  {
    prompt: '{PLAYER} te acaba de contar el chisme más fuerte de toda la posada. Tu reacción:',
    hint: 'Pista: Tómate una foto poniendo cara de impacto o chisme buenísimo.',
  },
  {
    prompt: 'Le diste un trago al ponche que preparó {PLAYER} y estaba puro alcohol. Tu cara:',
    hint: 'Pista: Tómate una foto haciendo gesto de algo muy fuerte o ácido.',
  },
  {
    prompt: '{PLAYER} rompió la piñata y te cayó un dulce directo en la frente. Tu cara:',
    hint: 'Pista: Tómate una foto con expresión de dolor dramático o sorpresa.',
  },
  {
    prompt: 'Te piden cantar la letanía de la posada a dueto con {PLAYER} frente a todos. Tu cara:',
    hint: 'Pista: Tómate una foto con expresión de pena, nervios o cantando.',
  },
  {
    prompt: 'Descubres que {PLAYER} se comió el último tamal que habías apartado. Tu cara:',
    hint: 'Pista: Tómate una foto mostrando indignación o enojo dramático.',
  },
  {
    prompt: '{PLAYER} te dice que él paga toda la cena de Navidad. Tu cara:',
    hint: 'Pista: Tómate una foto con cara de emoción exagerada o desconfianza.',
  },
  {
    prompt: 'Intentas convencer a {PLAYER} de que tú NO eres el Grinch. Tu cara más inocente:',
    hint: 'Pista: Tómate una foto poniendo tu mejor cara de "yo no fui".',
  },
  {
    prompt: 'Ya son las 3 AM y {PLAYER} quiere poner otra ronda de karaoke. Tu cara:',
    hint: 'Pista: Tómate una foto con cara de sueño extremo o resignación.',
  },
];

export const BOT_NAMES = [
  'Rodolfo Bot',
  'Duende Pepe',
  'Tío Pancho',
  'Prima Lulú',
  'Galleta Max',
  'Pinocho AI',
  'Estrella Bot',
  'Copo Frío',
  'Ponche Bot',
  'Piñata Max',
];

export const BOT_ANSWERS = [
  'Unos calcetines con olor a ponche',
  'Una taza fea del OXXO con moño',
  'Un vale por 1 abrazo incómodo',
  'Un suéter que pica muchísimo',
  'Un tupper de crema vacío',
  'Un boleto vencido del metro',
  'Una bufanda para el calor',
  'Un calendario del año pasado',
  'Un paquete de carbón gourmet',
  'Una piñata rellena de recibos de luz',
  'Un termo que gotea cuando tomas',
  'Un disco de villancicos en flauta desafinada',
];

// Genera una imagen SVG ligera en dataURL para que los bots participen en Dibujo y Foto
export function generateBotArtwork(mode, botName) {
  const palette = ['#E12D44', '#15803D', '#0E4587', '#D97706', '#7C3AED'];
  const color = palette[botName.length % palette.length];
  if (mode === GAME_MODES.DRAW) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="260" height="220" viewBox="0 0 260 220">
      <rect width="260" height="220" fill="#FFFDF7"/>
      <polygon points="130,28 188,118 72,118" fill="${color}" opacity="0.85"/>
      <polygon points="130,72 204,168 56,168" fill="#15803D" opacity="0.85"/>
      <rect x="118" y="168" width="24" height="28" rx="4" fill="#8B5A2B"/>
      <circle cx="112" cy="112" r="9" fill="#FFD166"/>
      <circle cx="152" cy="138" r="9" fill="#E12D44"/>
      <circle cx="105" cy="148" r="8" fill="#38BDF8"/>
    </svg>`;
    return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
  }
  const initial = (botName || 'B').charAt(0).toUpperCase();
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 240 240">
    <rect width="240" height="240" fill="${color}"/>
    <circle cx="120" cy="110" r="64" fill="#FFFFFF" opacity="0.22"/>
    <circle cx="96" cy="96" r="10" fill="#FFFFFF"/>
    <circle cx="144" cy="96" r="10" fill="#FFFFFF"/>
    <path d="M90 138 Q120 162 150 138" stroke="#FFFFFF" stroke-width="8" stroke-linecap="round" fill="none"/>
    <text x="120" y="214" text-anchor="middle" fill="#FFFFFF" font-family="sans-serif" font-size="22" font-weight="bold">Gesto de ${initial}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function shuffle(array) {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
