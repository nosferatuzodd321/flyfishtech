import PageHeader from "@/components/public/PageHeader";

export const metadata = { title: "Privacy Policy · Tradestokes" };

export default function PrivacyPage() {
  return (
    <>
      <PageHeader
        eyebrow="Legal"
        title="Privacy Policy"
        subtitle="How we collect, use, and protect your information."
      />
      <article className="max-w-3xl mx-auto px-4 sm:px-6 py-16 space-y-6 text-gray-300 leading-relaxed">
        <p className="text-sm text-gray-500">
          Last updated: January 1, 2026
        </p>

        <Section title="1. Information we collect">
          <p>
            We collect information you provide directly, including your name,
            email address, and hashed password. When you trade or transact on
            Tradestokes, we also record the details of those trades (coins,
            amounts, timestamps).
          </p>
          <p>
            We also collect limited technical information — such as your IP
            address, browser type, and usage patterns — to secure and improve
            the service.
          </p>
        </Section>

        <Section title="2. How we use your information">
          <ul className="list-disc pl-5 space-y-1.5">
            <li>To operate, maintain, and secure the platform.</li>
            <li>To process trades and update your account balance.</li>
            <li>To respond to your support messages.</li>
            <li>To detect and prevent fraud or abuse.</li>
            <li>
              To comply with applicable legal, regulatory, and tax obligations.
            </li>
          </ul>
        </Section>

        <Section title="3. How we protect your information">
          <p>
            Your password is stored using industry-standard bcrypt hashing —
            we never see your password in plain text. Session tokens are
            HTTP-only and signed, preventing common session-hijacking attacks.
          </p>
          <p>
            All data is transmitted over TLS 1.3. Our database is encrypted at
            rest, and access to production infrastructure is restricted to a
            small number of authorized engineers.
          </p>
        </Section>

        <Section title="4. Information sharing">
          <p>
            We don't sell your data. We share it only in these limited cases:
          </p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>With service providers who process data on our behalf under contract.</li>
            <li>When required by law, subpoena, or court order.</li>
            <li>To protect the rights, property, or safety of Tradestokes, our users, or the public.</li>
          </ul>
        </Section>

        <Section title="5. Your rights">
          <p>
            You have the right to access, correct, or delete your personal
            information. To exercise these rights, contact us at{" "}
            <a
              href="mailto:privacy@tradestokes.com"
              className="text-accent hover:underline"
            >
              privacy@tradestokes.com
            </a>
            .
          </p>
        </Section>

        <Section title="6. Cookies">
          <p>
            We use a single, essential HTTP-only cookie to maintain your
            logged-in session. We don't use third-party tracking cookies.
          </p>
        </Section>

        <Section title="7. Changes to this policy">
          <p>
            We may update this policy from time to time. Material changes will
            be communicated via email or an in-app notice before they take
            effect.
          </p>
        </Section>

        <Section title="8. Contact">
          <p>
            Questions? Email{" "}
            <a
              href="mailto:privacy@tradestokes.com"
              className="text-accent hover:underline"
            >
              privacy@tradestokes.com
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
