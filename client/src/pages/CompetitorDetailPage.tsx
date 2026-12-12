import { ArrowLeft, ExternalLink, GitCompare, Globe, Pencil } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../api";
import { CompetitorFormModal } from "../components/CompetitorFormModal";
import {
  PriorityBadge,
  SampleBadge,
  Spinner,
  StatusBadge,
  formatShortDate,
} from "../components/UI";
import type { Competitor } from "../types";

export function CompetitorDetailPage({
  refreshToken,
  onDataChanged,
}: {
  refreshToken: number;
  onDataChanged: () => void;
}) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [competitor, setCompetitor] = useState<Competitor | null>(null);
  const [loading, setLoading] = useState(true);
  const [editOpen, setEditOpen] = useState(false);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    api
      .getCompetitor(Number(id))
      .then(setCompetitor)
      .catch(() => setCompetitor(null))
      .finally(() => setLoading(false));
  }, [id, refreshToken]);

  if (loading) return <Spinner label="Loading competitor dossier..." />;

  if (!competitor) {
    return (
      <div className="ios-card p-8 text-center">
        <p className="text-sm font-semibold text-[#1C1C1E]">Competitor record not found.</p>
        <Link
          to="/competitors"
          className="mt-2 inline-block text-sm font-semibold text-[#007AFF] hover:underline"
        >
          Back to Competitors
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/competitors"
          className="inline-flex items-center gap-1.5 rounded-full bg-white/85 px-3 py-1 text-xs font-semibold text-[#18181B] shadow-xs ring-1 ring-black/[0.08] hover:bg-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Competitors</span>
        </Link>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-[28px] font-bold tracking-tight text-[#1C1C1E]">
                {competitor.name}
              </h1>
              {competitor.isSample && <SampleBadge />}
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-2.5 text-xs text-[#636366]">
              <span className="font-medium text-[#3A3A3C]">{competitor.industry.name}</span>
              <span>·</span>
              <span>{competitor.location}</span>
              <span>·</span>
              <a
                href={competitor.website}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-mono text-[#007AFF] hover:underline"
              >
                <span>{competitor.website}</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => navigate(`/compare?ids=${competitor.id}`)}
              className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#1C1C1E] shadow-xs ring-1 ring-black/[0.06] hover:bg-black/[0.03]"
            >
              <GitCompare className="h-4 w-4 text-[#007AFF]" />
              <span>Compare</span>
            </button>
            <button
              type="button"
              onClick={() => setEditOpen(true)}
              className="ios-btn-gradient inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold"
            >
              <Pencil className="h-4 w-4" />
              <span>Edit Profile</span>
            </button>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <div className="ios-card p-6">
            <h2 className="text-base font-semibold text-[#1C1C1E]">Company Overview</h2>
            <p className="mt-2.5 text-sm leading-relaxed text-[#3A3A3C]">{competitor.description}</p>

            {(competitor.extractedTitle || competitor.extractedMetaDescription) && (
              <div className="mt-5 rounded-2xl bg-[#F2F2F7] p-4">
                <div className="flex items-center justify-between text-xs font-semibold text-[#636366]">
                  <span className="inline-flex items-center gap-1.5">
                    <Globe className="h-3.5 w-3.5 text-[#007AFF]" />
                    Public Website Metadata Snapshot
                  </span>
                  {competitor.extractedAt && (
                    <span className="tabular-nums text-[11px] text-[#8E8E93]">
                      Fetched {formatShortDate(competitor.extractedAt)}
                    </span>
                  )}
                </div>
                {competitor.extractedTitle && (
                  <p className="mt-2 text-xs text-[#1C1C1E]">
                    <span className="font-semibold">Page Title:</span> {competitor.extractedTitle}
                  </p>
                )}
                {competitor.extractedMetaDescription && (
                  <p className="mt-1 text-xs leading-relaxed text-[#48484A]">
                    <span className="font-semibold text-[#1C1C1E]">Meta Description:</span>{" "}
                    {competitor.extractedMetaDescription}
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="ios-card overflow-hidden">
            <div className="flex items-center justify-between border-b border-black/[0.06] px-6 py-4">
              <h2 className="text-base font-semibold text-[#1C1C1E]">
                Linked Research Notes ({competitor.researchNotes?.length ?? 0})
              </h2>
              <Link
                to={`/research?competitorId=${competitor.id}`}
                className="text-xs font-semibold text-[#007AFF] hover:underline"
              >
                Manage in workspace →
              </Link>
            </div>
            <div className="divide-y divide-black/[0.05]">
              {!competitor.researchNotes || competitor.researchNotes.length === 0 ? (
                <div className="px-6 py-10 text-center text-sm text-[#636366]">
                  No research notes linked to this competitor yet.
                </div>
              ) : (
                competitor.researchNotes.map((note) => (
                  <div key={note.id} className="px-6 py-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-[#1C1C1E]">{note.title}</span>
                        {note.isSample && <SampleBadge />}
                      </div>
                      <span className="tabular-nums text-xs text-[#8E8E93]">
                        {formatShortDate(note.researchDate)}
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#48484A]">
                      {note.observations}
                    </p>
                    {note.sourceUrl && (
                      <a
                        href={note.sourceUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-2 inline-flex items-center gap-1 font-mono text-xs text-[#007AFF] hover:underline"
                      >
                        <span>{note.sourceUrl}</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="ios-card p-6">
            <h2 className="text-base font-semibold text-[#1C1C1E]">Services Recorded</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {competitor.services.length === 0 ? (
                <span className="text-xs text-[#8E8E93]">None recorded</span>
              ) : (
                competitor.services.map((svc) => (
                  <span
                    key={svc.id}
                    className="rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800 ring-1 ring-teal-200/70"
                  >
                    {svc.name}
                  </span>
                ))
              )}
            </div>

            <h2 className="mt-6 text-base font-semibold text-[#1C1C1E]">Technology Areas</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {competitor.technologies.length === 0 ? (
                <span className="text-xs text-[#8E8E93]">None recorded</span>
              ) : (
                competitor.technologies.map((tech) => (
                  <span
                    key={tech.id}
                    className="rounded-full bg-[#34C759]/12 px-3 py-1 text-xs font-semibold text-[#1E8E3E]"
                  >
                    {tech.name}
                  </span>
                ))
              )}
            </div>
          </div>

          <div className="ios-card p-6">
            <h2 className="text-base font-semibold text-[#1C1C1E]">
              Market Opportunities ({competitor.opportunities?.length ?? 0})
            </h2>
            <div className="mt-3 space-y-3">
              {!competitor.opportunities || competitor.opportunities.length === 0 ? (
                <p className="text-xs text-[#8E8E93]">No linked opportunities yet.</p>
              ) : (
                competitor.opportunities.map((opp) => (
                  <div key={opp.id} className="rounded-2xl bg-[#F2F2F7] p-3.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <PriorityBadge priority={opp.priority} />
                      <StatusBadge status={opp.status} />
                    </div>
                    <p className="mt-2 text-xs font-semibold text-[#1C1C1E]">{opp.title}</p>
                    <p className="mt-1 text-xs text-[#48484A]">{opp.potentialService}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      <CompetitorFormModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        initial={competitor}
        onSaved={() => onDataChanged()}
      />
    </div>
  );
}
