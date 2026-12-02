import {
  ArithmeticQuestion,
  EquationQuestion,
  FractionQuestion,
  InequalityQuestion,
} from '../data/gameContent';
import { Difficulty } from '../types/game';

export interface CompareExpressionQuestion {
  id: string;
  difficulty: Difficulty;
  storyEs: string;
  leftExpr: string;
  rightExpr: string;
  leftVal: number;
  rightVal: number;
  answer: '<' | '=' | '>';
  hintEs: string;
}

export function shuffleArray<T>(items: readonly T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

const recentPoolIndices = new WeakMap<readonly unknown[], Set<number>>();

export function pickRandomExercises<T>(pool: readonly T[], count = 10): T[] {
  if (pool.length === 0) return [];
  let used = recentPoolIndices.get(pool);
  if (!used) {
    used = new Set<number>();
    recentPoolIndices.set(pool, used);
  }
  if (used.size >= pool.length) {
    used.clear();
  }

  const allIndices = Array.from({ length: pool.length }, (_, i) => i);
  const unseen = shuffleArray(allIndices.filter((i) => !used!.has(i)));
  const seen = shuffleArray(allIndices.filter((i) => used!.has(i)));
  const ordered = [...unseen, ...seen];

  const result: T[] = [];
  let cursor = 0;
  while (result.length < count) {
    if (cursor >= ordered.length) {
      cursor = 0;
      const fresh = shuffleArray(allIndices);
      for (const idx of fresh) {
        result.push(pool[idx]);
        used.add(idx);
        if (result.length >= count) break;
      }
    } else {
      const idx = ordered[cursor++];
      result.push(pool[idx]);
      used.add(idx);
    }
  }
  return result;
}

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function buildUniqueIntOptions(
  validChoice: number,
  candidates: number[],
  minVal = 1
): number[] {
  const set = new Set<number>([validChoice]);
  for (const c of candidates) {
    if (c >= minVal && !set.has(c)) {
      set.add(c);
    }
    if (set.size >= 4) break;
  }
  let offset = 1;
  while (set.size < 4) {
    const cand = validChoice + (offset % 2 === 0 ? offset : -offset);
    if (cand >= minVal) set.add(cand);
    offset++;
  }
  return shuffleArray(Array.from(set).slice(0, 4));
}

function isValidIneqValue(
  mult: number,
  offset: number,
  right: number,
  op: '<' | '>' | '<=' | '>=',
  x: number
): boolean {
  const left = mult * x + offset;
  if (op === '<') return left < right;
  if (op === '>') return left > right;
  if (op === '<=') return left <= right;
  return left >= right;
}

export function generateInequalityRound(difficulty: Difficulty, count = 10): InequalityQuestion[] {
  const results: InequalityQuestion[] = [];
  const usedExpr = new Set<string>();
  const ops: ('<' | '>' | '<=' | '>=')[] = ['<', '>', '<=', '>='];
  const items: ('apple' | 'gem' | 'star')[] = ['gem', 'star', 'apple'];

  for (let i = 0; i < count; i++) {
    let q: InequalityQuestion | null = null;
    for (let attempt = 0; attempt < 40; attempt++) {
      const op = ops[(i + attempt + randInt(0, 3)) % ops.length];
      let mult = 1;
      let offset = 0;
      let xBoundary = 5;
      let right = 12;

      if (difficulty === 'easy') {
        const pattern = (i + attempt) % 3;
        if (pattern === 0) {
          mult = 1;
          offset = randInt(3, 9);
          xBoundary = randInt(3, 9);
          right = xBoundary + offset;
        } else if (pattern === 1) {
          mult = 1;
          offset = -randInt(2, 7);
          xBoundary = randInt(8, 16);
          right = xBoundary + offset;
        } else {
          mult = randInt(2, 3);
          offset = 0;
          xBoundary = randInt(3, 7);
          right = mult * xBoundary;
        }
      } else if (difficulty === 'medium') {
        mult = randInt(2, 4);
        offset = randInt(0, 1) === 0 ? randInt(2, 7) : -randInt(2, 6);
        xBoundary = randInt(4, 9);
        right = mult * xBoundary + offset;
      } else {
        mult = randInt(3, 6);
        offset = randInt(0, 1) === 0 ? randInt(3, 11) : -randInt(3, 9);
        xBoundary = randInt(4, 10);
        right = mult * xBoundary + offset;
      }

      if (right < 4 || right > 65) continue;

      const signStr = op === '<=' ? '≤' : op === '>=' ? '≥' : op;
      const multStr = mult === 1 ? 'x' : `${mult}x`;
      const offStr = offset === 0 ? '' : offset > 0 ? ` + ${offset}` : ` - ${Math.abs(offset)}`;
      const expression = `${multStr}${offStr} ${signStr} ${right}`;
      if (usedExpr.has(expression)) continue;

      let validX = xBoundary;
      if (op === '<') validX = xBoundary - 1;
      else if (op === '>') validX = xBoundary + 1;
      if (validX < 1) continue;

      const distractors = [xBoundary - 2, xBoundary - 1, xBoundary, xBoundary + 1, xBoundary + 2, xBoundary + 3].filter(
        (cand) => cand >= 1 && !isValidIneqValue(mult, offset, right, op, cand)
      );
      if (distractors.length < 3) continue;

      const pickedOptions = shuffleArray([validX, ...shuffleArray(distractors).slice(0, 3)]);
      usedExpr.add(expression);

      const opEs =
        op === '<'
          ? 'MENOR que'
          : op === '>'
          ? 'MAYOR que'
          : op === '<='
          ? 'MENOR o IGUAL a'
          : 'MAYOR o IGUAL a';

      const storyTemplates = [
        `El dron espacial necesita que ${multStr}${offStr} sea ${opEs} ${right}.`,
        `Para abrir el cofre de gemas, ${multStr}${offStr} debe ser ${opEs} ${right}.`,
        `El puente del parque soporta que ${multStr}${offStr} sea ${opEs} ${right}.`,
        `La cápsula de energía exige ${multStr}${offStr} ${opEs} ${right}.`,
      ];

      q = {
        id: `gen_ineq_${difficulty}_${i}_${Date.now()}`,
        difficulty,
        storyEs: storyTemplates[i % storyTemplates.length],
        storyEn: `Keep ${expression} true!`,
        expression,
        leftVisualCount: Math.max(0, offset),
        rightVisualCount: right,
        operator: op,
        unknownMultiplier: mult,
        constantOffset: offset,
        targetRight: right,
        options: pickedOptions,
        hintEs: `Prueba x = ${validX}: ${mult === 1 ? validX : `${mult}×${validX}`}${offStr} = ${mult * validX + offset}, ¡y sí es ${opEs.toLowerCase()} ${right}!`,
        visualItem: items[i % items.length],
      };
      break;
    }

    if (q) results.push(q);
  }
  return results;
}

export function generateEquationRound(difficulty: Difficulty, count = 10): EquationQuestion[] {
  const results: EquationQuestion[] = [];
  const used = new Set<string>();

  for (let i = 0; i < count; i++) {
    let q: EquationQuestion | null = null;
    for (let attempt = 0; attempt < 40; attempt++) {
      let mult = 1;
      let offset = 0;
      let answer = 5;

      if (difficulty === 'easy') {
        const pattern = (i + attempt) % 3;
        if (pattern === 0) {
          answer = randInt(5, 19);
          offset = randInt(4, 18);
        } else if (pattern === 1) {
          answer = randInt(10, 28);
          offset = -randInt(3, 9);
        } else {
          mult = randInt(2, 5);
          answer = randInt(3, 9);
          offset = 0;
        }
      } else if (difficulty === 'medium') {
        mult = randInt(2, 5);
        answer = randInt(4, 11);
        offset = randInt(0, 1) === 0 ? randInt(3, 12) : -randInt(2, 9);
      } else {
        mult = randInt(4, 8);
        answer = randInt(5, 12);
        offset = randInt(0, 1) === 0 ? randInt(4, 16) : -randInt(3, 12);
      }

      const rhs = mult * answer + offset;
      if (rhs < 4 || rhs > 110) continue;

      const multStr = mult === 1 ? 'x' : `${mult}x`;
      const offStr = offset === 0 ? '' : offset > 0 ? ` + ${offset}` : ` - ${Math.abs(offset)}`;
      const equation = `${multStr}${offStr} = ${rhs}`;
      if (used.has(equation)) continue;
      used.add(equation);

      const stories = [
        `Encuentra el número secreto x para equilibrar la ecuación: ${equation}`,
        `Un cofre tiene ${mult === 1 ? 'x monedas' : `${mult} bolsas de x monedas`}${offset > 0 ? ` más ${offset} extras` : offset < 0 ? ` menos ${Math.abs(offset)}` : ''} y da ${rhs}.`,
        `La computadora de la nave marca ${equation}. ¿Cuánto vale x?`,
        `Descifra la clave secreta x si ${equation}.`,
      ];

      q = {
        id: `gen_eq_${difficulty}_${i}`,
        difficulty,
        storyEs: stories[i % stories.length],
        equation,
        answer,
        options: buildUniqueIntOptions(answer, [answer - 2, answer - 1, answer + 1, answer + 2, answer + 3], 1),
        hintEs:
          offset === 0
            ? `Divide ${rhs} entre ${mult}: ${rhs} ÷ ${mult} = ${answer}.`
            : offset > 0
            ? `Primero resta ${offset} a ${rhs} (${rhs - offset})${mult > 1 ? ` y divide entre ${mult}` : ''}.`
            : `Primero suma ${Math.abs(offset)} a ${rhs} (${rhs + Math.abs(offset)})${mult > 1 ? ` y divide entre ${mult}` : ''}.`,
      };
      break;
    }
    if (q) results.push(q);
  }
  return results;
}

export function generateFractionRound(difficulty: Difficulty, count = 10): FractionQuestion[] {
  const itemsEasy = ['Pizza', 'Celda Solar', 'Pastel', 'Batería', 'Medidor', 'Escudo', 'Galleta'];
  const itemsMed = ['Tanque Cósmico', 'Turbina', 'Panel Estelar', 'Compuerta', 'Batería Turbo'];

  const results: FractionQuestion[] = [];
  const used = new Set<string>();

  for (let i = 0; i < count; i++) {
    let numerator = 1;
    let denominator = 4;
    let promptEs = '';
    let itemName = itemsEasy[i % itemsEasy.length];

    for (let attempt = 0; attempt < 30; attempt++) {
      if (difficulty === 'easy') {
        const dens = [3, 4, 5, 6];
        denominator = dens[(i + attempt + randInt(0, 3)) % dens.length];
        numerator = randInt(1, denominator - 1);
        const key = `${numerator}/${denominator}`;
        if (used.has(key) && attempt < 20) continue;
        used.add(key);
        itemName = itemsEasy[(i + attempt) % itemsEasy.length];
        promptEs = `Colorea exactamente ${numerator}/${denominator} de: ${itemName}.`;
        break;
      } else if (difficulty === 'medium') {
        const dens = [6, 8, 9, 10, 12];
        denominator = dens[(i + attempt + randInt(0, 4)) % dens.length];
        numerator = randInt(2, denominator - 1);
        const key = `${numerator}/${denominator}`;
        if (used.has(key) && attempt < 20) continue;
        used.add(key);
        itemName = itemsMed[(i + attempt) % itemsMed.length];
        promptEs = `Activa ${numerator}/${denominator} de las partes de: ${itemName}.`;
        break;
      } else {
        const equivs: [number, number, number, number][] = [
          [1, 2, 4, 8],
          [1, 2, 5, 10],
          [1, 2, 3, 6],
          [1, 3, 3, 9],
          [2, 3, 6, 9],
          [2, 3, 8, 12],
          [3, 4, 6, 8],
          [3, 4, 9, 12],
          [2, 5, 4, 10],
          [3, 5, 6, 10],
          [4, 5, 8, 10],
          [1, 4, 3, 12],
        ];
        const [sn, sd, tn, td] = equivs[(i + attempt) % equivs.length];
        numerator = tn;
        denominator = td;
        itemName = `Equivalencia ${sn}/${sd}`;
        promptEs = `Equivalencia: representa ${sn}/${sd} usando este círculo de ${td} partes.`;
        break;
      }
    }

    results.push({
      id: `gen_frac_${difficulty}_${i}`,
      difficulty,
      promptEs,
      numerator,
      denominator,
      itemName,
    });
  }
  return results;
}

export function generateArithmeticRound(difficulty: Difficulty, count = 10): ArithmeticQuestion[] {
  const results: ArithmeticQuestion[] = [];
  const used = new Set<string>();

  for (let i = 0; i < count; i++) {
    let q: ArithmeticQuestion | null = null;
    for (let attempt = 0; attempt < 40; attempt++) {
      const kind = (i + attempt) % 4;
      let promptEs = '';
      let expression = '';
      let answer = 0;
      let visualA: number | undefined;
      let visualB: number | undefined;
      let visualOp: '+' | '-' | undefined;

      if (difficulty === 'easy') {
        if (kind === 0) {
          const a = randInt(4, 11);
          const b = randInt(3, 9);
          answer = a + b;
          promptEs = 'Suma usando los dibujitos:';
          expression = `${a} + ${b} = ?`;
          visualA = a;
          visualB = b;
          visualOp = '+';
        } else if (kind === 1) {
          const a = randInt(9, 15);
          const b = randInt(2, a - 2);
          answer = a - b;
          promptEs = 'Resta tachando los que quitamos:';
          expression = `${a} - ${b} = ?`;
          visualA = a;
          visualB = b;
          visualOp = '-';
        } else if (kind === 2) {
          const a = randInt(2, 7);
          const b = randInt(3, 8);
          answer = a * b;
          promptEs = 'Tabla de multiplicar rápida:';
          expression = `${a} × ${b} = ?`;
        } else {
          const b = randInt(2, 6);
          answer = randInt(3, 9);
          const a = b * answer;
          promptEs = 'Reparte en partes iguales:';
          expression = `${a} ÷ ${b} = ?`;
        }
      } else if (difficulty === 'medium') {
        if (kind === 0) {
          const a = randInt(24, 68);
          const b = randInt(15, 49);
          answer = a + b;
          promptEs = 'Suma mental de dos cifras:';
          expression = `${a} + ${b} = ?`;
        } else if (kind === 1) {
          const a = randInt(55, 96);
          const b = randInt(18, 42);
          answer = a - b;
          promptEs = 'Resta con agilidad:';
          expression = `${a} - ${b} = ?`;
        } else if (kind === 2) {
          const a = randInt(6, 11);
          const b = randInt(5, 9);
          answer = a * b;
          promptEs = 'Multiplicación estelar:';
          expression = `${a} × ${b} = ?`;
        } else {
          const b = randInt(4, 9);
          answer = randInt(6, 12);
          const a = b * answer;
          promptEs = 'División exacta:';
          expression = `${a} ÷ ${b} = ?`;
        }
      } else {
        if (kind === 0) {
          const a = randInt(5, 9);
          const b = randInt(4, 9);
          const c = randInt(6, 18);
          answer = a * b + c;
          promptEs = 'Jerarquía (primero el paréntesis):';
          expression = `(${a} × ${b}) + ${c} = ?`;
        } else if (kind === 1) {
          const a = randInt(7, 12);
          const b = randInt(5, 9);
          const c = randInt(8, 22);
          if (a * b <= c) continue;
          answer = a * b - c;
          promptEs = 'Operación combinada:';
          expression = `(${a} × ${b}) - ${c} = ?`;
        } else if (kind === 2) {
          const d = randInt(4, 9);
          const qVal = randInt(4, 11);
          const mul = randInt(3, 7);
          answer = qVal * mul;
          promptEs = 'Divide y multiplica en orden:';
          expression = `(${d * qVal} ÷ ${d}) × ${mul} = ?`;
        } else {
          const start = randInt(2, 7);
          const step = randInt(4, 9);
          answer = start + step * 3;
          promptEs = 'Descubre el número que sigue en el patrón:';
          expression = `${start}, ${start + step}, ${start + step * 2}, __, ${start + step * 4}`;
        }
      }

      if (used.has(expression)) continue;
      used.add(expression);

      q = {
        id: `gen_ar_${difficulty}_${i}`,
        difficulty,
        promptEs,
        expression,
        answer,
        options: buildUniqueIntOptions(
          answer,
          [answer - 10, answer - 2, answer - 1, answer + 1, answer + 2, answer + 10],
          1
        ),
        visualA,
        visualOp,
        visualB,
      };
      break;
    }
    if (q) results.push(q);
  }
  return results;
}

export function generateCompareRound(
  difficulty: Difficulty,
  count = 10
): CompareExpressionQuestion[] {
  const results: CompareExpressionQuestion[] = [];
  const used = new Set<string>();

  for (let i = 0; i < count; i++) {
    let q: CompareExpressionQuestion | null = null;
    for (let attempt = 0; attempt < 40; attempt++) {
      let leftExpr = '';
      let rightExpr = '';
      let leftVal = 0;
      let rightVal = 0;
      const forceEqual = (i + attempt) % 4 === 0;

      if (difficulty === 'easy') {
        const a1 = randInt(4, 14);
        const b1 = randInt(2, 11);
        leftVal = a1 + b1;
        leftExpr = `${a1} + ${b1}`;
        if (forceEqual) {
          const a2 = Math.max(2, a1 - randInt(1, 3));
          const b2 = leftVal - a2;
          rightVal = leftVal;
          rightExpr = `${a2} + ${b2}`;
        } else {
          const delta = randInt(1, 5) * (randInt(0, 1) === 0 ? 1 : -1);
          rightVal = Math.max(3, leftVal + delta);
          const a2 = randInt(2, rightVal - 1);
          rightExpr = `${a2} + ${rightVal - a2}`;
        }
      } else if (difficulty === 'medium') {
        const m1 = randInt(3, 8);
        const n1 = randInt(3, 8);
        leftVal = m1 * n1;
        leftExpr = `${m1} × ${n1}`;
        if (forceEqual) {
          const addA = randInt(10, leftVal - 5);
          rightVal = leftVal;
          rightExpr = `${addA} + ${leftVal - addA}`;
        } else {
          const m2 = randInt(3, 9);
          const n2 = randInt(2, 8);
          rightVal = m2 * n2;
          rightExpr = `${m2} × ${n2}`;
        }
      } else {
        const a1 = randInt(4, 9);
        const b1 = randInt(3, 8);
        const c1 = randInt(2, 12);
        leftVal = a1 * b1 + c1;
        leftExpr = `(${a1} × ${b1}) + ${c1}`;
        if (forceEqual) {
          const d = randInt(4, 9);
          const top = d * randInt(4, 9);
          const rem = leftVal - top / d;
          rightVal = leftVal;
          rightExpr = `(${top} ÷ ${d}) + ${rem}`;
        } else {
          const a2 = randInt(4, 9);
          const b2 = randInt(3, 9);
          const c2 = randInt(2, 12);
          rightVal = a2 * b2 + c2;
          rightExpr = `(${a2} × ${b2}) + ${c2}`;
        }
      }

      const key = `${leftExpr}|${rightExpr}`;
      if (used.has(key)) continue;
      used.add(key);

      const answer: '<' | '=' | '>' =
        leftVal < rightVal ? '<' : leftVal > rightVal ? '>' : '=';

      q = {
        id: `gen_cmp_${difficulty}_${i}`,
        difficulty,
        storyEs: 'Calcula ambos lados y elige el signo correcto (<, = o >):',
        leftExpr,
        rightExpr,
        leftVal,
        rightVal,
        answer,
        hintEs: `El lado izquierdo vale ${leftVal} y el derecho vale ${rightVal}.`,
      };
      break;
    }
    if (q) results.push(q);
  }
  return results;
}
