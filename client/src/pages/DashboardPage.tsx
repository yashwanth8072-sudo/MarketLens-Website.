import { ArrowRight, ExternalLink, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  RadialBar,
  RadialBarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { api } from "../api";
import {
  AbstractCategoriesIcon,
  AbstractCompareIcon,
  AbstractCompetitorsIcon,
  AbstractOpportunitiesIcon,
  AbstractReportsIcon,
  AbstractResearchIcon,
} from "../components/AbstractIcons";
import {
  IOSToggle,
  PriorityBadge,
  SampleBadge,
  SegmentedControl,
  Spinner,
  StatusBadge,
  formatShortDate,
} from "../components/UI";
import type { DashboardData } from "../types";

const SECTOR_COLORS = ["#0F766E", "#6D28D9", "#D97706", "#334155", "#0284C7", "#BE123C"];

export function DashboardPage({
  refreshToken,
  onAddCompetitor,
}: {
  refreshToken: number;
  onAddCompetitor: () => void;
}) {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Toggle states for graphical representations and data views
  const [sectorChartType, setSectorChartType] = useState<"donut" | "bar">("donut");
  const [includeNotesInSector, setIncludeNotesInSector] = useState(true);

  const [capabilityDataset, setCapabilityDataset] = useState<"services" | "tech">("services");
  const [capabilityChartType, setCapabilityChartType] = useState<"radar" | "area" | "bar">("radar");

  const [showSampleBadges, setShowSampleBadges] = useState(true);
  const [compactFeeds, setCompactFeeds] = useState(false);

  useEffect(() => {
    setLoading(true);
    api
      .getDashboard()
      .then((res) => {
        setData(res);
        setError(null);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load dashboard."))
      .finally(() => setLoading(false));
  }, [refreshToken]);

  if (loading) return <Spinner label="Calculating live database intelligence..." />;

  if (error || !data) {
    return (
      <div className="ios-card border-rose-200 bg-rose-50/90 p-5 text-sm font-medium text-rose-700">
        {error || "Unable to load dashboard."}
      </div>
    );
  }

  const {
    kpis,
    industryDistribution,
    serviceCoverage,
    technologyCoverage,
    recentResearch,
    topOpportunities,
  } = data;

  const activeCapabilityData = (
    capabilityDataset === "services" ? serviceCoverage : technologyCoverage
  ).map((item) => ({
    ...item,
    shortName: item.name.length > 18 ? `${item.name.slice(0, 17)}…` : item.name,
  }));

  const radialCoverageData = industryDistribution.map((ind, idx) => ({
    name: ind.name,
    competitors: ind.competitors,
    notes: ind.notes,
    fill: SECTOR_COLORS[idx % SECTOR_COLORS.length],
  }));

  return (
    <div className="space-y-6">
      {/* Executive Section Header & Actions + Toggles */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-[#111827]">
            Executive Intelligence Summary
          </h2>
          <p className="text-xs text-[#52525B]">
            Real-time competitive benchmarks, sector distribution, and curated field intelligence.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="hidden items-center gap-4 rounded-full bg-white/75 px-3.5 py-1.5 ring-1 ring-black/[0.06] md:flex">
            <IOSToggle
              checked={showSampleBadges}
              onChange={setShowSampleBadges}
              label="Sample Badges"
            />
            <IOSToggle
              checked={compactFeeds}
              onChange={setCompactFeeds}
              label="Compact Feeds"
            />
          </div>

          <Link
            to="/compare"
            className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-4 py-2 text-xs font-semibold text-[#18181B] shadow-xs ring-1 ring-black/[0.08] backdrop-blur-md transition hover:bg-white sm:text-sm"
          >
            <AbstractCompareIcon className="h-4 w-4 text-violet-700" />
            <span>Compare Matrix</span>
          </Link>
          <Link
            to="/reports"
            className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-4 py-2 text-xs font-semibold text-[#18181B] shadow-xs ring-1 ring-black/[0.08] backdrop-blur-md transition hover:bg-white sm:text-sm"
          >
            <AbstractReportsIcon className="h-4 w-4 text-teal-700" />
            <span>Export Report</span>
          </Link>
          <button
            type="button"
            onClick={onAddCompetitor}
            className="ios-btn-gradient inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold sm:text-sm"
          >
            <Plus className="h-4 w-4" />
            <span>Add Competitor</span>
          </button>
        </div>
      </div>

      {/* Multi-Color Professional KPI Strip with 2D Abstract Icons */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="ios-card relative overflow-hidden p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wide text-[#52525B] uppercase">
              Competitors Tracked
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-teal-600 to-emerald-600 text-white shadow-[0_4px_12px_rgba(15,118,110,0.28)]">
              <AbstractCompetitorsIcon className="h-4.5 w-4.5" />
            </span>
          </div>
          <div className="mt-2.5 flex items-baseline justify-between">
            <span className="tabular-nums text-3xl font-bold tracking-tight text-[#111827]">
              {kpis.competitorCount}
            </span>
            {showSampleBadges && kpis.sampleCompetitorCount > 0 && (
              <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 ring-1 ring-amber-200/80">
                {kpis.sampleCompetitorCount} sample
              </span>
            )}
          </div>
          <div className="mt-1 text-xs text-[#52525B]">Across {kpis.industryCount} sectors</div>
        </div>

        <div className="ios-card relative overflow-hidden p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wide text-[#52525B] uppercase">
              Research Briefs
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-purple-700 text-white shadow-[0_4px_12px_rgba(109,40,217,0.28)]">
              <AbstractResearchIcon className="h-4.5 w-4.5" />
            </span>
          </div>
          <div className="mt-2.5 tabular-nums text-3xl font-bold tracking-tight text-[#111827]">
            {kpis.researchCount}
          </div>
          <div className="mt-1 text-xs text-[#52525B]">
            Most recent: {formatShortDate(kpis.latestResearchDate)}
          </div>
        </div>

        <div className="ios-card relative overflow-hidden p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wide text-[#52525B] uppercase">
              Market Opportunities
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-[0_4px_12px_rgba(217,119,6,0.28)]">
              <AbstractOpportunitiesIcon className="h-4.5 w-4.5" />
            </span>
          </div>
          <div className="mt-2.5 tabular-nums text-3xl font-bold tracking-tight text-[#111827]">
            {kpis.opportunityCount}
          </div>
          <div className="mt-1 text-xs text-[#52525B]">Strategic gaps for BASIXERA TECH</div>
        </div>

        <div className="ios-card relative overflow-hidden p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wide text-[#52525B] uppercase">
              Capabilities & Trends
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-slate-800 to-slate-600 text-white shadow-[0_4px_12px_rgba(30,41,59,0.28)]">
              <AbstractCategoriesIcon className="h-4.5 w-4.5" />
            </span>
          </div>
          <div className="mt-2.5 tabular-nums text-3xl font-bold tracking-tight text-[#111827]">
            {kpis.serviceCount + kpis.trendCount}
          </div>
          <div className="mt-1 text-xs text-[#52525B]">
            {kpis.serviceCount} services · {kpis.trendCount} tech trends
          </div>
        </div>
      </div>

      {/* Multi-Form Charts Row 1: Donut / Bar + Radar / Area / Bar */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Chart 1: Sector Distribution (Donut PieChart vs Grouped BarChart) */}
        <div className="ios-card p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold tracking-tight text-[#111827]">
                Sector Distribution
              </h3>
              <p className="text-xs text-[#52525B]">Competitor share and notes across industries</p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              {sectorChartType === "bar" && (
                <IOSToggle
                  checked={includeNotesInSector}
                  onChange={setIncludeNotesInSector}
                  label="Notes"
                />
              )}
              <SegmentedControl
                value={sectorChartType}
                onChange={setSectorChartType}
                options={[
                  { value: "donut", label: "Donut" },
                  { value: "bar", label: "Bar" },
                ]}
              />
            </div>
          </div>

          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              {sectorChartType === "donut" ? (
                <PieChart>
                  <Pie
                    data={industryDistribution}
                    dataKey="competitors"
                    nameKey="name"
                    cx="50%"
                    cy="48%"
                    innerRadius={62}
                    outerRadius={95}
                    paddingAngle={4}
                    stroke="rgba(255,255,255,0.9)"
                    strokeWidth={2}
                  >
                    {industryDistribution.map((entry, idx) => (
                      <Cell key={entry.id} fill={SECTOR_COLORS[idx % SECTOR_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      borderRadius: "14px",
                      backgroundColor: "rgba(255,255,255,0.95)",
                      border: "1px solid rgba(24,24,27,0.08)",
                      fontSize: "12px",
                    }}
                  />
                  <Legend
                    verticalAlign="bottom"
                    iconType="circle"
                    wrapperStyle={{ fontSize: "11px" }}
                  />
                </PieChart>
              ) : (
                <BarChart
                  data={industryDistribution}
                  layout="vertical"
                  margin={{ top: 4, right: 16, left: 10, bottom: 4 }}
                >
                  <defs>
                    <linearGradient id="gradCompetitors" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#0F766E" />
                      <stop offset="100%" stopColor="#14B8A6" />
                    </linearGradient>
                    <linearGradient id="gradNotes" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#6D28D9" />
                      <stop offset="100%" stopColor="#A78BFA" />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="rgba(24,24,27,0.08)"
                    horizontal={false}
                  />
                  <XAxis
                    type="number"
                    allowDecimals={false}
                    tick={{ fontSize: 12, fill: "#52525B" }}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={145}
                    tick={{ fontSize: 11, fill: "#27272A" }}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: "14px",
                      backgroundColor: "rgba(255,255,255,0.95)",
                      border: "1px solid rgba(24,24,27,0.08)",
                      fontSize: "12px",
                    }}
                  />
                  <Bar
                    dataKey="competitors"
                    name="Competitors"
                    fill="url(#gradCompetitors)"
                    radius={[0, 8, 8, 0]}
                  />
                  {includeNotesInSector && (
                    <Bar
                      dataKey="notes"
                      name="Research Notes"
                      fill="url(#gradNotes)"
                      radius={[0, 8, 8, 0]}
                    />
                  )}
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Capability & Technology Profile (Radar vs Area vs Bar) */}
        <div className="ios-card p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold tracking-tight text-[#111827]">
                Capability & Tech Footprint
              </h3>
              <p className="text-xs text-[#52525B]">
                Toggle between services and technology adoption profiles
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <SegmentedControl
                value={capabilityDataset}
                onChange={setCapabilityDataset}
                options={[
                  { value: "services", label: "Services" },
                  { value: "tech", label: "Tech Trends" },
                ]}
              />
              <SegmentedControl
                value={capabilityChartType}
                onChange={setCapabilityChartType}
                options={[
                  { value: "radar", label: "Radar" },
                  { value: "area", label: "Area" },
                  { value: "bar", label: "Bar" },
                ]}
              />
            </div>
          </div>

          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              {capabilityChartType === "radar" ? (
                <RadarChart cx="50%" cy="50%" outerRadius="70%" data={activeCapabilityData}>
                  <PolarGrid stroke="rgba(24,24,27,0.12)" />
                  <PolarAngleAxis
                    dataKey="shortName"
                    tick={{ fontSize: 10.5, fill: "#27272A" }}
                  />
                  <PolarRadiusAxis
                    angle={30}
                    allowDecimals={false}
                    tick={{ fontSize: 10, fill: "#71717A" }}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: "14px",
                      backgroundColor: "rgba(255,255,255,0.95)",
                      border: "1px solid rgba(24,24,27,0.08)",
                      fontSize: "12px",
                    }}
                  />
                  <Radar
                    name="Competitors"
                    dataKey="competitors"
                    stroke={capabilityDataset === "services" ? "#D97706" : "#6D28D9"}
                    fill={capabilityDataset === "services" ? "#F59E0B" : "#8B5CF6"}
                    fillOpacity={0.32}
                    strokeWidth={2}
                  />
                </RadarChart>
              ) : capabilityChartType === "area" ? (
                <AreaChart
                  data={activeCapabilityData}
                  margin={{ top: 10, right: 16, left: -10, bottom: 20 }}
                >
                  <defs>
                    <linearGradient id="gradAreaCap" x1="0" y1="0" x2="0" y2="1">
                      <stop
                        offset="5%"
                        stopColor={capabilityDataset === "services" ? "#D97706" : "#6D28D9"}
                        stopOpacity={0.38}
                      />
                      <stop
                        offset="95%"
                        stopColor={capabilityDataset === "services" ? "#D97706" : "#6D28D9"}
                        stopOpacity={0.02}
                      />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(24,24,27,0.08)" />
                  <XAxis
                    dataKey="shortName"
                    tick={{ fontSize: 10, fill: "#52525B" }}
                    interval={0}
                    angle={-12}
                    textAnchor="end"
                  />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#52525B" }} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: "14px",
                      backgroundColor: "rgba(255,255,255,0.95)",
                      border: "1px solid rgba(24,24,27,0.08)",
                      fontSize: "12px",
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="competitors"
                    name="Competitors"
                    stroke={capabilityDataset === "services" ? "#D97706" : "#6D28D9"}
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#gradAreaCap)"
                  />
                </AreaChart>
              ) : (
                <BarChart
                  data={activeCapabilityData}
                  layout="vertical"
                  margin={{ top: 4, right: 16, left: 10, bottom: 4 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="rgba(24,24,27,0.08)"
                    horizontal={false}
                  />
                  <XAxis
                    type="number"
                    allowDecimals={false}
                    tick={{ fontSize: 12, fill: "#52525B" }}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={165}
                    tick={{ fontSize: 11, fill: "#27272A" }}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: "14px",
                      backgroundColor: "rgba(255,255,255,0.95)",
                      border: "1px solid rgba(24,24,27,0.08)",
                      fontSize: "12px",
                    }}
                  />
                  <Bar
                    dataKey="competitors"
                    name="Competitors"
                    fill={capabilityDataset === "services" ? "#D97706" : "#6D28D9"}
                    radius={[0, 8, 8, 0]}
                  />
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Radial Momentum Ring + Feeds */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Radial Bar Graph Card */}
        <div className="ios-card p-5">
          <div className="mb-2 flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold tracking-tight text-[#111827]">
                Research Depth Rings
              </h3>
              <p className="text-xs text-[#52525B]">Radial saturation by industry sector</p>
            </div>
            <Link
              to="/categories"
              className="rounded-full bg-zinc-100 px-2.5 py-1 text-[11px] font-semibold text-zinc-700 hover:bg-zinc-200"
            >
              Taxonomy →
            </Link>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <RadialBarChart
                cx="50%"
                cy="48%"
                innerRadius="22%"
                outerRadius="92%"
                barSize={12}
                data={radialCoverageData}
              >
                <RadialBar
                  background={{ fill: "rgba(24,24,27,0.05)" }}
                  dataKey="competitors"
                  cornerRadius={8}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: "14px",
                    backgroundColor: "rgba(255,255,255,0.95)",
                    border: "1px solid rgba(24,24,27,0.08)",
                    fontSize: "12px",
                  }}
                />
                <Legend
                  iconType="circle"
                  verticalAlign="bottom"
                  wrapperStyle={{ fontSize: "10.5px" }}
                />
              </RadialBarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Curated Research Feed */}
        <div className="ios-card overflow-hidden">
          <div className="flex items-center justify-between border-b border-black/[0.06] px-5 py-4">
            <h3 className="text-base font-semibold tracking-tight text-[#111827]">
              Curated Research Feed
            </h3>
            <Link
              to="/research"
              className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-800"
            >
              <span>Workspace</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="divide-y divide-black/[0.05]">
            {recentResearch.length === 0 ? (
              <div className="px-5 py-10 text-center text-sm text-[#52525B]">
                No research findings logged yet.
              </div>
            ) : (
              recentResearch.map((note) => (
                <div
                  key={note.id}
                  className={`px-5 transition hover:bg-white/60 ${compactFeeds ? "py-2.5" : "py-3.5"}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-[#18181B]">{note.title}</span>
                      {showSampleBadges && note.isSample && <SampleBadge />}
                    </div>
                    <span className="tabular-nums shrink-0 text-[11px] text-[#71717A]">
                      {formatShortDate(note.researchDate)}
                    </span>
                  </div>
                  {!compactFeeds && (
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#52525B]">
                      {note.observations}
                    </p>
                  )}
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-[#52525B]">
                    {note.competitor && (
                      <Link
                        to={`/competitors/${note.competitor.id}`}
                        className="rounded-full bg-teal-50 px-2 py-0.5 font-semibold text-teal-800 ring-1 ring-teal-200/70"
                      >
                        {note.competitor.name}
                      </Link>
                    )}
                    {note.sourceUrl && (
                      <a
                        href={note.sourceUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-mono text-[#52525B] hover:text-teal-700"
                      >
                        <span>Source</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Strategic Opportunity Pipeline */}
        <div className="ios-card overflow-hidden">
          <div className="flex items-center justify-between border-b border-black/[0.06] px-5 py-4">
            <h3 className="text-base font-semibold tracking-tight text-[#111827]">
              Opportunity Pipeline
            </h3>
            <Link
              to="/opportunities"
              className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 hover:text-amber-800"
            >
              <span>Register</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="divide-y divide-black/[0.05]">
            {topOpportunities.length === 0 ? (
              <div className="px-5 py-10 text-center text-sm text-[#52525B]">
                No market opportunities logged yet.
              </div>
            ) : (
              topOpportunities.map((opp) => (
                <div
                  key={opp.id}
                  className={`px-5 transition hover:bg-white/60 ${compactFeeds ? "py-2.5" : "py-3.5"}`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-semibold text-[#18181B]">{opp.title}</span>
                      {showSampleBadges && opp.isSample && <SampleBadge />}
                    </div>
                  </div>
                  <div className="mt-1.5 flex items-center gap-1.5">
                    <PriorityBadge priority={opp.priority} />
                    <StatusBadge status={opp.status} />
                  </div>
                  {!compactFeeds && (
                    <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#52525B]">
                      <span className="font-semibold text-[#27272A]">Offering:</span>{" "}
                      {opp.potentialService}
                    </p>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
