// ============================================================================
// DATOS DEL JUEGO: "EL TALLER SABOTEADO"
// Puedes editar los deseos, agregar chistes locales o agregar stickers de tus amigos.
// ============================================================================

export const AVATARS = [
  { id: 'santa', label: 'Santa', type: 'emoji', value: '🎅' },
  { id: 'elf', label: 'Duende', type: 'emoji', value: '🧝' },
  { id: 'reindeer', label: 'Reno', type: 'emoji', value: '🦌' },
  { id: 'snowman', label: 'Muñeco', type: 'emoji', value: '⛄' },
  { id: 'ginger', label: 'Galleta', type: 'emoji', value: '🍪' },
  { id: 'tree', label: 'Pino', type: 'emoji', value: '🎄' },
  { id: 'star', label: 'Estrella', type: 'emoji', value: '⭐' },
  { id: 'gift', label: 'Regalo', type: 'emoji', value: '🎁' },
  { id: 'penguin', label: 'Pingüino', type: 'emoji', value: '🐧' },
  { id: 'polar', label: 'Oso', type: 'emoji', value: '🐻‍❄️' },
  { id: 'bell', label: 'Campana', type: 'emoji', value: '🔔' },
  { id: 'mug', label: 'Ponche', type: 'emoji', value: '☕' },
  { id: 'candy', label: 'Bastón', type: 'emoji', value: '🍬' },
  { id: 'angel', label: 'Ángel', type: 'emoji', value: '👼' },
  { id: 'fox', label: 'Zorro', type: 'emoji', value: '🦊' },
  { id: 'cat', label: 'Gato', type: 'emoji', value: '🐱' },
  // 💡 PARA AGREGAR STICKERS DE TUS AMIGOS:
  // 1. Guarda sus fotos recortadas (PNG o JPG) en la carpeta: public/stickers/
  // 2. Descomenta y edita líneas como esta:
  // { id: 'amigo1', label: 'Juan', type: 'image', value: '/stickers/juan.png' },
];

export const PROMPTS = [
  'El tío que siempre pregunta "¿y la novia/el novio?" pide un regalo para la cena.',
  'Un niño pidió algo que haga enojar a sus papás en menos de 5 minutos.',
  'El vecino que nunca coopera para la posada quiere un regalo inolvidable.',
  'Alguien que llega crudo a la comida de Navidad pide un kit de supervivencia.',
  'El jefe que te manda mensajes el 24 de diciembre a las 11 PM espera su regalo.',
  'Un regalo perfecto para el intercambio de $100 pesos que parezca de $10,000.',
  'El primo presumido que solo habla de sus terrenos pide algo a su altura.',
  'Un regalo para la persona de esta sala que SIEMPRE llega tarde.',
  'El perro de la casa que se robó los tamales merece su propio regalo.',
  'Alguien que dijo "este año sí voy al gym" en enero pide algo motivador.',
  'Un regalo para el amigo que solo vino a la posada por el ponche y la comida.',
  'La tía que manda piolines de "Buenos días" al grupo familiar pide algo moderno.',
  'Un niño muy listo pidió algo para no tener que hacer tarea nunca más.',
  'Un regalo ideal para romper el hielo cuando se acaba el tema en la cena.',
  'El DJ de la posada que solo pone las mismas 3 canciones pide una mejora.',
  'Un regalo sospechosamente útil para escapar de una plática aburrida.',
  'Tu ex te mandó "Feliz Navidad" y Santa te ayuda a mandarle un regalito.',
  'Un regalo que jamás, bajo ninguna circunstancia, le darías a tu suegra.',
  'El que siempre rompe la piñata al primer golpe pide un nuevo desafío.',
  'Un regalo de último minuto comprado en el OXXO el 24 a las 9 de la noche.',
  'Alguien que jura que "ya no va a tomar" esta Navidad pide un amuleto.',
  'Un regalo para el que se queda dormido antes de las 12 en Nochebuena.',
  'Un niño pidió un dinosaurio real; ¿qué le manda Santa en su lugar?',
  'El regalo más ridículo que alguien podría presumir en historias de Instagram.',
  'Un regalo para sobrevivir a la cuesta de enero sin llorar.',
  'El amigo que siempre dice "yo invito" pero nunca saca la cartera pide algo.',
  'Un regalo mágico para que los tamales nunca se enfríen.',
  'Santa se quedó sin presupuesto; inventa un regalo improvisado con cosas de la cocina.',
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
  'Una planta de plástico que necesita agua',
  'Un peluche con ojos que te siguen',
  'Un kit de ponche sin piquete',
  'Unos tenis dos tallas más chicos',
];

export function shuffle(array) {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
