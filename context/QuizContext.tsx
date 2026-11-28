import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import {BASE_API_URL} from '@/constants/ApiConfig';

interface Question {
  id: number;
  qtn: string;
  qtn_img: string | null;
  lang: '0' | '1';
  opt1: string | null;
  opt1_img: string | null;
  opt2: string | null;
  opt2_img: string | null;
  opt3: string | null;
  opt3_img: string | null;
  opt4: string | null;
  opt4_img: string | null;
  category: string;
  ans: string;
  description: string | null;
  qtn_type: 'single' | 'multiple';
  status: number;
}

interface AnsweredQuestion {
  question: Question;
  selectedAnswers: string[];
  isCorrect: boolean;
}

interface QuizContextType {
  currentQuestion: Question | null;
  currentQuestionIndex: number;
  totalQuestions: number;
  selectedAnswers: string[];
  score: number;
  isQuizFinished: boolean;
  answeredQuestions: AnsweredQuestion[];
  loadingQuestion: boolean;
  showDescription: boolean;
  setShowDescription: (show: boolean) => void;
  setSelectedAnswers: (answers: string[]) => void;
  startNewGame: (language: '0' | '1', category: string) => void;
  submitAnswer: () => void;
  resetQuiz: () => void;
  goToPreviousQuestion: () => void;
  canGoBack: boolean;
}

const QUESTIONS_PER_GAME = 10;

const QuizContext = createContext<QuizContextType | undefined>(undefined);

interface QuizProviderProps {
  children: ReactNode;
}

export const QuizProvider: React.FC<QuizProviderProps> = ({ children }) => {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<string[]>([]);
  const [answeredQuestions, setAnsweredQuestions] = useState<AnsweredQuestion[]>([]);
  const [isQuizFinished, setIsQuizFinished] = useState(false);
  const [loadingQuestion, setLoadingQuestion] = useState(false);
  const [language, setLanguage] = useState<'0' | '1'>('0');
  const [category, setCategory] = useState<string>('');
  const [showDescription, setShowDescription] = useState(false);
  
  // Games have up to 10 questions; fewer if the region has fewer.
  const totalQuestions = questions.length || QUESTIONS_PER_GAME;
  const currentQuestion = questions.length > 0 ? questions[currentQuestionIndex] : null;
  const score = answeredQuestions.filter(q => q.isCorrect).length;
  const canGoBack = currentQuestionIndex > 0;

  const startNewGame = async (selectedLanguage: '0' | '1', selectedCategory: string) => {
    setLoadingQuestion(true);
    setIsQuizFinished(false);
    setCurrentQuestionIndex(0);
    setSelectedAnswers([]);
    setAnsweredQuestions([]);
    setShowDescription(false);
    setLanguage(selectedLanguage);
    setCategory(selectedCategory);

    try {
      const response = await fetch(`${BASE_API_URL}/questions?language=${selectedLanguage}&category=${encodeURIComponent(selectedCategory)}`, {
        headers: {
          'Content-Type': 'application/json',
        }
      });
      if (!response.ok) {
        throw new Error('Failed to fetch questions');
      }
      const responseData = await response.json();

      // console.log('Fetched questions data:', responseData);

      const data: Question[] = responseData.questions || [];

      // Optionally shuffle and slice to totalQuestions
      const shuffled = [...data].sort(() => 0.5 - Math.random());
      const selectedQuestions = shuffled.slice(0, QUESTIONS_PER_GAME);

      setQuestions(selectedQuestions);
    } catch (error) {
      console.error('Error fetching questions:', error);
      setQuestions([]);
    } finally {
      setLoadingQuestion(false);
    }
  };

  const submitAnswer = () => {
    if (!currentQuestion) return;

    // Defensive check for ans field
    const ansString = typeof currentQuestion.ans === 'string' ? currentQuestion.ans : '';
    const correctAnswers = ansString.split(',').map(a => a.trim()).filter(a => a.length > 0);

    const isCorrect = 
      correctAnswers.length === selectedAnswers.length && 
      correctAnswers.every(a => selectedAnswers.includes(a));
    
    const answeredQuestion: AnsweredQuestion = {
      question: currentQuestion,
      selectedAnswers: [...selectedAnswers],
      isCorrect,
    };
    
    // Replace, not append: after "Previous" the player re-answers a question
    // that is already recorded, and it must only count once.
    setAnsweredQuestions([...answeredQuestions.slice(0, currentQuestionIndex), answeredQuestion]);
    setSelectedAnswers([]);
    setShowDescription(false);
    
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
    } else {
      setIsQuizFinished(true);
    }
  };

  const goToPreviousQuestion = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(currentQuestionIndex - 1);
      setSelectedAnswers(answeredQuestions[currentQuestionIndex - 1].selectedAnswers);
      setShowDescription(false);
    }
  };

  const resetQuiz = () => {
    setQuestions([]);
    setCurrentQuestionIndex(0);
    setSelectedAnswers([]);
    setAnsweredQuestions([]);
    setIsQuizFinished(false);
    setShowDescription(false);
  };

  return (
    <QuizContext.Provider value={{
      currentQuestion,
      currentQuestionIndex,
      totalQuestions,
      selectedAnswers,
      score,
      isQuizFinished,
      answeredQuestions,
      loadingQuestion,
      showDescription,
      setShowDescription,
      setSelectedAnswers,
      startNewGame,
      submitAnswer,
      resetQuiz,
      goToPreviousQuestion,
      canGoBack,
    }}>
      {children}
    </QuizContext.Provider>
  );
};

export const useQuiz = () => {
  const context = useContext(QuizContext);
  if (context === undefined) {
    throw new Error('useQuiz must be used within a QuizProvider');
  }
  return context;
};
