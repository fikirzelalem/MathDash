import { type Server } from "node:http";
import express, { type Express, type Request, Response, NextFunction } from "express";
import { registerRoutes } from "./routes";

// Simple console logger
function log(message: string, source = "express") {
  const time = new Date().toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
  });
  console.log(`${time} [${source}] ${message}`);
}

export const app = express();

// ---- Middleware ----

// Parse JSON bodies
app.use(express.json());

// Allow form data
app.use(express.urlencoded({ extended: false }));

// Log API calls
app.use((req, res, next) => {
  const start = Date.now();

  res.on("finish", () => {
    if (req.path.startsWith("/api")) {
      const duration = Date.now() - start;
      log(`${req.method} ${req.path} ${res.statusCode} in ${duration}ms`);
    }
  });

  next();
});

// ---- Main App Runner ----

export default async function runApp(
  setup: (app: Express, server: Server) => Promise<void>
) {
  const server = await registerRoutes(app);

  // Error handler
  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";
    res.status(status).json({ message });
    console.error("Unhandled error:", err);
  });

  // Run custom setup (Vite or static) 
  await setup(app, server);

  // Start server
  const port = parseInt(process.env.PORT || "5172", 10);
  server.listen(port, "0.0.0.0", () => {
    log(`Server running on http://localhost:${port}`);
  });
}
