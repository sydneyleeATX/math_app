import { OperationType, type Question, type FractionType } from '../types';

const ONES = [
  'zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine',
  'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen',
  'seventeen', 'eighteen', 'nineteen',
];

const TENS = [
  '', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety',
];

const SCALES = ['', 'thousand', 'million', 'billion', 'trillion'];

function underThousandToWords(n: number): string {
  const parts: string[] = [];
  if (n >= 100) {
    parts.push(`${ONES[Math.floor(n / 100)]} hundred`);
    n %= 100;
  }
  if (n >= 20) {
    const tensWord = TENS[Math.floor(n / 10)];
    const onesVal = n % 10;
    parts.push(onesVal > 0 ? `${tensWord} ${ONES[onesVal]}` : tensWord);
  } else if (n > 0) {
    parts.push(ONES[n]);
  }
  return parts.join(' ');
}

export function integerToEnglishWords(n: number): string {
  if (!Number.isFinite(n)) return String(n);
  if (n === 0) return 'zero';

  const isNegative = n < 0;
  let abs = Math.abs(Math.trunc(n));

  if (abs >= 1e15) {
    return isNegative ? `negative ${abs}` : `${abs}`;
  }

  const chunks: string[] = [];
  let scaleIndex = 0;

  while (abs > 0) {
    const chunk = abs % 1000;
    if (chunk > 0) {
      const chunkWords = underThousandToWords(chunk);
      const scale = SCALES[scaleIndex];
      chunks.unshift(scale ? `${chunkWords} ${scale}` : chunkWords);
    }
    abs = Math.floor(abs / 1000);
    scaleIndex++;
  }

  const result = chunks.join(' ');
  return isNegative ? `negative ${result}` : result;
}

export function formatNumberStringForSpeech(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';

  const isNegative = trimmed.startsWith('-');
  const unsigned = isNegative ? trimmed.slice(1) : trimmed;

  if (unsigned.includes('.')) {
    const [intPart, fracPart] = unsigned.split('.');
    const intNum = intPart === '' ? 0 : parseInt(intPart, 10);
    const spokenInt = isNaN(intNum) ? intPart : integerToEnglishWords(intNum);
    const spokenFrac = fracPart
      .split('')
      .map((ch) => {
        const d = parseInt(ch, 10);
        return isNaN(d) ? ch : ONES[d];
      })
      .join(' ');
    const combined = `${spokenInt} point ${spokenFrac}`;
    return isNegative ? `negative ${combined}` : combined;
  }

  const parsed = parseInt(unsigned, 10);
  if (isNaN(parsed)) return trimmed;
  const spoken = integerToEnglishWords(parsed);
  return isNegative ? `negative ${spoken}` : spoken;
}

function formatFractionForSpeech(fraction: FractionType): string {
  const numWords = integerToEnglishWords(fraction.numerator);
  if (fraction.denominator === 1) {
    return numWords;
  }
  const denWords = integerToEnglishWords(fraction.denominator);
  return `${numWords} over ${denWords}`;
}

function operatorToSpeech(op: string): string {
  switch (op) {
    case '+':
      return 'plus';
    case '-':
      return 'minus';
    case '×':
    case '*':
      return 'times';
    case '÷':
    case '/':
      return 'divided by';
    default:
      return op;
  }
}

function isFractionPart(part: string | FractionType): part is FractionType {
  return typeof part === 'object' && part !== null && 'numerator' in part && 'denominator' in part;
}

/**
 * Converts any Question into a natural English phrase suitable for Web Speech API.
 * Examples:
 *  - "710 + 6 = ?"       -> "seven hundred ten plus six"
 *  - "√25 = ?"           -> "the square root of twenty five"
 *  - "5 ^ 2 = ?"         -> "five squared"
 *  - "2 ^ 4 = ?"         -> "two to the power of four"
 *  - "(3/4) + (1/2) = ?" -> "three over four, plus, one over two"
 */
