export interface QuizArenaOption {
  label: string;
  emoji?: string;
}

export interface QuizArenaQuestion {
  id: string;
  category: 'Cultura General' | 'Matemáticas' | 'Inglés' | 'Planetas' | 'Cuerpo Humano' | 'Naturaleza';
  promptEs: string;
  iconEmoji: string;
  options: [QuizArenaOption, QuizArenaOption, QuizArenaOption, QuizArenaOption];
  correctIndex: 0 | 1 | 2 | 3;
}

export const QUIZ_ARENA_QUESTIONS: QuizArenaQuestion[] = [
  // CULTURA GENERAL
  {
    id: 'cg-continentes',
    category: 'Cultura General',
    promptEs: '¿Cuántos continentes hay en la Tierra?',
    iconEmoji: '🌍',
    options: [
      { label: '5', emoji: '🖐️' },
      { label: '6', emoji: '🌏' },
      { label: '9', emoji: '🧭' },
      { label: '4', emoji: '🗺️' },
    ],
    correctIndex: 1,
  },
  {
    id: 'cg-arcoiris',
    category: 'Cultura General',
    promptEs: '¿Cuántos colores clásicos tiene el arcoíris?',
    iconEmoji: '🌈',
    options: [
      { label: '5', emoji: '🎨' },
      { label: '7', emoji: '🌈' },
      { label: '10', emoji: '✨' },
      { label: '3', emoji: '🖌️' },
    ],
    correctIndex: 1,
  },
  {
    id: 'cg-oceano',
    category: 'Cultura General',
    promptEs: '¿Cuál es el océano más grande del mundo?',
    iconEmoji: '🌊',
    options: [
      { label: 'Pacífico', emoji: '🐋' },
      { label: 'Atlántico', emoji: '⛵' },
      { label: 'Índico', emoji: '🐠' },
      { label: 'Ártico', emoji: '🧊' },
    ],
    correctIndex: 0,
  },
  {
    id: 'cg-primavera',
    category: 'Cultura General',
    promptEs: '¿En qué estación florecen más las plantas?',
    iconEmoji: '🌸',
    options: [
      { label: 'Invierno', emoji: '❄️' },
      { label: 'Otoño', emoji: '🍂' },
      { label: 'Primavera', emoji: '🌷' },
      { label: 'Medianoche', emoji: '🌙' },
    ],
    correctIndex: 2,
  },
  {
    id: 'cg-abecedario',
    category: 'Cultura General',
    promptEs: '¿Con qué letra empieza la palabra "Aventura"?',
    iconEmoji: '📖',
    options: [
      { label: 'Letra E', emoji: '🔤' },
      { label: 'Letra A', emoji: '🅰️' },
      { label: 'Letra V', emoji: '✏️' },
      { label: 'Letra Z', emoji: '📝' },
    ],
    correctIndex: 1,
  },
  {
    id: 'cg-instrumento',
    category: 'Cultura General',
    promptEs: '¿Cuál de estos es un instrumento musical de cuerdas?',
    iconEmoji: '🎵',
    options: [
      { label: 'Tambor', emoji: '🥁' },
      { label: 'Flauta', emoji: '🪈' },
      { label: 'Guitarra', emoji: '🎸' },
      { label: 'Trompeta', emoji: '🎺' },
    ],
    correctIndex: 2,
  },
  {
    id: 'cg-bandera',
    category: 'Cultura General',
    promptEs: '¿Qué fruta aparece en esta pantalla gigante?',
    iconEmoji: '🍉',
    options: [
      { label: 'Sandía', emoji: '🍉' },
      { label: 'Manzana', emoji: '🍎' },
      { label: 'Plátano', emoji: '🍌' },
      { label: 'Uvas', emoji: '🍇' },
    ],
    correctIndex: 0,
  },
  {
    id: 'cg-brujula',
    category: 'Cultura General',
    promptEs: '¿Por dónde sale el Sol cada mañana?',
    iconEmoji: '🌅',
    options: [
      { label: 'El Oeste', emoji: '🌆' },
      { label: 'El Este', emoji: '☀️' },
      { label: 'El Sur', emoji: '🧭' },
      { label: 'El Norte', emoji: '❄️' },
    ],
    correctIndex: 1,
  },
  {
    id: 'cg-abejas',
    category: 'Naturaleza',
    promptEs: '¿Qué alimento dulce fabrican las abejas?',
    iconEmoji: '🐝',
    options: [
      { label: 'Queso', emoji: '🧀' },
      { label: 'Miel', emoji: '🍯' },
      { label: 'Pan', emoji: '🍞' },
      { label: 'Sopa', emoji: '🥣' },
    ],
    correctIndex: 1,
  },
  {
    id: 'cg-mamifero',
    category: 'Naturaleza',
    promptEs: '¿Cuál es el animal terrestre más rápido?',
    iconEmoji: '🐾',
    options: [
      { label: 'Tortuga', emoji: '🐢' },
      { label: 'Guepardo', emoji: '🐆' },
      { label: 'Pingüino', emoji: '🐧' },
      { label: 'Koala', emoji: '🐨' },
    ],
    correctIndex: 1,
  },
  {
    id: 'cg-arana',
    category: 'Naturaleza',
    promptEs: '¿Cuántas patas tiene una araña?',
    iconEmoji: '🕷️',
    options: [
      { label: '6 patas', emoji: '🐜' },
      { label: '4 patas', emoji: '🐶' },
      { label: '8 patas', emoji: '🕷️' },
      { label: '2 patas', emoji: '🦜' },
    ],
    correctIndex: 2,
  },
  {
    id: 'cg-plantas',
    category: 'Naturaleza',
    promptEs: '¿Qué necesitan las plantas para hacer su alimento?',
    iconEmoji: '🌱',
    options: [
      { label: 'Luz solar', emoji: '☀️' },
      { label: 'Hielo', emoji: '🧊' },
      { label: 'Sal', emoji: '🧂' },
      { label: 'Plástico', emoji: '🥤' },
    ],
    correctIndex: 0,
  },

  // MATEMÁTICAS
  {
    id: 'mat-8x5',
    category: 'Matemáticas',
    promptEs: '¿Cuánto es 8 × 5?',
    iconEmoji: '🧮',
    options: [
      { label: '35', emoji: '🔵' },
      { label: '40', emoji: '⭐' },
      { label: '45', emoji: '🟢' },
      { label: '30', emoji: '🟣' },
    ],
    correctIndex: 1,
  },
  {
    id: 'mat-24mas16',
    category: 'Matemáticas',
    promptEs: '¿Cuánto es 24 + 16?',
    iconEmoji: '➕',
    options: [
      { label: '38', emoji: '🟧' },
      { label: '42', emoji: '🟦' },
      { label: '40', emoji: '🎯' },
      { label: '30', emoji: '🟨' },
    ],
    correctIndex: 2,
  },
  {
    id: 'mat-pentagono',
    category: 'Matemáticas',
    promptEs: '¿Cuántos lados tiene un pentágono?',
    iconEmoji: '📐',
    options: [
      { label: '4 lados', emoji: '🟦' },
      { label: '5 lados', emoji: '⬟' },
      { label: '6 lados', emoji: '🛑' },
      { label: '3 lados', emoji: '🔺' },
    ],
    correctIndex: 1,
  },
  {
    id: 'mat-desigualdad',
    category: 'Matemáticas',
    promptEs: 'Si x + 4 > 10, ¿qué valor SÍ funciona para x?',
    iconEmoji: '⚖️',
    options: [
      { label: 'x = 3', emoji: '1️⃣' },
      { label: 'x = 6', emoji: '6️⃣' },
      { label: 'x = 8', emoji: '🏆' },
      { label: 'x = 5', emoji: '5️⃣' },
    ],
    correctIndex: 2,
  },
  {
    id: 'mat-mitad',
    category: 'Matemáticas',
    promptEs: '¿Cuál es la mitad de 50?',
    iconEmoji: '🍕',
    options: [
      { label: '25', emoji: '✨' },
      { label: '20', emoji: '🍏' },
      { label: '30', emoji: '🎈' },
      { label: '15', emoji: '🧁' },
    ],
    correctIndex: 0,
  },
  {
    id: 'mat-horas',
    category: 'Matemáticas',
    promptEs: '¿Cuántos minutos tiene 1 hora?',
    iconEmoji: '⏰',
    options: [
      { label: '30 min', emoji: '🕒' },
      { label: '100 min', emoji: '💯' },
      { label: '60 min', emoji: '⏰' },
      { label: '24 min', emoji: '☀️' },
    ],
    correctIndex: 2,
  },

  // INGLÉS
  {
    id: 'en-blue',
    category: 'Inglés',
    promptEs: '¿Cómo se dice "Estrella" en inglés?',
    iconEmoji: '🇬🇧',
    options: [
      { label: 'Moon', emoji: '🌙' },
      { label: 'Star', emoji: '⭐' },
      { label: 'Cloud', emoji: '☁️' },
      { label: 'Sun', emoji: '☀️' },
    ],
    correctIndex: 1,
  },
  {
    id: 'en-parrot',
    category: 'Inglés',
    promptEs: '¿Qué animal es un "Parrot" en español?',
    iconEmoji: '🦜',
    options: [
      { label: 'Gato', emoji: '🐱' },
      { label: 'Perro', emoji: '🐶' },
      { label: 'Loro', emoji: '🦜' },
      { label: 'Pez', emoji: '🐠' },
    ],
    correctIndex: 2,
  },
  {
    id: 'en-water',
    category: 'Inglés',
    promptEs: '¿Cómo se dice "Agua" en inglés?',
    iconEmoji: '💧',
    options: [
      { label: 'Fire', emoji: '🔥' },
      { label: 'Water', emoji: '💧' },
      { label: 'Tree', emoji: '🌳' },
      { label: 'Wind', emoji: '💨' },
    ],
    correctIndex: 1,
  },
  {
    id: 'en-apple',
    category: 'Inglés',
    promptEs: '¿Qué color es "Yellow" en español?',
    iconEmoji: '🎨',
    options: [
      { label: 'Azul', emoji: '🔵' },
      { label: 'Rojo', emoji: '🔴' },
      { label: 'Amarillo', emoji: '🟡' },
      { label: 'Verde', emoji: '🟢' },
    ],
    correctIndex: 2,
  },
  {
    id: 'en-happy',
    category: 'Inglés',
    promptEs: '¿Qué significa "Happy" en español?',
    iconEmoji: '😄',
    options: [
      { label: 'Feliz', emoji: '😄' },
      { label: 'Dormido', emoji: '😴' },
      { label: 'Rápido', emoji: '⚡' },
      { label: 'Frío', emoji: '🥶' },
    ],
    correctIndex: 0,
  },

  // PLANETAS
  {
    id: 'pl-jupiter',
    category: 'Planetas',
    promptEs: '¿Cuál es el planeta más grande del Sistema Solar?',
    iconEmoji: '🪐',
    options: [
      { label: 'Marte', emoji: '🔴' },
      { label: 'Júpiter', emoji: '🟠' },
      { label: 'Mercurio', emoji: '⚪' },
      { label: 'Venus', emoji: '💛' },
    ],
    correctIndex: 1,
  },
  {
    id: 'pl-rojo',
    category: 'Planetas',
    promptEs: '¿A qué planeta se le conoce como el "Planeta Rojo"?',
    iconEmoji: '🚀',
    options: [
      { label: 'Tierra', emoji: '🌍' },
      { label: 'Marte', emoji: '🔴' },
      { label: 'Neptuno', emoji: '🔵' },
      { label: 'Saturno', emoji: '🪐' },
    ],
    correctIndex: 1,
  },
  {
    id: 'pl-anillos',
    category: 'Planetas',
    promptEs: '¿Qué planeta es famoso por sus grandes anillos brillantes?',
    iconEmoji: '✨',
    options: [
      { label: 'Saturno', emoji: '🪐' },
      { label: 'Mercurio', emoji: '🪨' },
      { label: 'Venus', emoji: '🌟' },
      { label: 'Tierra', emoji: '🌎' },
    ],
    correctIndex: 0,
  },
  {
    id: 'pl-sol',
    category: 'Planetas',
    promptEs: '¿Qué es el Sol en realidad?',
    iconEmoji: '☀️',
    options: [
      { label: 'Un planeta', emoji: '🪐' },
      { label: 'Una estrella', emoji: '⭐' },
      { label: 'Un cometa', emoji: '☄️' },
      { label: 'Una luna', emoji: '🌙' },
    ],
    correctIndex: 1,
  },

  // CUERPO HUMANO
  {
    id: 'ch-corazon',
    category: 'Cuerpo Humano',
    promptEs: '¿Qué órgano bombea sangre a todo tu cuerpo?',
    iconEmoji: '❤️',
    options: [
      { label: 'Corazón', emoji: '❤️' },
      { label: 'Estómago', emoji: '🍎' },
      { label: 'Pulmón', emoji: '🫁' },
      { label: 'Hígado', emoji: '🩺' },
    ],
    correctIndex: 0,
  },
  {
    id: 'ch-pulmones',
    category: 'Cuerpo Humano',
    promptEs: '¿Qué órganos usamos para respirar aire?',
    iconEmoji: '🫁',
    options: [
      { label: 'Riñones', emoji: '🧬' },
      { label: 'Pulmones', emoji: '🫁' },
      { label: 'Dientes', emoji: '🦷' },
      { label: 'Huesos', emoji: '🦴' },
    ],
    correctIndex: 1,
  },
  {
    id: 'ch-sentidos',
    category: 'Cuerpo Humano',
    promptEs: '¿Con qué órgano pensamos, recordamos y aprendemos?',
    iconEmoji: '🧠',
    options: [
      { label: 'Cerebro', emoji: '🧠' },
      { label: 'Rodilla', emoji: '🦵' },
      { label: 'Oreja', emoji: '👂' },
      { label: 'Estómago', emoji: '🍽️' },
    ],
    correctIndex: 0,
  },
  {
    id: 'ch-huesos',
    category: 'Cuerpo Humano',
    promptEs: '¿Qué mineral de la leche ayuda a fortalecer los huesos?',
    iconEmoji: '🦴',
    options: [
      { label: 'Calcio', emoji: '🥛' },
      { label: 'Azúcar', emoji: '🍬' },
      { label: 'Arena', emoji: '🏖️' },
      { label: 'Carbón', emoji: '🪨' },
    ],
    correctIndex: 0,
  },
];
