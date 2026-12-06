"use client";

import { useState, useEffect } from "react";

interface TotalUsersCounterProps {
  className?: string;
}

export default function TotalUsersCounter({
  className = "",
}: TotalUsersCounterProps) {
  const [totalUsers, setTotalUsers] = useState<number | null>(null);

  useEffect(() => {
    const fetchTotalUsers = async () => {
      try {
        const res = await fetch("/api/stats/total-users");
        if (res.ok) {
          const data = await res.json();
          setTotalUsers(data.totalUsers);
        }
      } catch (error) {
        console.error("Error fetching total users:", error);
      }
    };

    fetchTotalUsers();
  }, []);

  // Don't show if still loading or no users
  if (totalUsers === null || totalUsers < 1) {
    return null;
  }

  return (
    <div
      className={`inline-flex items-center gap-2 px-4 py-2 bg-accent-teal/10 border border-accent-teal/30 rounded-full text-sm font-medium text-accent-teal ${className}`}
    >
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </svg>
      <span>
        Helping {totalUsers.toLocaleString()} {totalUsers === 1 ? "family" : "families"} create magical adventures
      </span>
    </div>
  );
}
