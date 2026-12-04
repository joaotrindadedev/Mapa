import { login } from "../services/api";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Field, Notice } from "../components/UI";
export default function Login({ admin = false, onLogin }) {
  const navigate = useNavigate();
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const form = new FormData(event.currentTarget);
    try {
      const user = await login(
        form.get("login"),
        form.get("password"),
        admin ? "admin" : "employee",
      );
      onLogin(user);
      navigate(admin ? "/geral" : "/home");
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="login-page">
      <aside className="login-story">
        <Link className="brand" to="/">
          <span className="brand-mark">g.</span> GeoEquipe
        </Link>
        <div>
          <p className="eyebrow">PESSOAS. PRESENÇA. CONEXÃO.</p>
          <h1>
            Uma equipe.
            <br />
            Todos os pontos
            <br />
            <em>conectados.</em>
          </h1>
          <p>
            Mais clareza para quem gerencia.
            <br />
            Mais autonomia para quem faz acontecer.
          </p>
          <div className="story-lines" aria-hidden="true">
            <span />
            <span />
            <span />
            <span />
          </div>
        </div>
        <small>Gestão de pessoas e jornada de trabalho</small>
      </aside>
      <main className="login-main">
        <div className="login-box">
          <p className="eyebrow">
            {admin ? "ACESSO ADMINISTRATIVO" : "PORTAL DO FUNCIONÁRIO"}
          </p>
          <h2>Bom ter você aqui.</h2>
          <p className="muted">
            {admin
              ? "Entre para acompanhar e cuidar da sua equipe."
              : "Acesse sua jornada, seu histórico e seu perfil."}
          </p>
          <Notice>{error}</Notice>
          <form onSubmit={submit}>
            <Field
              label="Identificação"
              name="login"
              required
              autoComplete="username"
              maxLength={40}
              placeholder={
                admin
                  ? "Identificador administrativo"
                  : "Seu identificador interno"
              }
            />
            <div className="password-field">
              <Field
                label="Senha"
                name="password"
                type={visible ? "text" : "password"}
                required
                maxLength={128}
                autoComplete="current-password"
              />
              <button
                type="button"
                className="text-button"
                aria-pressed={visible}
                onClick={() => setVisible(!visible)}
              >
                {visible ? "Ocultar senha" : "Mostrar senha"}
              </button>
            </div>
            <button className="wide" disabled={busy}>
              {busy ? "Entrando…" : "Entrar no portal →"}
            </button>
          </form>
          <div className="login-switch">
            <span>
              {admin ? "Faz parte da equipe?" : "Responsável pela gestão?"}
            </span>
            <Link to={admin ? "/" : "/admin/login"}>
              {admin ? "Acesso do funcionário" : "Acesso administrativo"} →
            </Link>
          </div>
          <p className="fineprint">
            Ambiente de aprendizado: acesso demonstrativo, sem proteção de
            dados. Solicite seu cadastro à administração.
          </p>
        </div>
      </main>
    </div>
  );
}
