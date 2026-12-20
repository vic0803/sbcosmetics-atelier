import { formatPriceNumber, type Lang } from "@/lib/format";

interface PriceProps {
  value: number;
  lang?: Lang;
  prefix?: string;
  className?: string;
}

export function Price({ value, lang = "uk", prefix, className }: PriceProps) {
  return (
    <span className={className}>
      {prefix}
      {formatPriceNumber(value, lang)}
      {"\u202F"}
      <span className="text-[max(0.82em,12px)] font-normal">₴</span>
    </span>
  );
}
