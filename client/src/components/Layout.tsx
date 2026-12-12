import { Menu, Search, X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  AbstractCategoriesIcon,
  AbstractCompareIcon,
  AbstractCompetitorsIcon,
  AbstractOpportunitiesIcon,
  AbstractOverviewIcon,
  AbstractReportsIcon,
  AbstractResearchIcon,
} from "./AbstractIcons";
import { PointerField } from "./PointerField";

const navItems = [
  { to: "/", label: "Overview", icon: AbstractOverviewIcon, accent: "text-teal-700" },
  { to: "/competitors", label: "Competitors", icon: AbstractCompetitorsIcon, accent: "text-slate-700" },
  { to: "/compare", label: "Compare", icon: AbstractCompareIcon, accent: "text-violet-700" },
  { to: "/research", label: "Research", icon: AbstractResearchIcon, accent: "text-amber-700" },
  {
    to: "/opportunities",
    label: "Opportunities",
    icon: AbstractOpportunitiesIcon,
    accent: "text-emerald-700",
  },
  { to: "/categories", label: "Categories", icon: AbstractCategoriesIcon, accent: "text-rose-700" },
  { to: "/reports", label: "Reports", icon: AbstractReportsIcon, accent: "text-sky-700" },
];

function RisingGraphLogo() {
  return (
    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px] bg-[#111111] text-white shadow-[0_3px_10px_rgba(0,0,0,0.22)] ring-1 ring-white/40">
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className="h-5 w-5"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M3 18h18" strokeOpacity="0.35" strokeWidth="1.7" />
        <polyline points="4 15 9 11 13 13 20 6" />
        <polyline points="15 6 20 6 20 11" />
        <circle cx="9" cy="11" r="1.1" fill="#FFFFFF" stroke="none" />
        <circle cx="13" cy="13" r="1.1" fill="#FFFFFF" stroke="none" />
      </svg>
    </div>
  );
}

function NavPillBar({ compact = false }: { compact?: boolean }) {
  return (
    <nav
      aria-label="Primary navigation"
      className={`flex items-center justify-center gap-1 rounded-full bg-white/80 shadow-[0_8px_24px_-6px_rgba(15,23,42,0.12)] ring-1 ring-white/90 backdrop-blur-xl ${
        compact ? "flex-nowrap whitespace-nowrap px-1.5 py-1" : "flex-wrap px-2 py-1.5"
      }`}
    >
      {navItems.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === "/"}
            className={({ isActive }) =>
              `inline-flex items-center gap-1.5 whitespace-nowrap rounded-full font-semibold transition-all duration-150 ${
                compact ? "px-2.5 py-1 text-[11.5px]" : "px-3.5 py-2 text-[13px]"
              } ${
                isActive
                  ? "bg-gradient-to-r from-[#18181B] to-[#334155] text-white shadow-[0_3px_10px_rgba(15,23,42,0.24)]"
                  : "text-[#27272A] hover:bg-white hover:text-[#09090B]"
              }`
            }
          >
            {({ isActive }) => (
              <>
                <Icon
                  className={`h-3.5 w-3.5 shrink-0 ${isActive ? "text-white" : item.accent}`}
                />
                <span>{item.label}</span>
              </>
            )}
          </NavLink>
        );
      })}
    </nav>
  );
}

