import { OperationType, RiddleDifficulty, AlgebraDifficulty, type Question, type Answer, type FractionType, type PracticeSettings } from '../types';

export function getRandomInt(min: number, max: number): number {
  min = Math.ceil(min);
  max = Math.floor(max);
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function getRandomFloat(min: number, max: number, decimalPlaces: number): number {
  const factor = Math.pow(10, decimalPlaces);
  const value = Math.random() * (max - min) + min;
  return Math.round(value * factor) / factor;
}

export function getDisplayDecimalPlaces(decimalPlaces: number): number {
  return Math.max(2, decimalPlaces * 2); // Always at least 2 for safety
}


function shuffleArray<T,>(array: T[]): T[] {
  const newArray = [...array];
  for (let i = newArray.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
  }
  return newArray;
}

export function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, Math.abs(a % b));
}

export function simplifyFraction(num: number, den: number): FractionType {
  if (den === 0) {
    console.error("Attempted to simplify fraction with zero denominator.");
    return { numerator: num, denominator: 1 }; // Or handle as an error appropriately
  }
  if (num === 0) return { numerator: 0, denominator: 1 };
  
  const commonDivisor = gcd(num, den);
  let simplifiedNum = num / commonDivisor;
  let simplifiedDen = den / commonDivisor;

  if (simplifiedDen < 0) {
    simplifiedNum = -simplifiedNum;
    simplifiedDen = -simplifiedDen;
  }
  return { numerator: simplifiedNum, denominator: simplifiedDen };
}

export function formatAnswer(answer: Answer, fixedDecimalPlaces?: number, showFullPrecision?: boolean): string {
  // Always round decimal operation answers to the given decimal places, even for 'full precision' mode

  if (typeof answer === 'number') {
    if (showFullPrecision) {
      // Show full precision, avoid unnecessary rounding
      return answer.toString();
    }
    if (fixedDecimalPlaces !== undefined && fixedDecimalPlaces !== null) {
      return answer.toFixed(fixedDecimalPlaces);
    }
    if (Number.isInteger(answer)) {
      return answer.toString();
    }
    if (Math.abs(answer) < 0.001 && answer !== 0) return answer.toExponential(2);

    const s = answer.toFixed(2); 
    if (s.endsWith('.00')) return answer.toFixed(0);
    if (s.endsWith('0')) return answer.toFixed(1);
    return s;
  }
  
  if (typeof answer === 'object' && 'numerator' in answer && 'denominator' in answer) {
    const f = answer as FractionType;
    if (f.denominator === 1) return f.numerator.toString();
    return `${f.numerator}/${f.denominator}`; 
  }

  console.warn("formatAnswer received an unexpected type:", answer);
  return String(answer); 
}

export function areAnswersEqual(ans1: Answer, ans2: Answer, decimalPlaces?: number): boolean {
  if (typeof ans1 === 'number' && typeof ans2 === 'number') {
    if (decimalPlaces !== undefined && decimalPlaces !== null) {
      const factor = Math.pow(10, decimalPlaces);
      return Math.round(ans1 * factor) === Math.round(ans2 * factor);
    }
    return Math.abs(ans1 - ans2) < 0.001; 
  }
  if (typeof ans1 === 'object' && typeof ans2 === 'object' && 'numerator' in ans1 && 'denominator' in ans1 && 'numerator' in ans2 && 'denominator' in ans2) { 
    const simp1 = simplifyFraction(ans1.numerator, ans1.denominator);
    const simp2 = simplifyFraction(ans2.numerator, ans2.denominator);
    return simp1.numerator === simp2.numerator && simp1.denominator === simp2.denominator;
  }
  return false;
}

function generateNumericDistractors(correctAnswer: number, count: number, range: number = 10): number[] {
  const distractors: Set<number> = new Set();
  if (count === 0) return [];
  while (distractors.size < count) {
    const offsetMagnitude = getRandomInt(1, Math.max(1, Math.abs(Math.round(correctAnswer * 0.2)), range));
    const offset = offsetMagnitude * (Math.random() < 0.5 ? 1: -1);
    
    let distractor = correctAnswer + offset;
    if (Number.isInteger(correctAnswer)) distractor = Math.round(distractor);

    if (distractor !== correctAnswer && !Array.from(distractors).some(d => areAnswersEqual(d, distractor))) {
      distractors.add(distractor);
    } else if (distractors.size < count) { 
        const randomDistractor = correctAnswer + getRandomInt(1,5) * (Math.random() < 0.5 ? 1 : -1) + (Math.random() > 0.5 ? 0.5 : 0);
        if (randomDistractor !== correctAnswer && !Array.from(distractors).some(d => areAnswersEqual(d, randomDistractor))) {
            distractors.add(Number.isInteger(correctAnswer) ? Math.round(randomDistractor) : randomDistractor);
        }
    }
  }
  return Array.from(distractors);
}

