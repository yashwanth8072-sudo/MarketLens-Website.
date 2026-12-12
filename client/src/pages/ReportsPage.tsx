import { Download, FileSpreadsheet, FileText, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api } from "../api";
import {
  IOSToggle,
  PageHeader,
  PriorityBadge,
  SampleBadge,
  Spinner,
  StatusBadge,
  formatShortDate,
} from "../components/UI";
import type { Competitor, Opportunity, ReportPreviewResponse, ResearchNote } from "../types";

export function ReportsPage({ refreshToken }: { refreshToken: number }) {
  const [searchParams] = useSearchParams();

  const [competitors, setCompetitors] = useState<Competitor[]>([]);
  const [notes, setNotes] = useState<ResearchNote[]>([]);
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);

  const [title, setTitle] = useState("BASIXERA TECH — Competitor & Market Intelligence Report");
  const [executiveSummary, setExecutiveSummary] = useState(
    "Structured competitive analysis covering selected market participants, core engineering/design offerings, verified field notes, and prioritized service opportunities."
  );

  const [selectedCompetitors, setSelectedCompetitors] = useState<number[]>([]);
  const [selectedNotes, setSelectedNotes] = useState<number[]>([]);
  const [selectedOpportunities, setSelectedOpportunities] = useState<number[]>([]);

  const [includeSummary, setIncludeSummary] = useState(true);
  const [excludeSample, setExcludeSample] = useState(false);

  const [preview, setPreview] = useState<ReportPreviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState<"pdf" | "csv" | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    Promise.all([api.getCompetitors(), api.getResearch(), api.getOpportunities()])
      .then(([compList, noteList, oppList]) => {
        setCompetitors(compList);
        setNotes(noteList);
        setOpportunities(oppList);

        const paramIds = searchParams.get("competitorIds");
        if (paramIds) {
          const parsed = paramIds
            .split(",")
            .map((s) => Number(s.trim()))
            .filter((n) => Number.isInteger(n) && n > 0);
          setSelectedCompetitors(parsed);
        } else {
          setSelectedCompetitors(compList.slice(0, 3).map((c) => c.id));
        }

        setSelectedNotes(noteList.slice(0, 3).map((n) => n.id));
        setSelectedOpportunities(oppList.slice(0, 2).map((o) => o.id));
      })
      .finally(() => setLoading(false));
  }, [refreshToken, searchParams]);

  const visibleCompetitors = excludeSample ? competitors.filter((c) => !c.isSample) : competitors;
  const visibleNotes = excludeSample ? notes.filter((n) => !n.isSample) : notes;
  const visibleOpportunities = excludeSample
    ? opportunities.filter((o) => !o.isSample)
    : opportunities;

  const activeCompetitorIds = selectedCompetitors.filter((id) =>
    visibleCompetitors.some((c) => c.id === id)
  );
  const activeNoteIds = selectedNotes.filter((id) => visibleNotes.some((n) => n.id === id));
  const activeOpportunityIds = selectedOpportunities.filter((id) =>
    visibleOpportunities.some((o) => o.id === id)
  );

  useEffect(() => {
    if (loading) return;
    api
      .previewReport({
        title,
        executiveSummary: includeSummary ? executiveSummary : "",
        competitorIds: activeCompetitorIds,
        researchNoteIds: activeNoteIds,
        opportunityIds: activeOpportunityIds,
      })
      .then(setPreview)
      .catch(() => setPreview(null));
  }, [
    title,
    executiveSummary,
    includeSummary,
    excludeSample,
    selectedCompetitors,
    selectedNotes,
    selectedOpportunities,
    loading,
  ]);

  const toggle = (list: number[], id: number, setter: (v: number[]) => void) => {
    setter(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  };

  const handleExport = async (format: "pdf" | "csv") => {
    setError(null);
    if (
      activeCompetitorIds.length === 0 &&
      activeNoteIds.length === 0 &&
      activeOpportunityIds.length === 0
    ) {
      setError("Select at least one competitor, research note, or opportunity to export.");
      return;
    }

    setExporting(format);
    try {
      await api.downloadReport(format, {
        title,
        executiveSummary: includeSummary ? executiveSummary : "",
        competitorIds: activeCompetitorIds,
        researchNoteIds: activeNoteIds,
        opportunityIds: activeOpportunityIds,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Export failed.");
    } finally {
      setExporting(null);
    }
  };

  if (loading) return <Spinner label="Preparing report builder..." />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports & Export"
        subtitle="Select saved competitors, research findings, and opportunities to generate a downloadable PDF or CSV report."
        actions={
          <>
            <button
              type="button"
              disabled={exporting !== null}
              onClick={() => handleExport("csv")}
              className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#1C1C1E] shadow-xs ring-1 ring-black/[0.06] transition hover:bg-black/[0.03] disabled:opacity-60"
            >
              {exporting === "csv" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <FileSpreadsheet className="h-4 w-4 text-[#34C759]" />
              )}
              <span>Export CSV</span>
            </button>
            <button
              type="button"
              disabled={exporting !== null}
              onClick={() => handleExport("pdf")}
              className="ios-btn-gradient inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold disabled:opacity-60"
            >
              {exporting === "pdf" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              <span>Export PDF</span>
            </button>
          </>
        }
      />

      {error && (
        <div className="ios-card bg-[#FF3B30]/10 px-4 py-3 text-sm font-medium text-[#D70015]">
          {error}
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-12">
        {/* Left Selection Pane */}
        <div className="space-y-4 xl:col-span-5">
          <div className="ios-card space-y-3 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xs font-semibold tracking-wider text-[#8E8E93] uppercase">
                Report Configuration
              </h2>
              <div className="flex flex-wrap items-center gap-3">
                <IOSToggle
                  checked={includeSummary}
                  onChange={setIncludeSummary}
                  label="Summary"
                />
                <IOSToggle
                  checked={excludeSample}
                  onChange={setExcludeSample}
                  label="Exclude Sample"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#3A3A3C]">Report Title</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="ios-input mt-1.5 w-full px-3.5 py-2 text-sm"
              />
            </div>
            {includeSummary && (
              <div>
                <label className="block text-xs font-semibold text-[#3A3A3C]">
                  Executive Summary
                </label>
                <textarea
                  rows={3}
                  value={executiveSummary}
                  onChange={(e) => setExecutiveSummary(e.target.value)}
                  className="ios-input mt-1.5 w-full px-3.5 py-2 text-xs leading-relaxed"
                />
              </div>
            )}
          </div>

          <div className="ios-card p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold tracking-wider text-[#8E8E93] uppercase">
                Competitors ({selectedCompetitors.length}/{competitors.length})
              </h2>
              <button
                type="button"
                onClick={() =>
                  setSelectedCompetitors(
                    selectedCompetitors.length === competitors.length
                      ? []
                      : competitors.map((c) => c.id)
                  )
                }
                className="text-xs font-semibold text-teal-700"
              >
                {selectedCompetitors.length === competitors.length ? "Clear all" : "Select all"}
              </button>
            </div>
            <div className="mt-3 max-h-44 space-y-1.5 overflow-y-auto pr-1">
              {competitors.map((c) => (
                <label
                  key={c.id}
                  className="flex cursor-pointer items-center justify-between rounded-xl bg-[#F2F2F7]/70 px-3 py-2 transition hover:bg-[#E5E5EA]/70"
                >
                  <span className="flex items-center gap-2 text-xs text-[#1C1C1E]">
                    <input
                      type="checkbox"
                      checked={selectedCompetitors.includes(c.id)}
                      onChange={() => toggle(selectedCompetitors, c.id, setSelectedCompetitors)}
                      className="h-3.5 w-3.5 rounded border-gray-300 text-[#007AFF]"
                    />
                    <span className="font-semibold">{c.name}</span>
                  </span>
                  <span className="text-[11px] text-[#8E8E93]">{c.industry.name}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="ios-card p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold tracking-wider text-[#8E8E93] uppercase">
                Research Findings ({selectedNotes.length}/{notes.length})
              </h2>
              <button
                type="button"
                onClick={() =>
                  setSelectedNotes(
                    selectedNotes.length === notes.length ? [] : notes.map((n) => n.id)
                  )
                }
                className="text-xs font-semibold text-teal-700"
              >
                {selectedNotes.length === notes.length ? "Clear all" : "Select all"}
              </button>
            </div>
            <div className="mt-3 max-h-44 space-y-1.5 overflow-y-auto pr-1">
              {notes.map((n) => (
                <label
                  key={n.id}
                  className="flex cursor-pointer items-center justify-between gap-2 rounded-xl bg-[#F2F2F7]/70 px-3 py-2 transition hover:bg-[#E5E5EA]/70"
                >
                  <span className="flex items-center gap-2 truncate text-xs text-[#1C1C1E]">
                    <input
                      type="checkbox"
                      checked={selectedNotes.includes(n.id)}
                      onChange={() => toggle(selectedNotes, n.id, setSelectedNotes)}
                      className="h-3.5 w-3.5 shrink-0 rounded border-gray-300 text-[#007AFF]"
                    />
                    <span className="truncate font-medium">{n.title}</span>
                  </span>
                  <span className="tabular-nums shrink-0 text-[11px] text-[#8E8E93]">
                    {formatShortDate(n.researchDate)}
                  </span>
                </label>
              ))}
            </div>
          </div>

          <div className="ios-card p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold tracking-wider text-[#8E8E93] uppercase">
                Market Opportunities ({selectedOpportunities.length}/{opportunities.length})
              </h2>
              <button
                type="button"
                onClick={() =>
                  setSelectedOpportunities(
                    selectedOpportunities.length === opportunities.length
                      ? []
                      : opportunities.map((o) => o.id)
                  )
                }
                className="text-xs font-semibold text-teal-700"
              >
                {selectedOpportunities.length === opportunities.length
                  ? "Clear all"
                  : "Select all"}
              </button>
            </div>
            <div className="mt-3 max-h-40 space-y-1.5 overflow-y-auto pr-1">
              {opportunities.map((o) => (
                <label
                  key={o.id}
                  className="flex cursor-pointer items-center justify-between gap-2 rounded-xl bg-[#F2F2F7]/70 px-3 py-2 transition hover:bg-[#E5E5EA]/70"
                >
                  <span className="flex items-center gap-2 truncate text-xs text-[#1C1C1E]">
                    <input
                      type="checkbox"
                      checked={selectedOpportunities.includes(o.id)}
                      onChange={() =>
                        toggle(selectedOpportunities, o.id, setSelectedOpportunities)
                      }
                      className="h-3.5 w-3.5 shrink-0 rounded border-gray-300 text-[#007AFF]"
                    />
                    <span className="truncate font-medium">{o.title}</span>
                  </span>
                  <PriorityBadge priority={o.priority} />
                </label>
              ))}
            </div>
          </div>
        </div>

        {/* Right Editorial Sheet Preview */}
        <div className="xl:col-span-7">
          <div className="ios-card p-6 sm:p-8">
            <div className="flex items-center justify-between border-b border-black/[0.06] pb-4">
              <div>
                <div className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-teal-700 uppercase">
                  <FileText className="h-3.5 w-3.5" />
                  <span>BASIXERA TECH · MarketLens Live Report Preview</span>
                </div>
                <h2 className="mt-1.5 text-xl font-bold tracking-tight text-[#1C1C1E]">
                  {preview?.title || title}
                </h2>
                <p className="tabular-nums mt-1 text-xs text-[#8E8E93]">
                  {selectedCompetitors.length} Competitor(s) · {selectedNotes.length} Research
                  Finding(s) · {selectedOpportunities.length} Opportunity(ies)
                </p>
              </div>
            </div>

            {includeSummary && executiveSummary && (
              <div className="mt-5">
                <h3 className="text-xs font-semibold tracking-wider text-[#8E8E93] uppercase">
                  Executive Summary
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#3A3A3C]">{executiveSummary}</p>
              </div>
            )}

            {preview &&
            preview.competitors.length === 0 &&
            preview.researchNotes.length === 0 &&
            preview.opportunities.length === 0 ? (
              <div className="my-12 rounded-2xl border border-dashed border-black/10 p-8 text-center text-sm text-[#636366]">
                Select records on the left to populate the live report preview.
              </div>
            ) : (
              <div className="mt-6 space-y-6">
                {preview && preview.competitors.length > 0 && (
                  <section>
                    <h3 className="border-b border-black/[0.06] pb-2 text-sm font-semibold text-[#1C1C1E]">
                      1. Competitor Profiles
                    </h3>
                    <div className="mt-3 space-y-3">
                      {preview.competitors.map((c) => (
                        <div key={c.id} className="rounded-2xl bg-[#F2F2F7]/75 p-4">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-semibold text-[#1C1C1E]">{c.name}</span>
                              {c.isSample && <SampleBadge />}
                            </div>
                            <span className="text-xs text-[#636366]">
                              {c.industry.name} · {c.location}
                            </span>
                          </div>
                          <p className="mt-1.5 text-xs leading-relaxed text-[#48484A]">
                            {c.description}
                          </p>
                          <div className="mt-2.5 flex flex-wrap gap-1.5 text-[11px]">
                            {c.services.map((s) => (
                              <span
                                key={s.id}
                                className="rounded-full bg-teal-50 px-2.5 py-0.5 font-semibold text-teal-800 ring-1 ring-teal-200/70"
                              >
                                {s.name}
                              </span>
                            ))}
                            {c.technologies.map((t) => (
                              <span
                                key={t.id}
                                className="rounded-full bg-[#34C759]/12 px-2.5 py-0.5 font-semibold text-[#1E8E3E]"
                              >
                                {t.name}
                              </span>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                {preview && preview.researchNotes.length > 0 && (
                  <section>
                    <h3 className="border-b border-black/[0.06] pb-2 text-sm font-semibold text-[#1C1C1E]">
                      2. Selected Research Findings
                    </h3>
                    <div className="mt-3 space-y-3">
                      {preview.researchNotes.map((n) => (
                        <div key={n.id} className="rounded-2xl bg-[#F2F2F7]/75 p-4">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-semibold text-[#1C1C1E]">{n.title}</span>
                              {n.isSample && <SampleBadge />}
                            </div>
                            <span className="tabular-nums text-xs text-[#8E8E93]">
                              {formatShortDate(n.researchDate)}
                            </span>
                          </div>
                          <p className="mt-1.5 text-xs leading-relaxed text-[#48484A]">
                            {n.observations}
                          </p>
                          {n.sourceUrl && (
                            <div className="mt-1.5 font-mono text-[11px] text-[#007AFF]">
                              Source: {n.sourceUrl}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                {preview && preview.opportunities.length > 0 && (
                  <section>
                    <h3 className="border-b border-black/[0.06] pb-2 text-sm font-semibold text-[#1C1C1E]">
                      3. Strategic Opportunities & Market Gaps
                    </h3>
                    <div className="mt-3 space-y-3">
                      {preview.opportunities.map((o) => (
                        <div key={o.id} className="rounded-2xl bg-[#F2F2F7]/75 p-4">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-semibold text-[#1C1C1E]">{o.title}</span>
                              {o.isSample && <SampleBadge />}
                            </div>
                            <div className="flex items-center gap-1.5">
                              <PriorityBadge priority={o.priority} />
                              <StatusBadge status={o.status} />
                            </div>
                          </div>
                          <p className="mt-1.5 text-xs text-[#48484A]">
                            <span className="font-semibold text-[#1C1C1E]">Market Gap:</span>{" "}
                            {o.marketGap}
                          </p>
                          <p className="mt-1 text-xs text-teal-800">
                            <span className="font-semibold">Potential Service:</span>{" "}
                            {o.potentialService}
                          </p>
                        </div>
                      ))}
                    </div>
                  </section>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
