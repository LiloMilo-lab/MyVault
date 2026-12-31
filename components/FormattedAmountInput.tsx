"use client";
import type { InputHTMLAttributes } from "react";
type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "type"> & { value: string; onValueChange: (value: string) => void; };
// Keep the stored value unformatted; dots are display-only thousands separators.
export default function FormattedAmountInput({ value, onValueChange, ...props }: Props) {
  const [whole, fraction] = value.split(".");
  const display = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ".") + (fraction !== undefined ? "," + fraction : "");
  return <input {...props} type="text" inputMode="decimal" value={display} onChange={e => {
    const input = e.target.value.replace(/\./g, "");
    if (/^\d*(,\d*)?$/.test(input)) onValueChange(input.replace(",", "."));
  }} />;
}