function generateDecimalDistractors(correctAnswer: number, count: number, decimalPlaces: number): number[] {
  const distractors: Set<number> = new Set();
  const factor = Math.pow(10, decimalPlaces);
  if (count === 0) return [];

  while (distractors.size < count) {
    const offsetMagnitudeScaled = getRandomInt(1, 10 + Math.abs(Math.round(correctAnswer*factor*0.1)));
    const offset = (offsetMagnitudeScaled / factor) * (Math.random() < 0.5 ? 1 : -1);
    let distractor = parseFloat((correctAnswer + offset).toFixed(decimalPlaces));

    if (!areAnswersEqual(distractor, correctAnswer, decimalPlaces) && !Array.from(distractors).some(d => areAnswersEqual(d, distractor, decimalPlaces))) {
      distractors.add(distractor);
    }
  }
  return Array.from(distractors);
}

function generateSquareRootDistractors(actualRoot: number, count: number): number[] {
  const distractors: Set<number> = new Set();
  const correctChoiceRounded = parseFloat(actualRoot.toFixed(1)); 
  if (count === 0) return [];

  const candidates: number[] = [];
  candidates.push(parseFloat(Math.floor(actualRoot).toFixed(1)));
  candidates.push(parseFloat(Math.ceil(actualRoot).toFixed(1)));
  candidates.push(parseFloat((correctChoiceRounded - 0.5).toFixed(1)));
  candidates.push(parseFloat((correctChoiceRounded + 0.5).toFixed(1)));
  candidates.push(parseFloat((correctChoiceRounded - 1.0).toFixed(1)));
  candidates.push(parseFloat((correctChoiceRounded + 1.0).toFixed(1)));
  
  if (actualRoot > 5) {
    candidates.push(parseFloat((correctChoiceRounded - 2.0).toFixed(1)));
    candidates.push(parseFloat((correctChoiceRounded + 2.0).toFixed(1)));
  }

  shuffleArray(candidates);

  for (const cand of candidates) {
    if (distractors.size >= count) break;
    if (Math.abs(cand - correctChoiceRounded) > 0.05 && !Array.from(distractors).some(d => Math.abs(d - cand) < 0.05) ) {
       if (cand >=0) distractors.add(cand);
    }
  }
  
  let attempts = 0;
  while(distractors.size < count && attempts < 20) {
    const randomOffset = (getRandomInt(1, 5) * 0.5 + getRandomInt(0,1)) * (Math.random() < 0.5 ? -1 : 1);
    let newDistractor = parseFloat(Math.max(0, correctChoiceRounded + randomOffset).toFixed(1));
    if (Math.abs(newDistractor - correctChoiceRounded) > 0.05 && !Array.from(distractors).some(d => Math.abs(d - newDistractor) < 0.05)) {
        distractors.add(newDistractor);
    }
    attempts++;
  }

  return Array.from(distractors).slice(0, count);
}


function generateFractionDistractors(correctAnswer: FractionType, count: number, numRange: {lower: number, upper: number}, denRange: {lower: number, upper: number}): FractionType[] {
  const distractors: FractionType[] = [];
  const simplifiedCorrect = simplifyFraction(correctAnswer.numerator, correctAnswer.denominator);
  if (count === 0) return [];

  while (distractors.length < count) {
    let num = simplifiedCorrect.numerator;
    let den = simplifiedCorrect.denominator;

    const changeType = getRandomInt(1, 4);
    switch (changeType) {
      case 1: num += getRandomInt(1, 3) * (Math.random() < 0.5 ? 1 : -1); break;
      case 2: den += getRandomInt(1, 2) * (Math.random() < 0.5 ? 1 : -1); break;
      case 3: num *= -1; break; 
      case 4: 
        num = getRandomInt(numRange.lower, numRange.upper);
        den = getRandomInt(denRange.lower, denRange.upper);
        break;
    }
    
    if (den === 0) den = 1; 
    const distractor = simplifyFraction(num, den);

    if (!areAnswersEqual(distractor, correctAnswer) && !distractors.some(d => areAnswersEqual(d, distractor))) {
      distractors.push(distractor);
    }
  }
  return distractors;
}


interface RiddleNode {
  text: string;
  value: number;
  op: '+' | '-' | '×' | '÷';
  isNounPhrase: boolean;
  templateKey: string;
}

const RIDDLE_NUM_MIN = 1;
const RIDDLE_NUM_MAX = 20;

function pickRandom<T>(items: T[]): T {
  return items[getRandomInt(0, items.length - 1)];
}

