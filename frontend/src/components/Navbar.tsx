import clsx from "clsx";
import styles from "../styles/navbar.module.css";
import { NavLink } from "react-router-dom";

export default function Navbar() {
  return (
    <nav
      className={clsx(
        "sticky left-2 top-2 z-40 mx-auto mt-1 flex w-[min(72rem,94vw)] items-center justify-between gap-2 rounded-2xl border-2 border-blue-200 bg-surface-800/70 px-4 py-3 text-[0.95rem] text-foreground shadow-2xl backdrop-blur-sm sm:top-4 sm:rounded-4xl sm:px-6 sm:py-4 sm:text-[1.175rem]",
        styles["main-nav"],
      )}
    >
      <div className="shrink-0">
        <span className="font-bold">E&amp;P Management</span>
      </div>

      <ul className="flex items-center gap-3 sm:gap-6">
        <li>
          <NavLink to="/">Dashboard</NavLink>
        </li>
        <li>
          <NavLink to="/employees">Employees</NavLink>
        </li>
        <li>
          <NavLink to="/policies">Policies</NavLink>
        </li>
      </ul>
    </nav>
  );
}
