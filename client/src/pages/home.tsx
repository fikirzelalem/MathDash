import { useState, useRef, useEffect } from "react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Timer, Trophy, Zap, TrendingUp, Target, RotateCcw, Home as HomeIcon } from "lucide-react";
import type { GameSession, MathProblem, AnswerResult, GameResults, Difficulty } from "@shared/schema";

export default function HomePage() {
  const [gameState, setGameState] = useState<'start' | 'playing' | 'results'>('start');
  const [selectedDifficulty, setSelectedDifficulty] = useState<Difficulty>('medium');
  const [currentSession, setCurrentSession] = useState<GameSession | null>(null);
  const [currentProblem, setCurrentProblem] = useState<MathProblem | null>(null);
  const [userAnswer, setUserAnswer] = useState('');
  const [feedback, setFeedback] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [timeRemaining, setTimeRemaining] = useState(60);
  const [gameResults, setGameResults] = useState<GameResults | null>(null);
  const [isAnswerShaking, setIsAnswerShaking] = useState(false);
  const [isScorePulsing, setIsScorePulsing] = useState(false);
  
  // Timer management
  const timerIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const activeSessionIdRef = useRef<string | null>(null);

  // Cleanup timer on unmount
  useEffect(() => {
    return () => {
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
      }
    };
  }, []);

  // Clear any existing timer
  const clearTimer = () => {
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
  };

  // Start game mutation
  const startGameMutation = useMutation({
    mutationFn: async (difficulty: Difficulty) => {
      const response = await apiRequest(
        'POST',
        '/api/game/start',
        { difficulty }
      );
      return await response.json() as { session: GameSession; problem: MathProblem };
    },
    onSuccess: (data) => {
      clearTimer(); // Clear any previous timer
      activeSessionIdRef.current = data.session.id;
      setCurrentSession(data.session);
      setCurrentProblem(data.problem);
      setTimeRemaining(data.session.timeLimit);
      setGameState('playing');
      setUserAnswer('');
      setFeedback(null);
      startTimer(data.session.timeLimit, data.session.id);
    },
  });

  // Submit answer mutation
  const submitAnswerMutation = useMutation({
    mutationFn: async (answer: number) => {
      if (!currentSession) throw new Error('No active session');
      const response = await apiRequest(
        'POST',
        '/api/game/answer',
        { sessionId: currentSession.id, answer }
      );
      return await response.json() as AnswerResult;
    },
    onSuccess: (data) => {
      if (data.correct) {
        setFeedback({ message: 'Correct!', type: 'success' });
        setIsScorePulsing(true);
        setTimeout(() => setIsScorePulsing(false), 300);
        
        if (currentSession) {
          setCurrentSession({
            ...currentSession,
            score: data.score,
            currentStreak: data.streak,
            maxStreak: Math.max(currentSession.maxStreak, data.streak),
            correctAnswers: currentSession.correctAnswers + 1,
          });
        }
      } else {
        setFeedback({ message: `Wrong! The answer was ${data.correctAnswer}`, type: 'error' });
        setIsAnswerShaking(true);
        setTimeout(() => setIsAnswerShaking(false), 200);
        
        if (currentSession) {
          setCurrentSession({
            ...currentSession,
            currentStreak: 0,
            incorrectAnswers: currentSession.incorrectAnswers + 1,
          });
        }
      }

      if (data.nextProblem) {
        setCurrentProblem(data.nextProblem);
      }
      
      setUserAnswer('');
      setTimeout(() => setFeedback(null), 2000);
    },
  });

  // End game mutation
  const endGameMutation = useMutation({
    mutationFn: async (sessionId: string) => {
      const response = await apiRequest(
        'POST',
        '/api/game/end',
        { sessionId }
      );
      return await response.json() as GameResults;
    },
    onSuccess: (data) => {
      clearTimer(); // Clear timer when game ends
      activeSessionIdRef.current = null;
      setGameResults(data);
      setGameState('results');
    },
  });

  // Timer logic
  const startTimer = (duration: number, sessionId: string) => {
    const startTime = Date.now();
    const endTime = startTime + duration * 1000;

    timerIntervalRef.current = setInterval(() => {
      const now = Date.now();
      const remaining = Math.max(0, Math.ceil((endTime - now) / 1000));
      setTimeRemaining(remaining);

      if (remaining === 0 && timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
        timerIntervalRef.current = null;
        // Only end game if this is still the active session
        if (activeSessionIdRef.current === sessionId) {
          endGameMutation.mutate(sessionId);
        }
      }
    }, 100);
  };

  const handleStartGame = () => {
    startGameMutation.mutate(selectedDifficulty);
  };

  const handleSubmitAnswer = (e: React.FormEvent) => {
    e.preventDefault();
    const answer = parseFloat(userAnswer);
    if (!isNaN(answer)) {
      submitAnswerMutation.mutate(answer);
    }
  };

  const handlePlayAgain = () => {
    clearTimer(); // Clear timer before resetting
    activeSessionIdRef.current = null;
    setGameState('start');
    setCurrentSession(null);
    setCurrentProblem(null);
    setGameResults(null);
    setUserAnswer('');
    setFeedback(null);
  };

  const getOperationSymbol = (operation: string) => {
    switch (operation) {
      case 'addition': return '+';
      case 'subtraction': return '−';
      case 'multiplication': return '×';
      case 'division': return '÷';
      default: return '+';
    }
  };

  const getDifficultyColor = (difficulty: Difficulty) => {
    switch (difficulty) {
      case 'easy': return 'bg-green-500';
      case 'medium': return 'bg-yellow-500';
      case 'hard': return 'bg-red-500';
    }
  };

  // Start Screen
  if (gameState === 'start') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/10 via-background to-accent/10 p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center space-y-2 pb-4">
            <div className="flex justify-center mb-2">
              <div className="bg-primary/10 p-4 rounded-2xl">
                <Zap className="w-12 h-12 text-primary" />
              </div>
            </div>
            <CardTitle className="text-5xl font-bold tracking-tight">Math Dash</CardTitle>
            <CardDescription className="text-xl">
              Test your speed and sharpen your math skills!
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-8">
            <div className="space-y-4">
              <label className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                Select Difficulty
              </label>
              <div className="flex flex-col gap-3">
                {(['easy', 'medium', 'hard'] as Difficulty[]).map((difficulty) => (
                  <Button
                    key={difficulty}
                    variant={selectedDifficulty === difficulty ? 'default' : 'outline'}
                    size="lg"
                    onClick={() => setSelectedDifficulty(difficulty)}
                    className="w-full justify-start text-lg font-semibold capitalize"
                    data-testid={`button-difficulty-${difficulty}`}
                  >
                    <div className="flex items-center gap-3 w-full">
                      <div className={`w-3 h-3 rounded-full ${getDifficultyColor(difficulty)}`} />
                      <span className="flex-1 text-left">{difficulty}</span>
                      {difficulty === 'easy' && <Badge variant="secondary" className="text-xs">60s</Badge>}
                      {difficulty === 'medium' && <Badge variant="secondary" className="text-xs">45s</Badge>}
                      {difficulty === 'hard' && <Badge variant="secondary" className="text-xs">30s</Badge>}
                    </div>
                  </Button>
                ))}
              </div>
            </div>

            <Button
              size="lg"
              onClick={handleStartGame}
              disabled={startGameMutation.isPending}
              className="w-full text-2xl py-6 font-bold"
              data-testid="button-start-game"
            >
              {startGameMutation.isPending ? 'Starting...' : 'Start Game'}
            </Button>

            <div className="grid grid-cols-2 gap-4 pt-4 border-t">
              <div className="text-center space-y-1">
                <Timer className="w-5 h-5 mx-auto text-muted-foreground" />
                <p className="text-xs text-muted-foreground">Timed Challenge</p>
              </div>
              <div className="text-center space-y-1">
                <Trophy className="w-5 h-5 mx-auto text-muted-foreground" />
                <p className="text-xs text-muted-foreground">Beat Your Score</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Game Screen
  if (gameState === 'playing' && currentSession && currentProblem) {
    const isLowTime = timeRemaining <= 10;
    
    return (
      <div className="min-h-screen flex flex-col bg-gradient-to-br from-primary/5 via-background to-accent/5">
        {/* Top Stats Bar */}
        <div className="border-b bg-card/50 backdrop-blur-sm sticky top-0 z-10">
          <div className="max-w-4xl mx-auto px-4 py-4">
            <div className="flex items-center justify-between gap-4">
              {/* Timer */}
              <div className="flex items-center gap-3">
                <div className={`relative ${isLowTime ? 'animate-pulse' : ''}`}>
                  <div className={`w-16 h-16 rounded-full flex items-center justify-center ${
                    isLowTime ? 'bg-destructive/20' : 'bg-primary/10'
                  }`}>
                    <Timer className={`w-6 h-6 ${isLowTime ? 'text-destructive' : 'text-primary'}`} />
                  </div>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">Time</p>
                  <p className={`text-4xl font-mono font-bold ${isLowTime ? 'text-destructive' : 'text-foreground'}`} data-testid="text-timer">
                    {timeRemaining}s
                  </p>
                </div>
              </div>

              {/* Streak */}
              {currentSession.currentStreak > 0 && (
                <div className="flex items-center gap-2">
                  <Zap className="w-5 h-5 text-yellow-500" />
                  <Badge variant="secondary" className="text-lg font-bold px-3 py-1" data-testid="badge-streak">
                    {currentSession.currentStreak}
                  </Badge>
                </div>
              )}

              {/* Score */}
              <div className="flex items-center gap-3">
                <div>
                  <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide text-right">Score</p>
                  <p 
                    className={`text-4xl font-bold text-right transition-transform ${
                      isScorePulsing ? 'scale-110' : 'scale-100'
                    }`}
                    data-testid="text-score"
                  >
                    {currentSession.score}
                  </p>
                </div>
                <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
                  <Trophy className="w-6 h-6 text-primary" />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Main Problem Area */}
        <div className="flex-1 flex items-center justify-center p-4">
          <div className="w-full max-w-4xl">
            <div className="text-center space-y-8">
              {/* Math Problem */}
              <div className="space-y-4">
                <Badge variant="outline" className="text-sm font-medium capitalize" data-testid="badge-difficulty">
                  {currentSession.difficulty}
                </Badge>
                <div className="text-6xl md:text-7xl font-bold tracking-tight" data-testid="text-problem">
                  {currentProblem.operand1} {getOperationSymbol(currentProblem.operation)} {currentProblem.operand2} = ?
                </div>
              </div>

              {/* Answer Input */}
              <form onSubmit={handleSubmitAnswer} className="space-y-4">
                <div className="flex justify-center">
                  <Input
                    type="number"
                    value={userAnswer}
                    onChange={(e) => setUserAnswer(e.target.value)}
                    placeholder="Your answer"
                    className={`w-64 h-20 text-5xl text-center font-semibold border-4 rounded-2xl ${
                      isAnswerShaking ? 'animate-shake' : ''
                    }`}
                    autoFocus
                    data-testid="input-answer"
                  />
                </div>

                <Button
                  type="submit"
                  size="lg"
                  disabled={!userAnswer || submitAnswerMutation.isPending}
                  className="px-12 py-4 text-xl font-semibold rounded-xl"
                  data-testid="button-submit"
                >
                  {submitAnswerMutation.isPending ? 'Checking...' : 'Submit'}
                </Button>
              </form>

              {/* Feedback Zone */}
              <div className="h-24 flex items-center justify-center">
                {feedback && (
                  <div className={`text-2xl font-bold ${
                    feedback.type === 'success' ? 'text-green-600' : 'text-destructive'
                  }`} data-testid="text-feedback">
                    {feedback.message}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Results Screen
  if (gameState === 'results' && gameResults) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/10 via-background to-accent/10 p-4">
        <Card className="w-full max-w-2xl">
          <CardHeader className="text-center space-y-4 pb-4">
            <div className="flex justify-center">
              <div className="bg-primary/10 p-6 rounded-3xl">
                <Trophy className="w-16 h-16 text-primary" />
              </div>
            </div>
            <CardTitle className="text-4xl font-bold">Game Over!</CardTitle>
            <div className="text-8xl font-bold text-primary" data-testid="text-final-score">
              {gameResults.finalScore}
            </div>
            <CardDescription className="text-xl">Final Score</CardDescription>
          </CardHeader>
          
          <CardContent className="space-y-8">
            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-card border rounded-xl p-6 space-y-2">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Target className="w-4 h-4" />
                  <span className="text-sm font-medium uppercase tracking-wide">Problems Solved</span>
                </div>
                <p className="text-4xl font-bold" data-testid="text-problems-solved">
                  {gameResults.correctAnswers}/{gameResults.totalProblems}
                </p>
              </div>

              <div className="bg-card border rounded-xl p-6 space-y-2">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <TrendingUp className="w-4 h-4" />
                  <span className="text-sm font-medium uppercase tracking-wide">Accuracy</span>
                </div>
                <p className="text-4xl font-bold" data-testid="text-accuracy">
                  {gameResults.accuracy.toFixed(1)}%
                </p>
              </div>

              <div className="bg-card border rounded-xl p-6 space-y-2">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Timer className="w-4 h-4" />
                  <span className="text-sm font-medium uppercase tracking-wide">Avg Time</span>
                </div>
                <p className="text-4xl font-bold" data-testid="text-avg-time">
                  {gameResults.averageTimePerProblem.toFixed(1)}s
                </p>
              </div>

              <div className="bg-card border rounded-xl p-6 space-y-2">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Zap className="w-4 h-4" />
                  <span className="text-sm font-medium uppercase tracking-wide">Best Streak</span>
                </div>
                <p className="text-4xl font-bold" data-testid="text-max-streak">
                  {gameResults.maxStreak}
                </p>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-4">
              <Button
                size="lg"
                onClick={handlePlayAgain}
                className="flex-1 text-xl py-6 font-semibold"
                data-testid="button-play-again"
              >
                <RotateCcw className="w-5 h-5 mr-2" />
                Play Again
              </Button>
              <Button
                size="lg"
                variant="outline"
                onClick={() => {
                  setGameState('start');
                  setCurrentSession(null);
                  setCurrentProblem(null);
                  setGameResults(null);
                }}
                className="flex-1 text-xl py-6 font-semibold"
                data-testid="button-change-difficulty"
              >
                <HomeIcon className="w-5 h-5 mr-2" />
                Change Difficulty
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return null;
}
