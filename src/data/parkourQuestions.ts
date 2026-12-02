import { BODY_ORGANS, ENGLISH_VOCAB_SEEDS, PLANETS_DATA } from './gameContent';
import { QUIZ_ARENA_QUESTIONS } from './quizArenaQuestions';
import { Difficulty, ParkourQuestion } from '../types/game';

export interface ParkourDoorPuzzle {
  id: string;
  clueEs: string;
  leftLabel: string;
  rightLabel: string;
  correctSide: 'left' | 'right';
}

export const PARKOUR_DOOR_PUZZLES: ParkourDoorPuzzle[] = [
  {
    id: 'door-calc',
    clueEs: '🚪 Elige la puerta verdadera: 6 × 4 = ?',
    leftLabel: '24 ⭐',
    rightLabel: '28 ❌',
    correctSide: 'left',
  },
  {
    id: 'door-sun',
    clueEs: '🌞 ¿Qué planeta está más cerca del Sol?',
    leftLabel: 'Saturno 🪐',
    rightLabel: 'Mercurio 🪨',
    correctSide: 'right',
  },
  {
    id: 'door-eng',
    clueEs: '🇬🇧 ¿Cómo se dice "Perro" en inglés?',
    leftLabel: 'Dog 🐶',
    rightLabel: 'Cat 🐱',
    correctSide: 'left',
  },
  {
    id: 'door-body',
    clueEs: '❤️ ¿Qué órgano bombea tu sangre?',
    leftLabel: 'Estómago 🍎',
    rightLabel: 'Corazón ❤️',
    correctSide: 'right',
  },
  {
    id: 'door-sky',
    clueEs: '🌊 ¿Cuál es el océano más grande?',
    leftLabel: 'Pacífico 🐋',
    rightLabel: 'Ártico 🧊',
    correctSide: 'left',
  },
  {
    id: 'door-math2',
    clueEs: '➕ ¿Cuánto es 15 + 15?',
    leftLabel: '25 🍋',
    rightLabel: '30 🎯',
    correctSide: 'right',
  },
  {
    id: 'door-color',
    clueEs: '🎨 ¿Qué significa "Blue" en español?',
    leftLabel: 'Azul 🔵',
    rightLabel: 'Rojo 🔴',
    correctSide: 'left',
  },
  {
    id: 'door-brain',
    clueEs: '🧠 ¿Con qué órgano pensamos y soñamos?',
    leftLabel: 'Hígado 🩺',
    rightLabel: 'Cerebro 🧠',
    correctSide: 'right',
  },
];

