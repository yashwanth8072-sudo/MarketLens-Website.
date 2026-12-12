import { Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { api } from "../api";
import { IOSToggle, Modal, PageHeader, SegmentedControl, Spinner } from "../components/UI";
import type { CategoryBase } from "../types";

type CategoryTab = "industries" | "services" | "trends";

export function CategoriesPage({
  refreshToken,
  onDataChanged,
}: {
  refreshToken: number;
  onDataChanged: () => void;
}) {
  const [activeTab, setActiveTab] = useState<CategoryTab>("industries");
  const [viewMode, setViewMode] = useState<"table" | "chart">("table");
  const [hideUnused, setHideUnused] = useState(false);

  const [industries, setIndustries] = useState<CategoryBase[]>([]);
  const [services, setServices] = useState<CategoryBase[]>([]);
  const [trends, setTrends] = useState<CategoryBase[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CategoryBase | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    api
      .getCategories()
      .then((res) => {
        setIndustries(res.industries);
        setServices(res.services);
        setTrends(res.trends);
        setError(null);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load categories."))
      .finally(() => setLoading(false));
  }, [refreshToken]);

  const rawList =
    activeTab === "industries" ? industries : activeTab === "services" ? services : trends;

  const currentList = hideUnused
    ? rawList.filter((item) => (item._count?.competitors ?? 0) + (item._count?.researchNotes ?? 0) > 0)
    : rawList;

  const chartData = currentList.map((item) => ({
    name: item.name,
    competitors: item._count?.competitors ?? 0,
    researchNotes: item._count?.researchNotes ?? 0,
  }));

  const tabMeta: Record<CategoryTab, { label: string; singular: string }> = {
    industries: { label: "Industries", singular: "Industry" },
    services: { label: "Service Categories", singular: "Service Category" },
    trends: { label: "Technology Trends", singular: "Technology Trend" },
  };

  const openModal = (item: CategoryBase | null) => {
    setEditing(item);
    setName(item?.name || "");
    setDescription(item?.description || "");
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSaving(true);
    try {
      if (editing) {
        await api.updateCategory(activeTab, editing.id, { name, description });
      } else {
        await api.createCategory(activeTab, { name, description });
      }
      setModalOpen(false);
      onDataChanged();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to save category.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item: CategoryBase) => {
    if (!window.confirm(`Delete "${item.name}"?`)) return;
    try {
      await api.deleteCategory(activeTab, item.id);
      onDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to delete category.");
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Categories & Trends"
        subtitle="Organize competitor intelligence across standardized industries, service offerings, and technology trends."
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            <SegmentedControl
              value={viewMode}
              onChange={setViewMode}
              options={[
                { value: "table", label: "Table" },
                { value: "chart", label: "Usage Chart" },
              ]}
            />
            <button
              type="button"
              onClick={() => openModal(null)}
              className="ios-btn-gradient inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold"
            >
              <Plus className="h-4 w-4" />
              <span>Add {tabMeta[activeTab].singular}</span>
            </button>
          </div>
        }
      />

      {error && (
        <div className="ios-card bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          {error}
        </div>
      )}

      {/* Segmented Tabs + Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedControl
          value={activeTab}
          onChange={(tab) => {
            setActiveTab(tab);
            setError(null);
          }}
          options={[
            { value: "industries", label: "Industries", badge: industries.length },
            { value: "services", label: "Services", badge: services.length },
            { value: "trends", label: "Tech Trends", badge: trends.length },
          ]}
        />

        <IOSToggle
          checked={hideUnused}
          onChange={setHideUnused}
          label="Hide Unused Categories"
        />
      </div>

      {loading ? (
        <Spinner label="Loading taxonomy..." />
      ) : viewMode === "chart" ? (
        <div className="ios-card p-6">
          <h3 className="text-base font-semibold text-[#111827]">
            {tabMeta[activeTab].label} — Linked Records
          </h3>
          <p className="mb-4 text-xs text-[#52525B]">
            Comparing competitor assignments vs. research citations per category
          </p>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                layout="vertical"
                margin={{ top: 4, right: 20, left: 10, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(24,24,27,0.08)" horizontal={false} />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12, fill: "#52525B" }} />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={175}
                  tick={{ fontSize: 11, fill: "#27272A" }}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: "14px",
                    backgroundColor: "rgba(255,255,255,0.95)",
                    fontSize: "12px",
                  }}
                />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                <Bar dataKey="competitors" name="Competitors" fill="#0F766E" radius={[0, 8, 8, 0]} />
                <Bar
                  dataKey="researchNotes"
                  name="Research Notes"
                  fill="#6D28D9"
                  radius={[0, 8, 8, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      ) : (
        <div className="ios-card overflow-hidden">
          <table className="min-w-full divide-y divide-black/[0.06] text-left text-sm">
            <thead className="bg-zinc-100/70 text-[11px] font-semibold text-[#71717A] uppercase">
              <tr>
                <th className="px-5 py-3.5">Name</th>
                <th className="px-5 py-3.5">Description</th>
                <th className="px-5 py-3.5">Competitors</th>
                <th className="px-5 py-3.5">Research Notes</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.05]">
              {currentList.map((item) => (
                <tr key={item.id} className="transition hover:bg-white/60">
                  <td className="px-5 py-3.5 font-semibold text-[#1C1C1E]">{item.name}</td>
                  <td className="px-5 py-3.5 text-xs text-[#52525B]">
                    {item.description || <span className="text-[#8E8E93]">—</span>}
                  </td>
                  <td className="tabular-nums px-5 py-3.5 text-xs font-semibold text-[#3A3A3C]">
                    {item._count?.competitors ?? 0}
                  </td>
                  <td className="tabular-nums px-5 py-3.5 text-xs font-semibold text-[#3A3A3C]">
                    {item._count?.researchNotes ?? 0}
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openModal(item)}
                        className="flex h-8 w-8 items-center justify-center rounded-full text-[#636366] hover:bg-black/[0.05] hover:text-[#1C1C1E]"
                        title="Edit"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(item)}
                        className="flex h-8 w-8 items-center justify-center rounded-full text-[#636366] hover:bg-rose-50 hover:text-rose-700"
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
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={
          editing
            ? `Edit ${tabMeta[activeTab].singular}`
            : `Add ${tabMeta[activeTab].singular}`
        }
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="rounded-2xl bg-rose-50 px-4 py-2.5 text-sm font-medium text-rose-700">
              {formError}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-[#3A3A3C]">
              Name <span className="text-rose-600">*</span>
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="ios-input mt-1.5 w-full px-3.5 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#3A3A3C]">Description</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="ios-input mt-1.5 w-full px-3.5 py-2 text-sm"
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
              <span>{editing ? "Save Changes" : "Create"}</span>
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
