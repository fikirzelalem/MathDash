import express from "express";
import { createServer } from "http";
import path from "path";
import { fileURLToPath } from "url";
import runApp from "./app";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function setupStatic(app, server) {
  const clientPath = path.join(__dirname, "..", "client");

  // Serve static files from client/dist if already built
  app.use(express.static(path.join(clientPath)));

  // Fallback: serve index.html
  app.get("*", (req, res) => {
    res.sendFile(path.join(clientPath, "index.html"));
  });
}

(async () => {
  await runApp(setupStatic);
})();
