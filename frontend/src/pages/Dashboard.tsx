import clsx from "clsx";
import "../styles/dashboard.css";
import styles from "../styles/card.module.css";
import { useEffect, useState } from "react";
import { employeeApi, policyApi } from "../services/api";
import "@flaticon/flaticon-uicons/css/all/all.css";
import Button from "../components/Button";
import { NavLink } from "react-router-dom";

const cardClassName = clsx(
  "dashboard-card flex items-center justify-center gap-4 rounded-2xl border-t-4 border-t-accent bg-surface-700 p-4 text-lg sm:rounded-4xl sm:text-xl xl:text-2xl",
  styles["cool-shadow"],
  styles["gradient"],
);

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
    <div className="dashboard-panel grid w-[min(72rem,94vw)] place-items-center gap-6 rounded-2xl bg-surface-800 p-4 sm:gap-8 sm:rounded-4xl sm:p-8">
      <div className="dashboard-cards grid w-[min(45rem,65svw)] gap-4 sm:gap-6">
        <div className={cardClassName}>
          <i
            className={clsx(
              "fi fi-rr-user-trust shrink-0 text-4xl xl:text-5xl text-foreground-muted",
            )}
          ></i>
          <div className="min-w-0 font-bold text-foreground wrap-anywhere">
            <p>Total Employees</p>
            <p>{totalEmployees}</p>
          </div>
        </div>

        <div className={cardClassName}>
          <i
            className={clsx(
              "fi fi-rs-memo-circle-check shrink-0 text-4xl xl:text-5xl text-foreground-muted",
            )}
          ></i>
          <div className="min-w-0 font-bold text-foreground wrap-anywhere">
            <p>Total Policies</p>
            <p>{totalPolicies}</p>
          </div>
        </div>
      </div>

      <div className="dashboard-actions mt-2 flex flex-wrap justify-center gap-3 sm:gap-4">
        <NavLink to="/employees">
          <Button text="Employees" size="medium" className="min-h-11 font-bold" />
        </NavLink>
        <NavLink to="/policies">
          <Button text="Policies" size="medium" className="min-h-11 font-bold" />
        </NavLink>
      </div>
    </div>
  );
}
