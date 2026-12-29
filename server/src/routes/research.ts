import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db.js";

const router = Router();

const researchSchema = z.object({
  title: z.string().trim().min(3, "Finding title is required.").max(160),
  observations: z.string().trim().min(5, "Observations are required.").max(4000),
  sourceUrl: z
    .string()
    .trim()
    .url("Source URL must be valid (including https://).")
    .optional()
    .or(z.literal(""))
    .nullable(),
  researchDate: z.string().min(1, "Research date is required."),
  competitorId: z.coerce.number().int().positive().optional().nullable(),
  industryId: z.coerce.number().int().positive().optional().nullable(),
  serviceCategoryId: z.coerce.number().int().positive().optional().nullable(),
  technologyTrendId: z.coerce.number().int().positive().optional().nullable(),
});

router.get("/", async (req, res, next) => {
  try {
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
    const competitorId = req.query.competitorId ? Number(req.query.competitorId) : undefined;
    const industryId = req.query.industryId ? Number(req.query.industryId) : undefined;
    const serviceCategoryId = req.query.serviceCategoryId
      ? Number(req.query.serviceCategoryId)
      : undefined;
    const technologyTrendId = req.query.technologyTrendId
      ? Number(req.query.technologyTrendId)
      : undefined;
    const fromDate = typeof req.query.fromDate === "string" ? req.query.fromDate : "";
    const toDate = typeof req.query.toDate === "string" ? req.query.toDate : "";

    const notes = await prisma.researchNote.findMany({
      where: {
        ...(competitorId ? { competitorId } : {}),
        ...(industryId ? { industryId } : {}),
        ...(serviceCategoryId ? { serviceCategoryId } : {}),
        ...(technologyTrendId ? { technologyTrendId } : {}),
        ...(fromDate || toDate
          ? {
              researchDate: {
                ...(fromDate ? { gte: new Date(fromDate) } : {}),
                ...(toDate ? { lte: new Date(`${toDate}T23:59:59.999Z`) } : {}),
              },
            }
          : {}),
        ...(search
          ? {
              OR: [
                { title: { contains: search, mode: "insensitive" as const } },
                { observations: { contains: search, mode: "insensitive" as const } },
                { sourceUrl: { contains: search, mode: "insensitive" as const } },
                { competitor: { name: { contains: search, mode: "insensitive" as const } } },
              ],
            }
          : {}),
      },
      include: {
        competitor: { select: { id: true, name: true, website: true, isSample: true } },
        industry: true,
        serviceCategory: true,
        technologyTrend: true,
        opportunities: { select: { id: true, title: true } },
      },
      orderBy: [{ researchDate: "desc" }, { createdAt: "desc" }],
    });

    res.json(notes);
  } catch (err) {
    next(err);
  }
});

router.post("/", async (req, res, next) => {
  try {
    const parsed = researchSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid input." });
      return;
    }

    const d = parsed.data;
    const created = await prisma.researchNote.create({
      data: {
        title: d.title,
        observations: d.observations,
        sourceUrl: d.sourceUrl || null,
        researchDate: new Date(d.researchDate),
        competitorId: d.competitorId ?? null,
        industryId: d.industryId ?? null,
        serviceCategoryId: d.serviceCategoryId ?? null,
        technologyTrendId: d.technologyTrendId ?? null,
        isSample: false,
      },
      include: {
        competitor: { select: { id: true, name: true, website: true, isSample: true } },
        industry: true,
        serviceCategory: true,
        technologyTrend: true,
      },
    });

    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

router.put("/:id", async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      res.status(400).json({ error: "Invalid note ID." });
      return;
    }

    const parsed = researchSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid input." });
      return;
    }

    const d = parsed.data;
    const updated = await prisma.researchNote.update({
      where: { id },
      data: {
        title: d.title,
        observations: d.observations,
        sourceUrl: d.sourceUrl || null,
        researchDate: new Date(d.researchDate),
        competitorId: d.competitorId ?? null,
        industryId: d.industryId ?? null,
        serviceCategoryId: d.serviceCategoryId ?? null,
        technologyTrendId: d.technologyTrendId ?? null,
      },
      include: {
        competitor: { select: { id: true, name: true, website: true, isSample: true } },
        industry: true,
        serviceCategory: true,
        technologyTrend: true,
      },
    });

    res.json(updated);
  } catch (err) {
    next(err);
  }
});

router.delete("/:id", async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      res.status(400).json({ error: "Invalid note ID." });
      return;
    }
    await prisma.researchNote.delete({ where: { id } });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

export default router;
