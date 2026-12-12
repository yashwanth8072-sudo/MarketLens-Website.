export interface CategoryBase {
  id: number;
  name: string;
  description: string | null;
  createdAt?: string;
  _count?: {
    competitors?: number;
    researchNotes?: number;
    opportunities?: number;
  };
}

export type Industry = CategoryBase;
export type ServiceCategory = CategoryBase;
export type TechnologyTrend = CategoryBase;

export interface ResearchNoteSummary {
  id: number;
  title: string;
  researchDate: string;
}

export interface Competitor {
  id: number;
  name: string;
  website: string;
  location: string;
  description: string;
  industryId: number;
  industry: Industry;
  extractedTitle: string | null;
  extractedMetaDescription: string | null;
  extractedAt: string | null;
  isSample: boolean;
  services: ServiceCategory[];
  technologies: TechnologyTrend[];
  researchNotes?: ResearchNote[];
  opportunities?: Opportunity[];
  _count?: {
    researchNotes: number;
    opportunities: number;
  };
  createdAt: string;
  updatedAt: string;
}

export interface ResearchNote {
  id: number;
  title: string;
  observations: string;
  sourceUrl: string | null;
  researchDate: string;
  competitorId: number | null;
  competitor: { id: number; name: string; website?: string; isSample?: boolean } | null;
  industryId: number | null;
  industry: Industry | null;
  serviceCategoryId: number | null;
  serviceCategory: ServiceCategory | null;
  technologyTrendId: number | null;
  technologyTrend: TechnologyTrend | null;
  isSample: boolean;
  opportunities?: { id: number; title: string }[];
  createdAt: string;
  updatedAt: string;
}

export type OpportunityPriority = "HIGH" | "MEDIUM" | "LOW";
export type OpportunityStatus = "IDENTIFIED" | "UNDER_REVIEW" | "RECOMMENDED" | "ARCHIVED";

export interface Opportunity {
  id: number;
  title: string;
  marketGap: string;
  potentialService: string;
  supportingSummary: string | null;
  priority: OpportunityPriority;
  status: OpportunityStatus;
  industryId: number | null;
  industry: Industry | null;
  technologyTrendId: number | null;
  technologyTrend: TechnologyTrend | null;
  competitors: { id: number; name: string; isSample?: boolean }[];
  researchNotes: { id: number; title: string; researchDate: string }[];
  isSample: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface DashboardData {
  kpis: {
    competitorCount: number;
    sampleCompetitorCount: number;
    researchCount: number;
    opportunityCount: number;
    industryCount: number;
    serviceCount: number;
    trendCount: number;
    latestResearchDate: string | null;
  };
  industryDistribution: {
    id: number;
    name: string;
    competitors: number;
    notes: number;
    opportunities: number;
  }[];
  serviceCoverage: {
    id: number;
    name: string;
    competitors: number;
  }[];
  technologyCoverage: {
    id: number;
    name: string;
    competitors: number;
  }[];
  recentResearch: ResearchNote[];
  topOpportunities: (Opportunity & {
    _count?: { researchNotes: number; competitors: number };
  })[];
}

export interface ExtractionResult {
  ok: boolean;
  url?: string;
  statusCode?: number;
  pageTitle?: string | null;
  metaDescription?: string | null;
  error?: string;
  code?: string;
}

export interface CompareResponse {
  competitors: (Competitor & {
    researchNotes: ResearchNote[];
  })[];
  servicesCatalog: ServiceCategory[];
  technologiesCatalog: TechnologyTrend[];
}

export interface ReportSelectionPayload {
  title: string;
  executiveSummary: string;
  competitorIds: number[];
  researchNoteIds: number[];
  opportunityIds: number[];
}

export interface ReportPreviewResponse {
  title: string;
  executiveSummary: string;
  generatedAt: string;
  competitors: Competitor[];
  researchNotes: ResearchNote[];
  opportunities: Opportunity[];
}
