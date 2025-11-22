import { pgTable, serial, varchar, integer, timestamp, boolean, real } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { sql } from "drizzle-orm";

// Game difficulty levels
export const difficultyLevels = ['easy', 'medium', 'hard'] as const;
export type Difficulty = typeof difficultyLevels[number];

// Math operation types
export const operationTypes = ['addition', 'subtraction', 'multiplication', 'division'] as const;
export type OperationType = typeof operationTypes[number];

// Users table
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: varchar("username", { length: 50 }).notNull().unique(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  passwordHash: varchar("password_hash", { length: 255 }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertUserSchema = createInsertSchema(users).omit({ id: true, createdAt: true });
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

// High scores table
export const highScores = pgTable("high_scores", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  score: integer("score").notNull(),
  difficulty: varchar("difficulty", { length: 10 }).notNull(),
  accuracy: real("accuracy").notNull(),
  problemsSolved: integer("problems_solved").notNull(),
  maxStreak: integer("max_streak").notNull(),
  gameMode: varchar("game_mode", { length: 20 }).notNull().default('timed'),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertHighScoreSchema = createInsertSchema(highScores).omit({ id: true, createdAt: true });
export type InsertHighScore = z.infer<typeof insertHighScoreSchema>;
export type HighScore = typeof highScores.$inferSelect;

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
