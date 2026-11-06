import PageHeader from "@/components/public/PageHeader";
import FAQList from "@/components/public/FAQList";

export const metadata = { title: "FAQ · Tradestokes" };

const ITEMS = [
  {
    q: "What is Tradestokes?",
    a: "Tradestokes is a modern crypto trading platform where you can deposit crypto, open trades on major cryptocurrencies, and cash out your profits.",
  },
  {
    q: "How do I fund my account?",
    a: "Click the Deposit button on your dashboard. You'll see wallet addresses for BTC, USDT (TRC20), and ETH (ERC20). Send funds to the correct network — your balance updates after network confirmation.",
  },
  {
    q: "How long does a deposit take?",
    a: "Most deposits are credited within 10–30 minutes, depending on the network. BTC deposits typically take longer due to block times; TRC20 is usually the fastest.",
  },
  {
    q: "Which coins can I trade?",
    a: "You can currently trade BTC, ETH, LTC, XRP, ADA, SOL, and DOGE. We're adding more pairs regularly.",
  },
  {
    q: "Is there a minimum trade amount?",
    a: "Yes — the minimum trade amount is $1.00 USD. There is no hard maximum; your trade size is limited by your available balance.",
  },
  {
    q: "When is my trade closed?",
    a: "Trades are closed by our trading desk after the position matures. Once closed, your payout is credited to your account balance instantly.",
  },
  {
    q: "What fees do you charge?",
    a: "We don't charge hidden spreads or surprise fees. All applicable fees are shown clearly before you confirm any action.",
  },
  {
    q: "How secure is my account?",
    a: "Your password is stored using bcrypt. Sessions use HTTP-only cookies that can't be accessed by JavaScript. All traffic is encrypted with TLS 1.3, and the database is encrypted at rest.",
  },
  {
    q: "Can I withdraw my funds anytime?",
    a: "Withdrawals are processed manually by our team and are temporarily paused during scheduled maintenance windows. Contact support if you have a withdrawal question.",
  },
  {
    q: "How do I reach support?",
    a: "Click the Support button on your dashboard to chat directly with our team, or email support@tradestokes.com. We respond 24/7.",
  },
];

export default function FAQPage() {
  return (
    <>
      <PageHeader
        eyebrow="Help"
        title="Frequently asked questions"
        subtitle="Answers to the most common questions about Tradestokes."
      />
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16">
        <FAQList items={ITEMS} />
        <div className="mt-10 text-center text-sm text-gray-400">
          Still have questions?{" "}
          <a href="/contact" className="text-accent hover:underline">
            Visit our support page
          </a>
          .
        </div>
      </div>
    </>
  );
}
