import React, { useState, useEffect, useCallback, useRef } from 'react';
import { OperationType, QuestionFormat, type Question, type Answer, type FractionType } from '../types';
import { areAnswersEqual, formatAnswer } from '../utils/mathHelpers';
import { stopSpeaking } from '../utils/speechHelpers';
import VerticalFraction from './VerticalFraction';
import NumericKeypad from './NumericKeypad';
import AudioQuestionPrompt from './AudioQuestionPrompt';

interface OpenEndedQuestionCardProps {
  question: Question;
  questionFormat: QuestionFormat;
  onAnswerSubmit: (answer: Answer, isCorrect: boolean) => void;
}

const MAX_INPUT_LENGTH = 15;

// Detects touch-primary mobile devices (phones/tablets without a mouse/trackpad)
function useIsTouchMobile(): boolean {
  const getMatches = () => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return false;
    }
    return window.matchMedia('(hover: none) and (pointer: coarse)').matches;
  };

  const [isTouchMobile, setIsTouchMobile] = useState<boolean>(getMatches);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const mediaQuery = window.matchMedia('(hover: none) and (pointer: coarse)');
    const syncMatches = () => setIsTouchMobile(mediaQuery.matches);

    syncMatches();
    window.addEventListener('resize', syncMatches);
    if (mediaQuery.addEventListener) {
      mediaQuery.addEventListener('change', syncMatches);
      return () => {
        window.removeEventListener('resize', syncMatches);
        mediaQuery.removeEventListener('change', syncMatches);
      };
    } else {
      mediaQuery.addListener(syncMatches);
      return () => {
        window.removeEventListener('resize', syncMatches);
        mediaQuery.removeListener(syncMatches);
      };
    }
  }, []);

  return isTouchMobile;
}

