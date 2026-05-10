"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function RootError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Surface to the console — in a real deploy this would go to Sentry / Datadog.
    console.error("[RootError]", error);
  }, [error]);

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-16">
      <div className="max-w-md w-full gradient-border rounded-2xl bg-bg-card p-8 text-center">
        <div className="mx-auto w-14 h-14 rounded-2xl bg-red-500/10 border border-red-500/30 flex items-center justify-center mb-4">
          <svg viewBox="0 0 24 24" fill="none" className="w-6 h-6 text-red-400">
            <path
              d="M12 9v4m0 4h.01M10.3 3.7l-8 13.9A2 2 0 0 0 4 21h16a2 2 0 0 0 1.7-3.4l-8-13.9a2 2 0 0 0-3.4 0z"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
        <h1 className="text-xl font-semibold mb-1">Something went wrong</h1>
        <p className="text-sm text-gray-400 mb-5 leading-relaxed">
          The page ran into an unexpected error. We&rsquo;ve logged it and will
          take a look.
          {error?.digest && (
            <span className="block mt-2 text-[11px] text-gray-500 font-mono">
              Ref: {error.digest}
            </span>
          )}
        </p>
        <div className="flex items-center justify-center gap-2">
          <button
            onClick={() => reset()}
            className="px-4 py-2 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-medium"
          >
            Try again
          </button>
          <Link
            href="/"
            className="px-4 py-2 rounded-lg bg-bg-raised hover:bg-bg-hover border border-border text-sm"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}
