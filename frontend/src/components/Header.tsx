import type { ChangeEvent } from "react";
import Dropdown from "./Dropdown";
import SearchInput from "./SearchInput";
import clsx from "clsx";

interface HeaderProps {
  children?: React.ReactNode;
  button: React.ReactNode;
  className?: string;
  onChange: (e: ChangeEvent<HTMLInputElement>) => void;
  dropdownOptions?: string[];
  dropdownValue?: string;
  onDropdownChange?: (e: ChangeEvent<HTMLSelectElement>) => void;
  dropdownPlaceholder?: string;
  subject: "Employee" | "Policy";
}

export default function Header(props: HeaderProps) {
  const clientClassName = `${props.className}` || "";
  return (
    <header
      className={clsx(
        "app-header",
        clientClassName,
        "flex w-full flex-row flex-wrap items-center justify-between gap-3 px-4 py-4 text-foreground sm:px-6",
      )}
    >
      <h1 className="max-w-full shrink-0 text-xl font-bold text-balance break-words sm:text-2xl lg:text-3xl">{props.children}</h1>
      <div className="flex w-full flex-wrap items-center gap-2 sm:gap-3 min-[640px]:w-auto">
        <SearchInput className="basis-full min-[640px]:basis-auto" onChange={props.onChange} subject={props.subject}/>
        {props.dropdownOptions &&
          props.onDropdownChange &&
          props.dropdownValue !== undefined &&
          props.dropdownPlaceholder && (
            <Dropdown
              className="basis-full min-[640px]:basis-auto"
              options={props.dropdownOptions}
              value={props.dropdownValue}
              onChange={props.onDropdownChange}
              placeholder={props.dropdownPlaceholder}
            />
          )}
        <div className="flex basis-full min-[640px]:basis-auto">{props.button}</div>
      </div>
    </header>
  );
}