const OpenEndedQuestionCard: React.FC<OpenEndedQuestionCardProps> = ({ question, questionFormat, onAnswerSubmit }) => {
  const [userInput, setUserInput] = useState('');
  const [feedback, setFeedback] = useState<{ message: string; isCorrect: boolean } | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const submitTimeoutRef = useRef<number | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const isTouchMobile = useIsTouchMobile();
  const isLocked = feedback !== null;
  const allowDecimal = question.operation === OperationType.DECIMALS;
  const allowFraction = question.operation === OperationType.FRACTIONS;

  // Reset state whenever a new question loads; auto-focus native input only on laptop/desktop
  useEffect(() => {
    setUserInput('');
    setFeedback(null);
    setValidationError(null);
    if (!isTouchMobile && inputRef.current) {
      inputRef.current.focus();
    }
    return () => {
      if (submitTimeoutRef.current !== null) {
        window.clearTimeout(submitTimeoutRef.current);
        submitTimeoutRef.current = null;
      }
    };
  }, [question.id, isTouchMobile]);

  const isFractionType = (part: string | FractionType): part is FractionType => {
    return typeof part === 'object' && part !== null && 'numerator' in part;
  };

  const handleDigit = useCallback((digit: string) => {
    if (isLocked) return;
    setValidationError(null);
    setUserInput((prev) => {
      if (prev.length >= MAX_INPUT_LENGTH) return prev;
      return prev + digit;
    });
  }, [isLocked]);

  const handleToggleNegative = useCallback(() => {
    if (isLocked) return;
    setValidationError(null);
    setUserInput((prev) => {
      if (prev.startsWith('-')) {
        return prev.slice(1);
      }
      if (prev.length >= MAX_INPUT_LENGTH) return prev;
      return '-' + prev;
    });
  }, [isLocked]);

  const handleBackspace = useCallback(() => {
    if (isLocked) return;
    setValidationError(null);
    setUserInput((prev) => prev.slice(0, -1));
  }, [isLocked]);

  const handleDecimal = useCallback(() => {
    if (isLocked || !allowDecimal) return;
    setValidationError(null);
    setUserInput((prev) => {
      if (prev.includes('.') || prev.length >= MAX_INPUT_LENGTH) return prev;
      if (prev === '' || prev === '-') return prev + '0.';
      return prev + '.';
    });
  }, [isLocked, allowDecimal]);

  const handleSlash = useCallback(() => {
    if (isLocked || !allowFraction) return;
    setValidationError(null);
    setUserInput((prev) => {
      if (prev.includes('/') || !/\d/.test(prev) || prev.length >= MAX_INPUT_LENGTH) return prev;
      return prev + '/';
    });
  }, [isLocked, allowFraction]);

  const parseUserAnswer = (input: string): Answer | null => {
    const trimmed = input.trim();

    // Check if it's a fraction (e.g., "3/4" or "-3/4")
    const fractionMatch = trimmed.match(/^(-?\d+)\s*\/\s*(\d+)$/);
    if (fractionMatch) {
      const numerator = parseInt(fractionMatch[1], 10);
      const denominator = parseInt(fractionMatch[2], 10);
      if (denominator === 0) return null;
      return { numerator, denominator };
    }

    // Strict numeric validation so partial strings like "-" or "3/" are rejected
    if (/^-?(\d+\.?\d*|\.\d+)$/.test(trimmed)) {
      const num = parseFloat(trimmed);
      if (!isNaN(num)) {
        return num;
      }
    }

    return null;
  };

  const submitAnswer = useCallback(() => {
    if (isLocked) return;

    if (!userInput.trim()) {
      setValidationError('Please enter an answer');
      return;
    }

    const parsedAnswer = parseUserAnswer(userInput);

    if (parsedAnswer === null) {
      setValidationError('Invalid answer format');
      return;
    }

    setValidationError(null);
    stopSpeaking();
    const isCorrect = areAnswersEqual(parsedAnswer, question.correctAnswer, question.decimalPlaces);

    if (isCorrect) {
      setFeedback({ message: 'Correct!', isCorrect: true });
    } else {
      const correctAnswerStr =
        typeof question.correctAnswer === 'object' && 'numerator' in question.correctAnswer
          ? `${question.correctAnswer.numerator}/${question.correctAnswer.denominator}`
          : formatAnswer(question.correctAnswer, question.decimalPlaces);
      setFeedback({ message: `Incorrect. The answer is ${correctAnswerStr}`, isCorrect: false });
    }

    // Submit the answer after a brief delay to show feedback
    submitTimeoutRef.current = window.setTimeout(() => {
      onAnswerSubmit(parsedAnswer, isCorrect);
    }, 1000);
  }, [isLocked, userInput, question, onAnswerSubmit]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitAnswer();
  };

  const displayBorderClass = feedback
    ? feedback.isCorrect
      ? 'border-green-500 bg-green-50/50'
      : 'border-red-500 bg-red-50/50'
    : validationError
      ? 'border-amber-500 bg-amber-50/40'
      : 'border-sky-400 bg-sky-50/30 ring-2 ring-sky-100';

  return (
    <div className="bg-white p-4 sm:p-6 rounded-xl shadow-2xl w-full max-w-xl">
      {/* Question prompt: Text or Audio */}
      {questionFormat === QuestionFormat.AUDIO ? (
        <AudioQuestionPrompt question={question} disabled={isLocked} />
      ) : (
        <h3 className="text-2xl sm:text-3xl font-bold text-gray-800 mb-3 sm:mb-4 text-center min-h-[2.2em] flex items-center justify-center flex-wrap">
          {question.parts.map((part, index) => (
            <React.Fragment key={index}>
              {isFractionType(part) ? (
                <VerticalFraction fraction={part} />
              ) : (
                <span className="mx-1">{part}</span>
              )}
            </React.Fragment>
          ))}
        </h3>
      )}

      <form onSubmit={handleSubmit} className="space-y-3">
        {isTouchMobile ? (
          /* Phone/touch mode: custom read-only display box (never opens native mobile keyboard) */
          <div>
            <span
              id="answer-display-label"
              className="block text-xs sm:text-sm font-medium text-gray-600 mb-1.5"
            >
              Your Answer:
            </span>
            <div
              role="textbox"
              aria-labelledby="answer-display-label"
              aria-readonly="true"
              aria-live="polite"
              className={`w-full h-12 sm:h-14 px-4 rounded-xl border-2 flex items-center justify-center transition-colors ${displayBorderClass}`}
            >
              {userInput ? (
                <span className="text-2xl sm:text-3xl font-semibold text-slate-800 tabular-nums tracking-wide flex items-center">
                  {userInput}
                  {!isLocked && (
                    <span
                      className="inline-block w-0.5 h-6 sm:h-7 bg-sky-500 ml-0.5 caret-blink"
                      aria-hidden="true"
                    />
                  )}
                </span>
              ) : (
                <span className="text-base sm:text-lg text-slate-400 flex items-center">
                  {!isLocked && (
                    <span
                      className="inline-block w-0.5 h-5 sm:h-6 bg-sky-500 mr-1.5 caret-blink"
                      aria-hidden="true"
                    />
                  )}
                  Tap numbers below
                </span>
              )}
            </div>

            {allowFraction && (
              <p className="text-xs text-gray-500 mt-1 text-center">
                For fractions, use format: 3/4
              </p>
            )}
          </div>
        ) : (
          /* Laptop/desktop mode: standard keyboard input */
          <div>
            <label htmlFor="answer-input" className="block text-sm font-medium text-gray-700 mb-1.5">
              Your Answer:
            </label>
            <input
              ref={inputRef}
              id="answer-input"
              type="text"
              value={userInput}
              onChange={(e) => {
                setValidationError(null);
                setUserInput(e.target.value);
              }}
              className="w-full px-4 py-3 text-xl font-medium border-2 border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500"
              placeholder="Type your answer and press Enter"
              disabled={isLocked}
              autoComplete="off"
            />
            {allowFraction && (
              <p className="text-xs text-gray-500 mt-1">
                For fractions, use format: 3/4
              </p>
            )}
          </div>
        )}

        {/* Inline feedback or validation message */}
        {feedback && (
          <div
            role="status"
            className={`p-2.5 rounded-lg text-center text-sm sm:text-base font-semibold ${
              feedback.isCorrect
                ? 'bg-green-100 text-green-800'
                : 'bg-red-100 text-red-800'
            }`}
          >
            {feedback.message}
          </div>
        )}

        {validationError && !feedback && (
          <div
            role="alert"
            className="p-2 rounded-lg text-center text-sm font-medium bg-amber-100 text-amber-800"
          >
            {validationError}
          </div>
        )}

        {/* Built-in numbers keyboard shown on phones/touch devices below the display box */}
        {isTouchMobile && (
          <NumericKeypad
            onDigit={handleDigit}
            onToggleNegative={handleToggleNegative}
            onBackspace={handleBackspace}
            onDecimal={handleDecimal}
            onSlash={handleSlash}
            showDecimal={allowDecimal}
            showSlash={allowFraction}
            disabled={isLocked}
          />
        )}

        <button
          type="submit"
          disabled={isLocked}
          className="w-full bg-sky-600 hover:bg-sky-700 active:bg-sky-800 disabled:bg-gray-400 text-white font-semibold py-3 px-6 rounded-xl shadow-md transition duration-150 touch-manipulation select-none text-base sm:text-lg"
        >
          Submit Answer
        </button>
      </form>
    </div>
  );
};

export default OpenEndedQuestionCard;
