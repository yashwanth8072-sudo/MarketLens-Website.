import { Router } from "express";
import { z } from "zod";
import { extractWebsiteMetadata } from "../services/extractorService.js";

const router = Router();

const extractSchema = z.object({
  url: z.string().trim().min(1, "Please provide a public website URL."),
});

router.post("/", async (req, res) => {
  const parsed = extractSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      ok: false,
      code: "VALIDATION_ERROR",
      error: parsed.error.issues[0]?.message ?? "Invalid URL input.",
    });
    return;
  }

  const result = await extractWebsiteMetadata(parsed.data.url);
  res.json(result);
});

export default router;