function buildBaseRiddleNode(requireNounPhrase: boolean, preferSmallValues: boolean): RiddleNode {
  const ops: Array<'+' | '-' | '×' | '÷'> = ['+', '-', '×', '÷'];
  const op = pickRandom(ops);

  switch (op) {
    case '+': {
      const upper = preferSmallValues ? 12 : RIDDLE_NUM_MAX;
      const a = getRandomInt(RIDDLE_NUM_MIN, upper);
      const b = getRandomInt(RIDDLE_NUM_MIN, upper);
      if (requireNounPhrase) {
        return { text: `the sum of ${a} and ${b}`, value: a + b, op: '+', isNounPhrase: true, templateKey: 'sum' };
      }
      const choice = getRandomInt(0, 2);
      if (choice === 0) {
        return { text: `${a} more than ${b}`, value: b + a, op: '+', isNounPhrase: false, templateKey: 'more' };
      }
      if (choice === 1) {
        return { text: `the sum of ${a} and ${b}`, value: a + b, op: '+', isNounPhrase: true, templateKey: 'sum' };
      }
      return { text: `${a} plus ${b}`, value: a + b, op: '+', isNounPhrase: false, templateKey: 'plus' };
    }
    case '-': {
      const upper = preferSmallValues ? 15 : RIDDLE_NUM_MAX;
      if (requireNounPhrase) {
        const a = getRandomInt(3, upper);
        const b = getRandomInt(RIDDLE_NUM_MIN, a - 1);
        return { text: `the difference between ${a} and ${b}`, value: a - b, op: '-', isNounPhrase: true, templateKey: 'diff' };
      }
      const choice = getRandomInt(0, 2);
      if (choice === 0) {
        const a = getRandomInt(RIDDLE_NUM_MIN, upper);
        const b = getRandomInt(RIDDLE_NUM_MIN, upper);
        return { text: `${a} less than ${b}`, value: b - a, op: '-', isNounPhrase: false, templateKey: 'less' };
      }
      if (choice === 1) {
        const a = getRandomInt(3, upper);
        const b = getRandomInt(RIDDLE_NUM_MIN, a - 1);
        return { text: `the difference between ${a} and ${b}`, value: a - b, op: '-', isNounPhrase: true, templateKey: 'diff' };
      }
      const a = getRandomInt(RIDDLE_NUM_MIN, upper);
      const b = getRandomInt(RIDDLE_NUM_MIN, upper);
      return { text: `${a} minus ${b}`, value: a - b, op: '-', isNounPhrase: false, templateKey: 'minus' };
    }
    case '×': {
      const maxFactor = preferSmallValues ? 9 : 12;
      const options: Array<() => RiddleNode> = [
        () => {
          const a = getRandomInt(2, maxFactor);
          const b = getRandomInt(2, maxFactor);
          return { text: `the product of ${a} and ${b}`, value: a * b, op: '×', isNounPhrase: true, templateKey: 'prod' };
        },
        () => {
          const b = getRandomInt(2, preferSmallValues ? 12 : RIDDLE_NUM_MAX);
          return { text: `double ${b}`, value: 2 * b, op: '×', isNounPhrase: true, templateKey: 'double' };
        },
        () => {
          const b = getRandomInt(2, preferSmallValues ? 10 : RIDDLE_NUM_MAX);
          return { text: `triple ${b}`, value: 3 * b, op: '×', isNounPhrase: true, templateKey: 'triple' };
        },
      ];
      if (!requireNounPhrase) {
        options.push(() => {
          const a = getRandomInt(2, maxFactor);
          const b = getRandomInt(2, maxFactor);
          return { text: `${a} times ${b}`, value: a * b, op: '×', isNounPhrase: false, templateKey: 'times' };
        });
      }
      return pickRandom(options)();
    }
    case '÷': {
      // Build exact integer division with both dividend and divisor strictly in 1..20
      const pairs: Array<{ dividend: number; divisor: number; quotient: number }> = [];
      for (let divisor = 2; divisor <= 10; divisor++) {
        for (let quotient = 1; quotient * divisor <= RIDDLE_NUM_MAX; quotient++) {
          pairs.push({ dividend: quotient * divisor, divisor, quotient });
        }
      }
      const chosen = pickRandom(pairs);
      if (chosen.divisor === 2) {
        if (!requireNounPhrase && Math.random() < 0.5) {
          return { text: `${chosen.dividend} divided by 2`, value: chosen.quotient, op: '÷', isNounPhrase: false, templateKey: 'div' };
        }
        return { text: `half of ${chosen.dividend}`, value: chosen.quotient, op: '÷', isNounPhrase: true, templateKey: 'half' };
      }
      if (chosen.divisor === 3 && (requireNounPhrase || Math.random() < 0.5)) {
        return { text: `a third of ${chosen.dividend}`, value: chosen.quotient, op: '÷', isNounPhrase: true, templateKey: 'third' };
      }
      if (chosen.divisor === 4 && (requireNounPhrase || Math.random() < 0.5)) {
        return { text: `a quarter of ${chosen.dividend}`, value: chosen.quotient, op: '÷', isNounPhrase: true, templateKey: 'quarter' };
      }
      if (!requireNounPhrase) {
        return { text: `${chosen.dividend} divided by ${chosen.divisor}`, value: chosen.quotient, op: '÷', isNounPhrase: false, templateKey: 'div' };
      }
      // Fallback noun phrase for division when divisor > 4
      const evenDividend = getRandomInt(1, 10) * 2;
      return { text: `half of ${evenDividend}`, value: evenDividend / 2, op: '÷', isNounPhrase: true, templateKey: 'half' };
    }
  }
}

