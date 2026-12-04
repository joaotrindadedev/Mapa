export const TIME_ZONE = "America/Sao_Paulo";
export const dayKey = (value = new Date()) =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(value));
export const clock = (value) =>
  value
    ? new Intl.DateTimeFormat("pt-BR", {
        timeZone: TIME_ZONE,
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      }).format(new Date(value))
    : "—";
export const duration = (minutes) =>
  minutes == null
    ? "—"
    : `${Math.floor(minutes / 60)}h ${String(Math.floor(minutes % 60)).padStart(2, "0")}min`;
export const minutesOf = (time) =>
  Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
export function summarize(record, now = new Date()) {
  const start = new Date(record.entrada).getTime();
  const end = record.saida ? new Date(record.saida).getTime() : null;
  const breaks = record.intervalos || [];
  const invalid =
    !Number.isFinite(start) ||
    (end != null && (!Number.isFinite(end) || end < start)) ||
    breaks.some(
      (b, i) =>
        !Number.isFinite(Date.parse(b.inicio)) ||
        new Date(b.inicio).getTime() < start ||
        (b.fim &&
          (!Number.isFinite(Date.parse(b.fim)) ||
            new Date(b.fim) < new Date(b.inicio))) ||
        (end && (!b.fim || new Date(b.fim).getTime() > end)) ||
        (i > 0 &&
          (!breaks[i - 1].fim ||
            new Date(b.inicio) < new Date(breaks[i - 1].fim))),
    );
  const pending =
    !invalid &&
    !end &&
    (new Date(now).getTime() - start > 24 * 3600000 ||
      (dayKey(record.entrada) !== dayKey(now) &&
        (!record.jornada ||
          minutesOf(record.jornada.fim) > minutesOf(record.jornada.inicio))));
  const status = invalid
    ? "Inconsistente"
    : end
      ? "Concluído"
      : pending
        ? "Pendente"
        : "Em aberto";
  if (invalid || !end)
    return {
      status,
      worked: null,
      expected: null,
      overtime: null,
      late: null,
      early: null,
      breakMinutes: null,
    };
  const breakMinutes = breaks.reduce(
    (sum, b) => sum + (new Date(b.fim) - new Date(b.inicio)) / 60000,
    0,
  );
  const worked = Math.max(0, (end - start) / 60000 - breakMinutes);
  const schedule = record.jornada;
  if (!schedule)
    return {
      status,
      worked,
      breakMinutes,
      expected: null,
      overtime: null,
      late: null,
      early: null,
    };
  const startMinute = minutesOf(schedule.inicio);
  const span = (minutesOf(schedule.fim) - startMinute + 1440) % 1440 || 1440;
  const expected = span - schedule.intervaloMinutos;
  // Brazil has UTC-03 throughout the supported contemporary schedules.
  let expectedStart = new Date(
    `${dayKey(record.entrada)}T${schedule.inicio}:00-03:00`,
  ).getTime();
  const entryMinute = minutesOf(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: TIME_ZONE,
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).format(new Date(start)),
  );
  if (
    minutesOf(schedule.fim) < startMinute &&
    entryMinute < minutesOf(schedule.fim)
  )
    expectedStart -= 86400000;
  const expectedEnd = expectedStart + span * 60000;
  return {
    status,
    worked,
    expected,
    breakMinutes,
    overtime: Math.max(0, worked - expected),
    late: Math.max(0, (start - expectedStart) / 60000),
    early: Math.max(0, (expectedEnd - end) / 60000),
  };
}
