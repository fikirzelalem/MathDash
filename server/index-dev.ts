import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import runApp from "./app";
import type { Express } from "express";
import type { Server } from "http";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function setupFrontend(app: Express, server: Server) {
  const vite = await createViteServer({
    root: path.join(__dirname, "..", "client"),
    server: {
      middlewareMode: true,
      hmr: { server },
    },
    appType: "custom",
  });

  // use Vite middlewares
  app.use(vite.middlewares);

  // fallback to index.html
  app.use("*", async (req, res, next) => {
    try {
      const url = req.originalUrl;

      const indexHtml = fs.readFileSync(
        path.join(__dirname, "..", "client", "index.html"),
        "utf-8"
      );

      const transformedHtml = await vite.transformIndexHtml(url, indexHtml);

      res.status(200).set({ "Content-Type": "text/html" }).end(transformedHtml);
    } catch (err) {
      vite.ssrFixStacktrace(err);
      next(err);
    }
  });
}

(async () => {
  await runApp(setupFrontend);
})();
