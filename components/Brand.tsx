import Link from "next/link";

export default function Brand({
  href = "/",
  size = "md",
}: {
  href?: string;
  size?: "sm" | "md" | "lg";
}) {
  const dims =
    size === "lg"
      ? { box: "w-10 h-10", icon: "w-5 h-5", text: "text-2xl" }
      : size === "sm"
        ? { box: "w-7 h-7", icon: "w-3.5 h-3.5", text: "text-base" }
        : { box: "w-9 h-9", icon: "w-[18px] h-[18px]", text: "text-lg" };

  const content = (
    <span className="inline-flex items-center gap-2.5">
      <span
        className={`${dims.box} rounded-xl bg-gradient-to-br from-accent to-accent-hover flex items-center justify-center shadow-lg shadow-accent/20`}
      >
        <svg viewBox="0 0 24 24" fill="none" className={`${dims.icon} text-white`}>
          <path
            d="M4 12c4-6 12-6 16 0-4 6-12 6-16 0z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle cx="15" cy="12" r="1.5" fill="currentColor" />
        </svg>
      </span>
      <span className={`${dims.text} font-semibold tracking-tight`}>
        Fly<span className="text-accent">Fish</span>Tech
      </span>
    </span>
  );

  if (!href) return content;
  return <Link href={href}>{content}</Link>;
}
