import { Router } from "express";
import PDFDocument from "pdfkit";
import { z } from "zod";
import { prisma } from "../db.js";

const router = Router();

const reportSelectionSchema = z.object({
  title: z.string().trim().min(1).max(160).default("BASIXERA TECH — MarketLens Research Report"),
  executiveSummary: z.string().trim().max(2000).optional().default(""),
  competitorIds: z.array(z.coerce.number().int().positive()).default([]),
  researchNoteIds: z.array(z.coerce.number().int().positive()).default([]),
  opportunityIds: z.array(z.coerce.number().int().positive()).default([]),
});

async function fetchSelectedReportData(selection: z.infer<typeof reportSelectionSchema>) {
  const [competitors, researchNotes, opportunities] = await Promise.all([
    selection.competitorIds.length
      ? prisma.competitor.findMany({
          where: { id: { in: selection.competitorIds } },
          include: { industry: true, services: true, technologies: true },
          orderBy: { name: "asc" },
        })
      : Promise.resolve([]),
    selection.researchNoteIds.length
      ? prisma.researchNote.findMany({
          where: { id: { in: selection.researchNoteIds } },
          include: {
            competitor: { select: { name: true } },
            industry: true,
            serviceCategory: true,
            technologyTrend: true,
          },
          orderBy: { researchDate: "desc" },
        })
      : Promise.resolve([]),
    selection.opportunityIds.length
      ? prisma.opportunity.findMany({
          where: { id: { in: selection.opportunityIds } },
          include: {
            industry: true,
            technologyTrend: true,
            competitors: { select: { name: true } },
          },
          orderBy: { updatedAt: "desc" },
        })
      : Promise.resolve([]),
  ]);

  return { competitors, researchNotes, opportunities };
}

function escapeCsvCell(value: unknown): string {
  const str = String(value ?? "");
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

router.post("/preview", async (req, res, next) => {
  try {
    const parsed = reportSelectionSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid report selection payload." });
      return;
    }

    const data = await fetchSelectedReportData(parsed.data);
    res.json({
      title: parsed.data.title,
      executiveSummary: parsed.data.executiveSummary,
      generatedAt: new Date().toISOString(),
      ...data,
    });
  } catch (err) {
    next(err);
  }
});

router.post("/export/csv", async (req, res, next) => {
  try {
    const parsed = reportSelectionSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid report selection payload." });
      return;
    }

    const { competitors, researchNotes, opportunities } = await fetchSelectedReportData(parsed.data);

    const rows: string[][] = [
      [
        "Record Type",
        "Title / Company",
        "Industry",
        "Location / Status",
        "Services / Potential Service",
        "Technologies",
        "Date",
        "Details / Observations",
        "Source / Website URL",
        "Sample Flag",
      ],
    ];

    for (const c of competitors) {
      rows.push([
        "Competitor",
        c.name,
        c.industry.name,
        c.location,
        c.services.map((s) => s.name).join("; "),
        c.technologies.map((t) => t.name).join("; "),
        c.updatedAt.toISOString().slice(0, 10),
        c.description,
        c.website,
        c.isSample ? "Sample" : "Verified",
      ]);
    }

    for (const n of researchNotes) {
      rows.push([
        "Research Finding",
        n.title,
        n.industry?.name ?? "",
        n.competitor?.name ?? "General Market",
        n.serviceCategory?.name ?? "",
        n.technologyTrend?.name ?? "",
        n.researchDate.toISOString().slice(0, 10),
        n.observations,
        n.sourceUrl ?? "",
        n.isSample ? "Sample" : "Verified",
      ]);
    }

    for (const o of opportunities) {
      rows.push([
        "Market Opportunity",
        o.title,
        o.industry?.name ?? "",
        `${o.status} (${o.priority})`,
        o.potentialService,
        o.technologyTrend?.name ?? "",
        o.updatedAt.toISOString().slice(0, 10),
        o.marketGap,
        o.competitors.map((c) => c.name).join("; "),
        o.isSample ? "Sample" : "Verified",
      ]);
    }

    const csvContent = rows.map((row) => row.map(escapeCsvCell).join(",")).join("\r\n");

    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", 'attachment; filename="marketlens-research-report.csv"');
    res.send(csvContent);
  } catch (err) {
    next(err);
  }
});

