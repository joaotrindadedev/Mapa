import { useState } from "react";
import Modal from "../components/Modal";
import { removeEmployee } from "../services/api";
import { useOutletContext } from "react-router-dom";
import {
  PageTitle,
  Field,
  LoadState,
  Notice,
  Badge,
  Empty,
  Pagination,
  Dialog,
} from "../components/UI";
export default function Funcionarios() {
  const { data, loading, error, refresh } = useOutletContext();
  const [editor, setEditor] = useState(undefined);
  const [details, setDetails] = useState(null);
  const [remove, setRemove] = useState(null);
  const [query, setQuery] = useState("");
  const [department, setDepartment] = useState("");
  const [status, setStatus] = useState("");
  const [order, setOrder] = useState("nome");
  const [page, setPage] = useState(1);
  const [message, setMessage] = useState("");
  const [failure, setFailure] = useState("");
  const [busy, setBusy] = useState(false);
  const filtered = data.employees
    .filter(
      (e) =>
        e.nome
          .toLocaleLowerCase("pt-BR")
          .includes(query.toLocaleLowerCase("pt-BR")) &&
        (!department || e.departmentId === department) &&
        (!status || e.status === status),
    )
    .sort((a, b) =>
      order === "nome"
        ? a.nome.localeCompare(b.nome, "pt-BR")
        : b.criadoEm.localeCompare(a.criadoEm),
    );
  const current = Math.min(page, Math.max(1, Math.ceil(filtered.length / 8)));
  async function saved(msg) {
    setMessage(msg);
    setFailure("");
    await refresh();
  }
  async function deleteEmployee() {
    setBusy(true);
    setFailure("");
    try {
      await removeEmployee(remove.id);
      setRemove(null);
      await saved("Funcionário excluído.");
    } catch (e) {
      setFailure(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <PageTitle
        title="Pessoas que fazem acontecer."
        description="Organize sua equipe e mantenha cada cadastro atualizado."
      >
        <button onClick={() => setEditor(null)}>+ Novo funcionário</button>
      </PageTitle>
      <Notice success>{message}</Notice>
      <Notice>{failure}</Notice>
      <LoadState loading={loading} error={error} retry={refresh} />
      {!loading && !error && (
        <section className="panel">
          <div className="filters">
            <Field
              label="Buscar por nome"
              type="search"
              placeholder="Encontre uma pessoa…"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
            />
            <Field
              label="Departamento"
              value={department}
              onChange={(e) => {
                setDepartment(e.target.value);
                setPage(1);
              }}
            >
              <option value="">Todos os departamentos</option>
              {data.departments.map((d) => (
                <option value={d.id} key={d.id}>
                  {d.nome}
                </option>
              ))}
            </Field>
            <Field
              label="Situação"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
            >
              <option value="">Todas</option>
              <option value="ativo">Ativos</option>
              <option value="inativo">Inativos</option>
            </Field>
            <Field
              label="Ordenar por"
              value={order}
              onChange={(e) => {
                setOrder(e.target.value);
                setPage(1);
              }}
            >
              <option value="nome">Nome A–Z</option>
              <option value="data">Mais recentes</option>
            </Field>
          </div>
          {filtered.length ? (
            <div className="employee-list">
              {filtered.slice((current - 1) * 8, current * 8).map((e) => (
                <article className="employee-row" key={e.id}>
                  <div className="person">
                    <span className="avatar">
                      {e.nome.slice(0, 2).toUpperCase()}
                    </span>
                    <div>
                      <strong>{e.nome}</strong>
                      <small>
                        {e.cargo} · {e.identificador}
                      </small>
                    </div>
                  </div>
                  <div className="employee-department">
                    <span>
                      {
                        data.departments.find((d) => d.id === e.departmentId)
                          ?.nome
                      }
                    </span>
                    <small>
                      {data.obras.find((o) => o.id === e.obraId)?.nome ||
                        "Sem obra vinculada"}
                    </small>
                  </div>
                  <Badge tone={e.status === "ativo" ? "green" : ""}>
                    {e.status === "ativo" ? "Ativo" : "Inativo"}
                  </Badge>
                  <div className="actions">
                    <button
                      className="text-button"
                      onClick={() => setDetails(e)}
                    >
                      Detalhes
                    </button>
                    <button
                      className="text-button"
                      onClick={() => setEditor(e)}
                    >
                      Editar
                    </button>
                    <button
                      className="text-button danger"
                      onClick={() => {
                        setFailure("");
                        setRemove(e);
                      }}
                    >
                      Excluir
                    </button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <Empty>Nenhum funcionário encontrado.</Empty>
          )}
          <Pagination
            page={current}
            count={filtered.length}
            onChange={setPage}
          />
        </section>
      )}
      {editor !== undefined && (
        <Modal
          employee={editor}
          data={data}
          onClose={() => setEditor(undefined)}
          onSaved={saved}
        />
      )}
      {details && (
        <Dialog
          title="Detalhes do funcionário"
          onClose={() => setDetails(null)}
        >
          <h3>{details.nome}</h3>
          <dl className="detail-grid">
            {[
              ["Identificador", details.identificador],
              ["E-mail", details.email],
              ["Telefone", details.telefone || "Não informado"],
              ["Cargo", details.cargo],
              [
                "Departamento",
                data.departments.find((d) => d.id === details.departmentId)
                  ?.nome,
              ],
              [
                "Jornada",
                data.schedules.find((s) => s.id === details.scheduleId)?.nome,
              ],
              ["Admissão", details.admissao.split("-").reverse().join("/")],
              ["Situação", details.status],
            ].map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          <button
            onClick={() => {
              setEditor(details);
              setDetails(null);
            }}
          >
            Editar cadastro
          </button>
        </Dialog>
      )}
      {remove && (
        <Dialog
          title="Excluir funcionário?"
          onClose={() => {
            if (!busy) setRemove(null);
          }}
        >
          <p>
            Excluir <strong>{remove.nome}</strong> remove também sua conta de
            acesso. Cadastros com histórico de ponto devem ser inativados pela
            edição.
          </p>
          <Notice>{failure}</Notice>
          <div className="dialog-actions">
            <button
              className="secondary"
              disabled={busy}
              onClick={() => setRemove(null)}
            >
              Cancelar
            </button>
            <button
              className="danger-button"
              disabled={busy}
              onClick={deleteEmployee}
            >
              {busy ? "Excluindo…" : "Confirmar exclusão"}
            </button>
          </div>
        </Dialog>
      )}
    </>
  );
}
