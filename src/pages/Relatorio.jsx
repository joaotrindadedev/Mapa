import { useState } from "react";
import { useOutletContext } from "react-router-dom";
import {
  PageTitle,
  Field,
  LoadState,
  Badge,
  Empty,
  Pagination,
  Dialog,
} from "../components/UI";
import { dayKey, clock, duration, summarize } from "../time";
import { downloadCsv } from "../csv";
export default function Relatorio() {
  const { user, data, loading, error, refresh } = useOutletContext();
  const [employee, setEmployee] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [detail, setDetail] = useState(null);
  const invalidRange = from && to && from > to;
  const rows = invalidRange
    ? []
    : data.timeRecords
        .map((r) => ({
          ...r,
          summary: summarize(r),
          nome:
            data.employees.find((e) => e.id === r.employeeId)?.nome ||
            "Cadastro indisponível",
        }))
        .filter(
          (r) =>
            (user?.role === "admin" || r.employeeId === user?.employeeId) &&
            (!employee || r.employeeId === employee) &&
            (!from || dayKey(r.entrada) >= from) &&
            (!to || dayKey(r.entrada) <= to) &&
            (!status || r.summary.status === status),
        )
        .sort((a, b) => b.entrada.localeCompare(a.entrada));
  const complete = rows.filter((r) => r.summary.status === "Concluído");
  const total = complete.reduce((sum, r) => sum + r.summary.worked, 0);
  const current = Math.min(page, Math.max(1, Math.ceil(rows.length / 8)));
  function period(mode) {
    const today = dayKey();
    const date = new Date(today + "T12:00:00Z");
    if (mode === "week")
      date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7));
    if (mode === "month") date.setUTCDate(1);
    setFrom(mode === "all" ? "" : date.toISOString().slice(0, 10));
    setTo(mode === "all" ? "" : today);
    setPage(1);
  }
  function exportCsv() {
    downloadCsv("geo-equipe-ponto.csv", [
      [
        "Funcionário",
        "Data de entrada",
        "Entrada",
        "Data de saída",
        "Saída",
        "Trabalhadas",
        "Previstas",
        "Extras",
        "Atraso",
        "Saída antecipada",
        "Intervalos",
        "Situação",
      ],
      ...rows.map((r) => [
        r.nome,
        dayKey(r.entrada),
        clock(r.entrada),
        r.saida ? dayKey(r.saida) : "",
        clock(r.saida),
        ...[
          "worked",
          "expected",
          "overtime",
          "late",
          "early",
          "breakMinutes",
        ].map((k) => duration(r.summary[k])),
        r.summary.status,
      ]),
    ]);
  }
  return (
    <>
      <PageTitle
        title={
          user?.role === "admin"
            ? "Cada jornada, com clareza."
            : "Seu histórico de ponto."
        }
        description="Horários reais, intervalos e acompanhamento de jornada."
      >
        <button
          className="secondary"
          disabled={!rows.length}
          onClick={exportCsv}
        >
          ↓ Exportar CSV
        </button>
      </PageTitle>
      <LoadState loading={loading} error={error} retry={refresh} />
      {!loading && !error && (
        <>
          <div className="report-summary">
            <div>
              <span>Horas concluídas no período</span>
              <strong>{duration(total)}</strong>
            </div>
            <div>
              <span>Jornadas concluídas</span>
              <strong>{complete.length}</strong>
            </div>
            <div>
              <span>Abertas ou inconsistentes</span>
              <strong>{rows.length - complete.length}</strong>
            </div>
          </div>
          <section className="panel">
            <div className="filters">
              {user.role === "admin" && (
                <Field
                  label="Funcionário"
                  value={employee}
                  onChange={(e) => {
                    setEmployee(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="">Toda a equipe</option>
                  {data.employees.map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.nome}
                    </option>
                  ))}
                </Field>
              )}
              <Field
                label="De (data de entrada)"
                type="date"
                value={from}
                onChange={(e) => {
                  setFrom(e.target.value);
                  setPage(1);
                }}
              />
              <Field
                label="Até"
                type="date"
                value={to}
                min={from}
                onChange={(e) => {
                  setTo(e.target.value);
                  setPage(1);
                }}
              />
              <Field
                label="Situação"
                value={status}
                onChange={(e) => {
                  setStatus(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">Todas as situações</option>
                {["Concluído", "Em aberto", "Pendente", "Inconsistente"].map(
                  (s) => (
                    <option key={s}>{s}</option>
                  ),
                )}
              </Field>
            </div>
            <div className="quick-filters">
              <span>Período:</span>
              <button className="text-button" onClick={() => period("today")}>
                Hoje
              </button>
              <button className="text-button" onClick={() => period("week")}>
                Esta semana
              </button>
              <button className="text-button" onClick={() => period("month")}>
                Este mês
              </button>
              <button className="text-button" onClick={() => period("all")}>
                Todo o histórico
              </button>
            </div>
            {invalidRange && (
              <p role="alert" className="notice">
                A data final deve ser igual ou posterior à inicial.
              </p>
            )}
            {rows.length ? (
              <div className="table-wrap">
                <table className="responsive-table">
                  <thead>
                    <tr>
                      <th>Funcionário / data</th>
                      <th>Entrada / saída</th>
                      <th>Trabalhadas</th>
                      <th>Previstas</th>
                      <th>Extras</th>
                      <th>Situação</th>
                      <th>Detalhes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.slice((current - 1) * 8, current * 8).map((r) => (
                      <tr key={r.id}>
                        <td data-label="Funcionário / data">
                          <strong>{r.nome}</strong>
                          <small>
                            {dayKey(r.entrada).split("-").reverse().join("/")}
                          </small>
                        </td>
                        <td data-label="Entrada / saída">
                          {clock(r.entrada)}
                          <small>
                            {clock(r.saida)}
                            {r.saida && dayKey(r.saida) !== dayKey(r.entrada)
                              ? " · " +
                                dayKey(r.saida).split("-").reverse().join("/")
                              : ""}
                          </small>
                        </td>
                        <td data-label="Trabalhadas">
                          {duration(r.summary.worked)}
                        </td>
                        <td data-label="Previstas">
                          {duration(r.summary.expected)}
                        </td>
                        <td data-label="Extras">
                          {duration(r.summary.overtime)}
                        </td>
                        <td data-label="Situação">
                          <Badge
                            tone={
                              r.summary.status === "Concluído"
                                ? "green"
                                : "amber"
                            }
                          >
                            {r.summary.status}
                          </Badge>
                        </td>
                        <td>
                          <button
                            className="text-button"
                            onClick={() => setDetail(r)}
                          >
                            Ver jornada
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <Empty>Nenhuma jornada neste filtro.</Empty>
            )}
            <Pagination page={current} count={rows.length} onChange={setPage} />
            <p className="table-note">
              Jornadas abertas não entram nos totais finais. Presença indica
              ponto aberto, não localização física. Cálculos seguem a jornada
              vigente no momento da entrada.
            </p>
          </section>
        </>
      )}
      {detail && (
        <Dialog title="Detalhes da jornada" onClose={() => setDetail(null)}>
          <h3>{detail.nome}</h3>
          <p className="muted">
            {dayKey(detail.entrada)} · {detail.summary.status}
          </p>
          <dl className="detail-grid">
            {[
              ["Trabalhadas", "worked"],
              ["Previstas", "expected"],
              ["Horas extras", "overtime"],
              ["Atraso", "late"],
              ["Saída antecipada", "early"],
              ["Intervalos registrados", "breakMinutes"],
            ].map(([label, key]) => (
              <div key={key}>
                <dt>{label}</dt>
                <dd>{duration(detail.summary[key])}</dd>
              </div>
            ))}
          </dl>
          <h3>Intervalos</h3>
          {detail.intervalos.length ? (
            <ul className="interval-list">
              {detail.intervalos.map((b, i) => (
                <li key={b.inicio}>
                  {i + 1}. {dayKey(b.inicio)} · {clock(b.inicio)} →{" "}
                  {b.fim
                    ? dayKey(b.fim) + " · " + clock(b.fim)
                    : "Em andamento"}
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted">Nenhum intervalo registrado.</p>
          )}
        </Dialog>
      )}
    </>
  );
}