export function Layout({
  children,
}: {
  children: ReactNode;
  onQuickAddCompetitor?: () => void;
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [globalQuery, setGlobalQuery] = useState("");
  const [scrolledPastNav, setScrolledPastNav] = useState(false);
  const navSentinelRef = useRef<HTMLDivElement | null>(null);
  const quoteZoneRef = useRef<HTMLElement | null>(null);
  const location = useLocation();
  const navigate = useNavigate();

  const isHomePage = location.pathname === "/";

  useEffect(() => {
    if (!isHomePage) {
      setScrolledPastNav(true);
      return;
    }

    const updateDockState = () => {
      const el = navSentinelRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      setScrolledPastNav(rect.top <= 68);
    };

    updateDockState();
    window.addEventListener("scroll", updateDockState, { passive: true });
    window.addEventListener("resize", updateDockState);
    return () => {
      window.removeEventListener("scroll", updateDockState);
      window.removeEventListener("resize", updateDockState);
    };
  }, [isHomePage]);

  const handleGlobalSearch = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = globalQuery.trim();
    if (!trimmed) return;
    setMobileMenuOpen(false);
    navigate(`/competitors?search=${encodeURIComponent(trimmed)}`);
  };

  return (
    <div className="relative flex min-h-screen flex-col text-[#18181B]">
      {/* Blurred Blue Abstract Background + White-Shaded Neutral Veil */}
      <div className="blue-abstract-backdrop" aria-hidden="true" />
      <div className="blue-abstract-veil" aria-hidden="true" />

      {/* Top Sticky Header: Matching translucent glass with subtle bottom edge */}
      <header className="ios-header-glass sticky top-0 z-40">
        <div className="relative flex h-16 w-full items-center justify-between gap-4 px-4 sm:px-6">
          {/* Extreme Top Left: Black & White Rising Graph Logo + MarketLens Name */}
          <Link to="/" className="flex shrink-0 items-center gap-2.5">
            <RisingGraphLogo />
            <div>
              <div className="text-[16px] font-bold tracking-tight text-[#111111]">MarketLens</div>
              <div className="text-[10px] font-semibold tracking-wider text-[#52525B] uppercase">
                BASIXERA TECH
              </div>
            </div>
          </Link>

          {/* Top Middle: Scroll-Docked Navigation */}
          <div
            className={`hidden transition-all duration-200 lg:absolute lg:left-1/2 lg:flex lg:w-max lg:-translate-x-1/2 ${
              scrolledPastNav
                ? "pointer-events-auto scale-100 opacity-100"
                : "pointer-events-none scale-95 opacity-0"
            }`}
          >
            <NavPillBar compact />
          </div>

          {/* Extreme Top Right: Search Bar only (+ mobile menu toggle below lg) */}
          <div className="ml-auto flex shrink-0 items-center gap-2">
            <form onSubmit={handleGlobalSearch} className="relative hidden w-48 sm:block xl:w-56">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-3.5 w-3.5 -translate-y-1/2 text-[#52525B]" />
              <input
                type="search"
                value={globalQuery}
                onChange={(e) => setGlobalQuery(e.target.value)}
                placeholder="Search intelligence..."
                className="w-full rounded-full border border-white/85 bg-white/80 py-1.5 pr-3.5 pl-9 text-xs text-[#18181B] shadow-2xs placeholder:text-[#71717A] transition focus:bg-white focus:ring-2 focus:ring-[#0F766E]/25 focus:outline-none"
              />
            </form>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white/80 text-[#18181B] shadow-xs ring-1 ring-black/[0.06] lg:hidden"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile / Tablet Dropdown Menu */}
        {mobileMenuOpen && (
          <div className="border-t border-black/[0.06] bg-white/95 px-4 py-4 backdrop-blur-xl lg:hidden">
            <form onSubmit={handleGlobalSearch} className="relative mb-3 sm:hidden">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#71717A]" />
              <input
                type="search"
                value={globalQuery}
                onChange={(e) => setGlobalQuery(e.target.value)}
                placeholder="Search intelligence..."
                className="w-full rounded-full border border-black/[0.08] bg-[#F4F4F5] py-2 pr-4 pl-10 text-sm text-[#18181B] focus:bg-white focus:outline-none"
              />
            </form>
            <nav className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === "/"}
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                        isActive
                          ? "bg-gradient-to-r from-[#18181B] to-[#334155] text-white"
                          : "bg-black/[0.04] text-[#27272A]"
                      }`
                    }
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
          </div>
        )}
      </header>

      {/* Borderless Executive Hero Quote + Wider Pointer-Circle Effect + Below-Quote Icons */}
      {isHomePage && (
        <section ref={quoteZoneRef} className="relative w-full">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-8 right-0 -bottom-24 left-0 overflow-hidden"
            style={{
              maskImage:
                "linear-gradient(to bottom, transparent 0%, black 10%, black 75%, transparent 100%)",
              WebkitMaskImage:
                "linear-gradient(to bottom, transparent 0%, black 10%, black 75%, transparent 100%)",
            }}
          >
            <PointerField zoneRef={quoteZoneRef} />
          </div>

          <div className="relative z-10 mx-auto max-w-[1360px] px-4 pt-14 pb-4 text-center sm:px-6 sm:pt-20 sm:pb-6 lg:px-8">
            <h1 className="mx-auto max-w-4xl text-4xl font-extrabold tracking-tight text-[#111827] sm:text-5xl lg:text-[56px] lg:leading-[1.08]">
              “Clarity across every competitor.{" "}
              <span className="bg-gradient-to-r from-[#0F766E] via-[#6D28D9] to-[#B45309] bg-clip-text text-transparent">
                Precision in every strategic move.
              </span>
              ”
            </h1>

            {/* Sentinel + Below-Quote Navigation Pills */}
            <div ref={navSentinelRef} className="mt-10 flex justify-center">
              <div
                className={`hidden transition-all duration-200 lg:block ${
                  scrolledPastNav
                    ? "pointer-events-none scale-95 opacity-0"
                    : "pointer-events-auto scale-100 opacity-100"
                }`}
              >
                <NavPillBar />
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Main Website Content */}
      <main className="mx-auto w-full max-w-[1360px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
        {children}
      </main>

      {/* Website Footer */}
      <footer className="mt-8 border-t border-white/70 bg-white/55 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1360px] flex-col items-start justify-between gap-3 px-4 py-5 text-xs text-[#52525B] sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <span className="font-bold text-[#18181B]">MarketLens</span>
            <span>·</span>
            <span>BASIXERA TECH Competitive & Market Intelligence Platform</span>
          </div>

          <div className="inline-flex items-center gap-2 rounded-full bg-amber-50/90 px-3 py-1 text-[11px] font-semibold text-amber-800 ring-1 ring-amber-300/40">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-600" />
            <span>Demonstration Dataset · Live Database Calculations</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
