import { useTheme } from "@/contexts/ThemeContext";
import { isFestiveSeason } from "@/lib/festiveSeason";

/**
 * Santa hat for the Aukizan owl, in season only. Place it beside the owl image
 * inside a `relative` box of the same size: it is positioned in percentages,
 * so it fits the owl at every size.
 */
export function SantaHat() {
  const { festive } = useTheme();
  if (!festive || !isFestiveSeason()) return null;

  return (
    <svg
      viewBox="0 0 100 80"
      aria-hidden="true"
      className="absolute left-[17%] -top-[42%] w-[72%] -rotate-6 overflow-visible pointer-events-none"
    >
      <path d="M14 62C18 34 34 8 56 7C76 6 90 20 91 38C82 30 76 30 73 34C76 44 78 52 79 62Z" fill="#D42A3C" />
      <path d="M56 7C76 6 90 20 91 38C82 30 76 30 73 34C70 24 65 16 56 7Z" fill="#A81C2E" />
      <circle cx="90" cy="42" r="9.5" fill="#fff" stroke="#C9C3D6" strokeWidth="2.5" />
      <rect x="6" y="56" width="80" height="19" rx="9.5" fill="#fff" stroke="#C9C3D6" strokeWidth="2.5" />
    </svg>
  );
}
