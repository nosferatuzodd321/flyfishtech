import PageHeader from "@/components/public/PageHeader";
import ContactForm from "@/components/public/ContactForm";

export const metadata = { title: "Support · FlyFishTech" };

export default function ContactPage() {
  return (
    <>
      <PageHeader
        eyebrow="Support"
        title="We're here to help"
        subtitle="Questions, account issues, partnership inquiries — we read everything."
      />
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-16 grid md:grid-cols-[1fr_1.4fr] gap-8">
        <aside className="space-y-5">
          <InfoCard
            title="Customer support"
            lines={["support@flyfishtech.com", "24/7 via live chat"]}
            icon={
              <path
                d="M21 15a4 4 0 0 1-4 4H8l-5 3V6a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4v9z"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinejoin="round"
              />
            }
          />
          <InfoCard
            title="Press & media"
            lines={["press@flyfishtech.com"]}
            icon={
              <>
                <path
                  d="M4 4h13a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H4z"
                  stroke="currentColor"
                  strokeWidth="2"
                />
                <path
                  d="M8 8h8M8 12h8M8 16h5"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </>
            }
          />
          <InfoCard
            title="Legal"
            lines={["legal@flyfishtech.com"]}
            icon={
              <>
                <path
                  d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6l-8-3z"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
              </>
            }
          />
          <InfoCard
            title="Office"
            lines={["1 Market Street", "San Francisco, CA 94105"]}
            icon={
              <>
                <path
                  d="M12 21s-7-6.5-7-12a7 7 0 0 1 14 0c0 5.5-7 12-7 12z"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
                <circle cx="12" cy="9" r="2.5" stroke="currentColor" strokeWidth="2" />
              </>
            }
          />
        </aside>

        <ContactForm />
      </div>
    </>
  );
}

function InfoCard({
  title,
  lines,
  icon,
}: {
  title: string;
  lines: string[];
  icon: React.ReactNode;
}) {
  return (
    <div className="p-5 rounded-2xl bg-bg-card border border-border">
      <div className="w-9 h-9 rounded-lg bg-accent/15 text-accent flex items-center justify-center mb-3">
        <svg viewBox="0 0 24 24" fill="none" className="w-5 h-5">
          {icon}
        </svg>
      </div>
      <div className="font-semibold text-sm">{title}</div>
      <div className="mt-1 text-sm text-gray-400 space-y-0.5">
        {lines.map((l) => (
          <div key={l}>{l}</div>
        ))}
      </div>
    </div>
  );
}
