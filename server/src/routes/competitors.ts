import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db.js";

const router = Router();

const competitorSchema = z.object({
  name: z.string().trim().min(2, "Company name is required.").max(120),
  website: z.string().trim().url("Please provide a valid URL (including https://)."),
  location: z.string().trim().min(2, "Location is required.").max(120),
  description: z.string().trim().min(5, "Description is required.").max(2000),
  industryId: z.coerce.number().int().positive("Industry is required."),
  serviceIds: z.array(z.coerce.number().int().positive()).default([]),
  technologyIds: z.array(z.coerce.number().int().positive()).default([]),
  extractedTitle: z.string().trim().max(300).optional().nullable(),
  extractedMetaDescription: z.string().trim().max(800).optional().nullable(),
  extractedAt: z.string().datetime().optional().nullable(),
});

router.get("/", async (req, res, next) => {
  try {
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
    const industryId = req.query.industryId ? Number(req.query.industryId) : undefined;
    const serviceId = req.query.serviceId ? Number(req.query.serviceId) : undefined;
    const technologyId = req.query.technologyId ? Number(req.query.technologyId) : undefined;
    const location = typeof req.query.location === "string" ? req.query.location.trim() : "";

    const competitors = await prisma.competitor.findMany({
      where: {
        ...(industryId ? { industryId } : {}),
        ...(serviceId ? { services: { some: { id: serviceId } } } : {}),
        ...(technologyId ? { technologies: { some: { id: technologyId } } } : {}),
        ...(location ? { location: { contains: location, mode: "insensitive" as const } } : {}),
        ...(search
          ? {
              OR: [
                { name: { contains: search, mode: "insensitive" as const } },
                { description: { contains: search, mode: "insensitive" as const } },
                { website: { contains: search, mode: "insensitive" as const } },
                { location: { contains: search, mode: "insensitive" as const } },
              ],
            }
          : {}),
      },
      include: {
        industry: true,
        services: { orderBy: { name: "asc" } },
        technologies: { orderBy: { name: "asc" } },
        researchNotes: {
          orderBy: { researchDate: "desc" },
          take: 1,
          select: { id: true, title: true, researchDate: true },
        },
        _count: { select: { researchNotes: true, opportunities: true } },
      },
      orderBy: { updatedAt: "desc" },
    });

    res.json(competitors);
  } catch (err) {
    next(err);
  }
});

router.post("/compare", async (req, res, next) => {
  try {
    const schema = z.object({
      competitorIds: z.array(z.coerce.number().int().positive()).min(1).max(6),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Select between 1 and 6 competitors to compare." });
      return;
    }

    const [competitors, allServices, allTechnologies] = await Promise.all([
      prisma.competitor.findMany({
        where: { id: { in: parsed.data.competitorIds } },
        include: {
          industry: true,
          services: true,
          technologies: true,
          researchNotes: {
            orderBy: { researchDate: "desc" },
            take: 1,
          },
          _count: { select: { researchNotes: true, opportunities: true } },
        },
      }),
      prisma.serviceCategory.findMany({ orderBy: { name: "asc" } }),
      prisma.technologyTrend.findMany({ orderBy: { name: "asc" } }),
    ]);

    // Preserve user selection order
    const ordered = parsed.data.competitorIds
      .map((id) => competitors.find((c) => c.id === id))
      .filter((c): c is NonNullable<typeof c> => Boolean(c));

    res.json({
      competitors: ordered,
      servicesCatalog: allServices,
      technologiesCatalog: allTechnologies,
    });
  } catch (err) {
    next(err);
  }
});

router.get("/:id", async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      res.status(400).json({ error: "Invalid competitor ID." });
      return;
    }

    const competitor = await prisma.competitor.findUnique({
      where: { id },
      include: {
        industry: true,
        services: { orderBy: { name: "asc" } },
        technologies: { orderBy: { name: "asc" } },
        researchNotes: {
          orderBy: [{ researchDate: "desc" }, { createdAt: "desc" }],
          include: {
            industry: true,
            serviceCategory: true,
            technologyTrend: true,
          },
        },
        opportunities: {
          orderBy: { updatedAt: "desc" },
          include: { industry: true, technologyTrend: true },
        },
      },
    });

    if (!competitor) {
      res.status(404).json({ error: "Competitor not found." });
      return;
    }

    res.json(competitor);
  } catch (err) {
    next(err);
  }
});

router.post("/", async (req, res, next) => {
  try {
    const parsed = competitorSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid input." });
      return;
    }

    const {
      name,
      website,
      location,
      description,
      industryId,
      serviceIds,
      technologyIds,
      extractedTitle,
      extractedMetaDescription,
      extractedAt,
    } = parsed.data;

    const created = await prisma.competitor.create({
      data: {
        name,
        website,
        location,
        description,
        industryId,
        extractedTitle: extractedTitle ?? null,
        extractedMetaDescription: extractedMetaDescription ?? null,
        extractedAt: extractedAt ? new Date(extractedAt) : null,
        isSample: false,
        services: { connect: serviceIds.map((id) => ({ id })) },
        technologies: { connect: technologyIds.map((id) => ({ id })) },
      },
      include: {
        industry: true,
        services: true,
        technologies: true,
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
      res.status(400).json({ error: "Invalid competitor ID." });
      return;
    }

    const parsed = competitorSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid input." });
      return;
    }

    const {
      name,
      website,
      location,
      description,
      industryId,
      serviceIds,
      technologyIds,
      extractedTitle,
      extractedMetaDescription,
      extractedAt,
    } = parsed.data;

    const updated = await prisma.competitor.update({
      where: { id },
      data: {
        name,
        website,
        location,
        description,
        industryId,
        extractedTitle: extractedTitle ?? null,
        extractedMetaDescription: extractedMetaDescription ?? null,
        extractedAt: extractedAt ? new Date(extractedAt) : null,
        services: { set: serviceIds.map((sid) => ({ id: sid })) },
        technologies: { set: technologyIds.map((tid) => ({ id: tid })) },
      },
      include: {
        industry: true,
        services: true,
        technologies: true,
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
      res.status(400).json({ error: "Invalid competitor ID." });
      return;
    }
    await prisma.competitor.delete({ where: { id } });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

export default router;
