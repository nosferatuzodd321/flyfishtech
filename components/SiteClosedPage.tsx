import Brand from "./Brand";
import LogoutButton from "./LogoutButton";

// Rendered when an admin has flipped the site-closed switch and a non-admin
// user lands on any /home/* route. We deliberately don't show their balance
// or trade history here — the message exists to set expectations and keep
// them out of the trading and withdrawal flows.
export default function SiteClosedPage({ message }: { message: string }) {
  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-border">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Brand />
          <LogoutButton />
        </div>
      </header>
      <main className="flex-1 flex items-center justify-center px-4 py-16">
        <div className="max-w-md w-full text-center">
          <div className="w-16 h-16 mx-auto rounded-full bg-gold/15 text-gold border border-gold/30 flex items-center justify-center mb-5">
            <svg viewBox="0 0 24 24" fill="none" className="w-8 h-8">
              <path
                d="M12 8v5M12 16h.01M4.93 19h14.14a2 2 0 0 0 1.73-3l-7.07-12a2 2 0 0 0-3.46 0L3.2 16a2 2 0 0 0 1.73 3z"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <h1 className="text-2xl font-semibold mb-2">
            The site is currently closed
          </h1>
          <p className="text-sm text-gray-400 leading-relaxed whitespace-pre-line">
            {message}
          </p>
          <div className="mt-6 text-xs text-gray-500">
            Your balance and trade history are unaffected. Please try again
            later.
          </div>
        </div>
      </main>
    </div>
  );
}
