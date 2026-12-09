import React, { useState, useCallback, useEffect } from 'react';
import { GameState, OperationType, type PracticeSettings, type AllPracticeSettings, type PracticeStat, type FinalStats, ALL_OPERATIONS, AnswerFormat, QuestionFormat } from './types';
import { unlockSpeechSynthesis } from './utils/speechHelpers';
import Header from './components/Header';
import SettingsForm, { initialGlobalSettings } from './components/SettingsForm';
import PracticeScreen from './components/PracticeScreen';
import ResultsScreen from './components/ResultsScreen';

// ErrorBoundary for catching runtime errors
class ErrorBoundary extends React.Component<{children: React.ReactNode}, {hasError: boolean, error: any}> {
  constructor(props: {children: React.ReactNode}) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error: any) {
    return { hasError: true, error };
  }
  componentDidCatch(error: any, info: any) {
    console.error('[ErrorBoundary] Caught error:', error, info);
  }
  render() {
    if (this.state.hasError) {
      return <div style={{color: 'red', padding: 20}}>
        <h2>Something went wrong.</h2>
        <pre>{String(this.state.error)}</pre>
      </div>;
    }
    return this.props.children;
  }
}


const loadSavedSelectedOperations = (): OperationType[] => {
  try {
    const raw = localStorage.getItem('mathAppSelectedOperations');
    if (!raw) return [ALL_OPERATIONS[0]];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      const valid = parsed.filter((op): op is OperationType =>
        ALL_OPERATIONS.includes(op as OperationType)
      );
      if (valid.length > 0) return valid;
    }
  } catch {
    // Fallback to default
  }
  return [ALL_OPERATIONS[0]];
};

const loadSavedSettings = (): AllPracticeSettings => {
  try {
    const raw = localStorage.getItem('mathAppSettings');
    if (!raw) return initialGlobalSettings;
    const parsed = JSON.parse(raw);
    const merged = { ...initialGlobalSettings };
    for (const op of ALL_OPERATIONS) {
      if (parsed && parsed[op] && typeof parsed[op] === 'object') {
        merged[op] = { ...initialGlobalSettings[op], ...parsed[op] };
      }
    }
    return merged;
  } catch {
    return initialGlobalSettings;
  }
};

const loadSavedAnswerFormat = (): AnswerFormat => {
  try {
    const saved = localStorage.getItem('mathAppAnswerFormat');
    if (saved === AnswerFormat.OPEN_ENDED || saved === AnswerFormat.MULTIPLE_CHOICE) {
      return saved;
    }
  } catch {
    // Ignore storage errors
  }
  return AnswerFormat.MULTIPLE_CHOICE;
};

const loadSavedQuestionFormat = (): QuestionFormat => {
  try {
    const saved = localStorage.getItem('mathAppQuestionFormat');
    if (saved === QuestionFormat.AUDIO || saved === QuestionFormat.TEXT) {
      return saved;
    }
  } catch {
    // Ignore storage errors
  }
  return QuestionFormat.TEXT;
};


