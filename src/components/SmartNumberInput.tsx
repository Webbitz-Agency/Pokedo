import { useState, useEffect } from "react";

export type SmartNumberInputProps = {
  value: number;
  onValueChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
  placeholder?: string;
  className?: string;
};

export function SmartNumberInput({
  value,
  onValueChange,
  min,
  max,
  step,
  disabled,
  placeholder,
  className
}: SmartNumberInputProps) {
  const [draft, setDraft] = useState(String(value));

  useEffect(() => {
    setDraft(String(value));
  }, [value]);

  const clamp = (num: number) => {
    let next = num;
    if (typeof min === "number") next = Math.max(min, next);
    if (typeof max === "number") next = Math.min(max, next);
    return next;
  };

  const commitDraft = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) {
      const fallback = clamp(typeof min === "number" ? min : 0);
      onValueChange(fallback);
      setDraft(String(fallback));
      return;
    }
    const normalized = trimmed.replace(",", ".");
    const parsed = Number(normalized);
    if (!Number.isFinite(parsed)) {
      setDraft(String(value));
      return;
    }
    const next = clamp(parsed);
    onValueChange(next);
    setDraft(String(next));
  };

  return (
    <input
      type="text"
      className={className ? `smart-number-input ${className}` : "smart-number-input"}
      inputMode={step && step < 1 ? "decimal" : "numeric"}
      disabled={disabled}
      placeholder={placeholder}
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={(e) => commitDraft(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          commitDraft(draft);
          (e.currentTarget as HTMLInputElement).blur();
        }
      }}
    />
  );
}
