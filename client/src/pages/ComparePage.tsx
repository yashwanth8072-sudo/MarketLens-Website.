import { Check, Compass, ExternalLink, Minus } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  Legend,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import { api } from "../api";
import {
  EmptyState,
  IOSToggle,
  PageHeader,
  SampleBadge,
  SegmentedControl,
  Spinner,
} from "../components/UI";
import type { CompareResponse, Competitor } from "../types";

const RADAR_COLORS = ["#0F766E", "#6D28D9", "#D97706", "#1D4ED8", "#BE123C"];

export function ComparePage({ refreshToken }: { refreshToken: number }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const [allCompetitors, setAllCompetitors] = useState<Competitor[]>([]);
  const [selectedIds, setSelectedIds] = useState<number[]>(() => {
    const raw = searchParams.get("ids");
    if (!raw) return [];
    return raw
      .split(",")
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isInteger(n) && n > 0)
      .slice(0, 5);
  });

  const [matrix, setMatrix] = useState<CompareResponse | null>(null);
  const [viewMode, setViewMode] = useState<"matrix" | "radar">("matrix");
  const [onlyDifferences, setOnlyDifferences] = useState(false);
  const [showServices, setShowServices] = useState(true);
  const [showTech, setShowTech] = useState(true);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getCompetitors().then((list) => {
      setAllCompetitors(list);
      setSelectedIds((prev) => {
        if (prev.length > 0) return prev;
        return list.slice(0, 3).map((c) => c.id);
      });
    });
  }, [refreshToken]);

  useEffect(() => {
    if (selectedIds.length === 0) {
      setMatrix(null);
      setLoading(false);
      return;
    }

    setSearchParams({ ids: selectedIds.join(",") }, { replace: true });
    setLoading(true);
    api
      .compareCompetitors(selectedIds)
      .then(setMatrix)
      .finally(() => setLoading(false));
  }, [selectedIds, setSearchParams, refreshToken]);

  const toggleCompetitor = (id: number) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 5) return prev;
      return [...prev, id];
    });
  };

  const hasUniformService = (serviceId: number) => {
    if (!matrix || matrix.competitors.length < 2) return false;
    const states = matrix.competitors.map((c) => c.services.some((s) => s.id === serviceId));
    return states.every((s) => s === states[0]);
  };

  const hasUniformTech = (techId: number) => {
    if (!matrix || matrix.competitors.length < 2) return false;
    const states = matrix.competitors.map((c) => c.technologies.some((t) => t.id === techId));
    return states.every((t) => t === states[0]);
  };

  // Build radar dataset across Service Offerings (or Tech Trends if services toggled off)
  const radarData = matrix
    ? (showServices ? matrix.servicesCatalog : matrix.technologiesCatalog).map((item) => {
        const point: Record<string, string | number> = {
          subject: item.name.length > 20 ? `${item.name.slice(0, 19)}…` : item.name,
        };
        for (const c of matrix.competitors) {
          const offered = showServices
            ? c.services.some((s) => s.id === item.id)
            : c.technologies.some((t) => t.id === item.id);
          point[c.name] = offered ? 1 : 0;
        }
        return point;
      })
    : [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Service & Capability Comparison"
        subtitle="Compare up to 5 competitors side by side in a matrix or multi-axis capability radar."
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            <SegmentedControl
              value={viewMode}
              onChange={setViewMode}
              options={[
                { value: "matrix", label: "Matrix Table" },
                { value: "radar", label: "Radar Chart" },
              ]}
            />
            {selectedIds.length > 0 && (
              <button
                type="button"
                onClick={() => navigate(`/reports?competitorIds=${selectedIds.join(",")}`)}
                className="ios-btn-gradient inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold"
              >
                <span>Include in Report</span>
              </button>
            )}
          </div>
        }
      />

      {/* Competitor Selector + Toggle Keys */}
      <div className="ios-card p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-xs font-semibold tracking-wider text-[#71717A] uppercase">
            Select Competitors ({selectedIds.length}/5)
          </h2>

          <div className="flex flex-wrap items-center gap-4">
            <IOSToggle checked={showServices} onChange={setShowServices} label="Services" />
            <IOSToggle checked={showTech} onChange={setShowTech} label="Technologies" />
            {viewMode === "matrix" && (
              <IOSToggle
                checked={onlyDifferences}
                onChange={setOnlyDifferences}
                label="Differences Only"
              />
            )}
          </div>
        </div>

        <div className="mt-3.5 flex flex-wrap gap-2">
          {allCompetitors.map((c) => {
            const selected = selectedIds.includes(c.id);
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => toggleCompetitor(c.id)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  selected
                    ? "bg-gradient-to-r from-[#18181B] to-[#334155] text-white shadow-xs"
                    : "bg-white/75 text-[#27272A] ring-1 ring-black/[0.08] hover:bg-white"
                }`}
              >
                <span>{c.name}</span>
                {c.isSample && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                      selected ? "bg-white/20 text-white" : "bg-amber-50 text-amber-800"
                    }`}
                  >
                    Sample
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {loading ? (
        <Spinner label="Building side-by-side comparison..." />
      ) : !matrix || matrix.competitors.length === 0 ? (
        <EmptyState
          title="Select competitors above to compare"
          description="Pick 2 to 5 competitors to evaluate their service coverage and technology gaps."
        />
      ) : viewMode === "radar" ? (
        <div className="ios-card p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-[#111827]">
                Multi-Competitor Capability Radar ({showServices ? "Services" : "Technologies"})
              </h3>
              <p className="text-xs text-[#52525B]">
                Overlapping geometric coverage across selected competitors (1 = Offered / Active, 0
                = Not listed).
              </p>
            </div>
          </div>

          <div className="h-[420px]">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart cx="50%" cy="50%" outerRadius="74%" data={radarData}>
                <PolarGrid stroke="rgba(24,24,27,0.12)" />
                <PolarAngleAxis dataKey="subject" tick={{ fontSize: 11.5, fill: "#27272A" }} />
                <PolarRadiusAxis
                  domain={[0, 1]}
                  tickCount={2}
                  tick={{ fontSize: 10, fill: "#71717A" }}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: "14px",
                    backgroundColor: "rgba(255,255,255,0.96)",
                    border: "1px solid rgba(24,24,27,0.08)",
                    fontSize: "12px",
                  }}
                />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                {matrix.competitors.map((c, idx) => (
                  <Radar
                    key={c.id}
                    name={c.name}
                    dataKey={c.name}
                    stroke={RADAR_COLORS[idx % RADAR_COLORS.length]}
                    fill={RADAR_COLORS[idx % RADAR_COLORS.length]}
                    fillOpacity={0.18}
                    strokeWidth={2.2}
                  />
                ))}
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>
      ) : (
        <div className="ios-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-black/[0.06] text-left text-sm">
              <thead className="bg-zinc-100/75">
                <tr>
                  <th className="sticky left-0 z-10 w-56 bg-zinc-100/95 px-5 py-4 text-[11px] font-semibold text-[#71717A] uppercase">
                    Attribute / Capability
                  </th>
                  {matrix.competitors.map((c) => (
                    <th key={c.id} className="min-w-[210px] px-5 py-4 align-top">
                      <div className="flex items-center gap-1.5">
                        <Link
                          to={`/competitors/${c.id}`}
                          className="text-sm font-semibold text-[#18181B] hover:text-teal-700"
                        >
                          {c.name}
                        </Link>
                        {c.isSample && <SampleBadge />}
                      </div>
                      <div className="mt-0.5 text-xs font-normal text-[#52525B]">
                        {c.industry.name}
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody className="divide-y divide-black/[0.05]">
                <tr className="bg-zinc-50/70">
                  <td
                    colSpan={matrix.competitors.length + 1}
                    className="px-5 py-2 text-[11px] font-semibold tracking-wider text-[#71717A] uppercase"
                  >
                    Company Profile
                  </td>
                </tr>
                <tr>
                  <td className="sticky left-0 bg-white px-5 py-3 text-xs font-semibold text-[#27272A]">
                    Location
                  </td>
                  {matrix.competitors.map((c) => (
                    <td key={c.id} className="px-5 py-3 text-xs text-[#52525B]">
                      {c.location}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="sticky left-0 bg-white px-5 py-3 text-xs font-semibold text-[#27272A]">
                    Website
                  </td>
                  {matrix.competitors.map((c) => (
                    <td key={c.id} className="px-5 py-3">
                      <a
                        href={c.website}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-mono text-xs text-teal-700 hover:underline"
                      >
                        <span>{c.website.replace(/^https?:\/\//, "")}</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </td>
                  ))}
                </tr>

                {showServices && (
                  <>
                    <tr className="bg-zinc-50/70">
                      <td
                        colSpan={matrix.competitors.length + 1}
                        className="px-5 py-2 text-[11px] font-semibold tracking-wider text-[#71717A] uppercase"
                      >
                        Service Offerings
                      </td>
                    </tr>
                    {matrix.servicesCatalog.map((svc) => {
                      const uniform = hasUniformService(svc.id);
                      if (onlyDifferences && uniform) return null;
                      return (
                        <tr key={svc.id} className={uniform ? "opacity-70" : ""}>
                          <td className="sticky left-0 bg-white px-5 py-3 text-xs font-semibold text-[#18181B]">
                            {svc.name}
                          </td>
                          {matrix.competitors.map((c) => {
                            const offered = c.services.some((s) => s.id === svc.id);
                            return (
                              <td key={c.id} className="px-5 py-3">
                                {offered ? (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-800 ring-1 ring-teal-200/70">
                                    <Check className="h-3.5 w-3.5" />
                                    Offered
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 text-xs text-[#71717A]">
                                    <Minus className="h-3.5 w-3.5" />
                                    Not listed
                                  </span>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </>
                )}

                {showTech && (
                  <>
                    <tr className="bg-zinc-50/70">
                      <td
                        colSpan={matrix.competitors.length + 1}
                        className="px-5 py-2 text-[11px] font-semibold tracking-wider text-[#71717A] uppercase"
                      >
                        Technology Areas
                      </td>
                    </tr>
                    {matrix.technologiesCatalog.map((tech) => {
                      const uniform = hasUniformTech(tech.id);
                      if (onlyDifferences && uniform) return null;
                      return (
                        <tr key={tech.id} className={uniform ? "opacity-70" : ""}>
                          <td className="sticky left-0 bg-white px-5 py-3 text-xs font-semibold text-[#18181B]">
                            {tech.name}
                          </td>
                          {matrix.competitors.map((c) => {
                            const uses = c.technologies.some((t) => t.id === tech.id);
                            return (
                              <td key={c.id} className="px-5 py-3">
                                {uses ? (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-violet-50 px-2.5 py-0.5 text-xs font-semibold text-violet-700 ring-1 ring-violet-200/70">
                                    <Check className="h-3.5 w-3.5" />
                                    Active
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 text-xs text-[#71717A]">
                                    <Minus className="h-3.5 w-3.5" />
                                    —
                                  </span>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </>
                )}

                <tr className="bg-zinc-50/70">
                  <td
                    colSpan={matrix.competitors.length + 1}
                    className="px-5 py-2 text-[11px] font-semibold tracking-wider text-[#71717A] uppercase"
                  >
                    Latest Field Observation
                  </td>
                </tr>
                <tr>
                  <td className="sticky left-0 bg-white px-5 py-4 align-top text-xs font-semibold text-[#27272A]">
                    Research Summary
                  </td>
                  {matrix.competitors.map((c) => {
                    const latest = c.researchNotes?.[0];
                    return (
                      <td key={c.id} className="px-5 py-4 align-top text-xs text-[#52525B]">
                        {latest ? (
                          <div>
                            <div className="font-semibold text-[#18181B]">{latest.title}</div>
                            <p className="mt-1 line-clamp-3 leading-relaxed">
                              {latest.observations}
                            </p>
                          </div>
                        ) : (
                          <span className="text-[#71717A]">No notes recorded yet.</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-black/[0.06] bg-zinc-50/80 px-5 py-3.5">
            <p className="text-xs text-[#52525B]">
              Spotted an unserved service or technology gap among these competitors?
            </p>
            <Link
              to="/opportunities"
              className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-[#18181B] shadow-xs ring-1 ring-black/[0.08] hover:bg-zinc-50"
            >
              <Compass className="h-3.5 w-3.5 text-amber-600" />
              <span>Log Market Gap</span>
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
