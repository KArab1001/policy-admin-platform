"use client";
/** A slider whose filled part shows how far along it is. */
export function Range({ value, min, max, className = "slide", ...rest }: { value: number; min: number; max: number } & Omit<React.ComponentProps<"input">, "value" | "min" | "max" | "type">) {
  return <input type="range" className={className} min={min} max={max} value={value} style={{ ["--p" as string]: `${((value - min) / (max - min)) * 100}%` }} {...rest} />;
}
