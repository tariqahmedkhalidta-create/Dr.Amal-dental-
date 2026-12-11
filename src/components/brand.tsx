import { cn } from "@/lib/utils";

export function Logo({ className, size = "md" }: { className?: string; size?: "sm" | "md" | "lg" }) {
  const sizes = { sm: "size-8 rounded-lg", md: "size-10 rounded-xl", lg: "size-12 rounded-2xl" };
  const iconSizes = { sm: "size-4", md: "size-5", lg: "size-6" };
  return (
    <span
      className={cn(
        "grid shrink-0 place-items-center bg-gradient-to-br from-teal-500 to-cyan-700 text-white shadow-sm ring-1 ring-white/30",
        sizes[size],
        className,
      )}
    >
      <svg viewBox="0 0 24 24" fill="none" className={iconSizes[size]} aria-hidden="true">
        <path
          d="M12 5.2c-1.5-1.4-3.3-2-5.2-1.5C4.3 4.3 3 6.6 3.4 9c.3 1.8 1 3.1 1.6 4.7.5 1.3.8 3 1.2 4.4.2.9.6 1.9 1.5 2 1 .1 1.4-1 1.7-2.2.4-1.6.7-3.4 2.6-3.4s2.2 1.8 2.6 3.4c.3 1.2.7 2.3 1.7 2.2.9-.1 1.3-1.1 1.5-2 .4-1.4.7-3.1 1.2-4.4.6-1.6 1.3-2.9 1.6-4.7.4-2.4-.9-4.7-3.4-5.3-1.9-.5-3.7.1-5.2 1.5Z"
          fill="currentColor"
          opacity=".95"
        />
      </svg>
    </span>
  );
}