function wrapRiddleNode(inner: RiddleNode, requireNounPhrase: boolean): RiddleNode {
  const candidates: Array<() => RiddleNode> = [];

  // Addition wrappers
  if (!requireNounPhrase && (inner.isNounPhrase || inner.op === '×' || inner.op === '÷')) {
    candidates.push(() => {
      const k = getRandomInt(RIDDLE_NUM_MIN, RIDDLE_NUM_MAX);
      return { text: `${k} more than ${inner.text}`, value: inner.value + k, op: '+', isNounPhrase: false, templateKey: 'more' };
    });
  }
  if (inner.isNounPhrase && inner.templateKey !== 'sum') {
    candidates.push(() => {
      const k = getRandomInt(RIDDLE_NUM_MIN, 15);
      return { text: `the sum of ${k} and ${inner.text}`, value: k + inner.value, op: '+', isNounPhrase: true, templateKey: 'sum' };
    });
  }

  // Subtraction wrappers
  if (!requireNounPhrase && (inner.isNounPhrase || inner.op === '×' || inner.op === '÷')) {
    candidates.push(() => {
      const k = getRandomInt(RIDDLE_NUM_MIN, RIDDLE_NUM_MAX);
      return { text: `${k} less than ${inner.text}`, value: inner.value - k, op: '-', isNounPhrase: false, templateKey: 'less' };
    });
  }
  if (inner.isNounPhrase && inner.templateKey !== 'diff' && !inner.text.includes(' and ') && inner.value > 2) {
    candidates.push(() => {
      const maxK = Math.min(RIDDLE_NUM_MAX, inner.value - 1);
      const k = getRandomInt(RIDDLE_NUM_MIN, maxK);
      return { text: `the difference between ${inner.text} and ${k}`, value: inner.value - k, op: '-', isNounPhrase: true, templateKey: 'diff' };
    });
  }
  if (inner.isNounPhrase && inner.templateKey !== 'diff' && inner.value >= 1 && inner.value < RIDDLE_NUM_MAX) {
    candidates.push(() => {
      const k = getRandomInt(inner.value + 1, RIDDLE_NUM_MAX);
      return { text: `the difference between ${k} and ${inner.text}`, value: k - inner.value, op: '-', isNounPhrase: true, templateKey: 'diff' };
    });
  }

  // Multiplication wrappers (avoid stacking multiplications or immediately cancelling half/third/quarter)
  const isFractionalDiv = inner.templateKey === 'half' || inner.templateKey === 'third' || inner.templateKey === 'quarter';
  if (inner.isNounPhrase && inner.op !== '×' && Math.abs(inner.value) <= 50) {
    if (!isFractionalDiv) {
      candidates.push(() => ({
        text: `double ${inner.text}`,
        value: inner.value * 2,
        op: '×',
        isNounPhrase: true,
        templateKey: 'double',
      }));
      candidates.push(() => ({
        text: `triple ${inner.text}`,
        value: inner.value * 3,
        op: '×',
        isNounPhrase: true,
        templateKey: 'triple',
      }));
    }
    candidates.push(() => {
      const maxMult = Math.abs(inner.value) <= 15 ? 8 : 5;
      let k = getRandomInt(2, maxMult);
      if (inner.templateKey === 'half' && k % 2 === 0) k = 3;
      if (inner.templateKey === 'third' && k % 3 === 0) k = 2;
      if (inner.templateKey === 'quarter' && k % 2 === 0) k = 3;
      return {
        text: `${k} times ${inner.text}`,
        value: k * inner.value,
        op: '×',
        isNounPhrase: true,
        templateKey: 'times',
      };
    });
  }

  // Division wrappers (only when inner divides cleanly and doesn't trivially cancel double/triple)
  const isSmallMult = inner.templateKey === 'double' || inner.templateKey === 'triple';
  if (inner.isNounPhrase && inner.op !== '÷' && !isSmallMult && inner.value !== 0) {
    if (inner.value % 2 === 0) {
      candidates.push(() => ({
        text: `half of ${inner.text}`,
        value: inner.value / 2,
        op: '÷',
        isNounPhrase: true,
        templateKey: 'half',
      }));
    }
    if (inner.value % 3 === 0) {
      candidates.push(() => ({
        text: `a third of ${inner.text}`,
        value: inner.value / 3,
        op: '÷',
        isNounPhrase: true,
        templateKey: 'third',
      }));
    }
    if (inner.value % 4 === 0) {
      candidates.push(() => ({
        text: `a quarter of ${inner.text}`,
        value: inner.value / 4,
        op: '÷',
        isNounPhrase: true,
        templateKey: 'quarter',
      }));
    }
    if (!requireNounPhrase) {
      const divisors = [2, 3, 4, 5, 6, 7, 8, 9, 10].filter((d) => inner.value % d === 0 && Math.abs(inner.value) >= d);
      if (divisors.length > 0) {
        candidates.push(() => {
          const d = pickRandom(divisors);
          return {
            text: `${inner.text}, divided by ${d}`,
            value: inner.value / d,
            op: '÷',
            isNounPhrase: false,
            templateKey: 'div',
          };
        });
      }
    }
  }

  // Guaranteed safe fallback if no candidate matched
  if (candidates.length === 0) {
    const k = getRandomInt(RIDDLE_NUM_MIN, 12);
    if (requireNounPhrase) {
      return { text: `the sum of ${k} and ${inner.text}`, value: k + inner.value, op: '+', isNounPhrase: true, templateKey: 'sum' };
    }
    return { text: `${k} more than ${inner.text}`, value: inner.value + k, op: '+', isNounPhrase: false, templateKey: 'more' };
  }

  return pickRandom(candidates)();
}

