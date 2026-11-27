import clsx from "clsx";
import type { MouseEventHandler } from "react";

interface ButtonProps {
  className?: string;
  text: string;
  formMethod?: "dialog";
  onClick?: MouseEventHandler<HTMLButtonElement>;
  type?: "submit" | "button" | "reset";
  size: "small" | "medium";
  formNoValidate?: boolean;
  danger?: boolean;
}

export default function Button(props: ButtonProps) {
  const clientClassName = `${props.className || ""}`;

  return (
    <button
      type={props.type || "button"}
      className={clsx(
        clientClassName,
        "cursor-pointer content-center rounded-3xl text-center text-foreground transition duration-300",
        {
          "md:px-4 md:pt-2.5 md:pb-3 sm:px-4 sm:pt-1.5 sm:pb-2.5 md:text-[1.125rem] sm:text-[1rem] text-[0.95rem] px-4 pt-1.5 pb-2.5": props.size === "medium",
          "px-4 pt-1.5 pb-2 text-[0.95rem]": props.size === "small",
          "bg-primary hover:bg-secondary active:bg-primary": !props.danger,
          "bg-danger hover:bg-danger-hover active:bg-danger text-white": props.danger,
        },
      )}
      formMethod={props.formMethod}
      onClick={props.onClick}
      formNoValidate={props.formNoValidate}
    >
      {props.text}
    </button>
  );
}
