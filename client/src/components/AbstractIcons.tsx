interface IconProps {
  className?: string;
}

/** 2D Abstract Geometric Icons for MarketLens Navigation & KPIs */

export function AbstractOverviewIcon({ className = "h-4 w-4" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="3" y="11" width="5" height="9" rx="2" fill="currentColor" fillOpacity="0.28" />
      <rect x="9.5" y="6" width="5" height="14" rx="2" fill="currentColor" fillOpacity="0.6" />
      <rect x="16" y="3" width="5" height="17" rx="2" fill="currentColor" />
    </svg>
  );
}

export function AbstractCompetitorsIcon({ className = "h-4 w-4" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="9.5" cy="12" r="6" fill="currentColor" fillOpacity="0.3" />
      <rect x="10.5" y="5" width="9.5" height="14" rx="3" fill="currentColor" fillOpacity="0.88" />
      <circle cx="15.25" cy="10" r="1.5" fill="white" fillOpacity="0.85" />
    </svg>
  );
}

export function AbstractCompareIcon({ className = "h-4 w-4" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="8.5" cy="12" r="5.5" fill="currentColor" fillOpacity="0.35" />
      <circle cx="15.5" cy="12" r="5.5" fill="currentColor" fillOpacity="0.75" />
      <path d="M12 7.6a5.5 5.5 0 0 1 0 8.8 5.5 5.5 0 0 1 0-8.8Z" fill="currentColor" />
    </svg>
  );
}

export function AbstractResearchIcon({ className = "h-4 w-4" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M5 4.5A2.5 2.5 0 0 1 7.5 2h9A2.5 2.5 0 0 1 19 4.5v15a2.5 2.5 0 0 1-2.5 2.5h-9A2.5 2.5 0 0 1 5 19.5v-15Z"
        fill="currentColor"
        fillOpacity="0.24"
      />
      <circle cx="13.5" cy="10.5" r="4" fill="currentColor" fillOpacity="0.85" />
      <path
        d="M16.2 13.2 19 16"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <rect x="7.5" y="17" width="6" height="2" rx="1" fill="currentColor" fillOpacity="0.7" />
    </svg>
  );
}

export function AbstractOpportunitiesIcon({ className = "h-4 w-4" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="8.5" fill="currentColor" fillOpacity="0.22" />
      <path d="M12 3.5 14.8 9.2 20.5 12 14.8 14.8 12 20.5 9.2 14.8 3.5 12 9.2 9.2 12 3.5Z" fill="currentColor" />
      <circle cx="12" cy="12" r="2" fill="white" fillOpacity="0.85" />
    </svg>
  );
}

export function AbstractCategoriesIcon({ className = "h-4 w-4" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M12 3 20.5 7.5 12 12 3.5 7.5 12 3Z" fill="currentColor" />
      <path
        d="M3.5 12 12 16.5 20.5 12"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeOpacity="0.65"
      />
      <path
        d="M3.5 16.5 12 21 20.5 16.5"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeOpacity="0.35"
      />
    </svg>
  );
}

export function AbstractReportsIcon({ className = "h-4 w-4" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="4" y="3" width="13" height="17" rx="3" fill="currentColor" fillOpacity="0.25" />
      <rect x="7" y="5" width="13" height="16" rx="3" fill="currentColor" fillOpacity="0.88" />
      <path
        d="M10.5 11h6M10.5 14.5h4"
        stroke="white"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeOpacity="0.9"
      />
    </svg>
  );
}
