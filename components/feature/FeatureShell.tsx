"use client";

import Link from "next/link";
import TopBar from "../TopBar";

export default function FeatureShell({
  userName,
  title,
  subtitle,
  children,
}: {
  userName: string;
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen">
      <TopBar userName={userName} />
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
        <Link
          href="/home"
          className="inline-flex items-center gap-1.5 text-xs text-gray-400 hover:text-accent mb-4"
        >
          <svg viewBox="0 0 24 24" fill="none" className="w-3.5 h-3.5">
            <path
              d="M19 12H5M5 12l7-7M5 12l7 7"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          Back to dashboard
        </Link>
        <div className="mb-6">
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">
            {title}
          </h1>
          <p className="text-sm text-gray-400 mt-1.5 max-w-xl">{subtitle}</p>
        </div>
        {children}
      </main>
    </div>
  );
}
