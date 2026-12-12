import { Router } from "express";
import { prisma } from "../db.js";

const router = Router();

router.get("/", async (_req, res, next) => {
  try {
    const [
      competitorCount,
      sampleCompetitorCount,
      researchCount,
      opportunityCount,
      industryCount,
      serviceCount,
      trendCount,
      industries,
      services,
      trends,
      recentResearch,
      topOpportunities,
    ] = await Promise.all([
      prisma.competitor.count(),
      prisma.competitor.count({ where: { isSample: true } }),
      prisma.researchNote.count(),
      prisma.opportunity.count(),
      prisma.industry.count(),
      prisma.serviceCategory.count(),
      prisma.technologyTrend.count(),
      prisma.industry.findMany({
        include: {
          _count: { select: { competitors: true, researchNotes: true, opportunities: true } },
        },
        orderBy: { name: "asc" },
      }),
      prisma.serviceCategory.findMany({
        include: { _count: { select: { competitors: true } } },
        orderBy: { name: "asc" },
      }),
      prisma.technologyTrend.findMany({
        include: { _count: { select: { competitors: true } } },
        orderBy: { name: "asc" },
      }),
      prisma.researchNote.findMany({
        take: 5,
        orderBy: [{ researchDate: "desc" }, { createdAt: "desc" }],
        include: {
          competitor: { select: { id: true, name: true, isSample: true } },
          industry: { select: { id: true, name: true } },
          serviceCategory: { select: { id: true, name: true } },
          technologyTrend: { select: { id: true, name: true } },
        },
      }),
      prisma.opportunity.findMany({
        where: { status: { not: "ARCHIVED" } },
        take: 4,
        orderBy: { updatedAt: "desc" },
        include: {
          industry: { select: { id: true, name: true } },
          technologyTrend: { select: { id: true, name: true } },
          _count: { select: { researchNotes: true, competitors: true } },
        },
      }),
    ]);

    const industryDistribution = industries
      .map((ind) => ({
        id: ind.id,
        name: ind.name,
        competitors: ind._count.competitors,
        notes: ind._count.researchNotes,
        opportunities: ind._count.opportunities,
      }))
      .sort((a, b) => b.competitors - a.competitors);

    const serviceCoverage = services
      .map((svc) => ({
        id: svc.id,
        name: svc.name,
        competitors: svc._count.competitors,
      }))
      .sort((a, b) => b.competitors - a.competitors);

    const technologyCoverage = trends
      .map((t) => ({
        id: t.id,
        name: t.name,
        competitors: t._count.competitors,
      }))
      .sort((a, b) => b.competitors - a.competitors);

    res.json({
      kpis: {
        competitorCount,
        sampleCompetitorCount,
        researchCount,
        opportunityCount,
        industryCount,
        serviceCount,
        trendCount,
        latestResearchDate: recentResearch[0]?.researchDate ?? null,
      },
      industryDistribution,
      serviceCoverage,
      technologyCoverage,
      recentResearch,
      topOpportunities,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
