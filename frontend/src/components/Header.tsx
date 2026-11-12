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
        "flex w-full flex-col gap-3 px-4 py-4 text-foreground sm:px-6 md:flex-row md:items-center md:justify-between md:gap-4",
      )}
    >
      <h1 className="text-xl font-bold sm:text-2xl lg:text-3xl">{props.children}</h1>
      <div className="flex w-full flex-wrap items-center gap-2 sm:gap-3 md:w-auto md:justify-end">
        <SearchInput onChange={props.onChange} subject={props.subject}/>
        {props.dropdownOptions &&
          props.onDropdownChange &&
          props.dropdownValue !== undefined &&
          props.dropdownPlaceholder && (
            <Dropdown
              options={props.dropdownOptions}
              value={props.dropdownValue}
              onChange={props.onDropdownChange}
              placeholder={props.dropdownPlaceholder}
            />
          )}
        {props.button}
      </div>
    </header>
  );
}
