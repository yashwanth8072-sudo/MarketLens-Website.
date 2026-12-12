import { AlertTriangle, CheckCircle2, Globe, Loader2 } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { api } from "../api";
import type { Competitor, Industry, ServiceCategory, TechnologyTrend } from "../types";
import { Modal } from "./UI";

interface CompetitorFormModalProps {
  open: boolean;
  onClose: () => void;
  onSaved: (saved: Competitor) => void;
  initial?: Competitor | null;
}

export function CompetitorFormModal({
  open,
  onClose,
  onSaved,
  initial,
}: CompetitorFormModalProps) {
  const [industries, setIndustries] = useState<Industry[]>([]);
  const [services, setServices] = useState<ServiceCategory[]>([]);
  const [trends, setTrends] = useState<TechnologyTrend[]>([]);

  const [name, setName] = useState("");
  const [website, setWebsite] = useState("");
  const [location, setLocation] = useState("");
  const [industryId, setIndustryId] = useState<number>(0);
  const [description, setDescription] = useState("");
  const [selectedServices, setSelectedServices] = useState<number[]>([]);
  const [selectedTrends, setSelectedTrends] = useState<number[]>([]);

  const [extractedTitle, setExtractedTitle] = useState<string | null>(null);
  const [extractedMetaDescription, setExtractedMetaDescription] = useState<string | null>(null);
  const [extractedAt, setExtractedAt] = useState<string | null>(null);

  const [extracting, setExtracting] = useState(false);
  const [extractMessage, setExtractMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    api.getCategories().then((res) => {
      setIndustries(res.industries);
      setServices(res.services);
      setTrends(res.trends);
      if (!initial && res.industries[0]) {
        setIndustryId((prev) => prev || res.industries[0].id);
      }
    });
  }, [open, initial]);

  useEffect(() => {
    if (!open) return;
    setFormError(null);
    setExtractMessage(null);
    if (initial) {
      setName(initial.name);
      setWebsite(initial.website);
      setLocation(initial.location);
      setIndustryId(initial.industryId);
      setDescription(initial.description);
      setSelectedServices(initial.services.map((s) => s.id));
      setSelectedTrends(initial.technologies.map((t) => t.id));
      setExtractedTitle(initial.extractedTitle);
      setExtractedMetaDescription(initial.extractedMetaDescription);
      setExtractedAt(initial.extractedAt);
    } else {
      setName("");
      setWebsite("");
      setLocation("");
      setDescription("");
      setSelectedServices([]);
      setSelectedTrends([]);
      setExtractedTitle(null);
      setExtractedMetaDescription(null);
      setExtractedAt(null);
    }
  }, [open, initial]);

  const toggleId = (list: number[], id: number, setter: (v: number[]) => void) => {
    setter(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  };

  const handleExtractWebsite = async () => {
    if (!website.trim()) {
      setExtractMessage({ type: "error", text: "Enter a public website URL first." });
      return;
    }

    setExtracting(true);
    setExtractMessage(null);
    try {
      const result = await api.extractWebsite(website);
      if (!result.ok) {
        setExtractMessage({
          type: "error",
          text: result.error || "Unable to retrieve public metadata from this URL.",
        });
        return;
      }

      if (result.url) setWebsite(result.url);
      setExtractedTitle(result.pageTitle ?? null);
      setExtractedMetaDescription(result.metaDescription ?? null);
      setExtractedAt(new Date().toISOString());

      if (!name.trim() && result.pageTitle) {
        setName(result.pageTitle.split(/[|\-—]/)[0].trim());
      }
      if (!description.trim() && result.metaDescription) {
        setDescription(result.metaDescription);
      }

      setExtractMessage({
        type: "success",
        text: "Public page title and meta description extracted successfully.",
      });
    } catch (err) {
      setExtractMessage({
        type: "error",
        text: err instanceof Error ? err.message : "Extraction request failed.",
      });
    } finally {
      setExtracting(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSaving(true);
    try {
      const payload = {
        name,
        website,
        location,
        description,
        industryId,
        serviceIds: selectedServices,
        technologyIds: selectedTrends,
        extractedTitle,
        extractedMetaDescription,
        extractedAt,
      };
      const saved = initial
        ? await api.updateCompetitor(initial.id, payload)
        : await api.createCompetitor(payload);
      onSaved(saved);
      onClose();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to save competitor.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial ? `Edit Competitor — ${initial.name}` : "Add Competitor Profile"}
      subtitle="Enter competitor details or safely fetch public website metadata."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {formError && (
          <div className="rounded-2xl bg-[#FF3B30]/10 px-4 py-2.5 text-sm font-medium text-[#D70015]">
            {formError}
          </div>
        )}

        {/* Website URL + Extraction */}
        <div className="rounded-2xl bg-[#F2F2F7] p-4">
          <label className="block text-xs font-semibold text-[#3A3A3C]">
            Public Website URL <span className="text-[#FF3B30]">*</span>
          </label>
          <div className="mt-2 flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <Globe className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8E8E93]" />
              <input
                type="text"
                required
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="https://company-website.com"
                className="w-full rounded-xl border border-black/[0.06] bg-white py-2 pr-3 pl-10 font-mono text-xs text-[#1C1C1E] focus:border-[#007AFF] focus:ring-2 focus:ring-[#007AFF]/20 focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={handleExtractWebsite}
              disabled={extracting}
              className="inline-flex items-center justify-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-semibold text-[#18181B] shadow-xs ring-1 ring-black/[0.08] transition hover:bg-zinc-50 disabled:opacity-60"
            >
              {extracting && <Loader2 className="h-3.5 w-3.5 animate-spin text-[#007AFF]" />}
              <span>{extracting ? "Extracting..." : "Fetch Website Info"}</span>
            </button>
          </div>
          <p className="mt-2 text-[11px] text-[#636366]">
            Reads only publicly accessible page title and meta description. Never bypasses logins or
            paywalls.
          </p>

          {extractMessage && (
            <div
              className={`mt-2.5 flex items-start gap-2 rounded-xl px-3.5 py-2.5 text-xs font-medium ${
                extractMessage.type === "success"
                  ? "bg-[#34C759]/12 text-[#1E8E3E]"
                  : "bg-[#FF9500]/14 text-[#9A5300]"
              }`}
            >
              {extractMessage.type === "success" ? (
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              ) : (
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              )}
              <span>{extractMessage.text}</span>
            </div>
          )}

          {(extractedTitle || extractedMetaDescription) && (
            <div className="mt-2.5 rounded-xl bg-white p-3 text-xs shadow-xs">
              <div className="font-semibold text-[#8E8E93]">Extracted Public Metadata</div>
              {extractedTitle && (
                <div className="mt-1 text-[#1C1C1E]">
                  <span className="font-semibold">Title:</span> {extractedTitle}
                </div>
              )}
              {extractedMetaDescription && (
                <div className="mt-1 text-[#48484A]">
                  <span className="font-semibold text-[#1C1C1E]">Meta Description:</span>{" "}
                  {extractedMetaDescription}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-[#3A3A3C]">
              Company Name <span className="text-[#FF3B30]">*</span>
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Northstar Digital Labs"
              className="ios-input mt-1.5 w-full px-3.5 py-2 text-sm text-[#1C1C1E]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#3A3A3C]">
              Location <span className="text-[#FF3B30]">*</span>
            </label>
            <input
              type="text"
              required
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g. Bengaluru, India"
              className="ios-input mt-1.5 w-full px-3.5 py-2 text-sm text-[#1C1C1E]"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#3A3A3C]">
            Primary Industry <span className="text-[#FF3B30]">*</span>
          </label>
          <select
            required
            value={industryId}
            onChange={(e) => setIndustryId(Number(e.target.value))}
            className="ios-input mt-1.5 w-full px-3.5 py-2 text-sm text-[#1C1C1E]"
          >
            {industries.map((ind) => (
              <option key={ind.id} value={ind.id}>
                {ind.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#3A3A3C]">
            Company & Offering Description <span className="text-[#FF3B30]">*</span>
          </label>
          <textarea
            required
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Summarize positioning, target clients, and key differentiators..."
            className="ios-input mt-1.5 w-full px-3.5 py-2.5 text-sm text-[#1C1C1E]"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#3A3A3C]">Services Provided</label>
          <div className="mt-2 flex flex-wrap gap-2">
            {services.map((svc) => {
              const active = selectedServices.includes(svc.id);
              return (
                <button
                  key={svc.id}
                  type="button"
                  onClick={() => toggleId(selectedServices, svc.id, setSelectedServices)}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? "bg-gradient-to-r from-[#18181B] to-[#334155] text-white shadow-xs"
                      : "bg-[#E5E5EA]/70 text-[#3A3A3C] hover:bg-[#D1D1D6]"
                  }`}
                >
                  {svc.name}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#3A3A3C]">Technology Areas</label>
          <div className="mt-2 flex flex-wrap gap-2">
            {trends.map((trend) => {
              const active = selectedTrends.includes(trend.id);
              return (
                <button
                  key={trend.id}
                  type="button"
                  onClick={() => toggleId(selectedTrends, trend.id, setSelectedTrends)}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? "bg-[#34C759] text-white shadow-xs"
                      : "bg-[#E5E5EA]/70 text-[#3A3A3C] hover:bg-[#D1D1D6]"
                  }`}
                >
                  {trend.name}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-black/[0.06] pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-[#E5E5EA]/80 px-4 py-2 text-sm font-semibold text-[#3A3A3C] transition hover:bg-[#D1D1D6]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="ios-btn-gradient inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-sm font-semibold disabled:opacity-60"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{initial ? "Save Changes" : "Create Competitor"}</span>
          </button>
        </div>
      </form>
    </Modal>
  );
}
