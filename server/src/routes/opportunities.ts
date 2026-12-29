import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db.js";

const router = Router();

const opportunitySchema = z.object({
  title: z.string().trim().min(3, "Opportunity title is required.").max(160),
  marketGap: z.string().trim().min(5, "Market gap description is required.").max(2000),
  potentialService: z
    .string()
    .trim()
    .min(3, "Potential BASIXERA TECH service is required.")
    .max(500),
  supportingSummary: z.string().trim().max(1500).optional().nullable(),
  priority: z.enum(["HIGH", "MEDIUM", "LOW"]).default("MEDIUM"),
  status: z.enum(["IDENTIFIED", "UNDER_REVIEW", "RECOMMENDED", "ARCHIVED"]).default("IDENTIFIED"),
  industryId: z.coerce.number().int().positive().optional().nullable(),
  technologyTrendId: z.coerce.number().int().positive().optional().nullable(),
  competitorIds: z.array(z.coerce.number().int().positive()).default([]),
  researchNoteIds: z.array(z.coerce.number().int().positive()).default([]),
});

router.get("/", async (req, res, next) => {
  try {
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
    const status = typeof req.query.status === "string" ? req.query.status : "";
    const priority = typeof req.query.priority === "string" ? req.query.priority : "";
    const industryId = req.query.industryId ? Number(req.query.industryId) : undefined;

    const opportunities = await prisma.opportunity.findMany({
      where: {
        ...(status ? { status } : {}),
        ...(priority ? { priority } : {}),
        ...(industryId ? { industryId } : {}),
        ...(search
          ? {
              OR: [
                { title: { contains: search, mode: "insensitive" as const } },
                { marketGap: { contains: search, mode: "insensitive" as const } },
                { potentialService: { contains: search, mode: "insensitive" as const } },
              ],
            }
          : {}),
      },
      include: {
        industry: true,
        technologyTrend: true,
        competitors: { select: { id: true, name: true, isSample: true } },
        researchNotes: { select: { id: true, title: true, researchDate: true } },
      },
      orderBy: { updatedAt: "desc" },
    });

    res.json(opportunities);
  } catch (err) {
    next(err);
  }
});

router.post("/", async (req, res, next) => {
  try {
    const parsed = opportunitySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid input." });
      return;
    }

    const d = parsed.data;
    const created = await prisma.opportunity.create({
      data: {
        title: d.title,
        marketGap: d.marketGap,
        potentialService: d.potentialService,
        supportingSummary: d.supportingSummary ?? null,
        priority: d.priority,
        status: d.status,
        industryId: d.industryId ?? null,
        technologyTrendId: d.technologyTrendId ?? null,
        isSample: false,
        competitors: { connect: d.competitorIds.map((id) => ({ id })) },
        researchNotes: { connect: d.researchNoteIds.map((id) => ({ id })) },
      },
      include: {
        industry: true,
        technologyTrend: true,
        competitors: { select: { id: true, name: true, isSample: true } },
        researchNotes: { select: { id: true, title: true, researchDate: true } },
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
      res.status(400).json({ error: "Invalid opportunity ID." });
      return;
    }

    const parsed = opportunitySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid input." });
      return;
    }

    const d = parsed.data;
    const updated = await prisma.opportunity.update({
      where: { id },
      data: {
        title: d.title,
        marketGap: d.marketGap,
        potentialService: d.potentialService,
        supportingSummary: d.supportingSummary ?? null,
        priority: d.priority,
        status: d.status,
        industryId: d.industryId ?? null,
        technologyTrendId: d.technologyTrendId ?? null,
        competitors: { set: d.competitorIds.map((cid) => ({ id: cid })) },
        researchNotes: { set: d.researchNoteIds.map((nid) => ({ id: nid })) },
      },
      include: {
        industry: true,
        technologyTrend: true,
        competitors: { select: { id: true, name: true, isSample: true } },
        researchNotes: { select: { id: true, title: true, researchDate: true } },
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
      res.status(400).json({ error: "Invalid opportunity ID." });
      return;
    }
    await prisma.opportunity.delete({ where: { id } });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

export default router;
