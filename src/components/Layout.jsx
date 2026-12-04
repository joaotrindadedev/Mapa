import { useCallback, useEffect, useState } from "react";
import { Outlet } from "react-router-dom";
import Navbar from "./Navbar";
import { loadPortal } from "../services/api";
export default function Layout({ user, setUser }) {
  const [data, setData] = useState({
    employees: [],
    departments: [],
    schedules: [],
    obras: [],
    timeRecords: [],
    localizacoes: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const refresh = useCallback(async () => {
    try {
      setData(await loadPortal());
      setError("");
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        const next = await loadPortal();
        if (mounted) {
          setData(next);
          setError("");
        }
      } catch (e) {
        if (mounted) setError(e.message);
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    const timer = setInterval(load, 30000);
    return () => {
      mounted = false;
      clearInterval(timer);
    };
  }, []);
  return (
    <div className="app-shell">
      <Navbar user={user} onLogout={() => setUser(null)} />
      <main id="conteudo" className="content">
        <Outlet context={{ data, loading, error, refresh, user, setUser }} />
      </main>
      <footer className="app-footer">
        GeoEquipe · demonstração{" "}
        <span>Horários de Brasília · America/Sao_Paulo</span>
      </footer>
    </div>
  );
}
