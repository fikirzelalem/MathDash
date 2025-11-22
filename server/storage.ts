import { randomUUID } from "crypto";
import { eq, desc } from "drizzle-orm";
import { db } from "./db";
import type { GameSession, MathProblem, Difficulty, OperationType, InsertUser, User, InsertHighScore, HighScore } from "@shared/schema";
import { users, highScores } from "@shared/schema";

export interface IStorage {
  // Game session operations
  createGameSession(difficulty: Difficulty): Promise<{ session: GameSession; problem: MathProblem }>;
  getGameSession(sessionId: string): Promise<GameSession | undefined>;
  updateGameSession(session: GameSession): Promise<void>;
  getCurrentProblem(sessionId: string): Promise<MathProblem | undefined>;
  setCurrentProblem(sessionId: string, problem: MathProblem): Promise<void>;
  incrementProblemIndex(sessionId: string): Promise<void>;
  generateNextProblem(sessionId: string): Promise<MathProblem>;
  
  // User operations
  createUser(user: InsertUser): Promise<User>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  getUserById(id: number): Promise<User | undefined>;
  
  // High score operations
  createHighScore(highScore: InsertHighScore): Promise<HighScore>;
  getUserHighScores(userId: number, limit?: number): Promise<HighScore[]>;
  getLeaderboard(difficulty: string, gameMode: string, limit?: number): Promise<(HighScore & { username: string })[]>;
  getUserBestScore(userId: number, difficulty: string, gameMode: string): Promise<HighScore | undefined>;
}

export class MemStorage implements IStorage {
  private sessions: Map<string, GameSession>;
  private currentProblems: Map<string, MathProblem>;

  constructor() {
    this.sessions = new Map();
    this.currentProblems = new Map();
  }

  async createGameSession(difficulty: Difficulty): Promise<{ session: GameSession; problem: MathProblem }> {
    const id = randomUUID();
    
    // Set time limits based on difficulty
    const timeLimits = {
      easy: 60,
      medium: 45,
      hard: 30,
    };

    const session: GameSession = {
      id,
      difficulty,
      startTime: Date.now(),
      currentProblemIndex: 0,
      score: 0,
      correctAnswers: 0,
      incorrectAnswers: 0,
      currentStreak: 0,
      maxStreak: 0,
      timeLimit: timeLimits[difficulty],
    };

    this.sessions.set(id, session);

    // Generate first problem
    const problem = this.generateProblem(difficulty, 0);
    this.currentProblems.set(id, problem);

    return { session, problem };
  }

  async getGameSession(sessionId: string): Promise<GameSession | undefined> {
    return this.sessions.get(sessionId);
  }

  async updateGameSession(session: GameSession): Promise<void> {
    this.sessions.set(session.id, session);
  }

  async getCurrentProblem(sessionId: string): Promise<MathProblem | undefined> {
    return this.currentProblems.get(sessionId);
  }

  async setCurrentProblem(sessionId: string, problem: MathProblem): Promise<void> {
    this.currentProblems.set(sessionId, problem);
  }

  async incrementProblemIndex(sessionId: string): Promise<void> {
    const session = this.sessions.get(sessionId);
    if (session) {
      session.currentProblemIndex++;
      this.sessions.set(sessionId, session);
    }
  }

  async generateNextProblem(sessionId: string): Promise<MathProblem> {
    const session = this.sessions.get(sessionId);
    if (!session) {
      throw new Error('Session not found');
    }
    
    return this.generateProblem(session.difficulty, session.currentProblemIndex);
  }

