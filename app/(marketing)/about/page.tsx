import PageHeader from "@/components/public/PageHeader";

export const metadata = { title: "About · Tradestokes" };

export default function AboutPage() {
  return (
    <>
      <PageHeader
        eyebrow="About us"
        title="A modern desk for modern traders"
        subtitle="Tradestokes was built by engineers who trade and traders who code — with a simple belief: trading platforms should be fast, honest, and beautiful."
      />
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16 prose-style">
        <h2>Our mission</h2>
        <p>
          We believe that participating in crypto markets shouldn't require a
          trading degree or a Bloomberg terminal. Our mission is to build the
          cleanest, most trustworthy crypto trading experience on the planet —
          one trade at a time.
        </p>

        <h2>What we value</h2>
        <div className="grid sm:grid-cols-3 gap-4 my-6 not-prose">
          {[
            {
              t: "Transparency",
              d: "No hidden fees, no confusing spreads. What you see is what you get.",
            },
            {
              t: "Speed",
              d: "Every interaction is tuned for sub-second response. Your time matters.",
            },
            {
              t: "Security",
              d: "Your funds and data are protected by hardened, audited infrastructure.",
            },
          ].map((v) => (
            <div
              key={v.t}
              className="p-5 rounded-2xl bg-bg-card border border-border"
            >
              <div className="font-semibold">{v.t}</div>
              <div className="mt-1 text-sm text-gray-400">{v.d}</div>
            </div>
          ))}
        </div>

        <h2>The team</h2>
        <p>
          Tradestokes is built by a small, focused team with backgrounds at
          leading exchanges, high-frequency trading firms, and consumer fintech
          companies. We obsess over the details so you don't have to.
        </p>

        <h2>Where we're going</h2>
        <p>
          We're just getting started. Expect more assets, deeper analytics,
          better tools — and, above all, the same commitment to clean design
          and serious performance. If you'd like to be part of our journey,
          <a href="/register" className="text-accent hover:underline">
            {" "}create an account
          </a>{" "}
          or{" "}
          <a href="/contact" className="text-accent hover:underline">
            get in touch
          </a>
          .
        </p>
      </div>
      <style>{`
        .prose-style h2 { font-size: 1.5rem; font-weight: 600; margin-top: 2rem; margin-bottom: 0.75rem; }
        .prose-style p { color: #9ca3af; line-height: 1.75; margin-bottom: 1rem; }
      `}</style>
    </>
  );
}