export function questionToSpokenText(question: Question): string {
  // Handle Algebra: equations containing ? (e.g. "? × 4 = 8", "3 × (? + 4) = 21")
  if (question.operation === OperationType.ALGEBRA) {
    const rawAlgebra = question.parts.join(' ').trim();
    return rawAlgebra
      // Unwrap single negative number parentheses like "(-4)" -> "-4"
      .replace(/\((-\d+(?:\.\d+)?)\)/g, '$1')
      // Speak grouped parenthetical expressions like "(? + 4)" clearly
      .replace(/\(([^()]+)\)/g, 'the quantity $1,')
      .replace(/\?/g, 'x')
      .replace(/=/g, 'equals')
      .replace(/×/g, 'times')
      .replace(/÷/g, 'divided by')
      .replace(/\+/g, 'plus')
      // Replace binary subtraction (surrounded by spaces) before converting negative signs on numbers
      .replace(/\s-\s/g, ' minus ')
      .replace(/-?\d+(?:\.\d+)?/g, (num) => formatNumberStringForSpeech(num))
      .replace(/\s+,/g, ',')
      .replace(/\s+/g, ' ')
      .trim();
  }

  // Handle Riddles: natural English sentences with embedded numbers in 1..20
  if (question.operation === OperationType.RIDDLE) {
    const rawRiddle = question.parts.join(' ').trim();
    return rawRiddle
      .replace(/×/g, ' times ')
      .replace(/÷/g, ' divided by ')
      .replace(/\+/g, ' plus ')
      .replace(/-?\d+(?:\.\d+)?/g, (num) => formatNumberStringForSpeech(num))
      .replace(/\?/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  // Handle Fractions (multi-part array containing FractionType objects and strings)
  if (question.operation === OperationType.FRACTIONS || question.parts.some(isFractionPart)) {
    const tokens: string[] = [];

    for (const part of question.parts) {
      if (isFractionPart(part)) {
        tokens.push(formatFractionForSpeech(part));
      } else {
        const cleaned = part.replace(/=\s*\?/g, '').replace(/[()]/g, '').trim();
        if (!cleaned) continue;

        if (/^[+\-×÷]$/.test(cleaned)) {
          tokens.push(`, ${operatorToSpeech(cleaned)},`);
        } else if (/^-?\d+(\.\d+)?$/.test(cleaned)) {
          tokens.push(formatNumberStringForSpeech(cleaned));
        } else {
          tokens.push(cleaned);
        }
      }
    }

    return tokens.join(' ').replace(/\s+,/g, ',').replace(/\s+/g, ' ').trim();
  }

  const rawText = question.parts.join(' ').trim();

  // Handle Square Root: e.g. "√25 = ?"
  const sqrtMatch = rawText.match(/^√\s*(-?\d+(?:\.\d+)?)\s*(?:=\s*\?)?$/);
  if (sqrtMatch) {
    return `the square root of ${formatNumberStringForSpeech(sqrtMatch[1])}`;
  }

  // Handle binary operations: Addition, Subtraction, Multiplication, Division, Exponent, Decimals
  const binaryMatch = rawText.match(
    /^(-?\d+(?:\.\d+)?)\s*([+\-×÷^])\s*(-?\d+(?:\.\d+)?)\s*(?:=\s*\?)?$/
  );
  if (binaryMatch) {
    const [, leftRaw, op, rightRaw] = binaryMatch;
    const leftSpoken = formatNumberStringForSpeech(leftRaw);
    const rightSpoken = formatNumberStringForSpeech(rightRaw);

    if (op === '^') {
      if (rightRaw === '2') return `${leftSpoken} squared`;
      if (rightRaw === '3') return `${leftSpoken} cubed`;
      return `${leftSpoken} to the power of ${rightSpoken}`;
    }

    return `${leftSpoken} ${operatorToSpeech(op)} ${rightSpoken}`;
  }

  // Fallback for any other text format
  return rawText
    .replace(/=\s*\?/g, '')
    .replace(/√/g, 'the square root of ')
    .replace(/×/g, ' times ')
    .replace(/÷/g, ' divided by ')
    .replace(/\+/g, ' plus ')
    .replace(/\^/g, ' to the power of ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function isSpeechSynthesisSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
}

export function stopSpeaking(): void {
  if (!isSpeechSynthesisSupported()) return;
  window.speechSynthesis.cancel();
}

/**
 * Warms up SpeechSynthesis during a user click/tap (helps iOS Safari / mobile Chrome
 * allow subsequent automatic question playback).
 */
export function unlockSpeechSynthesis(): void {
  if (!isSpeechSynthesisSupported()) return;
  try {
    window.speechSynthesis.cancel();
    const silent = new SpeechSynthesisUtterance('');
    silent.lang = 'en-US';
    silent.volume = 0;
    window.speechSynthesis.speak(silent);
  } catch {
    // Ignore browser-specific speech init errors
  }
}

export interface SpeakCallbacks {
  onStart?: () => void;
  onEnd?: () => void;
  onError?: () => void;
}

export function speakEnglishText(text: string, callbacks?: SpeakCallbacks): boolean {
  if (!isSpeechSynthesisSupported() || !text.trim()) {
    callbacks?.onError?.();
    return false;
  }

  try {
    const synth = window.speechSynthesis;
    synth.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    utterance.rate = 0.95;
    utterance.pitch = 1;

    const voices = synth.getVoices();
    if (voices.length > 0) {
      const preferredVoice =
        voices.find((v) => v.lang === 'en-US' && v.localService) ||
        voices.find((v) => v.lang === 'en-US') ||
        voices.find((v) => v.lang.toLowerCase().startsWith('en'));
      if (preferredVoice) {
        utterance.voice = preferredVoice;
      }
    }

    utterance.onstart = () => callbacks?.onStart?.();
    utterance.onend = () => callbacks?.onEnd?.();
    utterance.onerror = () => callbacks?.onError?.();

    synth.speak(utterance);
    return true;
  } catch {
    callbacks?.onError?.();
    return false;
  }
}
