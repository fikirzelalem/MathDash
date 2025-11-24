import { randomUUID } from "crypto";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import type { Difficulty, GameSession, MathProblem } from "@shared/schema";

// ---- ES MODULE __dirname FIX ----
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Path to highscores.json inside /server/data
const HIGHSCORE_PATH = path.resolve(__dirname, "data", "highscores.json");

interface HighScore {
  name: string;
  score: number;
  difficulty: string;
  date: string;
}

export class Storage {
  private sessions: Map<string, GameSession>;
  private currentProblems: Map<string, MathProblem>;
  private highScores: HighScore[];

  constructor() {
    this.sessions = new Map();
    this.currentProblems = new Map();
    this.highScores = this.loadHighScores(); // Load highscores from JSON
  }

  // ---- JSON High Score Helpers ----

  private loadHighScores(): HighScore[] {
    try {
      const data = fs.readFileSync(HIGHSCORE_PATH, "utf-8");
      return JSON.parse(data) as HighScore[];
    } catch (err) {
      return [];
    }
  }

  private saveHighScores() {
    fs.writeFileSync(HIGHSCORE_PATH, JSON.stringify(this.highScores, null, 2));
  }

  saveNewScore(name: string, score: number, difficulty: string) {
    const entry: HighScore = {
      name,
      score,
      difficulty,
      date: new Date().toISOString(),
    };

    this.highScores.push(entry);

    // Keep only top 10
    this.highScores.sort((a, b) => b.score - a.score);
    this.highScores = this.highScores.slice(0, 10);

    this.saveHighScores();
  }

  getTopScores(): HighScore[] {
    return this.highScores;
  }

  // ---- Game Session Logic ----

  async createGameSession(
    difficulty: Difficulty,
    playerName: string
  ): Promise<{ session: GameSession; problem: MathProblem }> {
    const id = randomUUID();

    const timeLimits = {
      easy: 60,
      medium: 45,
      hard: 30,
    };

    const session: GameSession = {
      id,
      difficulty,
      playerName,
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

    const problem = this.generateProblem(difficulty, 0);
    this.currentProblems.set(id, problem);

    return { session, problem };
  }

  async getGameSession(id: string): Promise<GameSession | undefined> {
    return this.sessions.get(id);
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
    }
  }

  async generateNextProblem(sessionId: string): Promise<MathProblem> {
    const session = this.sessions.get(sessionId);
    if (!session) throw new Error("Session not found");

    return this.generateProblem(
      session.difficulty,
      session.currentProblemIndex
    );
  }

  private generateProblem(
  difficulty: Difficulty,
  problemIndex: number
): MathProblem {
  const id = randomUUID();

  const operations = this.getOperationsForDifficulty(difficulty);
  const operation = operations[Math.floor(Math.random() * operations.length)];

  const ranges = this.getNumberRanges(difficulty, problemIndex);

  let operand1: number = 0;
  let operand2: number = 0;
  let correctAnswer: number = 0;

  switch (operation) {
    case "addition":
      operand1 = this.randomInt(ranges.min, ranges.max);
      operand2 = this.randomInt(ranges.min, ranges.max);
      correctAnswer = operand1 + operand2;
      break;

    case "subtraction":
      operand1 = this.randomInt(ranges.min, ranges.max);
      operand2 = this.randomInt(ranges.min, operand1);
      correctAnswer = operand1 - operand2;
      break;

    case "multiplication":
      operand1 = this.randomInt(ranges.multMin, ranges.multMax);
      operand2 = this.randomInt(ranges.multMin, ranges.multMax);
      correctAnswer = operand1 * operand2;
      break;

    case "division":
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


  private getOperationsForDifficulty(
  difficulty: Difficulty
): ("addition" | "subtraction" | "multiplication" | "division")[] {
  switch (difficulty) {
    case "easy":
      return ["addition", "subtraction"] as const;

    case "medium":
      return ["addition", "subtraction", "multiplication"] as const;

    case "hard":
      return ["addition", "subtraction", "multiplication", "division"] as const;
  }
}

  private getNumberRanges(difficulty: Difficulty, problemIndex: number) {
    const progression = Math.min(Math.floor(problemIndex / 5), 3);

    switch (difficulty) {
      case "easy":
        return {
          min: 1 + progression * 5,
          max: 20 + progression * 10,
          multMin: 2,
          multMax: 5,
          divMin: 2,
          divMax: 5,
        };
      case "medium":
        return {
          min: 10 + progression * 10,
          max: 50 + progression * 20,
          multMin: 3 + progression,
          multMax: 10 + progression * 2,
          divMin: 3,
          divMax: 8,
        };
      case "hard":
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
}

export const storage = new Storage();
