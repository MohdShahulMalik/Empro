import { Navigate, Route, Routes } from "react-router-dom";
import "./App.css";
import Layout from "./components/Layout";
import Dashboard from "./pages/Dashboard";
import Employees from "./pages/Employees";
import Policies from "./pages/Policies";

function App() {
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="/employees" element={<Employees />} />
        <Route path="/policies" element={<Policies />} />
        <Route
          path="/policy-search"
          element={<Navigate to="/policies" replace />}
        />
      </Route>
      <Route path="*" element={<div className="p-8 text-center text-foreground"><h1 className="text-2xl font-bold">Not Found</h1></div>} />
    </Routes>
  );
}

export default App;