function generateRiddleExpression(difficulty: RiddleDifficulty): { text: string; answer: number } {
  let layers: number;
  switch (difficulty) {
    case RiddleDifficulty.MEDIUM:
      layers = getRandomInt(2, 3);
      break;
    case RiddleDifficulty.HARD:
      layers = getRandomInt(3, 4);
      break;
    case RiddleDifficulty.EASY:
    default:
      layers = getRandomInt(1, 2);
      break;
  }

  // For 2-layer Easy/Medium riddles, occasionally allow non-noun-phrase base like "8 divided by 2"
  // so classic riddles like "4 more than 8 divided by 2" appear naturally
  const allowClassicTwoLayer = layers === 2 && Math.random() < 0.45;
  let node = buildBaseRiddleNode(layers > 1 && !allowClassicTwoLayer, layers >= 3);

  for (let depth = 2; depth <= layers; depth++) {
    const isOutermost = depth === layers;
    const requireNounPhrase = !isOutermost;

    // If base wasn't a noun phrase (classic 2-layer), only wrap with "more than" or "less than" if op is × or ÷
    if (allowClassicTwoLayer && !node.isNounPhrase && (node.op === '+' || node.op === '-')) {
      node = buildBaseRiddleNode(true, layers >= 3);
    }

    node = wrapRiddleNode(node, requireNounPhrase);
  }

  return {
    text: `What is ${node.text}?`,
    answer: node.value,
  };
}


function formatSignedTerm(n: number): string {
  return n < 0 ? `(${n})` : `${n}`;
}

function formatAddSubTail(n: number): string {
  return n >= 0 ? `+ ${n}` : `- ${Math.abs(n)}`;
}

function getRandomNonZeroInt(min: number, max: number): number {
  let val = 0;
  for (let i = 0; i < 30; i++) {
    val = getRandomInt(min, max);
    if (val !== 0) return val;
  }
  return max > 0 ? 1 : -1;
}

function generateOneOpAlgebra(limit: number): { text: string; answer: number } {
  const op = pickRandom(['+', '-', '×', '÷'] as const);

  switch (op) {
    case '+': {
      // Pick x and b in [-limit, limit] such that c = x + b is also in [-limit, limit]
      const x = getRandomInt(-limit, limit);
      const bMin = Math.max(-limit, -limit - x);
      const bMax = Math.min(limit, limit - x);
      const b = getRandomNonZeroInt(bMin, bMax);
      const c = x + b;
      const text = Math.random() < 0.5
        ? `? + ${formatSignedTerm(b)} = ${c}`
        : `${b} + ? = ${c}`;
      return { text, answer: x };
    }
    case '-': {
      if (Math.random() < 0.5) {
        // ? - b = c => c = x - b
        const x = getRandomInt(-limit, limit);
        const bMin = Math.max(-limit, x - limit);
        const bMax = Math.min(limit, x + limit);
        const b = getRandomNonZeroInt(bMin, bMax);
        const c = x - b;
        return { text: `? - ${formatSignedTerm(b)} = ${c}`, answer: x };
      } else {
        // a - ? = c => c = a - x
        const x = getRandomInt(-limit, limit);
        const aMin = Math.max(-limit, x - limit);
        const aMax = Math.min(limit, x + limit);
        const a = getRandomNonZeroInt(aMin, aMax);
        const c = a - x;
        return { text: `${a} - ? = ${c}`, answer: x };
      }
    }
    case '×': {
      // ? × b = c or a × ? = c with |factor| >= 2 so solution is unique and non-trivial
      const maxFactor = Math.min(12, Math.floor(limit / 2));
      const factorMag = getRandomInt(2, Math.max(2, maxFactor));
      const factor = Math.random() < 0.5 ? factorMag : -factorMag;
      const maxX = Math.floor(limit / factorMag);
      const x = getRandomInt(-maxX, maxX);
      const c = x * factor;
      const text = Math.random() < 0.5
        ? `? × ${formatSignedTerm(factor)} = ${c}`
        : `${factor} × ? = ${c}`;
      return { text, answer: x };
    }
    case '÷': {
      const maxDiv = Math.min(12, Math.floor(limit / 2));
      if (Math.random() < 0.5) {
        // ? ÷ b = c => x = b * c
        const bMag = getRandomInt(2, Math.max(2, maxDiv));
        const b = Math.random() < 0.5 ? bMag : -bMag;
        const maxC = Math.floor(limit / bMag);
        const c = getRandomNonZeroInt(-maxC, maxC);
        const x = b * c;
        return { text: `? ÷ ${formatSignedTerm(b)} = ${c}`, answer: x };
      } else {
        // a ÷ ? = c => a = x * c, both x != 0 and c != 0 so solution is unique
        const xMag = getRandomInt(2, Math.max(2, maxDiv));
        const x = Math.random() < 0.5 ? xMag : -xMag;
        const maxC = Math.floor(limit / xMag);
        const c = getRandomNonZeroInt(-maxC, maxC);
        const a = x * c;
        return { text: `${a} ÷ ? = ${c}`, answer: x };
      }
    }
  }
}

