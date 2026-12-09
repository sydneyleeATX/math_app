import React from 'react';

interface NumericKeypadProps {
  onDigit: (digit: string) => void;
  onToggleNegative: () => void;
  onBackspace: () => void;
  onDecimal?: () => void;
  onSlash?: () => void;
  showDecimal?: boolean;
  showSlash?: boolean;
  disabled?: boolean;
}

const NumericKeypad: React.FC<NumericKeypadProps> = ({
  onDigit,
  onToggleNegative,
  onBackspace,
  onDecimal,
  onSlash,
  showDecimal = false,
  showSlash = false,
  disabled = false,
}) => {
  const preventFocusSteal = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
  };

  const baseKeyClass =
    'h-12 sm:h-14 rounded-xl font-semibold text-xl sm:text-2xl flex items-center justify-center ' +
    'select-none touch-manipulation transition-all duration-100 active:scale-95 ' +
    'focus:outline-none focus:ring-2 focus:ring-sky-400 disabled:opacity-45 disabled:pointer-events-none';

  const digitKeyClass = `${baseKeyClass} bg-white hover:bg-sky-50 active:bg-sky-100 text-slate-800 border border-slate-200 shadow-sm`;
  const actionKeyClass = `${baseKeyClass} bg-sky-50 hover:bg-sky-100 active:bg-sky-200 text-sky-800 border border-sky-200 shadow-sm`;
  const backspaceKeyClass = `${baseKeyClass} bg-slate-100 hover:bg-slate-200 active:bg-slate-300 text-slate-700 border border-slate-200 shadow-sm`;

  const hasExtraSymbol = showDecimal || showSlash;

  return (
    <div
      className="bg-slate-50/90 border border-slate-200 rounded-2xl p-2.5 sm:p-3 shadow-inner"
      role="group"
      aria-label="Number pad"
    >
      {/* Digits 1-9 */}
      <div className="grid grid-cols-3 gap-2 sm:gap-2.5">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
          <button
            key={digit}
            type="button"
            disabled={disabled}
            onMouseDown={preventFocusSteal}
            onClick={() => onDigit(digit)}
            className={digitKeyClass}
            aria-label={digit}
          >
            {digit}
          </button>
        ))}
      </div>

      {/* Bottom row: Negative sign, 0, optional contextual symbol (. or /), Backspace */}
      <div
        className={`grid ${hasExtraSymbol ? 'grid-cols-4' : 'grid-cols-3'} gap-2 sm:gap-2.5 mt-2 sm:mt-2.5`}
      >
        <button
          type="button"
          disabled={disabled}
          onMouseDown={preventFocusSteal}
          onClick={onToggleNegative}
          className={actionKeyClass}
          aria-label="Negative sign"
          title="Toggle negative sign"
        >
          <span className="leading-none">−</span>
        </button>

        <button
          type="button"
          disabled={disabled}
          onMouseDown={preventFocusSteal}
          onClick={() => onDigit('0')}
          className={digitKeyClass}
          aria-label="0"
        >
          0
        </button>

        {showDecimal && onDecimal && (
          <button
            type="button"
            disabled={disabled}
            onMouseDown={preventFocusSteal}
            onClick={onDecimal}
            className={actionKeyClass}
            aria-label="Decimal point"
            title="Decimal point"
          >
            .
          </button>
        )}

        {showSlash && !showDecimal && onSlash && (
          <button
            type="button"
            disabled={disabled}
            onMouseDown={preventFocusSteal}
            onClick={onSlash}
            className={actionKeyClass}
            aria-label="Fraction slash"
            title="Fraction slash"
          >
            /
          </button>
        )}

        <button
          type="button"
          disabled={disabled}
          onMouseDown={preventFocusSteal}
          onClick={onBackspace}
          className={backspaceKeyClass}
          aria-label="Backspace"
          title="Backspace"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="w-6 h-6"
            aria-hidden="true"
          >
            <path d="M21 4H8l-7 8 7 8h13a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2z" />
            <line x1="18" y1="9" x2="12" y2="15" />
            <line x1="12" y1="9" x2="18" y2="15" />
          </svg>
        </button>
      </div>
    </div>
  );
};

export default NumericKeypad;
