import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { startGameSchema, submitAnswerSchema } from "@shared/schema";
import type { Difficulty, GameResults } from "@shared/schema";

export async function registerRoutes(app: Express): Promise<Server> {
  // Start a new game session
  app.post("/api/game/start", async (req, res) => {
    try {
      const { difficulty } = startGameSchema.parse(req.body);
      const { session, problem } = await storage.createGameSession(difficulty);
      
      res.json({ session, problem });
    } catch (error) {
      console.error("Error starting game:", error);
      res.status(400).json({ error: "Invalid request" });
    }
  });

  // Submit an answer
  app.post("/api/game/answer", async (req, res) => {
    try {
      const { sessionId, answer } = submitAnswerSchema.parse(req.body);
      
      const session = await storage.getGameSession(sessionId);
      if (!session) {
        return res.status(404).json({ error: "Session not found" });
      }

      const currentProblem = await storage.getCurrentProblem(sessionId);
      if (!currentProblem) {
        return res.status(404).json({ error: "No current problem" });
      }

      // Check if answer is correct
      const correct = Math.abs(answer - currentProblem.correctAnswer) < 0.001;
      
      // Update session based on answer
      if (correct) {
        // Calculate points based on difficulty and streak
        const basePoints = session.difficulty === 'easy' ? 10 : session.difficulty === 'medium' ? 20 : 30;
        const streakBonus = Math.min(session.currentStreak * 5, 50);
        const points = basePoints + streakBonus;
        
        session.score += points;
        session.correctAnswers++;
        session.currentStreak++;
        session.maxStreak = Math.max(session.maxStreak, session.currentStreak);
      } else {
        session.incorrectAnswers++;
        session.currentStreak = 0;
      }

      await storage.updateGameSession(session);
      await storage.incrementProblemIndex(sessionId);

      // Generate next problem with progressive difficulty
      const nextProblem = await storage.generateNextProblem(sessionId);
      await storage.setCurrentProblem(sessionId, nextProblem);

      res.json({
        correct,
        correctAnswer: currentProblem.correctAnswer,
        score: session.score,
        streak: session.currentStreak,
        nextProblem,
      });
    } catch (error) {
      console.error("Error submitting answer:", error);
      res.status(400).json({ error: "Invalid request" });
    }
  });

  // End game session and get results
  app.post("/api/game/end", async (req, res) => {
    try {
      const { sessionId } = req.body;
      
      const session = await storage.getGameSession(sessionId);
      if (!session) {
        return res.status(404).json({ error: "Session not found" });
      }

      // Calculate final statistics
      const endTime = Date.now();
      const totalTime = (endTime - session.startTime) / 1000; // in seconds
      const totalProblems = session.correctAnswers + session.incorrectAnswers;
      const accuracy = totalProblems > 0 ? (session.correctAnswers / totalProblems) * 100 : 0;
      const averageTimePerProblem = totalProblems > 0 ? totalTime / totalProblems : 0;

      const results: GameResults = {
        finalScore: session.score,
        totalProblems,
        correctAnswers: session.correctAnswers,
        incorrectAnswers: session.incorrectAnswers,
        accuracy,
        averageTimePerProblem,
        maxStreak: session.maxStreak,
        difficulty: session.difficulty,
      };

      // Update session end time
      session.endTime = endTime;
      await storage.updateGameSession(session);

      res.json(results);
    } catch (error) {
      console.error("Error ending game:", error);
      res.status(400).json({ error: "Invalid request" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