function generateTwoOpAlgebra(limit: number): { text: string; answer: number } {
  const templates = [
    // 1. a × ? ± b = c  or  ? × a ± b = c
    (): { text: string; answer: number } => {
      const maxA = Math.min(12, Math.floor(limit / 3));
      const aMag = getRandomInt(2, Math.max(2, maxA));
      const a = Math.random() < 0.5 ? aMag : -aMag;
      const maxX = Math.floor(limit / aMag);
      const x = getRandomNonZeroInt(-maxX, maxX);
      const prod = a * x;
      const bMin = Math.max(-limit, -limit - prod);
      const bMax = Math.min(limit, limit - prod);
      const b = getRandomNonZeroInt(bMin, bMax);
      const c = prod + b;
      const text = Math.random() < 0.5
        ? `${a} × ? ${formatAddSubTail(b)} = ${c}`
        : `? × ${formatSignedTerm(a)} ${formatAddSubTail(b)} = ${c}`;
      return { text, answer: x };
    },
    // 2. a + b × ? = c  or  a - b × ? = c
    (): { text: string; answer: number } => {
      const maxB = Math.min(12, Math.floor(limit / 3));
      const b = getRandomInt(2, Math.max(2, maxB));
      const maxX = Math.floor(limit / b);
      const x = getRandomNonZeroInt(-maxX, maxX);
      const prod = b * x;
      const useSub = Math.random() < 0.5;
      const signedProd = useSub ? -prod : prod;
      const aMin = Math.max(-limit, -limit - signedProd);
      const aMax = Math.min(limit, limit - signedProd);
      const a = getRandomNonZeroInt(aMin, aMax);
      const c = a + signedProd;
      const opSymbol = useSub ? '-' : '+';
      return { text: `${a} ${opSymbol} ${b} × ? = ${c}`, answer: x };
    },
    // 3. ? ÷ a ± b = c
    (): { text: string; answer: number } => {
      const maxA = Math.min(10, Math.floor(limit / 3));
      const aMag = getRandomInt(2, Math.max(2, maxA));
      const a = Math.random() < 0.5 ? aMag : -aMag;
      const maxQ = Math.floor(limit / aMag);
      const q = getRandomNonZeroInt(-maxQ, maxQ);
      const x = a * q;
      const bMin = Math.max(-limit, -limit - q);
      const bMax = Math.min(limit, limit - q);
      const b = getRandomNonZeroInt(bMin, bMax);
      const c = q + b;
      return { text: `? ÷ ${formatSignedTerm(a)} ${formatAddSubTail(b)} = ${c}`, answer: x };
    },
    // 4. a ÷ ? ± b = c
    (): { text: string; answer: number } => {
      const maxX = Math.min(12, Math.floor(limit / 3));
      const xMag = getRandomInt(2, Math.max(2, maxX));
      const x = Math.random() < 0.5 ? xMag : -xMag;
      const maxQ = Math.floor(limit / xMag);
      const q = getRandomNonZeroInt(-maxQ, maxQ);
      const a = x * q;
      const bMin = Math.max(-limit, -limit - q);
      const bMax = Math.min(limit, limit - q);
      const b = getRandomNonZeroInt(bMin, bMax);
      const c = q + b;
      return { text: `${a} ÷ ? ${formatAddSubTail(b)} = ${c}`, answer: x };
    },
    // 5. a × (? ± b) = c
    (): { text: string; answer: number } => {
      const maxA = Math.min(10, Math.floor(limit / 3));
      const aMag = getRandomInt(2, Math.max(2, maxA));
      const a = Math.random() < 0.5 ? aMag : -aMag;
      const maxInner = Math.floor(limit / aMag);
      const inner = getRandomNonZeroInt(-maxInner, maxInner);
      const bMin = Math.max(-limit, inner - limit);
      const bMax = Math.min(limit, inner + limit);
      const b = getRandomNonZeroInt(bMin, bMax);
      const x = inner - b;
      const c = a * inner;
      return { text: `${a} × (? ${formatAddSubTail(b)}) = ${c}`, answer: x };
    },
    // 6. (? ± b) ÷ a = c
    (): { text: string; answer: number } => {
      const maxA = Math.min(10, Math.floor(limit / 3));
      const aMag = getRandomInt(2, Math.max(2, maxA));
      const a = Math.random() < 0.5 ? aMag : -aMag;
      const maxC = Math.floor(limit / aMag);
      const c = getRandomNonZeroInt(-maxC, maxC);
      const inner = a * c;
      const bMin = Math.max(-limit, inner - limit);
      const bMax = Math.min(limit, inner + limit);
      const b = getRandomNonZeroInt(bMin, bMax);
      const x = inner - b;
      return { text: `(? ${formatAddSubTail(b)}) ÷ ${formatSignedTerm(a)} = ${c}`, answer: x };
    },
  ];

  return pickRandom(templates)();
}

function generateAlgebraExpression(difficulty: AlgebraDifficulty): { text: string; answer: number } {
  switch (difficulty) {
    case AlgebraDifficulty.MEDIUM: {
      const limit = 60;
      return Math.random() < 0.5 ? generateOneOpAlgebra(limit) : generateTwoOpAlgebra(limit);
    }
    case AlgebraDifficulty.HARD: {
      const limit = 100;
      return generateTwoOpAlgebra(limit);
    }
    case AlgebraDifficulty.EASY:
    default: {
      const limit = 20;
      return generateOneOpAlgebra(limit);
    }
  }
}


