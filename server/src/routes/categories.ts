import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db.js";

const router = Router();

const categoryBodySchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters.").max(100),
  description: z.string().trim().max(400).optional().nullable(),
});

router.get("/", async (_req, res, next) => {
  try {
    const [industries, services, trends] = await Promise.all([
      prisma.industry.findMany({
        orderBy: { name: "asc" },
        include: {
          _count: { select: { competitors: true, researchNotes: true, opportunities: true } },
        },
      }),
      prisma.serviceCategory.findMany({
        orderBy: { name: "asc" },
        include: {
          _count: { select: { competitors: true, researchNotes: true } },
        },
      }),
      prisma.technologyTrend.findMany({
        orderBy: { name: "asc" },
        include: {
          _count: { select: { competitors: true, researchNotes: true, opportunities: true } },
        },
      }),
    ]);

    res.json({ industries, services, trends });
  } catch (err) {
    next(err);
  }
});

router.post("/:type", async (req, res, next) => {
  try {
    const parsed = categoryBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid input" });
      return;
    }

    const { type } = req.params;
    const data = { name: parsed.data.name, description: parsed.data.description ?? null };

    if (type === "industries") {
      const created = await prisma.industry.create({ data });
      res.status(201).json(created);
      return;
    }
    if (type === "services") {
      const created = await prisma.serviceCategory.create({ data });
      res.status(201).json(created);
      return;
    }
    if (type === "trends") {
      const created = await prisma.technologyTrend.create({ data });
      res.status(201).json(created);
      return;
    }

    res.status(400).json({ error: "Invalid category type." });
  } catch (err) {
    next(err);
  }
});

router.put("/:type/:id", async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const parsed = categoryBodySchema.safeParse(req.body);
    if (!Number.isInteger(id) || !parsed.success) {
      res.status(400).json({ error: "Invalid request parameters." });
      return;
    }

    const { type } = req.params;
    const data = { name: parsed.data.name, description: parsed.data.description ?? null };

    if (type === "industries") {
      const updated = await prisma.industry.update({ where: { id }, data });
      res.json(updated);
      return;
    }
    if (type === "services") {
      const updated = await prisma.serviceCategory.update({ where: { id }, data });
      res.json(updated);
      return;
    }
    if (type === "trends") {
      const updated = await prisma.technologyTrend.update({ where: { id }, data });
      res.json(updated);
      return;
    }

    res.status(400).json({ error: "Invalid category type." });
  } catch (err) {
    next(err);
  }
});

router.delete("/:type/:id", async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      res.status(400).json({ error: "Invalid ID." });
      return;
    }
    const { type } = req.params;

    if (type === "industries") {
      const linked = await prisma.competitor.count({ where: { industryId: id } });
      if (linked > 0) {
        res.status(409).json({
          error: `Cannot delete industry because ${linked} competitor(s) are assigned to it.`,
        });
        return;
      }
      await prisma.industry.delete({ where: { id } });
      res.json({ ok: true });
      return;
    }
    if (type === "services") {
      await prisma.serviceCategory.delete({ where: { id } });
      res.json({ ok: true });
      return;
    }
    if (type === "trends") {
      await prisma.technologyTrend.delete({ where: { id } });
      res.json({ ok: true });
      return;
    }

    res.status(400).json({ error: "Invalid category type." });
  } catch (err) {
    next(err);
  }
});

export default router;
