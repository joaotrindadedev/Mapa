import { useState } from "react";
import { BrowserRouter, Routes, Route, Link } from "react-router-dom";
import Layout from "./components/Layout";
import Geral from "./pages/Geral";
import Funcionarios from "./pages/Funcionarios";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Relatorio from "./pages/Relatorio";
import Mapa from "./pages/Mapa";
import Perfil from "./pages/Perfil";
export default function App() {
  const [user, updateUser] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem("usuario")) || null;
    } catch {
      return null;
    }
  });
  function setUser(value) {
    updateUser(value);
    if (value) sessionStorage.setItem("usuario", JSON.stringify(value));
    else sessionStorage.removeItem("usuario");
  }
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Login key="employee" onLogin={setUser} />} />
        <Route
          path="/admin/login"
          element={<Login key="admin" admin onLogin={setUser} />}
        />
        <Route element={<Layout user={user} setUser={setUser} />}>
          <Route path="/geral" element={<Geral />} />
          <Route path="/funcionarios" element={<Funcionarios />} />
          <Route path="/relatorios" element={<Relatorio />} />
          <Route path="/mapa" element={<Mapa />} />
          <Route path="/home" element={<Home />} />
          <Route path="/historico" element={<Relatorio />} />
          <Route path="/perfil" element={<Perfil />} />
        </Route>
        <Route
          path="*"
          element={
            <div className="fullscreen">
              <h1>Página não encontrada</h1>
              <Link to="/">Voltar ao início</Link>
            </div>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}
