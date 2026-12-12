import { Loader2, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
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
  PriorityBadge,
  SampleBadge,
  SegmentedControl,
  Spinner,
  StatusBadge,
} from "../components/UI";
import type {
  Competitor,
  Industry,
  Opportunity,
  OpportunityPriority,
  OpportunityStatus,
  ResearchNote,
  TechnologyTrend,
} from "../types";

const STATUS_COLORS: Record<string, string> = {
  Recommended: "#0F766E",
  "Under Review": "#6D28D9",
  Identified: "#D97706",
  Archived: "#71717A",
};

export function OpportunitiesPage({
  refreshToken,
  onDataChanged,
}: {
  refreshToken: number;
  onDataChanged: () => void;
}) {
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [industries, setIndustries] = useState<Industry[]>([]);
  const [trends, setTrends] = useState<TechnologyTrend[]>([]);
  const [competitors, setCompetitors] = useState<Competitor[]>([]);
  const [notes, setNotes] = useState<ResearchNote[]>([]);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [viewMode, setViewMode] = useState<"cards" | "analytics">("cards");
  const [hideArchived, setHideArchived] = useState(false);
  const [includeSample, setIncludeSample] = useState(true);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Opportunity | null>(null);

  const [title, setTitle] = useState("");
  const [marketGap, setMarketGap] = useState("");
  const [potentialService, setPotentialService] = useState("");
  const [supportingSummary, setSupportingSummary] = useState("");
  const [priority, setPriority] = useState<OpportunityPriority>("MEDIUM");
  const [status, setStatus] = useState<OpportunityStatus>("IDENTIFIED");
  const [industryId, setIndustryId] = useState("");
  const [technologyTrendId, setTechnologyTrendId] = useState("");
  const [selectedCompetitorIds, setSelectedCompetitorIds] = useState<number[]>([]);
  const [selectedNoteIds, setSelectedNoteIds] = useState<number[]>([]);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([api.getCategories(), api.getCompetitors(), api.getResearch()]).then(
      ([cats, compList, noteList]) => {
        setIndustries(cats.industries);
        setTrends(cats.trends);
        setCompetitors(compList);
        setNotes(noteList);
      }
    );
  }, [refreshToken]);

  useEffect(() => {
    setLoading(true);
    api
      .getOpportunities({ search, status: statusFilter, priority: priorityFilter })
      .then(setOpportunities)
      .finally(() => setLoading(false));
  }, [search, statusFilter, priorityFilter, refreshToken]);

  const filteredOpps = opportunities.filter((opp) => {
    if (hideArchived && opp.status === "ARCHIVED") return false;
    if (!includeSample && opp.isSample) return false;
    return true;
  });

  const statusChartData = [
    { name: "Recommended", count: filteredOpps.filter((o) => o.status === "RECOMMENDED").length },
    { name: "Under Review", count: filteredOpps.filter((o) => o.status === "UNDER_REVIEW").length },
    { name: "Identified", count: filteredOpps.filter((o) => o.status === "IDENTIFIED").length },
    { name: "Archived", count: filteredOpps.filter((o) => o.status === "ARCHIVED").length },
  ].filter((d) => d.count > 0);

  const priorityChartData = [
    { priority: "High", count: filteredOpps.filter((o) => o.priority === "HIGH").length },
    { priority: "Medium", count: filteredOpps.filter((o) => o.priority === "MEDIUM").length },
    { priority: "Low", count: filteredOpps.filter((o) => o.priority === "LOW").length },
  ];

  const openModal = (opp: Opportunity | null) => {
    setEditing(opp);
    setFormError(null);
    if (opp) {
      setTitle(opp.title);
      setMarketGap(opp.marketGap);
      setPotentialService(opp.potentialService);
      setSupportingSummary(opp.supportingSummary || "");
      setPriority(opp.priority);
      setStatus(opp.status);
      setIndustryId(opp.industryId ? String(opp.industryId) : "");
      setTechnologyTrendId(opp.technologyTrendId ? String(opp.technologyTrendId) : "");
      setSelectedCompetitorIds(opp.competitors.map((c) => c.id));
      setSelectedNoteIds(opp.researchNotes.map((n) => n.id));
    } else {
      setTitle("");
      setMarketGap("");
      setPotentialService("");
      setSupportingSummary("");
      setPriority("MEDIUM");
      setStatus("IDENTIFIED");
      setIndustryId("");
      setTechnologyTrendId("");
      setSelectedCompetitorIds([]);
      setSelectedNoteIds([]);
    }
    setModalOpen(true);
  };

  const toggleId = (arr: number[], id: number, setter: (v: number[]) => void) => {
    setter(arr.includes(id) ? arr.filter((x) => x !== id) : [...arr, id]);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSaving(true);
    try {
      const payload = {
        title,
        marketGap,
        potentialService,
        supportingSummary: supportingSummary.trim() || null,
        priority,
        status,
        industryId: industryId ? Number(industryId) : null,
        technologyTrendId: technologyTrendId ? Number(technologyTrendId) : null,
        competitorIds: selectedCompetitorIds,
        researchNoteIds: selectedNoteIds,
      };
      if (editing) {
        await api.updateOpportunity(editing.id, payload);
      } else {
        await api.createOpportunity(payload);
      }
      setModalOpen(false);
      onDataChanged();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to save opportunity.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (opp: Opportunity) => {
    if (!window.confirm(`Delete opportunity "${opp.title}"?`)) return;
    await api.deleteOpportunity(opp.id);
    onDataChanged();
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Opportunity Register"
        subtitle="Track identified market gaps, proposed BASIXERA TECH services, and supporting research evidence."
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            <SegmentedControl
              value={viewMode}
              onChange={setViewMode}
              options={[
                { value: "cards", label: "Cards" },
                { value: "analytics", label: "Pipeline Charts" },
              ]}
            />
            <button
              type="button"
              onClick={() => openModal(null)}
              className="ios-btn-gradient inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold"
            >
              <Plus className="h-4 w-4" />
              <span>Register Opportunity</span>
            </button>
          </div>
        }
      />

      <div className="ios-card p-4">
        <div className="grid gap-3 md:grid-cols-4">
          <div className="relative md:col-span-2">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8E8E93]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search market gaps or proposed services..."
              className="ios-input w-full py-2 pr-3 pl-10 text-sm text-[#1C1C1E]"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="ios-input px-3 py-2 text-sm text-[#1C1C1E]"
          >
            <option value="">All Statuses</option>
            <option value="IDENTIFIED">Identified</option>
            <option value="UNDER_REVIEW">Under Review</option>
            <option value="RECOMMENDED">Recommended</option>
            <option value="ARCHIVED">Archived</option>
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="ios-input px-3 py-2 text-sm text-[#1C1C1E]"
          >
            <option value="">All Priorities</option>
            <option value="HIGH">High Priority</option>
            <option value="MEDIUM">Medium Priority</option>
            <option value="LOW">Low Priority</option>
          </select>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-5 border-t border-black/[0.05] pt-2.5">
          <IOSToggle
            checked={hideArchived}
            onChange={setHideArchived}
            label="Hide Archived"
          />
          <IOSToggle
            checked={includeSample}
            onChange={setIncludeSample}
            label="Include Sample Data"
          />
        </div>
      </div>

      {loading ? (
        <Spinner label="Loading opportunity register..." />
      ) : filteredOpps.length === 0 ? (
        <EmptyState
          title="No opportunities recorded"
          description="Document unmet market needs and potential BASIXERA TECH services backed by your research."
          action={
            <button
              type="button"
              onClick={() => openModal(null)}
              className="ios-btn-gradient inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold"
            >
              <Plus className="h-4 w-4" />
              <span>Register Opportunity</span>
            </button>
          }
        />
      ) : viewMode === "analytics" ? (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="ios-card p-5">
            <h3 className="text-base font-semibold text-[#111827]">Pipeline by Status</h3>
            <p className="mb-4 text-xs text-[#52525B]">Stage breakdown across logged gaps</p>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusChartData}
                    dataKey="count"
                    nameKey="name"
                    cx="50%"
                    cy="48%"
                    innerRadius={56}
                    outerRadius={88}
                    paddingAngle={4}
                  >
                    {statusChartData.map((d) => (
                      <Cell key={d.name} fill={STATUS_COLORS[d.name] || "#334155"} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      borderRadius: "14px",
                      backgroundColor: "rgba(255,255,255,0.95)",
                      fontSize: "12px",
                    }}
                  />
                  <Legend verticalAlign="bottom" iconType="circle" wrapperStyle={{ fontSize: "11px" }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="ios-card p-5">
            <h3 className="text-base font-semibold text-[#111827]">Opportunities by Priority</h3>
            <p className="mb-4 text-xs text-[#52525B]">Distribution across High, Medium, and Low</p>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={priorityChartData} margin={{ top: 8, right: 16, left: -12, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(24,24,27,0.08)" />
                  <XAxis dataKey="priority" tick={{ fontSize: 12, fill: "#27272A" }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#52525B" }} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: "14px",
                      backgroundColor: "rgba(255,255,255,0.95)",
                      fontSize: "12px",
                    }}
                  />
                  <Bar dataKey="count" name="Opportunities" fill="#D97706" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {filteredOpps.map((opp) => (
            <div key={opp.id} className="ios-card flex flex-col justify-between p-5">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <PriorityBadge priority={opp.priority} />
                    <StatusBadge status={opp.status} />
                    {opp.isSample && <SampleBadge />}
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openModal(opp)}
                      className="flex h-8 w-8 items-center justify-center rounded-full text-[#636366] hover:bg-black/[0.05] hover:text-[#1C1C1E]"
                      title="Edit"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(opp)}
                      className="flex h-8 w-8 items-center justify-center rounded-full text-[#636366] hover:bg-rose-50 hover:text-rose-700"
                      title="Delete"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <h3 className="mt-3 text-base font-semibold text-[#1C1C1E]">{opp.title}</h3>

                <div className="mt-3 space-y-2.5 text-xs leading-relaxed">
                  <div>
                    <span className="font-semibold text-[#3A3A3C]">Identified Market Gap: </span>
                    <span className="text-[#48484A]">{opp.marketGap}</span>
                  </div>
                  <div className="rounded-2xl bg-teal-50/80 p-3 ring-1 ring-teal-200/60">
                    <span className="font-semibold text-teal-900">
                      Recommended BASIXERA TECH Offering:{" "}
                    </span>
                    <span className="text-teal-800">{opp.potentialService}</span>
                  </div>
                  {opp.supportingSummary && (
                    <p className="text-[#636366]">
                      <span className="font-semibold text-[#3A3A3C]">Supporting Notes: </span>
                      {opp.supportingSummary}
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-black/[0.06] pt-3 text-[11px] text-[#8E8E93]">
                {opp.industry && (
                  <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 font-medium text-[#3A3A3C]">
                    {opp.industry.name}
                  </span>
                )}
                {opp.technologyTrend && (
                  <span className="rounded-full bg-violet-50 px-2.5 py-0.5 font-semibold text-violet-700 ring-1 ring-violet-200/70">
                    {opp.technologyTrend.name}
                  </span>
                )}
                <span className="ml-auto font-medium">
                  {opp.competitors.length} competitor(s) · {opp.researchNotes.length} note(s)
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Opportunity" : "Register Market Opportunity"}
        subtitle="Connect identified competitor gaps to actionable services for BASIXERA TECH."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="rounded-2xl bg-rose-50 px-4 py-2.5 text-sm font-medium text-rose-700">
              {formError}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-[#3A3A3C]">
              Opportunity Title <span className="text-rose-600">*</span>
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. UX-First AI Copilot Package for B2B SaaS"
              className="ios-input mt-1.5 w-full px-3.5 py-2 text-sm"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[#3A3A3C]">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as OpportunityPriority)}
                className="ios-input mt-1.5 w-full px-3.5 py-2 text-sm"
              >
                <option value="HIGH">High</option>
                <option value="MEDIUM">Medium</option>
                <option value="LOW">Low</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#3A3A3C]">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as OpportunityStatus)}
                className="ios-input mt-1.5 w-full px-3.5 py-2 text-sm"
              >
                <option value="IDENTIFIED">Identified</option>
                <option value="UNDER_REVIEW">Under Review</option>
                <option value="RECOMMENDED">Recommended</option>
                <option value="ARCHIVED">Archived</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#3A3A3C]">
              Identified Market Gap <span className="text-rose-600">*</span>
            </label>
            <textarea
              required
              rows={3}
              value={marketGap}
              onChange={(e) => setMarketGap(e.target.value)}
              placeholder="Describe what competitors are missing or underserved client needs..."
              className="ios-input mt-1.5 w-full px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#3A3A3C]">
              Potential BASIXERA TECH Service <span className="text-rose-600">*</span>
            </label>
            <input
              type="text"
              required
              value={potentialService}
              onChange={(e) => setPotentialService(e.target.value)}
              placeholder="e.g. Packaged AI Intake Portal for Regional Clinics"
              className="ios-input mt-1.5 w-full px-3.5 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#3A3A3C]">
              Supporting Summary Notes
            </label>
            <textarea
              rows={2}
              value={supportingSummary}
              onChange={(e) => setSupportingSummary(e.target.value)}
              className="ios-input mt-1.5 w-full px-3.5 py-2 text-sm"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[#3A3A3C]">Target Industry</label>
              <select
                value={industryId}
                onChange={(e) => setIndustryId(e.target.value)}
                className="ios-input mt-1.5 w-full px-3.5 py-2 text-sm"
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
                Technology Trend
              </label>
              <select
                value={technologyTrendId}
                onChange={(e) => setTechnologyTrendId(e.target.value)}
                className="ios-input mt-1.5 w-full px-3.5 py-2 text-sm"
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
              Related Competitors
            </label>
            <div className="mt-2 flex flex-wrap gap-2">
              {competitors.map((c) => {
                const active = selectedCompetitorIds.includes(c.id);
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => toggleId(selectedCompetitorIds, c.id, setSelectedCompetitorIds)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                      active
                        ? "bg-gradient-to-r from-[#18181B] to-[#334155] text-white"
                        : "bg-zinc-200/75 text-[#3A3A3C] hover:bg-zinc-300"
                    }`}
                  >
                    {c.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#3A3A3C]">
              Supporting Research Notes
            </label>
            <div className="mt-2 max-h-32 space-y-1.5 overflow-y-auto rounded-2xl bg-zinc-100 p-3">
              {notes.map((n) => (
                <label key={n.id} className="flex items-center gap-2 text-xs text-[#3A3A3C]">
                  <input
                    type="checkbox"
                    checked={selectedNoteIds.includes(n.id)}
                    onChange={() => toggleId(selectedNoteIds, n.id, setSelectedNoteIds)}
                    className="h-3.5 w-3.5 rounded border-gray-300 text-teal-700"
                  />
                  <span className="truncate">{n.title}</span>
                </label>
              ))}
            </div>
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
              <span>{editing ? "Update Opportunity" : "Save Opportunity"}</span>
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
