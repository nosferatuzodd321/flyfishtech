export default function BlockedPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-bg text-gray-100 px-6">
      <div className="max-w-md w-full text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-red-500/10 border border-red-500/30 mx-auto flex items-center justify-center">
          <svg viewBox="0 0 24 24" fill="none" className="w-7 h-7 text-red-400">
            <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" />
            <path
              d="M5.5 5.5l13 13"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
        </div>
        <h1 className="text-2xl font-semibold">Access Denied</h1>
        <p className="text-sm text-gray-400 leading-relaxed">
          Your access to FlyFishTech has been restricted. If you believe this is
          a mistake, please contact support from a different network.
        </p>
      </div>
    </div>
  );
}