const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>(GameState.SETTINGS);
  console.log('[DEBUG] App rendering, gameState:', gameState);
  const [selectedOperations, setSelectedOperations] = useState<OperationType[]>(loadSavedSelectedOperations);
  const [activeOperations, setActiveOperations] = useState<OperationType[] | null>(null);
  const [activePracticeAllSettings, setActivePracticeAllSettings] = useState<AllPracticeSettings | null>(null);
  const [activeAnswerFormat, setActiveAnswerFormat] = useState<AnswerFormat>(loadSavedAnswerFormat);
  const [activeQuestionFormat, setActiveQuestionFormat] = useState<QuestionFormat>(loadSavedQuestionFormat);
  const [allSettings, setAllSettings] = useState<AllPracticeSettings>(loadSavedSettings);
  
  const [finalStats, setFinalStats] = useState<FinalStats | null>(null);
  const [detailedPracticeStats, setDetailedPracticeStats] = useState<PracticeStat[]>([]);

  // Persist selected operations whenever non-empty
  useEffect(() => {
    if (selectedOperations.length > 0) {
      localStorage.setItem('mathAppSelectedOperations', JSON.stringify(selectedOperations));
    }
  }, [selectedOperations]);

  // Persist settings to localStorage whenever they change
  useEffect(() => {
    localStorage.setItem('mathAppSettings', JSON.stringify(allSettings));
  }, [allSettings]);

  // Persist selected answer format to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem('mathAppAnswerFormat', activeAnswerFormat);
  }, [activeAnswerFormat]);

  // Persist selected question format to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem('mathAppQuestionFormat', activeQuestionFormat);
  }, [activeQuestionFormat]);

  const handleStartPractice = useCallback((
    operations: OperationType[],
    settings: AllPracticeSettings,
    answerFormat: AnswerFormat,
    questionFormat: QuestionFormat
  ) => {
    setSelectedOperations(operations);
    setActiveOperations(operations);
    setActivePracticeAllSettings(settings);
    setActiveAnswerFormat(answerFormat);
    setActiveQuestionFormat(questionFormat);
    setAllSettings(settings); // Keep global settings state updated
    setGameState(GameState.PRACTICING);
  }, []);

  const handleEndPractice = useCallback((practiceData: PracticeStat[], totalTimeMs: number) => {
    const totalQuestions = practiceData.length;
    const correctAnswers = practiceData.filter(stat => stat.isCorrect).length;
    const incorrectAnswers = totalQuestions - correctAnswers;
    const accuracy = totalQuestions > 0 ? (correctAnswers / totalQuestions) * 100 : 0;
    const avgTimePerQuestionMs = totalQuestions > 0 ? Math.round(totalTimeMs / totalQuestions) : 0;

    setFinalStats({
      totalQuestions,
      correctAnswers,
      incorrectAnswers,
      accuracy,
      totalPracticeTimeMs: totalTimeMs,
      avgTimePerQuestionMs,
    });
    setDetailedPracticeStats(practiceData);
    setGameState(GameState.RESULTS);
  }, []);

  const handleRestartSameSettings = useCallback(() => {
    if (activeOperations && activeOperations.length > 0 && activePracticeAllSettings) {
      if (activeQuestionFormat === QuestionFormat.AUDIO) {
        unlockSpeechSynthesis();
      }
      setGameState(GameState.PRACTICING);
    } else {
      // Fallback if state is inconsistent
      setGameState(GameState.SETTINGS);
    }
  }, [activeOperations, activePracticeAllSettings, activeQuestionFormat]);

  const handleGoToSettings = useCallback(() => {
    setGameState(GameState.SETTINGS);
  }, []);

  const renderContent = () => {
    console.log('[DEBUG] renderContent called, gameState:', gameState);
    
    switch (gameState) {
      case GameState.SETTINGS:
        return (
          <SettingsForm
            initialSettings={allSettings}
            initialSelectedOperations={selectedOperations}
            initialAnswerFormat={activeAnswerFormat}
            initialQuestionFormat={activeQuestionFormat}
            onSettingsChange={setAllSettings}
            onSelectedOperationsChange={setSelectedOperations}
            onAnswerFormatChange={setActiveAnswerFormat}
            onQuestionFormatChange={setActiveQuestionFormat}
            onStartPractice={handleStartPractice}
          />
        );
      case GameState.PRACTICING:
        if (activeOperations && activeOperations.length > 0 && activePracticeAllSettings) {
          return (
            <PracticeScreen
              operations={activeOperations}
              allSettings={activePracticeAllSettings}
              answerFormat={activeAnswerFormat}
              questionFormat={activeQuestionFormat}
              onEndPractice={handleEndPractice}
            />
          );
        }
        // Fallback if state is inconsistent
        setGameState(GameState.SETTINGS); 
        return (
          <SettingsForm
            initialSettings={allSettings}
            initialSelectedOperations={selectedOperations}
            initialAnswerFormat={activeAnswerFormat}
            initialQuestionFormat={activeQuestionFormat}
            onSettingsChange={setAllSettings}
            onSelectedOperationsChange={setSelectedOperations}
            onAnswerFormatChange={setActiveAnswerFormat}
            onQuestionFormatChange={setActiveQuestionFormat}
            onStartPractice={handleStartPractice}
          />
        );
      case GameState.RESULTS:
        if (finalStats) {
          return <ResultsScreen stats={finalStats} detailedStats={detailedPracticeStats} onRestartSameSettings={handleRestartSameSettings} onGoToSettings={handleGoToSettings} />;
        }
        // Fallback if stats are missing
        setGameState(GameState.SETTINGS);
        return (
          <SettingsForm
            initialSettings={allSettings}
            initialSelectedOperations={selectedOperations}
            initialAnswerFormat={activeAnswerFormat}
            initialQuestionFormat={activeQuestionFormat}
            onSettingsChange={setAllSettings}
            onSelectedOperationsChange={setSelectedOperations}
            onAnswerFormatChange={setActiveAnswerFormat}
            onQuestionFormatChange={setActiveQuestionFormat}
            onStartPractice={handleStartPractice}
          />
        );
      default:
        return <p>Loading...</p>;
    }
  };

  return (
    <ErrorBoundary>
      <div className="min-h-screen flex flex-col">
        <Header />
        <main className="flex-grow container mx-auto px-3 sm:px-4 py-3 sm:py-6 flex items-center justify-center">
          {renderContent()}
        </main>
        <footer className="text-center py-3 text-xs sm:text-sm text-slate-500">
          <p>&copy; {new Date().getFullYear()} Math Whiz Practice. Sharpen Your Skills!</p>
        </footer>
      </div>
    </ErrorBoundary>
  );
};

export default App;