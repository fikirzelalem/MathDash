import { z } from "zod";

// -------------------------
// Difficulty Levels
// -------------------------
export const difficultyLevels = ['easy', 'medium', 'hard'] as const;
export type Difficulty = typeof difficultyLevels[number];

export const operationTypes = ['addition', 'subtraction', 'multiplication', 'division'] as const;
export type OperationType = typeof operationTypes[number];

// -------------------------
// Math Problem Schema
// -------------------------
export const mathProblemSchema = z.object({
  id: z.string(),
  operand1: z.number(),
  operand2: z.number(),
  operation: z.enum(operationTypes),
  correctAnswer: z.number(),
  difficulty: z.enum(difficultyLevels),
});

export type MathProblem = z.infer<typeof mathProblemSchema>;

// -------------------------
// Game Session Schema
// -------------------------
export const gameSessionSchema = z.object({
  id: z.string(),
  difficulty: z.enum(difficultyLevels),
  playerName: z.string(),        // ⭐ ADDED
  startTime: z.number(),
  endTime: z.number().optional(),
  currentProblemIndex: z.number(),
  score: z.number(),
  correctAnswers: z.number(),
  incorrectAnswers: z.number(),
  currentStreak: z.number(),
  maxStreak: z.number(),
  timeLimit: z.number(),
});

export type GameSession = z.infer<typeof gameSessionSchema>;

// -------------------------
// Submit Answer Schema
// -------------------------
export const submitAnswerSchema = z.object({
  sessionId: z.string(),
  answer: z.number(),
});

export type SubmitAnswer = z.infer<typeof submitAnswerSchema>;

// -------------------------
// Answer Result Schema
// -------------------------
export const answerResultSchema = z.object({
  correct: z.boolean(),
  correctAnswer: z.number(),
  score: z.number(),
  streak: z.number(),
  nextProblem: mathProblemSchema.optional(),
});

export type AnswerResult = z.infer<typeof answerResultSchema>;

// -------------------------
// Game Results Schema
// -------------------------
export const gameResultsSchema = z.object({
  finalScore: z.number(),
  totalProblems: z.number(),
  correctAnswers: z.number(),
  incorrectAnswers: z.number(),
  accuracy: z.number(),
  averageTimePerProblem: z.number(),
  maxStreak: z.number(),
  difficulty: z.enum(difficultyLevels),
  playerName: z.string(),       // ⭐ ADDED
});

export type GameResults = z.infer<typeof gameResultsSchema>;

// -------------------------
// Start Game Schema
// -------------------------
export const startGameSchema = z.object({
  difficulty: z.enum(difficultyLevels),
  playerName: z.string().optional(),    // ⭐ ADDED
});

export type StartGame = z.infer<typeof startGameSchema>;