function shuffleStrings(arr: string[]): string[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildIntChoices(correct: number): { options: string[]; correctIndex: number } {
  const set = new Set<number>([correct]);
  const deltas = [-6, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 8, 10];
  while (set.size < 4) {
    const d = deltas[Math.floor(Math.random() * deltas.length)];
    const cand = correct + d;
    if (cand > 0) set.add(cand);
  }
  const vals = shuffleStrings(Array.from(set).map((n) => String(n)));
  return { options: vals, correctIndex: vals.indexOf(String(correct)) };
}

export function drawParkourQuestion(usedIds: Set<string>): ParkourQuestion {
  const kindRoll = Math.floor(Math.random() * 5);

  // 1. Fresh dynamic Math puzzle
  if (kindRoll === 0) {
    const mode = Math.floor(Math.random() * 3);
    if (mode === 0) {
      const a = 3 + Math.floor(Math.random() * 7);
      const b = 3 + Math.floor(Math.random() * 7);
      const ans = a * b;
      const { options, correctIndex } = buildIntChoices(ans);
      return {
        id: `pk-mul-${a}-${b}-${Date.now()}`,
        category: 'Matemáticas',
        icon: '🧮',
        prompt: `¡Reto de Salto! ¿Cuánto es ${a} × ${b}?`,
        options,
        correctIndex,
      };
    }
    if (mode === 1) {
      const x = 4 + Math.floor(Math.random() * 11);
      const k = 3 + Math.floor(Math.random() * 9);
      const total = x + k;
      const { options, correctIndex } = buildIntChoices(x);
      return {
        id: `pk-eq-${x}-${k}-${Date.now()}`,
        category: 'Ecuaciones',
        icon: '⚖️',
        prompt: `Si x + ${k} = ${total}, ¿cuánto vale x?`,
        options,
        correctIndex,
      };
    }
    const a = 14 + Math.floor(Math.random() * 25);
    const b = 6 + Math.floor(Math.random() * 19);
    const ans = a + b;
    const { options, correctIndex } = buildIntChoices(ans);
    return {
      id: `pk-add-${a}-${b}-${Date.now()}`,
      category: 'Cálculo',
      icon: '➕',
      prompt: `¿Cuánto es ${a} + ${b}?`,
      options,
      correctIndex,
    };
  }

  // 2. Dynamic English -> Spanish vocab puzzle
  if (kindRoll === 1 && ENGLISH_VOCAB_SEEDS.length >= 4) {
    const unseen = ENGLISH_VOCAB_SEEDS.filter((v) => !usedIds.has(`pk-en-${v.word}`));
    const pool = unseen.length > 0 ? unseen : ENGLISH_VOCAB_SEEDS;
    const target = pool[Math.floor(Math.random() * pool.length)];
    usedIds.add(`pk-en-${target.word}`);
    const distractors = ENGLISH_VOCAB_SEEDS.filter((v) => v.word !== target.word);
    const picked = [target.spanish];
    while (picked.length < 4 && distractors.length > 0) {
      const idx = Math.floor(Math.random() * distractors.length);
      const d = distractors.splice(idx, 1)[0];
      if (!picked.includes(d.spanish)) picked.push(d.spanish);
    }
    const options = shuffleStrings(picked);
    return {
      id: `pk-en-${target.word}`,
      category: 'Inglés',
      icon: target.emoji,
      prompt: `¿Qué significa "${target.word}" en español?`,
      options,
      correctIndex: options.indexOf(target.spanish),
    };
  }

  // 3. Dynamic Human Body puzzle
  if (kindRoll === 2 && BODY_ORGANS.length >= 4) {
    const unseen = BODY_ORGANS.filter((o) => !usedIds.has(`pk-body-${o.id}`));
    const pool = unseen.length > 0 ? unseen : BODY_ORGANS;
    const target = pool[Math.floor(Math.random() * pool.length)];
    usedIds.add(`pk-body-${target.id}`);
    const others = BODY_ORGANS.filter((o) => o.id !== target.id);
    const picked = [target.nameEs];
    while (picked.length < 4 && others.length > 0) {
      const idx = Math.floor(Math.random() * others.length);
      picked.push(others.splice(idx, 1)[0].nameEs);
    }
    const options = shuffleStrings(picked);
    return {
      id: `pk-body-${target.id}`,
      category: 'Cuerpo Humano',
      icon: target.emoji,
      prompt: target.quizEasy,
      options,
      correctIndex: options.indexOf(target.nameEs),
    };
  }

  // 4. Dynamic Planets puzzle
  if (kindRoll === 3 && PLANETS_DATA.length >= 4) {
    const unseen = PLANETS_DATA.filter((p) => !usedIds.has(`pk-pl-${p.id}`));
    const pool = unseen.length > 0 ? unseen : PLANETS_DATA;
    const target = pool[Math.floor(Math.random() * pool.length)];
    usedIds.add(`pk-pl-${target.id}`);
    const others = PLANETS_DATA.filter((p) => p.id !== target.id);
    const picked = [target.nameEs];
    while (picked.length < 4 && others.length > 0) {
      const idx = Math.floor(Math.random() * others.length);
      picked.push(others.splice(idx, 1)[0].nameEs);
    }
    const options = shuffleStrings(picked);
    return {
      id: `pk-pl-${target.id}`,
      category: 'Planetas',
      icon: '🪐',
      prompt: `Adivina el planeta: "${target.clueEasy}"`,
      options,
      correctIndex: options.indexOf(target.nameEs),
    };
  }

  // 5. General Quiz Arena Pool
  const unseenQuiz = QUIZ_ARENA_QUESTIONS.filter((q) => !usedIds.has(`pk-qa-${q.id}`));
  const quizPool = unseenQuiz.length > 0 ? unseenQuiz : QUIZ_ARENA_QUESTIONS;
  const pick = quizPool[Math.floor(Math.random() * quizPool.length)];
  usedIds.add(`pk-qa-${pick.id}`);
  return {
    id: `pk-qa-${pick.id}`,
    category: pick.category,
    icon: pick.iconEmoji,
    prompt: pick.promptEs,
    options: pick.options.map((o) => `${o.emoji ? o.emoji + ' ' : ''}${o.label}`),
    correctIndex: pick.correctIndex,
  };
}

export interface MinesweeperMathHint {
  question: string;
  options: number[];
  answer: number;
  hintExplanation: string;
}

export function generateMinesweeperMathHint(
  difficulty: Difficulty,
  recentExprs: Set<string>
): MinesweeperMathHint {
  for (let attempt = 0; attempt < 25; attempt++) {
    let question = '';
    let answer = 0;
    let hintExplanation = '';

    const pattern = Math.floor(Math.random() * 4);
    if (difficulty === 'easy') {
      if (pattern === 0) {
        const a = 3 + Math.floor(Math.random() * 14);
        const b = 3 + Math.floor(Math.random() * 12);
        answer = a + b;
        question = `¿Cuánto es ${a} + ${b}?`;
        hintExplanation = `Suma ${a} más ${b} para obtener ${answer}.`;
      } else if (pattern === 1) {
        const a = 12 + Math.floor(Math.random() * 16);
        const b = 2 + Math.floor(Math.random() * 9);
        answer = a - b;
        question = `¿Cuánto es ${a} - ${b}?`;
        hintExplanation = `Resta ${b} a ${a} y te quedan ${answer}.`;
      } else if (pattern === 2) {
        const a = 2 + Math.floor(Math.random() * 6);
        const b = 2 + Math.floor(Math.random() * 6);
        answer = a * b;
        question = `¿Cuánto es ${a} × ${b}?`;
        hintExplanation = `Multiplica ${a} veces ${b}: da ${answer}.`;
      } else {
        const x = 3 + Math.floor(Math.random() * 10);
        const add = 2 + Math.floor(Math.random() * 8);
        answer = x;
        question = `Si x + ${add} = ${x + add}, ¿cuánto vale x?`;
        hintExplanation = `Piensa qué número sumado con ${add} da ${x + add}.`;
      }
    } else if (difficulty === 'medium') {
      if (pattern === 0) {
        const a = 4 + Math.floor(Math.random() * 8);
        const b = 5 + Math.floor(Math.random() * 8);
        answer = a * b;
        question = `¿Cuánto es ${a} × ${b}?`;
        hintExplanation = `Tabla del ${a}: ${a} × ${b} = ${answer}.`;
      } else if (pattern === 1) {
        const a = 22 + Math.floor(Math.random() * 35);
        const b = 12 + Math.floor(Math.random() * 25);
        answer = a + b;
        question = `¿Cuánto es ${a} + ${b}?`;
        hintExplanation = `Suma primero las unidades y luego las decenas.`;
      } else if (pattern === 2) {
        const a = 35 + Math.floor(Math.random() * 40);
        const b = 11 + Math.floor(Math.random() * 19);
        answer = a - b;
        question = `¿Cuánto es ${a} - ${b}?`;
        hintExplanation = `De ${a} quita ${b} paso a paso.`;
      } else {
        const x = 4 + Math.floor(Math.random() * 9);
        const mult = 2 + Math.floor(Math.random() * 3);
        answer = x;
        question = `Si ${mult} × x = ${mult * x}, ¿cuánto vale x?`;
        hintExplanation = `Divide ${mult * x} entre ${mult}.`;
      }
    } else {
      if (pattern === 0) {
        const a = 6 + Math.floor(Math.random() * 7);
        const b = 6 + Math.floor(Math.random() * 7);
        const c = 4 + Math.floor(Math.random() * 12);
        answer = a * b + c;
        question = `¿Cuánto es (${a} × ${b}) + ${c}?`;
        hintExplanation = `Primero multiplica ${a}×${b} = ${a * b}, luego suma ${c}.`;
      } else if (pattern === 1) {
        const a = 48 + Math.floor(Math.random() * 60);
        const b = 19 + Math.floor(Math.random() * 28);
        answer = a - b;
        question = `¿Cuánto es ${a} - ${b}?`;
        hintExplanation = `Calcula con calma la resta de ${a} menos ${b}.`;
      } else if (pattern === 2) {
        const div = 3 + Math.floor(Math.random() * 7);
        const res = 4 + Math.floor(Math.random() * 9);
        answer = res;
        question = `¿Cuánto es ${div * res} ÷ ${div}?`;
        hintExplanation = `Busca qué número por ${div} da ${div * res}.`;
      } else {
        const x = 5 + Math.floor(Math.random() * 10);
        const k = 3 + Math.floor(Math.random() * 7);
        answer = x;
        question = `Si 2x + ${k} = ${2 * x + k}, ¿cuánto vale x?`;
        hintExplanation = `Resta ${k} a ${2 * x + k} y divide entre 2.`;
      }
    }

    if (!recentExprs.has(question) || attempt === 24) {
      recentExprs.add(question);
      if (recentExprs.size > 40) recentExprs.clear();
      const { options } = buildIntChoices(answer);
      return {
        question,
        options: options.map((o) => Number(o)),
        answer,
        hintExplanation,
      };
    }
  }
  return {
    question: '¿Cuánto es 7 + 8?',
    options: [13, 14, 15, 16],
    answer: 15,
    hintExplanation: '7 + 8 = 15.',
  };
}
