import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, registerPunch } from "../services/api";
import { useOutletContext } from "react-router-dom";
import { PageTitle, LoadState, Notice, Badge } from "../components/UI";
import { clock, dayKey, duration, summarize } from "../time";
export default function Home() {
  const { data, loading, error, refresh, user } = useOutletContext();
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState("");
  const [message, setMessage] = useState("");
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  const employee = data.employees.find((e) => e.id === user?.employeeId);
  const schedule = data.schedules.find((s) => s.id === employee?.scheduleId);
  const records = data.timeRecords
    .filter((r) => r.employeeId === employee?.id)
    .sort((a, b) => b.entrada.localeCompare(a.entrada));
  const open = records.find((r) => !r.saida);
  const paused = open?.intervalos.some((b) => !b.fim);
  const latest = records[0];
  const todayDone = records.some((r) => dayKey(r.entrada) === dayKey(now));
  const location = data.localizacoes.find(
    (l) => l.funcionarioId === employee?.id,
  );
  const elapsed = open
    ? (now - new Date(open.entrada)) / 60000 -
      open.intervalos.reduce(
        (sum, b) =>
          sum + ((b.fim ? new Date(b.fim) : now) - new Date(b.inicio)) / 60000,
        0,
      )
    : 0;
  async function punch(action) {
    setBusy(true);
    setFailure("");
    setMessage("");
    try {
      await registerPunch(employee.id, action);
      setMessage(
        {
          entrada: "Entrada registrada.",
          saida: "Saída registrada.",
          intervalo: "Intervalo iniciado.",
          retorno: "Retorno registrado.",
        }[action],
      );
      await refresh();
    } catch (e) {
      setFailure(e.message);
    } finally {
      setBusy(false);
    }
  }
  async function share(enable) {
    setBusy(true);
    setFailure("");
    setMessage("");
    try {
      let coords = {};
      if (enable) {
        if (!navigator.geolocation)
          throw new Error("Seu navegador não oferece geolocalização.");
        const position = await new Promise((resolve, reject) =>
          navigator.geolocation.getCurrentPosition(resolve, reject, {
            timeout: 15000,
            maximumAge: 0,
            enableHighAccuracy: true,
          }),
        );
        coords = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        };
      }
      const body = {
        funcionarioId: employee.id,
        compartilhando: enable,
        latitude: enable ? coords.latitude : null,
        longitude: enable ? coords.longitude : null,
        atualizadoEm: new Date().toISOString(),
      };
      if (location) await api.put("/localizacoes/" + location.id, body);
      else await api.post("/localizacoes", body);
      await refresh();
      setMessage(
        enable
          ? "Localização enviada com sua autorização."
          : "Compartilhamento encerrado e coordenadas removidas.",
      );
    } catch (e) {
      setFailure(
        e.code === 1
          ? "Localização não autorizada. Você pode registrar ponto sem compartilhá-la."
          : e.message || "Não foi possível obter sua localização.",
      );
    } finally {
      setBusy(false);
    }
  }
  const lastStamp = latest
    ? [
        latest.entrada,
        latest.saida,
        ...latest.intervalos.flatMap((b) => [b.inicio, b.fim]),
      ]
        .filter(Boolean)
        .sort()
        .at(-1)
    : null;
  return (
    <>
      <PageTitle
        eyebrow="SUA JORNADA"
        title={
          "Olá" + (employee ? ", " + employee.nome.split(" ")[0] : "") + "."
        }
        description="Seu trabalho tem valor. Acompanhe cada momento."
      />
      <Notice success>{message}</Notice>
      <Notice>{failure}</Notice>
      <LoadState loading={loading} error={error} retry={refresh} />
      {!loading && !error && (
        <>
          <div className="employee-dashboard">
            <section className="punch-card">
              <Badge tone="light">
                {open
                  ? paused
                    ? "EM INTERVALO"
                    : "JORNADA EM ANDAMENTO"
                  : "PRONTO PARA UM NOVO DIA"}
              </Badge>
              <p className="clock-date">
                {dayKey(now).split("-").reverse().join("/")} · horário de
                Brasília
              </p>
              <div className="live-clock">{clock(now)}</div>
              <p>
                {open
                  ? "Tempo trabalhado até agora: " +
                    duration(Math.max(0, elapsed))
                  : todayDone
                    ? "Jornada de hoje finalizada."
                    : "Registre sua entrada para começar."}
              </p>
              <div className="punch-actions">
                <button
                  disabled={busy || !employee || !!open || todayDone}
                  onClick={() => punch("entrada")}
                >
                  Registrar entrada
                </button>
                <button
                  className="secondary"
                  disabled={busy || !open || paused}
                  onClick={() => punch("saida")}
                >
                  Registrar saída
                </button>
              </div>
              {open && (
                <button
                  className="break-button"
                  disabled={busy}
                  onClick={() => punch(paused ? "retorno" : "intervalo")}
                >
                  {paused ? "Finalizar intervalo" : "Iniciar intervalo"}
                </button>
              )}
              <p className="last-punch">
                Último registro:{" "}
                {lastStamp
                  ? dayKey(lastStamp).split("-").reverse().join("/") +
                    " às " +
                    clock(lastStamp)
                  : "nenhum registro"}
              </p>
              {open && summarize(open, now).status === "Pendente" && (
                <Notice>
                  Há uma jornada aberta de outro dia. A saída será registrada
                  com o horário atual; nenhum horário passado será inventado.
                </Notice>
              )}
            </section>
            <section className="panel journey-card">
              <p className="eyebrow">MEU EXPEDIENTE</p>
              <h2>{schedule?.nome || "Jornada não definida"}</h2>
              <p className="muted">
                Intervalo previsto: {schedule?.intervaloMinutos || 0} minutos.
                Registre o início e o fim de cada intervalo.
              </p>
              <dl>
                <dt>Cargo</dt>
                <dd>{employee?.cargo}</dd>
                <dt>Departamento</dt>
                <dd>
                  {
                    data.departments.find(
                      (d) => d.id === employee?.departmentId,
                    )?.nome
                  }
                </dd>
                <dt>Local de trabalho</dt>
                <dd>
                  {data.obras.find((o) => o.id === employee?.obraId)?.nome ||
                    "Sem obra vinculada"}
                </dd>
              </dl>
              <Link to="/perfil">Ver meu perfil →</Link>
            </section>
          </div>
          <section className="panel section-head location-panel">
            <div>
              <h2>Localização, com sua permissão</h2>
              <p className="muted">
                Envie sua posição atual ao mapa da equipe. O envio é pontual e
                não acompanha seus movimentos.
              </p>
              <p className="fineprint">
                {location?.compartilhando
                  ? "Último envio: " +
                    dayKey(location.atualizadoEm) +
                    " às " +
                    clock(location.atualizadoEm)
                  : "Sua localização não está compartilhada."}
              </p>
            </div>
            <div className="actions">
              <button
                className="secondary"
                disabled={busy || !employee}
                onClick={() => share(true)}
              >
                {location?.compartilhando
                  ? "Atualizar posição"
                  : "Compartilhar posição"}
              </button>
              {location?.compartilhando && (
                <button
                  className="text-button"
                  disabled={busy}
                  onClick={() => share(false)}
                >
                  Parar compartilhamento
                </button>
              )}
            </div>
          </section>
          <section className="panel section-head">
            <div>
              <h2>Seu histórico, sempre à mão</h2>
              <p className="muted">
                Consulte jornadas, intervalos e possíveis pendências.
              </p>
            </div>
            <Link className="button secondary" to="/historico">
              Consultar histórico →
            </Link>
          </section>
        </>
      )}
    </>
  );
}
