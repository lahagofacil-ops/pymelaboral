"use client";

import { useState, useCallback, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface CLPInputProps {
  value: number;
  onChange: (valor: number) => void;
  placeholder?: string;
  min?: number;
  max?: number;
  error?: string;
  disabled?: boolean;
  className?: string;
  id?: string;
}

function formatNumber(n: number): string {
  if (n === 0) return "";
  return Math.round(n).toLocaleString("es-CL");
}

function parseNumber(text: string): number {
  const cleaned = text.replace(/[^0-9]/g, "");
  return parseInt(cleaned, 10) || 0;
}

export function CLPInput({
  value,
  onChange,
  placeholder = "Ej: $539.000",
  min,
  max,
  error,
  disabled,
  className,
  id,
}: CLPInputProps) {
  const [displayValue, setDisplayValue] = useState(formatNumber(value));

  useEffect(() => {
    setDisplayValue(formatNumber(value));
  }, [value]);

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const raw = e.target.value.replace(/[^0-9]/g, "");
      if (raw === "") {
        setDisplayValue("");
        onChange(0);
        return;
      }
      let num = parseInt(raw, 10) || 0;
      if (max !== undefined && num > max) num = max;
      setDisplayValue(formatNumber(num));
      onChange(num);
    },
    [onChange, max]
  );

  const handleBlur = useCallback(() => {
    if (min !== undefined && value < min && value > 0) {
      // Don't force min on blur, just show the current value
    }
    setDisplayValue(formatNumber(value));
  }, [value, min]);

  return (
    <div className="space-y-1">
      <div className="relative">
        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-gray-500">
          $
        </span>
        <Input
          id={id}
          type="text"
          inputMode="numeric"
          value={displayValue}
          onChange={handleChange}
          onBlur={handleBlur}
          placeholder={placeholder}
          disabled={disabled}
          className={cn("pl-7", className)}
        />
      </div>
      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  );
}
