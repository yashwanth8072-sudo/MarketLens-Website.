import type {
  CompareResponse,
  Competitor,
  DashboardData,
  ExtractionResult,
  Industry,
  Opportunity,
  ReportPreviewResponse,
  ReportSelectionPayload,
  ResearchNote,
  ServiceCategory,
  TechnologyTrend,
} from "./types";

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: {
      "Content-Type": "application/json",
      ...(options?.headers ?? {}),
    },
    ...options,
  });

  if (!res.ok) {
    let errorMessage = `Request failed (${res.status})`;
    try {
      const data = (await res.json()) as { error?: string };
      if (data.error) errorMessage = data.error;
    } catch {
      // ignore non-json error body
    }
    throw new Error(errorMessage);
  }

  return (await res.json()) as T;
}

export const api = {
  getDashboard: () => request<DashboardData>("/api/dashboard"),

  getCategories: () =>
    request<{
      industries: Industry[];
      services: ServiceCategory[];
      trends: TechnologyTrend[];
    }>("/api/categories"),

  createCategory: (
    type: "industries" | "services" | "trends",
    body: { name: string; description?: string | null }
  ) =>
    request<Industry | ServiceCategory | TechnologyTrend>(`/api/categories/${type}`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  updateCategory: (
    type: "industries" | "services" | "trends",
    id: number,
    body: { name: string; description?: string | null }
  ) =>
    request<Industry | ServiceCategory | TechnologyTrend>(`/api/categories/${type}/${id}`, {
      method: "PUT",
      body: JSON.stringify(body),
    }),

  deleteCategory: (type: "industries" | "services" | "trends", id: number) =>
    request<{ ok: boolean }>(`/api/categories/${type}/${id}`, { method: "DELETE" }),

  getCompetitors: (params?: {
    search?: string;
    industryId?: string | number;
    serviceId?: string | number;
    technologyId?: string | number;
    location?: string;
  }) => {
    const qs = new URLSearchParams();
    if (params?.search) qs.set("search", params.search);
    if (params?.industryId) qs.set("industryId", String(params.industryId));
    if (params?.serviceId) qs.set("serviceId", String(params.serviceId));
    if (params?.technologyId) qs.set("technologyId", String(params.technologyId));
    if (params?.location) qs.set("location", params.location);
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return request<Competitor[]>(`/api/competitors${suffix}`);
  },

  getCompetitor: (id: number) => request<Competitor>(`/api/competitors/${id}`),

  createCompetitor: (payload: {
    name: string;
    website: string;
    location: string;
    description: string;
    industryId: number;
    serviceIds: number[];
    technologyIds: number[];
    extractedTitle?: string | null;
    extractedMetaDescription?: string | null;
    extractedAt?: string | null;
  }) =>
    request<Competitor>("/api/competitors", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  updateCompetitor: (
    id: number,
    payload: {
      name: string;
      website: string;
      location: string;
      description: string;
      industryId: number;
      serviceIds: number[];
      technologyIds: number[];
      extractedTitle?: string | null;
      extractedMetaDescription?: string | null;
      extractedAt?: string | null;
    }
  ) =>
    request<Competitor>(`/api/competitors/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),

  deleteCompetitor: (id: number) =>
    request<{ ok: boolean }>(`/api/competitors/${id}`, { method: "DELETE" }),

  compareCompetitors: (competitorIds: number[]) =>
    request<CompareResponse>("/api/competitors/compare", {
      method: "POST",
      body: JSON.stringify({ competitorIds }),
    }),

  extractWebsite: (url: string) =>
    request<ExtractionResult>("/api/extract", {
      method: "POST",
      body: JSON.stringify({ url }),
    }),

  getResearch: (params?: {
    search?: string;
    competitorId?: string | number;
    industryId?: string | number;
    serviceCategoryId?: string | number;
    technologyTrendId?: string | number;
    fromDate?: string;
    toDate?: string;
  }) => {
    const qs = new URLSearchParams();
    if (params?.search) qs.set("search", params.search);
    if (params?.competitorId) qs.set("competitorId", String(params.competitorId));
    if (params?.industryId) qs.set("industryId", String(params.industryId));
    if (params?.serviceCategoryId) qs.set("serviceCategoryId", String(params.serviceCategoryId));
    if (params?.technologyTrendId) qs.set("technologyTrendId", String(params.technologyTrendId));
    if (params?.fromDate) qs.set("fromDate", params.fromDate);
    if (params?.toDate) qs.set("toDate", params.toDate);
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return request<ResearchNote[]>(`/api/research${suffix}`);
  },

  createResearch: (payload: {
    title: string;
    observations: string;
    sourceUrl?: string | null;
    researchDate: string;
    competitorId?: number | null;
    industryId?: number | null;
    serviceCategoryId?: number | null;
    technologyTrendId?: number | null;
  }) =>
    request<ResearchNote>("/api/research", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  updateResearch: (
    id: number,
    payload: {
      title: string;
      observations: string;
      sourceUrl?: string | null;
      researchDate: string;
      competitorId?: number | null;
      industryId?: number | null;
      serviceCategoryId?: number | null;
      technologyTrendId?: number | null;
    }
  ) =>
    request<ResearchNote>(`/api/research/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),

  deleteResearch: (id: number) =>
    request<{ ok: boolean }>(`/api/research/${id}`, { method: "DELETE" }),

  getOpportunities: (params?: {
    search?: string;
    status?: string;
    priority?: string;
    industryId?: string | number;
  }) => {
    const qs = new URLSearchParams();
    if (params?.search) qs.set("search", params.search);
    if (params?.status) qs.set("status", params.status);
    if (params?.priority) qs.set("priority", params.priority);
    if (params?.industryId) qs.set("industryId", String(params.industryId));
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return request<Opportunity[]>(`/api/opportunities${suffix}`);
  },

  createOpportunity: (payload: {
    title: string;
    marketGap: string;
    potentialService: string;
    supportingSummary?: string | null;
    priority: "HIGH" | "MEDIUM" | "LOW";
    status: "IDENTIFIED" | "UNDER_REVIEW" | "RECOMMENDED" | "ARCHIVED";
    industryId?: number | null;
    technologyTrendId?: number | null;
    competitorIds: number[];
    researchNoteIds: number[];
  }) =>
    request<Opportunity>("/api/opportunities", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  updateOpportunity: (
    id: number,
    payload: {
      title: string;
      marketGap: string;
      potentialService: string;
      supportingSummary?: string | null;
      priority: "HIGH" | "MEDIUM" | "LOW";
      status: "IDENTIFIED" | "UNDER_REVIEW" | "RECOMMENDED" | "ARCHIVED";
      industryId?: number | null;
      technologyTrendId?: number | null;
      competitorIds: number[];
      researchNoteIds: number[];
    }
  ) =>
    request<Opportunity>(`/api/opportunities/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),

  deleteOpportunity: (id: number) =>
    request<{ ok: boolean }>(`/api/opportunities/${id}`, { method: "DELETE" }),

  previewReport: (payload: ReportSelectionPayload) =>
    request<ReportPreviewResponse>("/api/reports/preview", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  downloadReport: async (format: "pdf" | "csv", payload: ReportSelectionPayload) => {
    const res = await fetch(`/api/reports/export/${format}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      throw new Error(`Failed to export ${format.toUpperCase()} report.`);
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `marketlens-research-report.${format}`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  },
};
