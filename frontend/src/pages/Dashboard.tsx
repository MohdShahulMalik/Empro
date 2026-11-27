import clsx from "clsx";
import "../styles/dashboard.css";
import styles from "../styles/card.module.css";
import { useEffect, useState } from "react";
import { employeeApi, policyApi } from "../services/api";
import "@flaticon/flaticon-uicons/css/all/all.css";
import Button from "../components/Button";
import { NavLink } from "react-router-dom";

export default function Dashboard() {
  const [totalEmployees, setTotalEmployees] = useState<number>(0);
  const [totalPolicies, setTotalPolicies] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([employeeApi.getCount(), policyApi.getCount()])
      .then(([employeeResponse, policyResponse]) => {
        setTotalEmployees(employeeResponse.data.count);
        setTotalPolicies(policyResponse.data.count);
      })
      .catch((error) => {
        console.log("Error fetching counts:", error);
        setError("Failed to fetch data. Please try again later.");
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  if (loading) {
    return <div className="p-8 text-center text-foreground">Loading...</div>;
  }

  if (error) {
    return <div className="p-8 text-center text-red-500">Error: {error}</div>;
  }

  return (
    <div
      className={clsx(
        "grid w-[min(72rem,94vw)] place-items-center-safe gap-6 rounded-2xl bg-surface-800 p-4 sm:gap-8 sm:rounded-4xl sm:p-8 fixed top-[50%] left-[50%] -translate-x-[50%] -translate-y-[50%] sm:top-[50%] sm:left-[50%] sm:-translate-x-[50%] sm:-translate-y-[50%]",
      )}
    >
      <div className="flex w-[min(45rem,65svw)] flex-col gap-4 sm:flex-row sm:gap-6">
        <div
          className={clsx(
            "flex min-h-[9rem] w-full items-center justify-center gap-4 rounded-2xl border-t-4 border-surface-700 border-t-accent bg-surface-700 p-4 text-lg sm:min-h-[12rem] sm:text-xl xl:text-2xl lg:h-[30svh] sm:rounded-4xl",
            styles["cool-shadow"],
            styles["gradient"],
          )}
        >
          <i
            className={clsx(
              "fi fi-rr-user-trust shrink-0 text-4xl xl:text-5xl text-foreground-muted",
            )}
          ></i>
          <div className={clsx("font-bold text-foreground")}>
            <p>Total Employees</p>
            <p>{totalEmployees}</p>
          </div>
        </div>

        <div
          className={clsx(
            "flex min-h-[9rem] w-full items-center justify-center gap-4 rounded-2xl border-t-4 border-t-accent bg-surface-700 p-4 text-lg sm:min-h-[12rem] sm:text-xl xl:text-2xl lg:h-[30svh] sm:rounded-4xl",
            styles["cool-shadow"],
            styles["gradient"],
          )}
        >
          <i
            className={clsx(
              "fi fi-rs-memo-circle-check shrink-0 text-4xl xl:text-5xl text-foreground-muted",
            )}
          ></i>
          <div className={clsx("font-bold text-foreground")}>
            <p>Total Policies</p>
            <p>{totalPolicies}</p>
          </div>
        </div>
      </div>

      <div className={clsx("mt-2 flex flex-wrap justify-center gap-3 sm:justify-start sm:gap-4")}>
        <NavLink to="/employees">
          <Button text="Employees" size="medium" className="font-bold" />
        </NavLink>
        <NavLink to="/policies">
          <Button text="Policies" size="medium" className="font-bold" />
        </NavLink>
      </div>
    </div>
  );
}
