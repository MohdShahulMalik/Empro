import clsx from "clsx";
import type { ChangeEvent } from "react";

interface SearchInputProps {
  className?: string;
  onChange: (e: ChangeEvent<HTMLInputElement>) => void;
  subject: "Employee" | "Policy";
}

export default function SearchInput(props: SearchInputProps) {
  const clientClassName = `${props.className}` || "";
  return (
    <div className={clsx("search-input-container", clientClassName)}>
      <input
        type="text"
        placeholder={`Search ${props.subject}...`}
        className="h-11 w-full rounded-3xl border-3 border-border-2 bg-surface-800 px-4 text-base text-foreground placeholder:text-foreground-muted transition-colors focus:border-transparent focus:ring-3 focus:ring-focus-ring focus:outline-none sm:h-12 sm:w-56 sm:text-[1.125rem] lg:w-64"
        onChange={props.onChange}
      />
    </div>
  );
}
