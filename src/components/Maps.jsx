import { MapContainer, TileLayer, CircleMarker, Popup } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { clock, dayKey } from "../time";
export default function Maps({ employees, locations }) {
  const visible = locations.filter(
    (l) =>
      l.compartilhando &&
      Number.isFinite(l.latitude) &&
      Number.isFinite(l.longitude),
  );
  const center = visible.length
    ? [visible[0].latitude, visible[0].longitude]
    : [-22.2040405, -49.9839115];
  return (
    <MapContainer
      center={center}
      zoom={11}
      scrollWheelZoom={false}
      className="team-map"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {visible.map((l) => (
        <CircleMarker
          key={l.id}
          center={[l.latitude, l.longitude]}
          radius={9}
          pathOptions={{
            color: "#153c36",
            fillColor: "#76d7b5",
            fillOpacity: 1,
          }}
        >
          <Popup>
            <strong>
              {employees.find((e) => e.id === l.funcionarioId)?.nome ||
                "Funcionário"}
            </strong>
            <br />
            Posição enviada em {dayKey(l.atualizadoEm)} às{" "}
            {clock(l.atualizadoEm)}
          </Popup>
        </CircleMarker>
      ))}
    </MapContainer>
  );
}
