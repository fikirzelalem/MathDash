import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";

export async function registerRoutes(app: Express): Promise<Server> {

  // ⭐ Start a new game session
  app.post("/api/game/start", async (req, res) => {
    try {
      const { difficulty, playerName } = req.body;

      if (!difficulty) {
        return res.status(400).json({ error: "Difficulty is required" });
      }

      const safeName =
        typeof playerName === "string" && playerName.trim().length > 0
          ? playerName.trim().slice(0, 20)
          : "Guest";

      const { session, problem } = await storage.createGameSession(
        difficulty,
        safeName,
      );

      res.json({ session, problem });
    } catch (err) {
      console.error("Error starting game:", err);
      res.status(400).json({ error: "Invalid request" });
    }
  });

  // ⭐ Submit an answer
  app.post("/api/game/answer", async (req, res) => {
    try {
      const { sessionId, answer } = req.body;

      const session = await storage.getGameSession(sessionId);
      if (!session) {
        return res.status(404).json({ error: "Session not found" });
      }

      const currentProblem = await storage.getCurrentProblem(sessionId);
      if (!currentProblem) {
        return res.status(404).json({ error: "No current problem" });
      }

      const correct =
        Math.abs(answer - currentProblem.correctAnswer) < 0.001;

      if (correct) {
        const basePoints =
          session.difficulty === "easy"
            ? 10
            : session.difficulty === "medium"
            ? 20
            : 30;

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

      const nextProblem = await storage.generateNextProblem(sessionId);
      await storage.setCurrentProblem(sessionId, nextProblem);

      res.json({
        correct,
        correctAnswer: currentProblem.correctAnswer,
        score: session.score,
        streak: session.currentStreak,
        nextProblem,
      });
    } catch (err) {
      console.error("Error submitting answer:", err);
      res.status(400).json({ error: "Invalid request" });
    }
  });

  // ⭐ End game + return results + save score to JSON
  app.post("/api/game/end", async (req, res) => {
    try {
      const { sessionId } = req.body;

      const session = await storage.getGameSession(sessionId);
      if (!session) {
        return res.status(404).json({ error: "Session not found" });
      }

      const endTime = Date.now();
      const totalTime = (endTime - session.startTime) / 1000;
      const totalProblems =
        session.correctAnswers + session.incorrectAnswers;

      const accuracy =
        totalProblems > 0
          ? (session.correctAnswers / totalProblems) * 100
          : 0;

      const avgTime =
        totalProblems > 0 ? totalTime / totalProblems : 0;

      // ⭐ Save high score to JSON
      storage.saveNewScore(
        session.playerName,
        session.score,
        session.difficulty,
      );

      const results = {
        finalScore: session.score,
        totalProblems,
        correctAnswers: session.correctAnswers,
        incorrectAnswers: session.incorrectAnswers,
        accuracy,
        averageTimePerProblem: avgTime,
        maxStreak: session.maxStreak,
        difficulty: session.difficulty,
        playerName: session.playerName,
      };

      res.json(results);
    } catch (err) {
      console.error("Error ending game:", err);
      res.status(400).json({ error: "Invalid request" });
    }
  });

  // ⭐ Get Top High Scores (Leaderboard)
  app.get("/api/highscores", (req, res) => {
    try {
      const top = storage.getTopScores();
      res.json({ highscores: top });
    } catch (err) {
      console.error("Error fetching highscores:", err);
      res.status(400).json({ error: "Unable to fetch highscores" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
