import clsx from "clsx";
import styles from "../styles/navbar.module.css";
import { NavLink } from "react-router-dom";

export default function Navbar() {
  return (
    <nav
      className={clsx(
        "sticky left-2 top-2 z-40 mx-auto mt-1 flex w-[min(72rem,94vw)] flex-wrap items-center justify-center gap-2 rounded-2xl border-2 border-border-muted bg-surface-800/70 px-4 py-0.5 text-[0.95rem] text-foreground shadow-2xl backdrop-blur-sm min-[30rem]:justify-between sm:top-4 sm:rounded-4xl sm:px-6 sm:py-2 sm:text-[1.175rem]",
        styles["main-nav"],
      )}
    >
      <div className="shrink-0">
        <span className="font-bold">E&amp;P Management</span>
      </div>

      <ul className="flex flex-wrap items-center justify-center gap-x-3 sm:gap-x-6 [&_a]:inline-flex [&_a]:min-h-11 [&_a]:items-center">
        <li>
          <NavLink to="/" className={({ isActive }) => clsx(isActive ? "text-foreground" : "text-foreground-muted hover:text-foreground")}>Dashboard</NavLink>
        </li>
        <li>
          <NavLink to="/employees" className={({ isActive }) => clsx(isActive ? "text-foreground" : "text-foreground-muted hover:text-foreground")}>Employees</NavLink>
        </li>
        <li>
          <NavLink to="/policies" className={({ isActive }) => clsx(isActive ? "text-foreground" : "text-foreground-muted hover:text-foreground")}>Policies</NavLink>
        </li>
      </ul>
    </nav>
  );
}
