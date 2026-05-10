export default function PageHeader({
  eyebrow,
  title,
  subtitle,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
}) {
  return (
    <section className="relative overflow-hidden border-b border-border">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(20,184,166,0.12),transparent_60%)]" />
      <div className="relative max-w-4xl mx-auto px-4 sm:px-6 py-16 sm:py-20 text-center">
        {eyebrow && (
          <div className="text-xs font-semibold uppercase tracking-wider text-accent mb-4">
            {eyebrow}
          </div>
        )}
        <h1 className="text-4xl sm:text-5xl font-semibold tracking-tight">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-4 text-gray-400 max-w-2xl mx-auto leading-relaxed">
            {subtitle}
          </p>
        )}
      </div>
    </section>
  );
}
