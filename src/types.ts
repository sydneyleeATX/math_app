export enum OperationType {
  ADDITION = 'Addition',
  SUBTRACTION = 'Subtraction',
  MULTIPLICATION = 'Multiplication',
  DIVISION = 'Division',
  EXPONENT = 'Exponent',
  FRACTIONS = 'Fractions',
  SQUARE_ROOT = 'Square Root',
  DECIMALS = 'Decimal Operations',
  RIDDLE = 'Riddle',
  ALGEBRA = 'Algebra',
}

export const ALL_OPERATIONS: OperationType[] = [
  OperationType.ADDITION,
  OperationType.SUBTRACTION,
  OperationType.MULTIPLICATION,
  OperationType.DIVISION,
  OperationType.EXPONENT,
  OperationType.FRACTIONS,
  OperationType.SQUARE_ROOT,
  OperationType.DECIMALS,
  OperationType.RIDDLE,
  OperationType.ALGEBRA,
];

export enum RiddleDifficulty {
  EASY = 'Easy',
  MEDIUM = 'Medium',
  HARD = 'Hard',
}

export enum AlgebraDifficulty {
  EASY = 'Easy',
  MEDIUM = 'Medium',
  HARD = 'Hard',
}

export interface FractionType { // Renamed from Fraction to FractionType
  numerator: number;
  denominator: number;
}

export type Answer = number | FractionType;

export interface Question {
  id: string;
  parts: (string | FractionType)[]; // Changed from text: string
  choices: Answer[];
  correctAnswer: Answer;
  operation: OperationType;
  decimalPlaces?: number; // For decimal operations to guide formatting
}

export interface PracticeSettings {
  lower: number;
  upper: number;
  // Specific for exponents (base limits are lower/upper, exponent power has its own limits)
  exponentPowerLower?: number; 
  exponentPowerUpper?: number;
  // Specific for fractions (numerator/denominator limits)
  fractionNumeratorLower?: number;
  fractionNumeratorUpper?: number;
  fractionDenominatorLower?: number; // Should be > 0
  fractionDenominatorUpper?: number;
  // Specific for decimals - separate settings for each operation
  decimalPlaces?: number; // Legacy - kept for backward compatibility
  decimalAdditionPlaces?: number;
  decimalSubtractionPlaces?: number;
  decimalMultiplicationPlaces?: number;
  decimalDivisionPlaces?: number;
  // Specific for riddles
  riddleDifficulty?: RiddleDifficulty;
  // Specific for algebra
  algebraDifficulty?: AlgebraDifficulty;
}

export type AllPracticeSettings = {
  [key in OperationType]: PracticeSettings;
};

export enum QuestionFormat {
  TEXT = 'Text',
  AUDIO = 'Audio',
}

export enum AnswerFormat {
  MULTIPLE_CHOICE = 'Multiple Choice',
  OPEN_ENDED = 'Open Ended',
}

export enum GameState {
  SETTINGS = 'SETTINGS',
  PRACTICING = 'PRACTICING',
  RESULTS = 'RESULTS',
}

export interface PracticeStat {
  question: Question;
  userAnswer: Answer;
  isCorrect: boolean;
  timeTakenMs: number;
}

export interface FinalStats {
  totalQuestions: number;
  correctAnswers: number;
  incorrectAnswers: number;
  accuracy: number; // Percentage
  totalPracticeTimeMs: number;
  avgTimePerQuestionMs: number;
}