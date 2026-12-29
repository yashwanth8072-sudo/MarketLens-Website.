import { PrismaClient } from "@prisma/client";

const rawDbUrl = process.env.DATABASE_URL_POOLED ?? process.env.DATABASE_URL;
const prisma = new PrismaClient(
  rawDbUrl
    ? {
        datasources: {
          db: {
            url: (() => {
              const u = new URL(rawDbUrl);
              if (u.hostname.includes("pooled.") && !u.searchParams.has("pgbouncer")) {
                u.searchParams.set("pgbouncer", "true");
              }
              if (!u.searchParams.has("connect_timeout")) {
                u.searchParams.set("connect_timeout", "30");
              }
              if (!u.searchParams.has("connection_limit")) {
                u.searchParams.set("connection_limit", "1");
              }
              return u.toString();
            })(),
          },
        },
      }
    : undefined
);

async function main() {
  const existingCompetitors = await prisma.competitor.count();
  if (existingCompetitors > 0) {
    console.log("Database already seeded. Skipping sample seed.");
    return;
  }

  // 1. Industries (sequential to respect low serverless connection caps)
  const industrySeeds = [
    {
      name: "FinTech & Digital Banking",
      description: "Payment gateways, wealth platforms, and regulated financial web systems.",
    },
    {
      name: "Healthcare & MedTech",
      description: "Patient portals, clinic scheduling, and HIPAA-conscious health workflows.",
    },
    {
      name: "B2B SaaS & Enterprise",
      description: "Cloud productivity tools, analytics dashboards, and workflow automation.",
    },
    {
      name: "E-Commerce & Retail",
      description: "Headless storefronts, omnichannel checkout, and product personalization.",
    },
    {
      name: "EdTech & Workforce Learning",
      description: "LMS platforms, interactive upskilling portals, and AI tutoring tools.",
    },
  ];
  const industries = [];
  for (const data of industrySeeds) {
    industries.push(
      await prisma.industry.upsert({
        where: { name: data.name },
        update: {},
        create: data,
      })
    );
  }

  const byIndustry = Object.fromEntries(industries.map((i) => [i.name, i]));

  // 2. Service Categories
  const serviceSeeds = [
    {
      name: "Website Development",
      description: "Marketing sites, headless CMS builds, and high-conversion web platforms.",
    },
    {
      name: "UI/UX Design",
      description: "Design systems, user research, wireframing, and interactive prototyping.",
    },
    {
      name: "Custom Software Development",
      description: "Full-stack web applications, APIs, and scalable enterprise platforms.",
    },
    {
      name: "AI-Powered Solutions",
      description: "LLM integrations, RAG knowledge assistants, and intelligent automation.",
    },
    {
      name: "Mobile App Development",
      description: "Cross-platform iOS and Android client applications.",
    },
    {
      name: "Cloud & DevOps Consulting",
      description: "CI/CD pipelines, container orchestration, and cloud architecture.",
    },
  ];
  const services = [];
  for (const data of serviceSeeds) {
    services.push(
      await prisma.serviceCategory.upsert({
        where: { name: data.name },
        update: {},
        create: data,
      })
    );
  }

  const byService = Object.fromEntries(services.map((s) => [s.name, s]));

  // 3. Technology Trends
  const trendSeeds = [
    {
      name: "React & Next.js",
      description: "Modern SSR/hybrid React web architectures and TypeScript ecosystems.",
    },
    {
      name: "Generative AI / RAG",
      description: "Retrieval-augmented generation, enterprise copilots, and semantic search.",
    },
    {
      name: "Design Systems & Figma Tokens",
      description: "Tokenized component libraries bridging design and engineering.",
    },
    {
      name: "Node.js & PostgreSQL",
      description: "Typed backend services with relational data modeling.",
    },
    {
      name: "Python & FastAPI / ML",
      description: "Data pipelines, scraping/extraction workers, and inference APIs.",
    },
    {
      name: "Headless Commerce",
      description: "Composable storefronts backed by API-first commerce engines.",
    },
  ];
  const trends = [];
  for (const data of trendSeeds) {
    trends.push(
      await prisma.technologyTrend.upsert({
        where: { name: data.name },
        update: {},
        create: data,
      })
    );
  }

  const byTrend = Object.fromEntries(trends.map((t) => [t.name, t]));

  // 4. Competitors (Clearly labelled isSample: true)
  const northstar = await prisma.competitor.create({
    data: {
      name: "Northstar Digital Labs",
      website: "https://northstardigital.example.com",
      location: "Bengaluru, India",
      description:
        "Mid-sized product studio focused on FinTech web applications, design systems, and compliance-ready customer dashboards.",
      industryId: byIndustry["FinTech & Digital Banking"].id,
      extractedTitle: "Northstar Digital Labs — FinTech Product & UX Studio",
      extractedMetaDescription:
        "We design and engineer regulated FinTech web applications, design systems, and modern banking experiences.",
      extractedAt: new Date("2026-11-18T10:15:00Z"),
      isSample: true,
      services: {
        connect: [
          { id: byService["Website Development"].id },
          { id: byService["UI/UX Design"].id },
          { id: byService["Custom Software Development"].id },
        ],
      },
      technologies: {
        connect: [
          { id: byTrend["React & Next.js"].id },
          { id: byTrend["Design Systems & Figma Tokens"].id },
          { id: byTrend["Node.js & PostgreSQL"].id },
        ],
      },
    },
  });

  const vectorcraft = await prisma.competitor.create({
    data: {
      name: "VectorCraft AI Studio",
      website: "https://vectorcraft.example.io",
      location: "Austin, TX, USA",
      description:
        "Engineering-led agency building AI copilots, document extraction pipelines, and internal knowledge search for B2B SaaS teams.",
      industryId: byIndustry["B2B SaaS & Enterprise"].id,
      extractedTitle: "VectorCraft AI — Enterprise Copilots & RAG Systems",
      extractedMetaDescription:
        "Custom LLM workflows, retrieval-augmented generation, and Python AI backends for modern SaaS companies.",
      extractedAt: new Date("2026-11-24T14:30:00Z"),
      isSample: true,
      services: {
        connect: [
          { id: byService["Custom Software Development"].id },
          { id: byService["AI-Powered Solutions"].id },
          { id: byService["Cloud & DevOps Consulting"].id },
        ],
      },
      technologies: {
        connect: [
          { id: byTrend["Generative AI / RAG"].id },
          { id: byTrend["Python & FastAPI / ML"].id },
          { id: byTrend["React & Next.js"].id },
        ],
      },
    },
  });

  const carebridge = await prisma.competitor.create({
    data: {
      name: "CareBridge Interactive",
      website: "https://carebridge-ux.example.org",
      location: "London, UK",
      description:
        "Healthcare-focused UX and web engineering consultancy delivering accessible patient booking portals and clinician workflows.",
      industryId: byIndustry["Healthcare & MedTech"].id,
      extractedTitle: "CareBridge Interactive | Accessible Healthcare Web & UX",
      extractedMetaDescription:
        "Designing WCAG-compliant patient portals, telehealth interfaces, and digital health platforms.",
      extractedAt: new Date("2026-11-29T09:00:00Z"),
      isSample: true,
      services: {
        connect: [
          { id: byService["Website Development"].id },
          { id: byService["UI/UX Design"].id },
          { id: byService["Mobile App Development"].id },
        ],
      },
      technologies: {
        connect: [
          { id: byTrend["React & Next.js"].id },
          { id: byTrend["Design Systems & Figma Tokens"].id },
        ],
      },
    },
  });

  const pixelharbor = await prisma.competitor.create({
    data: {
      name: "PixelHarbor Commerce",
      website: "https://pixelharbor.example.co",
      location: "Toronto, Canada",
      description:
        "E-commerce design and storefront engineering firm specializing in high-speed headless retail builds and conversion audits.",
      industryId: byIndustry["E-Commerce & Retail"].id,
      extractedTitle: "PixelHarbor — Headless Storefronts & UX Optimization",
      extractedMetaDescription:
        "Composable e-commerce builds, performance optimization, and conversion-focused UI design.",
      extractedAt: new Date("2026-12-02T16:45:00Z"),
      isSample: true,
      services: {
        connect: [
          { id: byService["Website Development"].id },
          { id: byService["UI/UX Design"].id },
          { id: byService["AI-Powered Solutions"].id },
        ],
      },
      technologies: {
        connect: [
          { id: byTrend["React & Next.js"].id },
          { id: byTrend["Headless Commerce"].id },
          { id: byTrend["Generative AI / RAG"].id },
        ],
      },
    },
  });

  const scholarforge = await prisma.competitor.create({
    data: {
      name: "ScholarForge Systems",
      website: "https://scholarforge.example.edu",
      location: "Hyderabad, India",
      description:
        "Full-stack software partner for EdTech startups building custom LMS dashboards, assessment engines, and mobile companion apps.",
      industryId: byIndustry["EdTech & Workforce Learning"].id,
      extractedTitle: "ScholarForge Systems — Custom LMS & EdTech Engineering",
      extractedMetaDescription:
        "End-to-end learning platform development, analytics portals, and mobile apps for training organizations.",
      extractedAt: new Date("2026-12-05T11:20:00Z"),
      isSample: true,
      services: {
        connect: [
          { id: byService["Custom Software Development"].id },
          { id: byService["Mobile App Development"].id },
          { id: byService["Website Development"].id },
        ],
      },
      technologies: {
        connect: [
          { id: byTrend["Node.js & PostgreSQL"].id },
          { id: byTrend["React & Next.js"].id },
        ],
      },
    },
  });

  // 5. Research Notes (Clearly labelled isSample: true)
  const note1 = await prisma.researchNote.create({
    data: {
      title: "Northstar lacks packaged AI onboarding or copilot offerings",
      observations:
        "Reviewed Northstar's public case studies and service pages. They excel at Figma design systems and FinTech web portals, but none of their published services include AI-assisted customer onboarding, automated KYC document summarization, or RAG help centers.",
      sourceUrl: "https://northstardigital.example.com/services",
      researchDate: new Date("2026-11-20"),
      competitorId: northstar.id,
      industryId: byIndustry["FinTech & Digital Banking"].id,
      serviceCategoryId: byService["UI/UX Design"].id,
      technologyTrendId: byTrend["Design Systems & Figma Tokens"].id,
      isSample: true,
    },
  });

  const note2 = await prisma.researchNote.create({
    data: {
      title: "VectorCraft prioritizes backend AI but omits dedicated UI/UX teams",
      observations:
        "VectorCraft showcases strong Python/RAG pipelines and enterprise LLM benchmarks, yet their live demos rely on basic boilerplate admin interfaces. Mid-market SaaS buyers frequently struggle with AI trust UX—clear citations, confidence states, and human-in-the-loop review.",
      sourceUrl: "https://vectorcraft.example.io/case-studies",
      researchDate: new Date("2026-11-26"),
      competitorId: vectorcraft.id,
      industryId: byIndustry["B2B SaaS & Enterprise"].id,
      serviceCategoryId: byService["AI-Powered Solutions"].id,
      technologyTrendId: byTrend["Generative AI / RAG"].id,
      isSample: true,
    },
  });

  const note3 = await prisma.researchNote.create({
    data: {
      title: "CareBridge clinics still rely on static intake forms without triage automation",
      observations:
        "CareBridge delivers accessible WCAG patient portals, but their public feature list stops at static appointment booking. Clinics increasingly ask for multilingual AI symptom pre-screening and smart routing before staff review.",
      sourceUrl: "https://carebridge-ux.example.org/solutions",
      researchDate: new Date("2026-12-01"),
      competitorId: carebridge.id,
      industryId: byIndustry["Healthcare & MedTech"].id,
      serviceCategoryId: byService["Website Development"].id,
      technologyTrendId: byTrend["React & Next.js"].id,
      isSample: true,
    },
  });

  const note4 = await prisma.researchNote.create({
    data: {
      title: "Headless retail agencies bundling semantic product discovery",
      observations:
        "PixelHarbor recently added an AI product-finder add-on for mid-market retail brands. Combining fast Next.js storefronts with conversational search increased average order discovery in their published retail highlights.",
      sourceUrl: "https://pixelharbor.example.co/insights/headless-search",
      researchDate: new Date("2026-12-04"),
      competitorId: pixelharbor.id,
      industryId: byIndustry["E-Commerce & Retail"].id,
      serviceCategoryId: byService["AI-Powered Solutions"].id,
      technologyTrendId: byTrend["Headless Commerce"].id,
      isSample: true,
    },
  });

  const note5 = await prisma.researchNote.create({
    data: {
      title: "Corporate training portals demand AI curriculum & assessment generation",
      observations:
        "ScholarForge builds reliable custom LMS platforms on Node.js and PostgreSQL, but lacks AI-driven quiz authoring and personalized learner feedback summaries—areas where BASIXERA TECH's combined software + AI practice can stand out.",
      sourceUrl: "https://scholarforge.example.edu/platform",
      researchDate: new Date("2026-12-07"),
      competitorId: scholarforge.id,
      industryId: byIndustry["EdTech & Workforce Learning"].id,
      serviceCategoryId: byService["Custom Software Development"].id,
      technologyTrendId: byTrend["Node.js & PostgreSQL"].id,
      isSample: true,
    },
  });

  // 6. Opportunities (Clearly labelled isSample: true)
  await prisma.opportunity.create({
    data: {
      title: "UX-First Enterprise AI Copilot Package for B2B SaaS",
      marketGap:
        "AI engineering boutiques (like VectorCraft) deliver backend RAG pipelines with bare-bones UIs, while traditional UX studios (like Northstar) rarely build production LLM workflows.",
      potentialService:
        "Design-Engineered AI Copilot Suite: combining human-centered AI interface design, citation transparency, and production React + RAG backend delivery.",
      supportingSummary:
        "Directly bridges BASIXERA TECH's core strengths across UI/UX Design, Custom Software, and AI-Powered Solutions.",
      priority: "HIGH",
      status: "RECOMMENDED",
      industryId: byIndustry["B2B SaaS & Enterprise"].id,
      technologyTrendId: byTrend["Generative AI / RAG"].id,
      competitors: {
        connect: [{ id: vectorcraft.id }, { id: northstar.id }],
      },
      researchNotes: {
        connect: [{ id: note1.id }, { id: note2.id }],
      },
      isSample: true,
    },
  });

  await prisma.opportunity.create({
    data: {
      title: "Accessible Clinic Web Portals with AI Intake Triage",
      marketGap:
        "Healthcare web agencies focus on static WCAG portals without intelligent pre-visit intake routing or automated clinician summary notes.",
      potentialService:
        "Smart Patient Portal & Triage Accelerator for regional clinics and specialty health networks.",
      supportingSummary:
        "Supported by CareBridge service audit showing strong UX baseline but zero AI intake automation.",
      priority: "HIGH",
      status: "UNDER_REVIEW",
      industryId: byIndustry["Healthcare & MedTech"].id,
      technologyTrendId: byTrend["React & Next.js"].id,
      competitors: {
        connect: [{ id: carebridge.id }],
      },
      researchNotes: {
        connect: [{ id: note3.id }],
      },
      isSample: true,
    },
  });

  await prisma.opportunity.create({
    data: {
      title: "AI Assessment & Adaptive Feedback Add-on for Custom LMS",
      marketGap:
        "Mid-market EdTech builders provide traditional LMS CRUD workflows without automated rubric grading or personalized study recommendations.",
      potentialService:
        "EdTech AI Module: pluggable assessment generator and learner analytics dashboard for training providers.",
      supportingSummary:
        "Positioned against ScholarForge's traditional Node.js LMS offering.",
      priority: "MEDIUM",
      status: "IDENTIFIED",
      industryId: byIndustry["EdTech & Workforce Learning"].id,
      technologyTrendId: byTrend["Node.js & PostgreSQL"].id,
      competitors: {
        connect: [{ id: scholarforge.id }],
      },
      researchNotes: {
        connect: [{ id: note5.id }],
      },
      isSample: true,
    },
  });

  console.log("Seeded MarketLens sample dataset successfully.");
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
