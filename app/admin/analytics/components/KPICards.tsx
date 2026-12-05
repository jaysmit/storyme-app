"use client";

interface KPICardsProps {
  summary: {
    totalCostUsd: number;
    avgCostPerRequest: number;
    avgCostPerBook: number;
    totalRequests: number;
    successfulRequests: number;
    failedRequests: number;
    successRate: number;
    totalUsers: number;
    activeUsersLast7Days: number;
    deletedAccounts?: number;
    totalTokensPurchased?: number;
    totalTokensUsed?: number;
    avgTokensPerUser?: number;
    totalBooks: number;
    completedBooks: number;
    totalCharacters?: number;
    avgCharactersPerUser?: number;
    totalRegenerations: number;
    regenerationRate: number;
    liveUsersNow?: number;
  } | null;
  isLoading: boolean;
}

function formatCurrency(value: number): string {
  if (value >= 100) {
    return `$${value.toFixed(0)}`;
  } else if (value >= 1) {
    return `$${value.toFixed(2)}`;
  } else if (value >= 0.01) {
    return `$${value.toFixed(3)}`;
  } else {
    return `$${value.toFixed(4)}`;
  }
}

function formatNumber(value: number): string {
  if (value >= 1000000) {
    return `${(value / 1000000).toFixed(1)}M`;
  } else if (value >= 1000) {
    return `${(value / 1000).toFixed(1)}K`;
  }
  return value.toFixed(0);
}

interface KPICardProps {
  title: string;
  value: string;
  subtitle?: string;
  tooltip?: string;
  color: "gold" | "teal" | "rust" | "pink";
  icon: React.ReactNode;
}

function KPICard({ title, value, subtitle, tooltip, color, icon }: KPICardProps) {
  const colorClasses = {
    gold: "text-accent-gold border-accent-gold/30 bg-accent-gold/5",
    teal: "text-accent-teal-light border-accent-teal/30 bg-accent-teal/5",
    rust: "text-accent-pink border-accent-pink/30 bg-accent-pink/5",
    pink: "text-accent-pink border-accent-pink/30 bg-accent-pink/5",
  };

  return (
    <div
      className={`rounded-xl border p-5 ${colorClasses[color]} relative group cursor-help`}
      title={tooltip}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-text-muted flex items-center gap-1">
            {title}
            {tooltip && (
              <svg className="w-3.5 h-3.5 opacity-50" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            )}
          </p>
          <p className="text-2xl font-bold mt-1">{value}</p>
          {subtitle && (
            <p className="text-xs text-text-muted mt-1">{subtitle}</p>
          )}
        </div>
        <div className="p-2 rounded-lg bg-brand-purple-muted/50">{icon}</div>
      </div>
      {/* Tooltip popup on hover */}
      {tooltip && (
        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-2 bg-brand-dark border border-brand-purple-muted rounded-lg text-xs text-text-light max-w-[200px] text-center opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-10 shadow-lg pointer-events-none">
          {tooltip}
          <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-brand-dark" />
        </div>
      )}
    </div>
  );
}

function SkeletonCard() {
  return (
    <div className="rounded-xl border border-brand-purple-muted bg-brand-purple/20 p-5 animate-pulse">
      <div className="flex items-start justify-between">
        <div className="space-y-2">
          <div className="h-4 w-20 bg-brand-purple-muted rounded" />
          <div className="h-7 w-16 bg-brand-purple-muted rounded" />
          <div className="h-3 w-24 bg-brand-purple-muted rounded" />
        </div>
        <div className="w-10 h-10 bg-brand-purple-muted rounded-lg" />
      </div>
    </div>
  );
}

