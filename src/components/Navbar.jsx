import { useState } from "react";
import { NavLink, Link, useNavigate } from "react-router-dom";
export default function Navbar({ user, onLogout }) {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const links =
    user?.role === "employee"
      ? [
          ["/home", "Meu ponto"],
          ["/historico", "Meu histórico"],
        ]
      : [
          ["/geral", "Dashboard"],
          ["/funcionarios", "Funcionários"],
          ["/relatorios", "Ponto e relatórios"],
          ["/mapa", "Mapa da equipe"],
        ];
  return (
    <header className="site-header">
      <a className="skip-link" href="#conteudo">
        Ir para o conteúdo
      </a>
      <div className="header-inner">
        <Link className="brand" to={links[0][0]}>
          <span className="brand-mark">g.</span>GeoEquipe
        </Link>
        <button
          className="menu-toggle secondary"
          aria-label="Abrir navegação"
          aria-controls="main-nav"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          ☰
        </button>
        <nav
          id="main-nav"
          className={open ? "main-nav open" : "main-nav"}
          aria-label="Navegação principal"
        >
          {links.map(([to, label]) => (
            <NavLink key={to} to={to} onClick={() => setOpen(false)}>
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="header-account">
          {user ? (
            <>
              <Link className="user-chip" to="/perfil">
                <span className="avatar">
                  {user.nome.slice(0, 2).toUpperCase()}
                </span>
                <span>
                  <strong>{user.nome}</strong>
                  <small>
                    {user.role === "admin" ? "Administrador" : "Funcionário"}
                  </small>
                </span>
              </Link>
              <button
                className="text-button"
                onClick={() => {
                  onLogout();
                  navigate("/");
                }}
              >
                Sair
              </button>
            </>
          ) : (
            <Link to="/">Entrar</Link>
          )}
        </div>
      </div>
    </header>
  );
}
