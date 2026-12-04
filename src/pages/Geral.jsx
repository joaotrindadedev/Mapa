import { Link, useOutletContext } from "react-router-dom";
import { PageTitle, LoadState, Badge, Empty } from "../components/UI";
import { dayKey, clock, summarize } from "../time";
export default function Geral() {
  const { data, loading, error, refresh } = useOutletContext();
  const active = data.employees.filter((e) => e.status === "ativo");
  const present = active.filter((e) =>
    data.timeRecords.some((r) => r.employeeId === e.id && !r.saida),
  );
  const today = dayKey();
  const pending = data.timeRecords.filter((r) =>
    ["Pendente", "Inconsistente"].includes(summarize(r).status),
  );
  const entries = data.timeRecords.filter(
    (r) => dayKey(r.entrada) === today,
  ).length;
  const exits = data.timeRecords.filter(
    (r) => r.saida && dayKey(r.saida) === today,
  ).length;
  const metrics = [
    ["Equipe ativa", active.length],
    ["Entradas hoje", entries],
    ["Saídas hoje", exits],
  ];
  return (
    <>
      <PageTitle
        title="Visão geral da equipe"
        description="Presença, movimentações do dia e jornadas que precisam de atenção."
      >
        <Link className="button" to="/funcionarios">
          Gerenciar equipe →
        </Link>
      </PageTitle>
      <LoadState loading={loading} error={error} retry={refresh} />
      {!loading && !error && (
        <>
          <div className="dashboard-overview">
            <section className="presence-panel">
              <p className="eyebrow">
                PRESENÇA AGORA · {today.split("-").reverse().join("/")}
              </p>
              <div className="presence-total">
                <strong>{present.length}</strong>
                <span>
                  de {active.length} pessoas
                  <br />
                  com ponto aberto
                </span>
              </div>
              <progress
                aria-label="Funcionários com ponto aberto"
                max={Math.max(1, active.length)}
                value={present.length}
              />
              <p>
                {active.length - present.length} sem ponto aberto ·{" "}
                {data.employees.length - active.length} cadastros inativos
              </p>
            </section>
            <section className="day-panel" aria-label="Resumo do dia">
              <h2>O dia em números</h2>
              <div className="day-metrics">
                {metrics.map(([name, value]) => (
                  <div key={name}>
                    <strong>{value}</strong>
                    <span>{name}</span>
                  </div>
                ))}
              </div>
              <div className="pending-line">
                <Badge tone={pending.length ? "amber" : "green"}>
                  {pending.length} pendências
                </Badge>
                <Link to="/relatorios">Revisar jornadas →</Link>
              </div>
            </section>
          </div>
          <div className="dashboard-details">
            <section className="panel">
              <div className="section-head">
                <div>
                  <p className="eyebrow">DISTRIBUIÇÃO</p>
                  <h2>Por departamento</h2>
                </div>
                <Link to="/funcionarios">Ver equipe →</Link>
              </div>
              {data.departments.map((department) => {
                const people = active.filter(
                  (e) => e.departmentId === department.id,
                );
                const count = people.filter((e) =>
                  present.some((p) => p.id === e.id),
                ).length;
                return (
                  <div className="department-line" key={department.id}>
                    <div>
                      <strong>{department.nome}</strong>
                      <span>
                        {count} / {people.length} com ponto aberto
                      </span>
                    </div>
                    <progress
                      aria-label={department.nome + ": presença"}
                      value={count}
                      max={Math.max(1, people.length)}
                    />
                  </div>
                );
              })}
              <p className="table-note">
                Ponto aberto indica jornada em andamento, não localização
                física.
              </p>
            </section>
            <section className="panel">
              <div className="section-head">
                <div>
                  <h2>Atividade recente</h2>
                  <p className="muted">
                    Últimas jornadas registradas pela equipe
                  </p>
                </div>
                <Link to="/relatorios">Ver todos →</Link>
              </div>
              {data.timeRecords.length ? (
                <div className="table-wrap">
                  <table className="responsive-table">
                    <thead>
                      <tr>
                        <th>Funcionário</th>
                        <th>Data</th>
                        <th>Entrada</th>
                        <th>Saída</th>
                        <th>Situação</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[...data.timeRecords]
                        .sort((a, b) => b.entrada.localeCompare(a.entrada))
                        .slice(0, 6)
                        .map((r) => (
                          <tr key={r.id}>
                            <td data-label="Funcionário">
                              {data.employees.find((e) => e.id === r.employeeId)
                                ?.nome || "Cadastro indisponível"}
                            </td>
                            <td data-label="Data">
                              {dayKey(r.entrada).split("-").reverse().join("/")}
                            </td>
                            <td data-label="Entrada">{clock(r.entrada)}</td>
                            <td data-label="Saída">{clock(r.saida)}</td>
                            <td data-label="Situação">
                              <Badge tone={r.saida ? "green" : "amber"}>
                                {summarize(r).status}
                              </Badge>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <Empty>Nenhuma jornada registrada ainda.</Empty>
              )}
            </section>
          </div>
        </>
      )}
    </>
  );
}
