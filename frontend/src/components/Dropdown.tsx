import clsx from "clsx";
import type { ChangeEvent } from "react";

interface DropdownProps {
  options: string[];
  value: string;
  onChange: (e: ChangeEvent<HTMLSelectElement>) => void;
  placeholder: string;
  className?: string;
}

export default function Dropdown({
  options,
  value,
  onChange,
  placeholder,
  className,
}: DropdownProps) {
  const selectClasses =
    "px-5 pr-12 h-11 sm:h-12 border-3 border-border-2 rounded-3xl focus:outline-none focus:ring-3 focus:ring-focus-ring focus:border-transparent transition-colors bg-surface-700 cursor-pointer appearance-none text-foreground select-chevron bg-[length:12px] bg-[right_1.125rem_center] bg-no-repeat text-base sm:text-[1.125rem] max-w-full";

  return (
    <select
      className={clsx(selectClasses, className)}
      value={value}
      onChange={onChange}
    >
      <option value="">{placeholder}</option>
      {options.map((option) => (
        <option key={option} value={option}>
          {option}
        </option>
      ))}
    </select>
  );
}
