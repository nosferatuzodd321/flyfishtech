import PageHeader from "@/components/public/PageHeader";

export const metadata = { title: "Terms of Service · Tradestokes" };

export default function TermsPage() {
  return (
    <>
      <PageHeader
        eyebrow="Legal"
        title="Terms of Service"
        subtitle="Please read these terms carefully before using Tradestokes."
      />
      <article className="max-w-3xl mx-auto px-4 sm:px-6 py-16 space-y-6 text-gray-300 leading-relaxed">
        <p className="text-sm text-gray-500">
          Last updated: January 1, 2026
        </p>

        <Section title="1. Acceptance">
          <p>
            By creating an account or using Tradestokes, you agree to these
            Terms of Service and our{" "}
            <a href="/privacy" className="text-accent hover:underline">
              Privacy Policy
            </a>
            . If you don't agree, don't use the service.
          </p>
        </Section>

        <Section title="2. Eligibility">
          <p>
            You must be at least 18 years old and able to form a binding
            contract in your jurisdiction. You are solely responsible for
            ensuring that using Tradestokes is legal where you live.
          </p>
        </Section>

        <Section title="3. Account responsibility">
          <p>
            You're responsible for keeping your password confidential and for
            any activity under your account. Notify us immediately if you
            suspect unauthorized use.
          </p>
        </Section>

        <Section title="4. Trading risk">
          <p>
            Cryptocurrency trading involves substantial risk. Prices are
            volatile, and losses can exceed deposits. Nothing on Tradestokes
            constitutes investment, legal, or tax advice.
          </p>
          <p>
            You acknowledge that any trades you place are your own decision,
            and you trade at your own risk.
          </p>
        </Section>

        <Section title="5. Deposits & withdrawals">
          <p>
            Deposits are credited to your account after network confirmation.
            Once submitted to the blockchain, deposits can't be reversed —
            always double-check addresses and networks before sending.
          </p>
          <p>
            Withdrawals are processed subject to platform limits and internal
            review.
          </p>
        </Section>

        <Section title="6. Prohibited use">
          <p>You agree not to:</p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>Use the service for money laundering, fraud, or any illegal purpose.</li>
            <li>Reverse-engineer, scrape, or overload the platform.</li>
            <li>Create multiple accounts to abuse promotions or policies.</li>
            <li>Impersonate another person or entity.</li>
          </ul>
        </Section>

        <Section title="7. Availability">
          <p>
            We aim for 99.99% uptime but don't guarantee uninterrupted service.
            Maintenance windows, network issues, or force-majeure events may
            impact availability.
          </p>
        </Section>

        <Section title="8. Limitation of liability">
          <p>
            To the maximum extent permitted by law, Tradestokes is not liable
            for indirect, incidental, special, or consequential damages — or
            for lost profits, revenues, or data — arising from your use of the
            service.
          </p>
        </Section>

        <Section title="9. Termination">
          <p>
            We may suspend or terminate your account if you violate these terms
            or engage in conduct that harms the platform or other users.
          </p>
        </Section>

        <Section title="10. Governing law">
          <p>
            These terms are governed by the laws of the State of Delaware,
            without regard to conflict-of-law principles.
          </p>
        </Section>

        <Section title="11. Contact">
          <p>
            Questions about these terms? Email{" "}
            <a
              href="mailto:legal@tradestokes.com"
              className="text-accent hover:underline"
            >
              legal@tradestokes.com
            </a>
            .
          </p>
        </Section>
      </article>
    </>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section>
      <h2 className="text-xl font-semibold text-gray-100 mb-2">{title}</h2>
      <div className="space-y-2.5">{children}</div>
    </section>
  );
}
