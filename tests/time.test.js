import test from "node:test";
import assert from "node:assert/strict";
import { summarize, dayKey, duration } from "../src/time.js";
import { csvCell } from "../src/csv.js";
const jornada = { inicio: "08:00", fim: "17:00", intervaloMinutos: 60 };
test("jornada completa desconta apenas intervalos reais e calcula horas extras", () => {
  const r = summarize({
    entrada: "2026-11-27T11:15:00Z",
    saida: "2026-11-27T21:00:00Z",
    jornada,
    intervalos: [
      { inicio: "2026-11-27T15:00:00Z", fim: "2026-11-27T16:00:00Z" },
    ],
  });
  assert.deepEqual(r, {
    status: "Concluído",
    worked: 525,
    expected: 480,
    breakMinutes: 60,
    overtime: 45,
    late: 15,
    early: 0,
  });
});
test("saída antecipada e sem desconto de intervalo inventado", () => {
  const r = summarize({
    entrada: "2026-11-27T11:00:00Z",
    saida: "2026-11-27T19:00:00Z",
    jornada,
    intervalos: [],
  });
  assert.equal(r.early, 60);
  assert.equal(r.worked, 480);
  assert.equal(r.breakMinutes, 0);
});
test("jornada incompleta não recebe total final", () => {
  const r = summarize(
    { entrada: "2026-11-27T11:00:00Z", saida: null, jornada },
    new Date("2026-11-28T12:00:00Z"),
  );
  assert.equal(r.status, "Pendente");
  assert.equal(r.worked, null);
  assert.equal(r.overtime, null);
});
test("virada de dia e jornada noturna", () => {
  const r = summarize({
    entrada: "2026-11-28T01:00:00Z",
    saida: "2026-11-28T10:00:00Z",
    jornada: { inicio: "22:00", fim: "07:00", intervaloMinutos: 60 },
    intervalos: [
      { inicio: "2026-11-28T05:00:00Z", fim: "2026-11-28T06:00:00Z" },
    ],
  });
  assert.equal(r.worked, 480);
  assert.equal(r.late, 0);
  assert.equal(r.early, 0);
  assert.equal(dayKey("2026-11-28T01:00:00Z"), "2026-11-27");
});
test("noturno iniciado após meia-noite pertence à escala da noite anterior", () => {
  const r = summarize({
    entrada: "2026-11-28T03:30:00Z",
    saida: "2026-11-28T10:00:00Z",
    jornada: { inicio: "22:00", fim: "07:00", intervaloMinutos: 60 },
  });
  assert.equal(r.late, 150);
  assert.equal(r.early, 0);
});
test("datas inválidas, intervalos sobrepostos e saída antes da entrada são inconsistentes", () => {
  for (const r of [
    { entrada: "invalid" },
    { entrada: "2026-11-27T11:00:00Z", saida: "2026-11-27T10:00:00Z" },
    {
      entrada: "2026-11-27T11:00:00Z",
      saida: "2026-11-27T20:00:00Z",
      intervalos: [{ inicio: "invalid", fim: "invalid" }],
    },
    {
      entrada: "2026-11-27T11:00:00Z",
      saida: "2026-11-27T20:00:00Z",
      intervalos: [{ inicio: "2026-11-27T12:00:00Z", fim: null }],
    },
  ])
    assert.equal(summarize(r).status, "Inconsistente");
});
test("formatos e neutralização de fórmulas em CSV", () => {
  assert.equal(duration(null), "—");
  assert.equal(duration(125), "2h 05min");
  assert.equal(csvCell("=1+1"), '"\'=1+1"');
  assert.equal(csvCell('a"b'), '"a""b"');
});