router.post("/export/pdf", async (req, res, next) => {
  try {
    const parsed = reportSelectionSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid report selection payload." });
      return;
    }

    const { competitors, researchNotes, opportunities } = await fetchSelectedReportData(parsed.data);

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", 'attachment; filename="marketlens-research-report.pdf"');

    const doc = new PDFDocument({ margin: 50, size: "A4" });
    doc.pipe(res);

    // Header
    doc.fontSize(9).fillColor("#2563EB").text("BASIXERA TECH  |  MARKETLENS INTELLIGENCE");
    doc.moveDown(0.3);
    doc.fontSize(20).fillColor("#111827").text(parsed.data.title);
    doc
      .fontSize(9)
      .fillColor("#6B7280")
      .text(
        `Generated on ${new Date().toLocaleDateString("en-US", {
          year: "numeric",
          month: "short",
          day: "numeric",
        })}  •  ${competitors.length} Competitor(s)  •  ${researchNotes.length} Research Finding(s)  •  ${opportunities.length} Opportunity(ies)`
      );

    doc.moveDown(0.8);
    doc.moveTo(50, doc.y).lineTo(545, doc.y).strokeColor("#E5E7EB").stroke();
    doc.moveDown(0.8);

    if (parsed.data.executiveSummary) {
      doc.fontSize(12).fillColor("#111827").text("Executive Summary");
      doc.moveDown(0.3);
      doc.fontSize(10).fillColor("#374151").text(parsed.data.executiveSummary, { lineGap: 3 });
      doc.moveDown(1);
    }

    if (competitors.length > 0) {
      doc.fontSize(13).fillColor("#111827").text("1. Competitor Profiles & Capability Summary");
      doc.moveDown(0.5);

      for (const c of competitors) {
        doc
          .fontSize(11)
          .fillColor("#1E40AF")
          .text(`${c.name}${c.isSample ? " [Sample]" : ""}`);
        doc
          .fontSize(9)
          .fillColor("#6B7280")
          .text(`${c.industry.name}  •  ${c.location}  •  ${c.website}`);
        doc.moveDown(0.2);
        doc.fontSize(9.5).fillColor("#374151").text(c.description, { lineGap: 2 });
        if (c.services.length > 0) {
          doc
            .fontSize(9)
            .fillColor("#111827")
            .text(`Services: ${c.services.map((s) => s.name).join(", ")}`);
        }
        if (c.technologies.length > 0) {
          doc
            .fontSize(9)
            .fillColor("#111827")
            .text(`Technologies: ${c.technologies.map((t) => t.name).join(", ")}`);
        }
        doc.moveDown(0.7);
      }
    }

    if (researchNotes.length > 0) {
      doc.moveDown(0.3);
      doc.fontSize(13).fillColor("#111827").text("2. Selected Research Findings");
      doc.moveDown(0.5);

      for (const n of researchNotes) {
        doc
          .fontSize(10.5)
          .fillColor("#111827")
          .text(`${n.title}${n.isSample ? " [Sample]" : ""}`);
        doc
          .fontSize(8.5)
          .fillColor("#6B7280")
          .text(
            `${n.researchDate.toISOString().slice(0, 10)}  •  ${
              n.competitor?.name ?? "Market-wide"
            }${n.industry ? `  •  ${n.industry.name}` : ""}`
          );
        doc.moveDown(0.2);
        doc.fontSize(9.5).fillColor("#374151").text(n.observations, { lineGap: 2 });
        if (n.sourceUrl) {
          doc.fontSize(8.5).fillColor("#2563EB").text(`Source: ${n.sourceUrl}`);
        }
        doc.moveDown(0.7);
      }
    }

    if (opportunities.length > 0) {
      doc.moveDown(0.3);
      doc.fontSize(13).fillColor("#111827").text("3. Strategic Opportunities & Market Gaps");
      doc.moveDown(0.5);

      for (const o of opportunities) {
        doc
          .fontSize(10.5)
          .fillColor("#111827")
          .text(`${o.title} (${o.priority} Priority • ${o.status})${o.isSample ? " [Sample]" : ""}`);
        doc.moveDown(0.2);
        doc.fontSize(9.5).fillColor("#374151").text(`Market Gap: ${o.marketGap}`, { lineGap: 2 });
        doc
          .fontSize(9.5)
          .fillColor("#1E40AF")
          .text(`Potential BASIXERA TECH Service: ${o.potentialService}`, { lineGap: 2 });
        doc.moveDown(0.7);
      }
    }

    doc.end();
  } catch (err) {
    next(err);
  }
});

export default router;
