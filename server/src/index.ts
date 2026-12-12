import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import fs from "node:fs";
import path from "node:path";

import categoriesRouter from "./routes/categories.js";
import competitorsRouter from "./routes/competitors.js";
import dashboardRouter from "./routes/dashboard.js";
import extractRouter from "./routes/extract.js";
import opportunitiesRouter from "./routes/opportunities.js";
import reportsRouter from "./routes/reports.js";
import researchRouter from "./routes/research.js";

dotenv.config();

const app = express();
const port = Number(process.env.PORT || 4000);

app.use(
  cors({
    origin: process.env.CORS_ORIGIN || "http://localhost:5173",
  })
);
app.use(express.json({ limit: "1mb" }));

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "marketlens-api" });
});

app.use("/api/dashboard", dashboardRouter);
app.use("/api/competitors", competitorsRouter);
app.use("/api/extract", extractRouter);
app.use("/api/research", researchRouter);
app.use("/api/opportunities", opportunitiesRouter);
app.use("/api/categories", categoriesRouter);
app.use("/api/reports", reportsRouter);

// Serve built frontend if present (useful for single-service Render deployment)
const clientDist = path.resolve(process.cwd(), "../client/dist");
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get("*", (req, res, next) => {
    if (req.path.startsWith("/api")) {
      next();
      return;
    }
    res.sendFile(path.join(clientDist, "index.html"));
  });
}

app.use(
  (
    err: unknown,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction
  ) => {
    console.error("API Error:", err);
    const message = err instanceof Error ? err.message : "Internal server error";
    res.status(500).json({ error: message });
  }
);

app.listen(port, () => {
  console.log(`MarketLens API listening on http://localhost:${port}`);
});