  // Math problem generation
  private generateProblem(difficulty: Difficulty, problemIndex: number): MathProblem {
    const id = randomUUID();
    
    // Determine operation based on difficulty
    const operations: OperationType[] = this.getOperationsForDifficulty(difficulty);
    const operation = operations[Math.floor(Math.random() * operations.length)];
    
    // Get number ranges based on difficulty and progression
    const ranges = this.getNumberRanges(difficulty, problemIndex);
    
    let operand1: number;
    let operand2: number;
    let correctAnswer: number;

    switch (operation) {
      case 'addition':
        operand1 = this.randomInt(ranges.min, ranges.max);
        operand2 = this.randomInt(ranges.min, ranges.max);
        correctAnswer = operand1 + operand2;
        break;
      
      case 'subtraction':
        operand1 = this.randomInt(ranges.min, ranges.max);
        operand2 = this.randomInt(ranges.min, operand1); // Ensure positive result
        correctAnswer = operand1 - operand2;
        break;
      
      case 'multiplication':
        operand1 = this.randomInt(ranges.multMin, ranges.multMax);
        operand2 = this.randomInt(ranges.multMin, ranges.multMax);
        correctAnswer = operand1 * operand2;
        break;
      
      case 'division':
        // Generate division that results in whole number
        operand2 = this.randomInt(ranges.divMin, ranges.divMax);
        correctAnswer = this.randomInt(ranges.divMin, ranges.divMax);
        operand1 = operand2 * correctAnswer;
        break;
    }

    return {
      id,
      operand1,
      operand2,
      operation,
      correctAnswer,
      difficulty,
    };
  }

  private getOperationsForDifficulty(difficulty: Difficulty): OperationType[] {
    switch (difficulty) {
      case 'easy':
        return ['addition', 'subtraction'];
      case 'medium':
        return ['addition', 'subtraction', 'multiplication'];
      case 'hard':
        return ['addition', 'subtraction', 'multiplication', 'division'];
    }
  }

  private getNumberRanges(difficulty: Difficulty, problemIndex: number) {
    // Increase difficulty as player progresses
    const progression = Math.min(Math.floor(problemIndex / 5), 3);
    
    switch (difficulty) {
      case 'easy':
        return {
          min: 1 + progression * 5,
          max: 20 + progression * 10,
          multMin: 2,
          multMax: 5,
          divMin: 2,
          divMax: 5,
        };
      case 'medium':
        return {
          min: 10 + progression * 10,
          max: 50 + progression * 20,
          multMin: 3 + progression,
          multMax: 10 + progression * 2,
          divMin: 3,
          divMax: 8,
        };
      case 'hard':
        return {
          min: 20 + progression * 15,
          max: 100 + progression * 30,
          multMin: 5 + progression * 2,
          multMax: 15 + progression * 3,
          divMin: 4,
          divMax: 12,
        };
    }
  }

  private randomInt(min: number, max: number): number {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }
  
  // User operations
  async createUser(user: InsertUser): Promise<User> {
    const [newUser] = await db.insert(users).values(user).returning();
    return newUser;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  }

  async getUserById(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }
  
  // High score operations
  async createHighScore(highScore: InsertHighScore): Promise<HighScore> {
    const [newScore] = await db.insert(highScores).values(highScore).returning();
    return newScore;
  }

  async getUserHighScores(userId: number, limit: number = 10): Promise<HighScore[]> {
    return await db
      .select()
      .from(highScores)
      .where(eq(highScores.userId, userId))
      .orderBy(desc(highScores.score))
      .limit(limit);
  }

  async getLeaderboard(difficulty: string, gameMode: string, limit: number = 10): Promise<(HighScore & { username: string })[]> {
    const results = await db
      .select({
        id: highScores.id,
        userId: highScores.userId,
        score: highScores.score,
        difficulty: highScores.difficulty,
        accuracy: highScores.accuracy,
        problemsSolved: highScores.problemsSolved,
        maxStreak: highScores.maxStreak,
        gameMode: highScores.gameMode,
        createdAt: highScores.createdAt,
        username: users.username,
      })
      .from(highScores)
      .innerJoin(users, eq(highScores.userId, users.id))
      .where(eq(highScores.difficulty, difficulty))
      .orderBy(desc(highScores.score))
      .limit(limit);
    
    return results;
  }

  async getUserBestScore(userId: number, difficulty: string, gameMode: string): Promise<HighScore | undefined> {
    const [bestScore] = await db
      .select()
      .from(highScores)
      .where(eq(highScores.userId, userId))
      .where(eq(highScores.difficulty, difficulty))
      .where(eq(highScores.gameMode, gameMode))
      .orderBy(desc(highScores.score))
      .limit(1);
    
    return bestScore;
  }
}

export const storage = new MemStorage();
