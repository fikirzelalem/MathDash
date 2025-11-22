import { z } from "zod";

// Game difficulty levels
export const difficultyLevels = ['easy', 'medium', 'hard'] as const;
export type Difficulty = typeof difficultyLevels[number];

// Math operation types
export const operationTypes = ['addition', 'subtraction', 'multiplication', 'division'] as const;
export type OperationType = typeof operationTypes[number];

// Math Problem schema
export const mathProblemSchema = z.object({
  id: z.string(),
  operand1: z.number(),
  operand2: z.number(),
  operation: z.enum(operationTypes),
  correctAnswer: z.number(),
  difficulty: z.enum(difficultyLevels),
});

export type MathProblem = z.infer<typeof mathProblemSchema>;

// Game Session schema
export const gameSessionSchema = z.object({
  id: z.string(),
  difficulty: z.enum(difficultyLevels),
  startTime: z.number(),
  endTime: z.number().optional(),
  currentProblemIndex: z.number(),
  score: z.number(),
  correctAnswers: z.number(),
  incorrectAnswers: z.number(),
  currentStreak: z.number(),
  maxStreak: z.number(),
  timeLimit: z.number(), // in seconds
});

export type GameSession = z.infer<typeof gameSessionSchema>;

// Answer submission schema
export const submitAnswerSchema = z.object({
  sessionId: z.string(),
  answer: z.number(),
});

export type SubmitAnswer = z.infer<typeof submitAnswerSchema>;

// Answer result schema
export const answerResultSchema = z.object({
  correct: z.boolean(),
  correctAnswer: z.number(),
  score: z.number(),
  streak: z.number(),
  nextProblem: mathProblemSchema.optional(),
});

export type AnswerResult = z.infer<typeof answerResultSchema>;

// Game results schema
export const gameResultsSchema = z.object({
  finalScore: z.number(),
  totalProblems: z.number(),
  correctAnswers: z.number(),
  incorrectAnswers: z.number(),
  accuracy: z.number(), // percentage
  averageTimePerProblem: z.number(), // in seconds
  maxStreak: z.number(),
  difficulty: z.enum(difficultyLevels),
});

export type GameResults = z.infer<typeof gameResultsSchema>;

// Start game request schema
export const startGameSchema = z.object({
  difficulty: z.enum(difficultyLevels),
});

export type StartGame = z.infer<typeof startGameSchema>;
