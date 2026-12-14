export function OptionSurchargeCrownIcon({ className = "option-chip-crown" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      width={18}
      height={18}
      aria-hidden="true"
      focusable="false"
    >
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M5 20h14M5 16h14l1-9-4 3-4-5-4 5-4-3 1 9Z"
      />
    </svg>
  );
}