export function generateQuestion(operationType: OperationType, settings: PracticeSettings): Question {
  const id = Date.now().toString() + Math.random().toString();
  let questionParts: (string | FractionType)[] = [];
  let correctAnswer: Answer;
  let choices: Answer[] = [];
  const numDistractors = 3;
  let questionDecimalPlaces: number | undefined = undefined;


  const { 
    lower, upper, 
    exponentPowerLower = 0, exponentPowerUpper = 3,
    fractionNumeratorLower = 1, fractionNumeratorUpper = 10,
    fractionDenominatorLower = 2, fractionDenominatorUpper = 10,
    decimalPlaces = 1,
    decimalAdditionPlaces,
    decimalSubtractionPlaces,
    decimalMultiplicationPlaces,
    decimalDivisionPlaces,
    riddleDifficulty = RiddleDifficulty.EASY,
    algebraDifficulty = AlgebraDifficulty.EASY,
  } = settings;


  switch (operationType) {
    case OperationType.ADDITION: {
      const num1 = getRandomInt(lower, upper);
      const num2 = getRandomInt(lower, upper);
      correctAnswer = num1 + num2;
      questionParts = [`${num1} + ${num2} = ?`];
      choices = [correctAnswer, ...generateNumericDistractors(correctAnswer, numDistractors)];
      break;
    }
    case OperationType.SUBTRACTION: {
      const num1 = getRandomInt(lower, upper);
      const num2 = getRandomInt(lower, upper);
      correctAnswer = num1 - num2;
      questionParts = [`${num1} - ${num2} = ?`];
      choices = [correctAnswer, ...generateNumericDistractors(correctAnswer, numDistractors)];
      break;
    }
    case OperationType.MULTIPLICATION: {
      const num1 = getRandomInt(lower, upper);
      const num2 = getRandomInt(lower, upper);
      correctAnswer = num1 * num2;
      questionParts = [`${num1} × ${num2} = ?`];
      choices = [correctAnswer, ...generateNumericDistractors(correctAnswer, numDistractors)];
      break;
    }
    case OperationType.DIVISION: {
      let num2 = getRandomInt(lower, upper);
      while (num2 === 0) num2 = getRandomInt(Math.max(1, lower), upper); 
      
      const resultLowerBound = Math.max(1, Math.floor(lower / (num2 === 0 ? 1 : Math.abs(num2))));
      const resultUpperBound = Math.max(resultLowerBound, Math.floor(upper / (num2 === 0 ? 1 : Math.abs(num2))), 5);

      const result = getRandomInt(resultLowerBound, resultUpperBound);
      
      const num1 = num2 * result;
      correctAnswer = result;
      questionParts = [`${num1} ÷ ${num2} = ?`];
      choices = [correctAnswer, ...generateNumericDistractors(correctAnswer, numDistractors, 5)];
      break;
    }
    case OperationType.EXPONENT: {
      const base = getRandomInt(lower, upper);
      const actualExpLower = Math.max(0, exponentPowerLower); 
      const actualExpUpper = Math.max(actualExpLower, exponentPowerUpper);
      const exponent = getRandomInt(actualExpLower, actualExpUpper);
      correctAnswer = Math.pow(base, exponent);
      questionParts = [`${base} ^ ${exponent} = ?`];
      choices = [correctAnswer, ...generateNumericDistractors(correctAnswer, numDistractors, Math.abs(correctAnswer) > 10 ? Math.round(Math.abs(correctAnswer)/4) : 10)];
      break;
    }
    case OperationType.FRACTIONS: {
      const n1 = getRandomInt(fractionNumeratorLower, fractionNumeratorUpper);
      const d1 = getRandomInt(Math.max(1, fractionDenominatorLower), fractionDenominatorUpper);
      const n2 = getRandomInt(fractionNumeratorLower, fractionNumeratorUpper);
      const d2 = getRandomInt(Math.max(1, fractionDenominatorLower), fractionDenominatorUpper);

      const f1Raw: FractionType = {numerator: n1, denominator: d1};
      const f2Raw: FractionType = {numerator: n2, denominator: d2};

      const ops = ['+', '-', '×', '÷'] as const;
      const op = ops[getRandomInt(0, ops.length - 1)];
      
      let resNum, resDen;
      switch (op) {
        case '+':
          resNum = f1Raw.numerator * f2Raw.denominator + f2Raw.numerator * f1Raw.denominator;
          resDen = f1Raw.denominator * f2Raw.denominator;
          break;
        case '-':
          resNum = f1Raw.numerator * f2Raw.denominator - f2Raw.numerator * f1Raw.denominator;
          resDen = f1Raw.denominator * f2Raw.denominator;
          break;
        case '×':
          resNum = f1Raw.numerator * f2Raw.numerator;
          resDen = f1Raw.denominator * f2Raw.denominator;
          break;
        case '÷':
          let safeN2 = f2Raw.numerator;
          let safeD2 = f2Raw.denominator;
          if (safeN2 === 0) { 
            safeN2 = getRandomInt(Math.max(1, fractionNumeratorLower), fractionNumeratorUpper);
            safeD2 = getRandomInt(Math.max(1, fractionDenominatorLower), fractionDenominatorUpper);
          }
          resNum = f1Raw.numerator * safeD2;
          resDen = f1Raw.denominator * safeN2;
          if (resDen === 0) { 
             resDen = 1; 
          }
          break;
      }
      correctAnswer = simplifyFraction(resNum, resDen);
      
      const displayOperand = (f: FractionType): string | FractionType => {
        const simplified = simplifyFraction(f.numerator, f.denominator);
        if (simplified.numerator === 0) return "0";
        if (simplified.denominator === 1) return simplified.numerator.toString();
        return simplified;
      };

      const f1Part = displayOperand(f1Raw);
      const f2Part = displayOperand(f2Raw);
      
      questionParts = ["(", f1Part, `) ${op} (`, f2Part, ") = ?"];
      choices = [correctAnswer, ...generateFractionDistractors(correctAnswer as FractionType, numDistractors, 
        {lower: fractionNumeratorLower, upper: fractionNumeratorUpper}, 
        {lower: Math.max(1,fractionDenominatorLower), upper: fractionDenominatorUpper}
      )];
      break;
    }
    case OperationType.SQUARE_ROOT: {
      // Generate whole number answers by working backwards from perfect squares
      const rootLower = Math.max(1, Math.ceil(Math.sqrt(Math.max(1, lower))));
      const rootUpper = Math.max(rootLower, Math.floor(Math.sqrt(Math.max(rootLower * rootLower, upper))));
      
      // Ensure we have a valid range for roots
      const actualRootLower = Math.max(1, rootLower);
      const actualRootUpper = Math.max(actualRootLower, rootUpper);
      
      // Generate a random whole number root
      const wholeRoot = getRandomInt(actualRootLower, actualRootUpper);
      const radicand = wholeRoot * wholeRoot; // This ensures a perfect square
      
      correctAnswer = wholeRoot; // The answer is always a whole number
      questionParts = [`√${radicand} = ?`];
      choices = [correctAnswer, ...generateNumericDistractors(correctAnswer, numDistractors)];
      break;
    }
    case OperationType.DECIMALS: {
      // Define available operations with their corresponding decimal place settings
      const availableOps = [
        { symbol: '+', decimalPlaces: decimalAdditionPlaces ?? decimalPlaces ?? 1 },
        { symbol: '-', decimalPlaces: decimalSubtractionPlaces ?? decimalPlaces ?? 1 },
        { symbol: '×', decimalPlaces: decimalMultiplicationPlaces ?? decimalPlaces ?? 1 },
        { symbol: '÷', decimalPlaces: decimalDivisionPlaces ?? decimalPlaces ?? 1 }
      ];
      
      // Select a random operation
      const selectedOp = availableOps[getRandomInt(0, availableOps.length - 1)];
      const op = selectedOp.symbol;
      questionDecimalPlaces = Math.max(1, Math.min(5, selectedOp.decimalPlaces));
      
      const num1 = getRandomFloat(lower, upper, questionDecimalPlaces);
      let num2 = getRandomFloat(lower, upper, questionDecimalPlaces);
      
      // Ensure num2 is not zero for division
      if (op === '÷') {
        while (Math.abs(num2) < 0.1) {
          num2 = getRandomFloat(Math.max(0.1, lower), upper, questionDecimalPlaces);
        }
      }
      
      let calcResult: number;
      switch (op) {
        case '+': calcResult = num1 + num2; break;
        case '-': calcResult = num1 - num2; break;
        case '×': calcResult = num1 * num2; break;
        case '÷': calcResult = num1 / num2; break;
        default: calcResult = num1 + num2; break; // Fallback, should never happen
      }
      
      const displayDecimalPlaces = getDisplayDecimalPlaces(questionDecimalPlaces);
      const roundedCorrect = Number(calcResult.toFixed(displayDecimalPlaces));
      const distractors = generateDecimalDistractors(roundedCorrect, numDistractors, displayDecimalPlaces);
      const filteredDistractors = distractors.filter((d: number) => Math.abs(d - roundedCorrect) > Math.pow(10, -displayDecimalPlaces));
      choices = shuffleArray([roundedCorrect, ...filteredDistractors]);
      correctAnswer = roundedCorrect; 
      questionParts = [`${num1.toFixed(questionDecimalPlaces)} ${op} ${num2.toFixed(questionDecimalPlaces)} = ?`];
      break;
    }
    case OperationType.RIDDLE: {
      const riddle = generateRiddleExpression(riddleDifficulty);
      correctAnswer = riddle.answer;
      questionParts = [riddle.text];
      choices = shuffleArray([correctAnswer, ...generateNumericDistractors(correctAnswer, numDistractors)]);
      break;
    }
    case OperationType.ALGEBRA: {
      const algebra = generateAlgebraExpression(algebraDifficulty);
      correctAnswer = algebra.answer;
      questionParts = [algebra.text];
      choices = shuffleArray([correctAnswer, ...generateNumericDistractors(correctAnswer, numDistractors)]);
      break;
    }
    default:
      console.error("Unknown operation type in generateQuestion:", operationType);
      throw new Error("Unknown operation type");
  }

  return {
    id,
    parts: questionParts,
    choices: shuffleArray(choices),
    correctAnswer,
    operation: operationType,
    decimalPlaces: questionDecimalPlaces,
  };
}