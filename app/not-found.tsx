import Link from "next/link";

export const metadata = { title: "Page not found · Tradestokes" };

export default function NotFound() {
  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-16">
      <div className="max-w-md w-full gradient-border rounded-2xl bg-bg-card p-8 text-center">
        <div className="mx-auto w-14 h-14 rounded-2xl bg-accent/10 border border-accent/30 flex items-center justify-center mb-4">
          <svg viewBox="0 0 24 24" fill="none" className="w-6 h-6 text-accent">
            <path
              d="M21 21l-4.35-4.35M10 17a7 7 0 1 1 0-14 7 7 0 0 1 0 14zM10 7v4M10 13h.01"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
        <div className="text-xs uppercase tracking-widest text-gray-500 mb-1">
          404
        </div>
        <h1 className="text-xl font-semibold mb-1">Page not found</h1>
        <p className="text-sm text-gray-400 mb-5 leading-relaxed">
          The page you&rsquo;re looking for doesn&rsquo;t exist or has been
          moved.
        </p>
        <div className="flex items-center justify-center gap-2">
          <Link
            href="/"
            className="px-4 py-2 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-medium"
          >
            Go home
          </Link>
          <Link
            href="/faq"
            className="px-4 py-2 rounded-lg bg-bg-raised hover:bg-bg-hover border border-border text-sm"
          >
            Visit Help Center
          </Link>
        </div>
      </div>
    </div>
  );
}
