import { ExternalLink, Loader2, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { api } from "../api";
import {
  EmptyState,
  IOSToggle,
  Modal,
  PageHeader,
  SampleBadge,
  SegmentedControl,
  Spinner,
  formatShortDate,
} from "../components/UI";
import type {
  Competitor,
  Industry,
  ResearchNote,
  ServiceCategory,
  TechnologyTrend,
} from "../types";

export function ResearchPage({
  refreshToken,
  onDataChanged,
}: {
  refreshToken: number;
  onDataChanged: () => void;
}) {
  const [searchParams] = useSearchParams();
  const [notes, setNotes] = useState<ResearchNote[]>([]);
  const [competitors, setCompetitors] = useState<Competitor[]>([]);
  const [industries, setIndustries] = useState<Industry[]>([]);
  const [services, setServices] = useState<ServiceCategory[]>([]);
  const [trends, setTrends] = useState<TechnologyTrend[]>([]);

  const [search, setSearch] = useState("");
  const [competitorId, setCompetitorId] = useState(searchParams.get("competitorId") || "");
  const [industryId, setIndustryId] = useState("");
  const [serviceCategoryId, setServiceCategoryId] = useState("");
  const [technologyTrendId, setTechnologyTrendId] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const [viewMode, setViewMode] = useState<"feed" | "analytics">("feed");
  const [includeSample, setIncludeSample] = useState(true);
  const [onlyWithSources, setOnlyWithSources] = useState(false);

  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ResearchNote | null>(null);

  const [title, setTitle] = useState("");
  const [observations, setObservations] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [researchDate, setResearchDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [formCompetitorId, setFormCompetitorId] = useState("");
  const [formIndustryId, setFormIndustryId] = useState("");
  const [formServiceId, setFormServiceId] = useState("");
  const [formTrendId, setFormTrendId] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([api.getCompetitors(), api.getCategories()]).then(([compList, cats]) => {
      setCompetitors(compList);
      setIndustries(cats.industries);
      setServices(cats.services);
      setTrends(cats.trends);
    });
  }, [refreshToken]);

  useEffect(() => {
    setLoading(true);
    api
      .getResearch({
        search,
        competitorId,
        industryId,
        serviceCategoryId,
        technologyTrendId,
        fromDate,
        toDate,
      })
      .then(setNotes)
      .finally(() => setLoading(false));
  }, [
    search,
    competitorId,
    industryId,
    serviceCategoryId,
    technologyTrendId,
    fromDate,
    toDate,
    refreshToken,
  ]);

  const filteredNotes = notes.filter((n) => {
    if (!includeSample && n.isSample) return false;
    if (onlyWithSources && !n.sourceUrl) return false;
    return true;
  });

  // Group notes chronologically for AreaChart and by Industry for BarChart
  const timelineData = Object.entries(
    filteredNotes.reduce<Record<string, number>>((acc, n) => {
      const label = formatShortDate(n.researchDate);
      acc[label] = (acc[label] || 0) + 1;
      return acc;
    }, {})
  )
    .map(([date, count]) => ({ date, count }))
    .reverse();

  const sectorNoteData = Object.entries(
    filteredNotes.reduce<Record<string, number>>((acc, n) => {
      const label = n.industry?.name || "General Market";
      acc[label] = (acc[label] || 0) + 1;
      return acc;
    }, {})
  ).map(([sector, count]) => ({ sector, count }));

  const openModal = (note: ResearchNote | null) => {
    setEditing(note);
    setFormError(null);
    if (note) {
      setTitle(note.title);
      setObservations(note.observations);
      setSourceUrl(note.sourceUrl || "");
      setResearchDate(note.researchDate.slice(0, 10));
      setFormCompetitorId(note.competitorId ? String(note.competitorId) : "");
      setFormIndustryId(note.industryId ? String(note.industryId) : "");
      setFormServiceId(note.serviceCategoryId ? String(note.serviceCategoryId) : "");
      setFormTrendId(note.technologyTrendId ? String(note.technologyTrendId) : "");
    } else {
      setTitle("");
      setObservations("");
      setSourceUrl("");
      setResearchDate(new Date().toISOString().slice(0, 10));
      setFormCompetitorId(competitorId || "");
      setFormIndustryId("");
      setFormServiceId("");
      setFormTrendId("");
    }
    setModalOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSaving(true);
    try {
      const payload = {
        title,
        observations,
        sourceUrl: sourceUrl.trim() || null,
        researchDate,
        competitorId: formCompetitorId ? Number(formCompetitorId) : null,
        industryId: formIndustryId ? Number(formIndustryId) : null,
        serviceCategoryId: formServiceId ? Number(formServiceId) : null,
        technologyTrendId: formTrendId ? Number(formTrendId) : null,
      };
      if (editing) {
        await api.updateResearch(editing.id, payload);
      } else {
        await api.createResearch(payload);
      }
      setModalOpen(false);
      onDataChanged();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to save research note.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (note: ResearchNote) => {
    if (!window.confirm(`Delete research note "${note.title}"?`)) return;
    await api.deleteResearch(note.id);
    onDataChanged();
  };

  const resetFilters = () => {
    setSearch("");
    setCompetitorId("");
    setIndustryId("");
    setServiceCategoryId("");
    setTechnologyTrendId("");
    setFromDate("");
    setToDate("");
    setIncludeSample(true);
    setOnlyWithSources(false);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Research Workspace"
        subtitle="Log findings, researcher observations, source URLs, and dates across competitors and technology trends."
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            <SegmentedControl
              value={viewMode}
              onChange={setViewMode}
              options={[
                { value: "feed", label: "Briefs Feed" },
                { value: "analytics", label: "Trend Charts" },
              ]}
            />
            <button
              type="button"
              onClick={() => openModal(null)}
              className="ios-btn-gradient inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold"
            >
              <Plus className="h-4 w-4" />
              <span>Log Finding</span>
            </button>
          </div>
        }
      />

      {/* Filter & Toggle Bar */}
      <div className="ios-card p-4">
        <div className="grid gap-3 md:grid-cols-4">
          <div className="relative md:col-span-2">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8E8E93]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search titles, observations, source URLs..."
              className="ios-input w-full py-2 pr-3 pl-10 text-sm text-[#1C1C1E]"
            />
          </div>

          <select
            value={competitorId}
            onChange={(e) => setCompetitorId(e.target.value)}
            className="ios-input px-3 py-2 text-sm text-[#1C1C1E]"
          >
            <option value="">All Competitors</option>
            {competitors.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={industryId}
            onChange={(e) => setIndustryId(e.target.value)}
            className="ios-input px-3 py-2 text-sm text-[#1C1C1E]"
          >
            <option value="">All Industries</option>
            {industries.map((i) => (
              <option key={i.id} value={i.id}>
                {i.name}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-3 grid gap-3 md:grid-cols-4">
          <select
            value={serviceCategoryId}
            onChange={(e) => setServiceCategoryId(e.target.value)}
            className="ios-input px-3 py-2 text-sm text-[#1C1C1E]"
          >
            <option value="">All Service Categories</option>
            {services.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>

          <select
            value={technologyTrendId}
            onChange={(e) => setTechnologyTrendId(e.target.value)}
            className="ios-input px-3 py-2 text-sm text-[#1C1C1E]"
          >
            <option value="">All Tech Trends</option>
            {trends.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-[#8E8E93]">From</span>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="ios-input w-full px-3 py-1.5 text-xs text-[#1C1C1E]"
            />
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-[#8E8E93]">To</span>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="ios-input w-full px-3 py-1.5 text-xs text-[#1C1C1E]"
            />
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-black/[0.06] pt-2.5">
          <div className="flex flex-wrap items-center gap-5">
            <IOSToggle
              checked={includeSample}
              onChange={setIncludeSample}
              label="Include Sample Briefs"
            />
            <IOSToggle
              checked={onlyWithSources}
              onChange={setOnlyWithSources}
              label="With Source URL Only"
            />
          </div>

          {(search ||
            competitorId ||
            industryId ||
            serviceCategoryId ||
            technologyTrendId ||
            fromDate ||
            toDate ||
            !includeSample ||
            onlyWithSources) && (
            <button
              type="button"
              onClick={resetFilters}
              className="text-xs font-semibold text-teal-700"
            >
              Reset filters ({filteredNotes.length})
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <Spinner label="Loading research findings..." />
      ) : filteredNotes.length === 0 ? (
        <EmptyState
          title="No research findings found"
          description="Log competitor observations, source URLs, and market notes to build institutional knowledge."
          action={
            <button
              type="button"
              onClick={() => openModal(null)}
              className="ios-btn-gradient inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold"
            >
              <Plus className="h-4 w-4" />
              <span>Log Research Finding</span>
            </button>
          }
        />
      ) : viewMode === "analytics" ? (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="ios-card p-5">
            <h3 className="text-base font-semibold text-[#111827]">
              Research Cadence Over Time
            </h3>
            <p className="mb-4 text-xs text-[#52525B]">
              Chronological volume of logged research briefs
            </p>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={timelineData} margin={{ top: 8, right: 16, left: -12, bottom: 4 }}>
                  <defs>
                    <linearGradient id="gradNotesArea" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6D28D9" stopOpacity={0.38} />
                      <stop offset="95%" stopColor="#6D28D9" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(24,24,27,0.08)" />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#52525B" }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#52525B" }} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: "14px",
                      backgroundColor: "rgba(255,255,255,0.95)",
                      fontSize: "12px",
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="count"
                    name="Findings"
                    stroke="#6D28D9"
                    strokeWidth={2.5}
                    fill="url(#gradNotesArea)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="ios-card p-5">
            <h3 className="text-base font-semibold text-[#111827]">Briefs by Industry Sector</h3>
            <p className="mb-4 text-xs text-[#52525B]">Distribution across tracked verticals</p>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={sectorNoteData}
                  layout="vertical"
                  margin={{ top: 4, right: 16, left: 10, bottom: 4 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="rgba(24,24,27,0.08)"
                    horizontal={false}
                  />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: "#52525B" }} />
                  <YAxis
                    type="category"
                    dataKey="sector"
                    width={150}
                    tick={{ fontSize: 11, fill: "#27272A" }}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: "14px",
                      backgroundColor: "rgba(255,255,255,0.95)",
                      fontSize: "12px",
                    }}
                  />
                  <Bar dataKey="count" name="Findings" fill="#0F766E" radius={[0, 8, 8, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-3.5">
          {filteredNotes.map((note) => (
            <article key={note.id} className="ios-card p-5">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-semibold text-[#1C1C1E]">{note.title}</h3>
                  {note.isSample && <SampleBadge />}
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="tabular-nums mr-1 text-xs font-medium text-[#8E8E93]">
                    {formatShortDate(note.researchDate)}
                  </span>
                  <button
                    type="button"
                    onClick={() => openModal(note)}
                    className="flex h-8 w-8 items-center justify-center rounded-full text-[#636366] hover:bg-black/[0.05] hover:text-[#1C1C1E]"
                    title="Edit note"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(note)}
                    className="flex h-8 w-8 items-center justify-center rounded-full text-[#636366] hover:bg-rose-50 hover:text-rose-700"
                    title="Delete note"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <p className="mt-2 max-w-4xl text-sm leading-relaxed text-[#48484A]">
                {note.observations}
              </p>

              <div className="mt-3.5 flex flex-wrap items-center gap-2 text-xs">
                {note.competitor && (
                  <Link
                    to={`/competitors/${note.competitor.id}`}
                    className="rounded-full bg-teal-50 px-3 py-1 font-semibold text-teal-800 ring-1 ring-teal-200/70 hover:bg-teal-100"
                  >
                    {note.competitor.name}
                  </Link>
                )}
                {note.industry && (
                  <span className="rounded-full bg-zinc-100 px-3 py-1 font-medium text-[#3A3A3C]">
                    {note.industry.name}
                  </span>
                )}
                {note.serviceCategory && (
                  <span className="rounded-full bg-zinc-100 px-3 py-1 font-medium text-[#3A3A3C]">
                    {note.serviceCategory.name}
                  </span>
                )}
                {note.technologyTrend && (
                  <span className="rounded-full bg-violet-50 px-3 py-1 font-semibold text-violet-700 ring-1 ring-violet-200/70">
                    {note.technologyTrend.name}
                  </span>
                )}
                {note.sourceUrl && (
                  <a
                    href={note.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="ml-auto inline-flex items-center gap-1 font-mono text-xs text-teal-700 hover:underline"
                  >
                    <span>{note.sourceUrl}</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Research Finding" : "Log Research Finding"}
        subtitle="Record competitor observations, source citations, and category tags."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="rounded-2xl bg-rose-50 px-4 py-2.5 text-sm font-medium text-rose-700">
              {formError}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-[#3A3A3C]">
              Finding Title <span className="text-rose-600">*</span>
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Competitor lacks dedicated AI onboarding package"
              className="ios-input mt-1.5 w-full px-3.5 py-2 text-sm"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[#3A3A3C]">Competitor</label>
              <select
                value={formCompetitorId}
                onChange={(e) => setFormCompetitorId(e.target.value)}
                className="ios-input mt-1.5 w-full px-3.5 py-2 text-sm"
              >
                <option value="">General Market / None</option>
                {competitors.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#3A3A3C]">
                Research Date <span className="text-rose-600">*</span>
              </label>
              <input
                type="date"
                required
                value={researchDate}
                onChange={(e) => setResearchDate(e.target.value)}
                className="ios-input mt-1.5 w-full px-3.5 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#3A3A3C]">Source URL</label>
            <input
              type="url"
              value={sourceUrl}
              onChange={(e) => setSourceUrl(e.target.value)}
              placeholder="https://competitor.com/services"
              className="ios-input mt-1.5 w-full px-3.5 py-2 font-mono text-xs"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold text-[#3A3A3C]">Industry</label>
              <select
                value={formIndustryId}
                onChange={(e) => setFormIndustryId(e.target.value)}
                className="ios-input mt-1.5 w-full px-3 py-2 text-xs"
              >
                <option value="">None</option>
                {industries.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#3A3A3C]">
                Service Category
              </label>
              <select
                value={formServiceId}
                onChange={(e) => setFormServiceId(e.target.value)}
                className="ios-input mt-1.5 w-full px-3 py-2 text-xs"
              >
                <option value="">None</option>
                {services.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#3A3A3C]">
                Technology Trend
              </label>
              <select
                value={formTrendId}
                onChange={(e) => setFormTrendId(e.target.value)}
                className="ios-input mt-1.5 w-full px-3 py-2 text-xs"
              >
                <option value="">None</option>
                {trends.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#3A3A3C]">
              Researcher Observations <span className="text-rose-600">*</span>
            </label>
            <textarea
              required
              rows={4}
              value={observations}
              onChange={(e) => setObservations(e.target.value)}
              placeholder="Document key findings, pricing/positioning clues, or service gaps..."
              className="ios-input mt-1.5 w-full px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-black/[0.06] pt-4">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-full bg-zinc-200/80 px-4 py-2 text-sm font-semibold text-[#3A3A3C]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="ios-btn-gradient inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-sm font-semibold disabled:opacity-60"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{editing ? "Update Finding" : "Save Finding"}</span>
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
