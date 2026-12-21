import { useEffect } from "react";
import { Outlet, useNavigate } from "react-router-dom";
import { Analytics } from "@vercel/analytics/react";
import { useUserData } from "./context/UserDataContext";

export default function Root() {
  const navigate = useNavigate();
  const { theme } = useUserData();

  useEffect(() => {
    if (window.location.pathname === "/" && !window.location.search && !window.location.hash) {
      navigate("/Home", { replace: true });
    }
  }, [navigate]);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme || "dark");
  }, [theme]);

  return (
    <>
      <Analytics />
      <main>
        <Outlet />
      </main>
    </>
  );
}