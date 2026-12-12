import { Loader2, X } from "lucide-react";
import { useEffect, type ReactNode } from "react";
import type { OpportunityPriority, OpportunityStatus } from "../types";

export function SampleBadge() {
  return (
    <span
      title="Pre-loaded demonstration record"
      className="inline-flex items-center rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 ring-1 ring-amber-200/80"
    >
      Sample
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: OpportunityPriority }) {
  const styles: Record<OpportunityPriority, string> = {
    HIGH: "bg-rose-50 text-rose-700 ring-1 ring-rose-200/80",
    MEDIUM: "bg-amber-50 text-amber-800 ring-1 ring-amber-200/80",
    LOW: "bg-zinc-100 text-zinc-700 ring-1 ring-zinc-200",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${styles[priority]}`}
    >
      {priority.charAt(0) + priority.slice(1).toLowerCase()}
    </span>
  );
}

export function StatusBadge({ status }: { status: OpportunityStatus }) {
  const labels: Record<OpportunityStatus, string> = {
    IDENTIFIED: "Identified",
    UNDER_REVIEW: "Under Review",
    RECOMMENDED: "Recommended",
    ARCHIVED: "Archived",
  };
  const styles: Record<OpportunityStatus, string> = {
    IDENTIFIED: "bg-slate-100 text-slate-700 ring-1 ring-slate-200",
    UNDER_REVIEW: "bg-violet-50 text-violet-700 ring-1 ring-violet-200/80",
    RECOMMENDED: "bg-teal-50 text-teal-800 ring-1 ring-teal-200/80",
    ARCHIVED: "bg-zinc-100 text-zinc-500 ring-1 ring-zinc-200",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${styles[status]}`}
    >
      {labels[status]}
    </span>
  );
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string; badge?: number }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div className="inline-flex rounded-xl bg-white/70 p-1 ring-1 ring-black/[0.06] backdrop-blur-md">
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={`inline-flex items-center gap-1.5 rounded-[10px] px-3 py-1.5 text-xs font-semibold transition-all duration-150 ${
              active
                ? "bg-gradient-to-r from-[#18181B] to-[#334155] text-white shadow-xs"
                : "text-[#52525B] hover:text-[#18181B]"
            }`}
          >
            <span>{opt.label}</span>
            {opt.badge !== undefined && (
              <span
                className={`tabular-nums rounded-full px-1.5 py-0.5 text-[10px] ${
                  active ? "bg-white/20 text-white" : "bg-black/6 text-[#52525B]"
                }`}
              >
                {opt.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function IOSToggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
}) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-2.5 select-none">
      <span className="text-xs font-medium text-[#3F3F46]">{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-all duration-200 ${
          checked
            ? "bg-gradient-to-r from-[#0F766E] to-[#059669]"
            : "bg-black/15"
        }`}
      >
        <span
          className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform duration-200 ${
            checked ? "translate-x-5" : "translate-x-0"
          }`}
        />
      </button>
    </label>
  );
}

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-[28px] font-bold tracking-tight text-[#111827]">{title}</h1>
        <p className="mt-1 text-sm text-[#52525B]">{subtitle}</p>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  );
}

export function Spinner({ label = "Loading..." }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2.5 py-14 text-sm font-medium text-[#52525B]">
      <Loader2 className="h-4 w-4 animate-spin text-[#0F766E]" />
      <span>{label}</span>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="ios-card px-6 py-12 text-center">
      <p className="text-base font-semibold text-[#18181B]">{title}</p>
      <p className="mx-auto mt-1.5 max-w-md text-sm text-[#52525B]">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidth = "max-w-2xl",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  maxWidth?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/30 p-4 backdrop-blur-md">
      <div
        className={`relative flex max-h-[90vh] w-full ${maxWidth} flex-col overflow-hidden rounded-[26px] border border-white/85 bg-white/95 shadow-[0_24px_60px_-12px_rgba(15,23,42,0.26)] backdrop-blur-2xl`}
      >
        <div className="flex items-start justify-between border-b border-black/[0.06] px-6 py-4">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-[#18181B]">{title}</h2>
            {subtitle && <p className="mt-0.5 text-xs text-[#52525B]">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-black/[0.06] text-[#52525B] transition hover:bg-black/[0.12] hover:text-[#18181B]"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="overflow-y-auto px-6 py-5">{children}</div>
      </div>
    </div>
  );
}

export function formatShortDate(dateValue: string | null | undefined): string {
  if (!dateValue) return "—";
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}
