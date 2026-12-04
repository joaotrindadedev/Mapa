import { useState } from "react";
import Maps from "../components/Maps";
import { useOutletContext } from "react-router-dom";
import { PageTitle, LoadState, Badge, Empty } from "../components/UI";
import { clock, dayKey } from "../time";
export default function Mapa() {
  const { data, loading, error, refresh } = useOutletContext();
  const [selected, setSelected] = useState("");
  const locations = data.localizacoes.filter(
    (l) =>
      l.compartilhando &&
      data.employees.some(
        (e) => e.id === l.funcionarioId && e.status === "ativo",
      ),
  );
  const person = data.employees.find((e) => e.id === selected);
  const location = locations.find((l) => l.funcionarioId === selected);
  return (
    <>
      <PageTitle
        title="Sua equipe no mapa."
        description="Posições enviadas voluntariamente pelos funcionários."
      >
        <button className="secondary" onClick={refresh}>
          Atualizar mapa
        </button>
      </PageTitle>
      <LoadState loading={loading} error={error} retry={refresh} />
      {!loading && !error && (
        <div className="map-layout">
          <section className="panel map-panel">
            <Maps
              key={locations.map((l) => l.atualizadoEm).join(",") + selected}
              employees={data.employees}
              locations={location ? [location] : locations}
            />
            <p className="table-note">
              Localização pontual, sem rastreamento contínuo. Uma posição antiga
              não confirma presença atual. O mapa usa tiles externos do
              OpenStreetMap.
            </p>
            {!locations.length && (
              <p className="notice">
                Nenhuma localização compartilhada no momento.
              </p>
            )}
          </section>
          <section className="panel">
            <div className="section-head">
              <h2>Equipe</h2>
              <Badge>{locations.length} posições</Badge>
            </div>
            {data.employees.length ? (
              data.employees
                .filter((e) => e.status === "ativo")
                .map((e) => (
                  <button
                    key={e.id}
                    className={
                      "map-person " + (selected === e.id ? "selected" : "")
                    }
                    onClick={() => setSelected(selected === e.id ? "" : e.id)}
                  >
                    <strong>{e.nome}</strong>
                    <small>
                      {locations.some((l) => l.funcionarioId === e.id)
                        ? "Posição disponível"
                        : "Sem posição compartilhada"}
                    </small>
                  </button>
                ))
            ) : (
              <Empty>Nenhum funcionário cadastrado.</Empty>
            )}
            {person && (
              <div className="map-detail">
                <h3>{person.nome}</h3>
                <p>
                  {data.obras.find((o) => o.id === person.obraId)?.nome ||
                    "Sem obra vinculada"}
                </p>
                <p className="muted">
                  {location
                    ? "Último envio: " +
                      dayKey(location.atualizadoEm) +
                      " às " +
                      clock(location.atualizadoEm)
                    : "Localização não compartilhada."}
                </p>
              </div>
            )}
          </section>
        </div>
      )}
    </>
  );
}