export default function KPICards({ summary, isLoading }: KPICardsProps) {
  if (isLoading || !summary) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[...Array(8)].map((_, i) => (
          <SkeletonCard key={i} />
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {/* Cost Metrics */}
      <KPICard
        title="Total Cost"
        value={formatCurrency(summary.totalCostUsd)}
        subtitle={`${formatCurrency(summary.avgCostPerRequest)} avg/request`}
        tooltip="Total OpenAI API costs for all image generations in the selected period"
        color="gold"
        icon={
          <svg
            className="w-5 h-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
        }
      />

      <KPICard
        title="Total Requests"
        value={formatNumber(summary.totalRequests)}
        subtitle={`${summary.successRate.toFixed(1)}% success rate`}
        tooltip="Total API calls to OpenAI for image generation (covers, pages, caricatures)"
        color="teal"
        icon={
          <svg
            className="w-5 h-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M13 10V3L4 14h7v7l9-11h-7z"
            />
          </svg>
        }
      />

      <KPICard
        title="Total Users"
        value={formatNumber(summary.totalUsers)}
        subtitle={`${summary.activeUsersLast7Days} active last 7 days`}
        tooltip="Total registered users with profiles. Subtitle shows users who generated images in the last 7 days."
        color="rust"
        icon={
          <svg
            className="w-5 h-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z"
            />
          </svg>
        }
      />

      <KPICard
        title="Total Books"
        value={formatNumber(summary.totalBooks)}
        subtitle={`${summary.completedBooks} completed`}
        tooltip="All books created by users. Completed = all pages successfully generated."
        color="pink"
        icon={
          <svg
            className="w-5 h-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
            />
          </svg>
        }
      />

      {/* Secondary Metrics */}
      <KPICard
        title="Avg Cost/Book"
        value={formatCurrency(summary.avgCostPerBook)}
        tooltip="Average OpenAI cost per book (total cost ÷ books with generations)"
        color="gold"
        icon={
          <svg
            className="w-5 h-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z"
            />
          </svg>
        }
      />

      <KPICard
        title="Successful"
        value={formatNumber(summary.successfulRequests)}
        subtitle={`${formatNumber(summary.failedRequests)} failed`}
        tooltip="API requests that completed successfully. Failed requests may retry automatically."
        color="teal"
        icon={
          <svg
            className="w-5 h-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
        }
      />

      <KPICard
        title="Regenerations"
        value={formatNumber(summary.totalRegenerations)}
        subtitle={`${summary.regenerationRate.toFixed(1)}% of total`}
        tooltip="Images regenerated by users (unhappy with first result). High % may indicate quality issues."
        color="rust"
        icon={
          <svg
            className="w-5 h-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
            />
          </svg>
        }
      />

      <KPICard
        title="Failed Requests"
        value={formatNumber(summary.failedRequests)}
        subtitle={`${(100 - summary.successRate).toFixed(1)}% failure rate`}
        tooltip="API requests that failed (timeouts, content policy, rate limits). Check Generation Monitor for details."
        color="pink"
        icon={
          <svg
            className="w-5 h-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
        }
      />

      {/* Additional Metrics Row */}
      <KPICard
        title="Tokens Purchased"
        value={formatNumber(summary.totalTokensPurchased || 0)}
        subtitle={`${formatNumber(summary.totalTokensUsed || 0)} used`}
        tooltip="Total tokens bought by all users (remaining + used). Each image generation costs tokens."
        color="gold"
        icon={
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
          </svg>
        }
      />

      <KPICard
        title="Characters"
        value={formatNumber(summary.totalCharacters || 0)}
        subtitle={`${(summary.avgCharactersPerUser || 0).toFixed(1)} avg/user`}
        tooltip="Total characters (people/pets) created across all users for use in books."
        color="teal"
        icon={
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.828 14.828a4 4 0 01-5.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        }
      />

      <KPICard
        title="Live Now"
        value={formatNumber(summary.liveUsersNow || 0)}
        subtitle="Active users"
        tooltip="Users currently on the site (heartbeat in last 5 minutes). Updates in real-time."
        color="teal"
        icon={
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5.636 18.364a9 9 0 010-12.728m12.728 0a9 9 0 010 12.728m-9.9-2.829a5 5 0 010-7.07m7.072 0a5 5 0 010 7.07M13 12a1 1 0 11-2 0 1 1 0 012 0z" />
          </svg>
        }
      />

      <KPICard
        title="Deleted Accounts"
        value={formatNumber(summary.deletedAccounts || 0)}
        tooltip="Users who deleted their account. Data retained for analytics but profile marked deleted."
        color="pink"
        icon={
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
        }
      />
    </div>
  );
}
