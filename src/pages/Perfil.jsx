import { useNavigate } from "react-router-dom";
import { useState } from "react";
import { useOutletContext } from "react-router-dom";
import { api, saveEmployee } from "../services/api";
import { PageTitle, LoadState, Notice, Field } from "../components/UI";
export default function Perfil() {
  const { user, setUser, data, loading, error, refresh } = useOutletContext();
  const navigate = useNavigate();
  const [message, setMessage] = useState("");
  const [failure, setFailure] = useState("");
  const [busy, setBusy] = useState(false);
  const employee = data.employees.find((e) => e.id === user?.employeeId);
  async function save(event) {
    event.preventDefault();
    setBusy(true);
    setFailure("");
    setMessage("");
    const body = Object.fromEntries(new FormData(event.currentTarget));
    try {
      if (employee)
        await saveEmployee({ ...employee, ...body, password: "" }, employee.id);
      else await api.patch("/users/" + user.id, body);
      setUser({ ...user, nome: body.nome });
      await refresh();
      setMessage("Informações pessoais atualizadas.");
    } catch (e) {
      setFailure(e.message);
    } finally {
      setBusy(false);
    }
  }
  async function password(event) {
    event.preventDefault();
    setBusy(true);
    setFailure("");
    setMessage("");
    const body = Object.fromEntries(new FormData(event.currentTarget));
    if (body.password !== body.confirm) {
      setFailure("As novas senhas não coincidem.");
      setBusy(false);
      return;
    }
    try {
      const path = (employee ? "/employees/" : "/users/") + user.id;
      const account = await api.get(path);
      if (account.password !== body.current)
        throw new Error("Senha atual incorreta.");
      await api.patch(path, { password: body.password });
      setUser(null);
      navigate("/");
    } catch (e) {
      setFailure(e.message);
    } finally {
      setBusy(false);
    }
  }
  if (!user) return <Notice>Entre pelo login para editar seu perfil.</Notice>;
  return (
    <>
      <PageTitle
        title="Seu perfil."
        description="Mantenha seus dados de contato e seu acesso atualizados."
      />
      <Notice success>{message}</Notice>
      <Notice>{failure}</Notice>
      <LoadState loading={loading} error={error} retry={refresh} />
      {!loading && !error && (
        <div className="profile-grid">
          <section className="panel">
            <h2>Informações pessoais</h2>
            <p className="muted">Identificação de acesso: {user.login}</p>
            <form key={employee?.id || user.id} onSubmit={save}>
              <Field
                label="Nome completo"
                name="nome"
                required
                minLength={3}
                maxLength={160}
                defaultValue={employee?.nome || user.nome}
              />
              {employee && (
                <>
                  <Field
                    label="E-mail"
                    type="email"
                    name="email"
                    required
                    defaultValue={employee.email}
                  />
                  <Field
                    label="Telefone"
                    name="telefone"
                    type="tel"
                    maxLength={25}
                    defaultValue={employee.telefone}
                  />
                </>
              )}
              <button disabled={busy}>
                {busy ? "Aguarde…" : "Salvar informações"}
              </button>
            </form>
          </section>
          <section className="panel">
            <h2>Acesso de demonstração</h2>
            <p className="muted">
              Ao alterar a senha, você voltará ao login neste navegador.
            </p>
            <form onSubmit={password}>
              <Field
                label="Senha atual"
                name="current"
                type="password"
                required
                maxLength={128}
                autoComplete="current-password"
              />
              <Field
                label="Nova senha"
                name="password"
                type="password"
                required
                minLength={4}
                maxLength={128}
                autoComplete="new-password"
              />
              <Field
                label="Confirmar nova senha"
                name="confirm"
                type="password"
                required
                minLength={4}
                maxLength={128}
                autoComplete="new-password"
              />
              <button disabled={busy} className="secondary">
                Alterar senha e sair
              </button>
            </form>
          </section>
        </div>
      )}
    </>
  );
}
