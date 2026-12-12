import { ExternalLink, GitCompare, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { api } from "../api";
import { CompetitorFormModal } from "../components/CompetitorFormModal";
import {
  EmptyState,
  IOSToggle,
  PageHeader,
  SampleBadge,
  SegmentedControl,
  Spinner,
  formatShortDate,
} from "../components/UI";
import type { Competitor, Industry, ServiceCategory, TechnologyTrend } from "../types";

export function CompetitorsPage({
  refreshToken,
  onDataChanged,
}: {
  refreshToken: number;
  onDataChanged: () => void;
}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const [competitors, setCompetitors] = useState<Competitor[]>([]);
  const [industries, setIndustries] = useState<Industry[]>([]);
  const [services, setServices] = useState<ServiceCategory[]>([]);
  const [trends, setTrends] = useState<TechnologyTrend[]>([]);

  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [industryId, setIndustryId] = useState(searchParams.get("industryId") || "");
  const [serviceId, setServiceId] = useState(searchParams.get("serviceId") || "");
  const [technologyId, setTechnologyId] = useState(searchParams.get("technologyId") || "");
  const [viewMode, setViewMode] = useState<"table" | "grid">("table");
  const [includeSample, setIncludeSample] = useState(true);
  const [onlyWithMetadata, setOnlyWithMetadata] = useState(false);
  const [compareIds, setCompareIds] = useState<number[]>([]);

  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Competitor | null>(null);

  useEffect(() => {
    setSearch(searchParams.get("search") || "");
  }, [searchParams]);

  useEffect(() => {
    api.getCategories().then((res) => {
      setIndustries(res.industries);
      setServices(res.services);
      setTrends(res.trends);
    });
  }, [refreshToken]);

  const loadCompetitors = () => {
    setLoading(true);
    api
      .getCompetitors({ search, industryId, serviceId, technologyId })
      .then(setCompetitors)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadCompetitors();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, industryId, serviceId, technologyId, refreshToken]);

  const toggleCompare = (id: number) => {
    setCompareIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < 5 ? [...prev, id] : prev
    );
  };

  const handleDelete = async (comp: Competitor) => {
    if (!window.confirm(`Delete competitor "${comp.name}"?`)) return;
    await api.deleteCompetitor(comp.id);
    onDataChanged();
  };

  const resetFilters = () => {
    setSearch("");
    setIndustryId("");
    setServiceId("");
    setTechnologyId("");
    setSearchParams({});
  };

  const filteredCompetitors = competitors.filter((c) => {
    if (!includeSample && c.isSample) return false;
    if (onlyWithMetadata && !c.extractedTitle && !c.extractedMetaDescription) return false;
    return true;
  });

  return (
    <div className="space-y-5">
      <PageHeader
        title="Competitors"
        subtitle="Central database of competing agencies and software providers, their offerings, and public web profiles."
        actions={
          <>
            {compareIds.length >= 2 && (
              <button
                type="button"
                onClick={() => navigate(`/compare?ids=${compareIds.join(",")}`)}
                className="inline-flex items-center gap-1.5 rounded-full bg-violet-50 px-4 py-2 text-sm font-semibold text-violet-700 ring-1 ring-violet-200 transition hover:bg-violet-100"
              >
                <GitCompare className="h-4 w-4" />
                <span>Compare ({compareIds.length})</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setEditing(null);
                setModalOpen(true);
              }}
              className="ios-btn-gradient inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold"
            >
              <Plus className="h-4 w-4" />
              <span>Add Competitor</span>
            </button>
          </>
        }
      />

      {/* iOS Filter Card */}
      <div className="ios-card p-4">
        <div className="grid gap-3 md:grid-cols-5">
          <div className="relative md:col-span-2">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8E8E93]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter by name, domain, location..."
              className="ios-input w-full py-2 pr-3 pl-10 text-sm text-[#1C1C1E]"
            />
          </div>

          <select
            value={industryId}
            onChange={(e) => setIndustryId(e.target.value)}
            className="ios-input px-3 py-2 text-sm text-[#1C1C1E]"
          >
            <option value="">All Industries</option>
            {industries.map((ind) => (
              <option key={ind.id} value={ind.id}>
                {ind.name}
              </option>
            ))}
          </select>

          <select
            value={serviceId}
            onChange={(e) => setServiceId(e.target.value)}
            className="ios-input px-3 py-2 text-sm text-[#1C1C1E]"
          >
            <option value="">All Services</option>
            {services.map((svc) => (
              <option key={svc.id} value={svc.id}>
                {svc.name}
              </option>
            ))}
          </select>

          <div className="flex items-center justify-between gap-2">
            <select
              value={technologyId}
              onChange={(e) => setTechnologyId(e.target.value)}
              className="ios-input w-full px-3 py-2 text-sm text-[#1C1C1E]"
            >
              <option value="">All Tech</option>
              {trends.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>

            <SegmentedControl
              value={viewMode}
              onChange={setViewMode}
              options={[
                { value: "table", label: "List" },
                { value: "grid", label: "Cards" },
              ]}
            />
          </div>
        </div>

        {(search || industryId || serviceId || technologyId || !includeSample || onlyWithMetadata) && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-black/[0.06] pt-2.5 text-xs text-[#636366]">
            <span>Showing {filteredCompetitors.length} matching competitor(s)</span>
            <button
              type="button"
              onClick={() => {
                resetFilters();
                setIncludeSample(true);
                setOnlyWithMetadata(false);
              }}
              className="font-semibold text-teal-700"
            >
              Clear filters
            </button>
          </div>
        )}

        <div className="mt-3 flex flex-wrap items-center gap-5 border-t border-black/[0.05] pt-2.5">
          <IOSToggle
            checked={includeSample}
            onChange={setIncludeSample}
            label="Include Sample Data"
          />
          <IOSToggle
            checked={onlyWithMetadata}
            onChange={setOnlyWithMetadata}
            label="Has Extracted Web Metadata"
          />
        </div>
      </div>

      {loading ? (
        <Spinner label="Loading competitors..." />
      ) : filteredCompetitors.length === 0 ? (
        <EmptyState
          title="No competitors match these filters"
          description="Try broadening your search criteria or add a new competitor profile."
          action={
            <button
              type="button"
              onClick={() => {
                setEditing(null);
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#007AFF] px-4 py-2 text-sm font-semibold text-white"
            >
              <Plus className="h-4 w-4" />
              <span>Add Competitor</span>
            </button>
          }
        />
      ) : viewMode === "table" ? (
        <div className="ios-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-black/[0.06] text-left text-sm">
              <thead className="bg-[#F2F2F7]/70 text-[11px] font-semibold text-[#8E8E93] uppercase">
                <tr>
                  <th className="w-10 px-4 py-3.5">Cmp</th>
                  <th className="px-4 py-3.5">Company</th>
                  <th className="px-4 py-3.5">Industry</th>
                  <th className="px-4 py-3.5">Location</th>
                  <th className="px-4 py-3.5">Services</th>
                  <th className="px-4 py-3.5">Updated</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.05]">
                {filteredCompetitors.map((comp) => (
                  <tr key={comp.id} className="transition hover:bg-black/[0.018]">
                    <td className="px-4 py-3.5">
                      <input
                        type="checkbox"
                        checked={compareIds.includes(comp.id)}
                        onChange={() => toggleCompare(comp.id)}
                        aria-label={`Select ${comp.name} for comparison`}
                        className="h-4 w-4 rounded-md border-gray-300 text-[#007AFF]"
                      />
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2">
                        <Link
                          to={`/competitors/${comp.id}`}
                          className="font-semibold text-[#18181B] hover:text-teal-700"
                        >
                          {comp.name}
                        </Link>
                        {comp.isSample && <SampleBadge />}
                      </div>
                      <a
                        href={comp.website}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-0.5 inline-flex items-center gap-1 font-mono text-xs text-[#52525B] hover:text-teal-700"
                      >
                        <span>{comp.website.replace(/^https?:\/\//, "")}</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </td>
                    <td className="px-4 py-3.5 text-xs font-medium text-[#3A3A3C]">
                      {comp.industry.name}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[#636366]">{comp.location}</td>
                    <td className="px-4 py-3.5">
                      <div className="flex flex-wrap gap-1.5">
                        {comp.services.slice(0, 2).map((s) => (
                          <span
                            key={s.id}
                            className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-medium text-teal-800 ring-1 ring-teal-200/70"
                          >
                            {s.name}
                          </span>
                        ))}
                        {comp.services.length > 2 && (
                          <span className="px-1 text-[11px] font-medium text-[#8E8E93]">
                            +{comp.services.length - 2}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="tabular-nums px-4 py-3.5 text-xs text-[#8E8E93]">
                      {formatShortDate(comp.updatedAt)}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditing(comp);
                            setModalOpen(true);
                          }}
                          className="flex h-8 w-8 items-center justify-center rounded-full text-[#636366] transition hover:bg-black/[0.05] hover:text-[#1C1C1E]"
                          title="Edit"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(comp)}
                          className="flex h-8 w-8 items-center justify-center rounded-full text-[#636366] transition hover:bg-[#FF3B30]/10 hover:text-[#D70015]"
                          title="Delete"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredCompetitors.map((comp) => (
            <div key={comp.id} className="ios-card flex flex-col justify-between p-5">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to={`/competitors/${comp.id}`}
                        className="text-base font-semibold text-[#1C1C1E] hover:text-[#007AFF]"
                      >
                        {comp.name}
                      </Link>
                      {comp.isSample && <SampleBadge />}
                    </div>
                    <div className="mt-0.5 text-xs text-[#636366]">
                      {comp.industry.name} · {comp.location}
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={compareIds.includes(comp.id)}
                    onChange={() => toggleCompare(comp.id)}
                    title="Select for comparison"
                    className="mt-1 h-4 w-4 rounded-md border-gray-300 text-[#007AFF]"
                  />
                </div>
                <p className="mt-3 line-clamp-3 text-xs leading-relaxed text-[#48484A]">
                  {comp.description}
                </p>
                <div className="mt-3.5 flex flex-wrap gap-1.5">
                  {comp.services.map((s) => (
                    <span
                      key={s.id}
                      className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-semibold text-teal-800 ring-1 ring-teal-200/70"
                    >
                      {s.name}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-black/[0.06] pt-3 text-xs">
                <a
                  href={comp.website}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-mono text-[#636366] hover:text-[#007AFF]"
                >
                  <span>Visit site</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
                <Link
                  to={`/competitors/${comp.id}`}
                  className="font-semibold text-teal-700 hover:underline"
                >
                  Open dossier →
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}

      <CompetitorFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        initial={editing}
        onSaved={() => onDataChanged()}
      />
    </div>
  );
}
