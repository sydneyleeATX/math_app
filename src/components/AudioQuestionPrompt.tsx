import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { type Question } from '../types';
import {
  questionToSpokenText,
  speakEnglishText,
  stopSpeaking,
  isSpeechSynthesisSupported,
} from '../utils/speechHelpers';

interface AudioQuestionPromptProps {
  question: Question;
  disabled?: boolean;
}

const AudioQuestionPrompt: React.FC<AudioQuestionPromptProps> = ({ question, disabled = false }) => {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const speechSupported = useMemo(() => isSpeechSynthesisSupported(), []);
  const spokenText = useMemo(() => questionToSpokenText(question), [question]);

  const playQuestion = useCallback(() => {
    if (!speechSupported || disabled) return;

    speakEnglishText(spokenText, {
      onStart: () => setIsSpeaking(true),
      onEnd: () => setIsSpeaking(false),
      onError: () => setIsSpeaking(false),
    });
  }, [speechSupported, disabled, spokenText]);

  // Automatically read the question aloud whenever a new question loads
  useEffect(() => {
    if (!speechSupported) return;

    const timerId = window.setTimeout(() => {
      speakEnglishText(spokenText, {
        onStart: () => setIsSpeaking(true),
        onEnd: () => setIsSpeaking(false),
        onError: () => setIsSpeaking(false),
      });
    }, 60);

    return () => {
      window.clearTimeout(timerId);
      stopSpeaking();
      setIsSpeaking(false);
    };
  }, [question.id, spokenText, speechSupported]);

  return (
    <div className="mb-3 sm:mb-5 min-h-[3.5em] flex flex-col items-center justify-center">
      {speechSupported ? (
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={playQuestion}
          disabled={disabled}
          aria-label="Hear question again"
          title="Hear question again"
          className={`inline-flex items-center gap-3 px-6 py-3 rounded-full font-semibold text-base sm:text-lg shadow-md transition-all duration-150 touch-manipulation select-none active:scale-95 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-sky-500 disabled:opacity-50 ${
            isSpeaking
              ? 'bg-sky-600 text-white ring-4 ring-sky-200 animate-pulse'
              : 'bg-sky-100 hover:bg-sky-200 active:bg-sky-300 text-sky-800 border-2 border-sky-300'
          }`}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="w-6 h-6 shrink-0"
            aria-hidden="true"
          >
            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
            <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
            <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
          </svg>
          <span>{isSpeaking ? 'Speaking...' : 'Listen Again'}</span>
        </button>
      ) : (
        <p className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-4 py-2 text-center">
          Audio speech is not supported in this browser. Please switch Question Format to Text.
        </p>
      )}
    </div>
  );
};

export default AudioQuestionPrompt;
