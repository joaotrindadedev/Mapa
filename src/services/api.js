import { dayKey } from "../time.js";

// JSON Server é a única API. As regras abaixo são apenas da demonstração.
const baseURL = import.meta.env?.VITE_API_URL || "/api";
async function request(path, method = "GET", body) {
  let response;
  try {
    response = await fetch(baseURL + path, {
      method,
      headers: body ? { "Content-Type": "application/json" } : {},
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    throw new Error(
      "Não foi possível acessar a API. Verifique se o JSON Server está em execução.",
    );
  }
  if (!response.ok)
    throw new Error(
      "Não foi possível salvar ou consultar os dados. Tente novamente.",
    );
  return response.status === 204 ? null : response.json();
}
export const api = {
  get: (path) => request(path),
  post: (path, body) => request(path, "POST", body),
  put: (path, body) => request(path, "PUT", body),
  patch: (path, body) => request(path, "PATCH", body),
  delete: (path) => request(path, "DELETE"),
};

export async function loadPortal() {
  const collections = [
    "employees",
    "departments",
    "schedules",
    "obras",
    "timeRecords",
    "localizacoes",
  ];
  const values = await Promise.all(
    collections.map((name) => api.get("/" + name)),
  );
  return Object.fromEntries(collections.map((name, i) => [name, values[i]]));
}

export async function login(login, password, role) {
  const people = await api.get(role === "admin" ? "/users" : "/employees");
  const person = people.find(
    (p) =>
      (p.login || p.identificador).toLowerCase() ===
        login.trim().toLowerCase() &&
      p.password === password &&
      (role === "admin" ? p.role === "admin" : p.status === "ativo"),
  );
  if (!person)
    throw new Error("Identificação ou senha incorreta, ou cadastro inativo.");
  return {
    id: person.id,
    employeeId: role === "employee" ? person.id : null,
    nome: person.nome,
    login: person.login || person.identificador,
    role,
  };
}

export async function saveEmployee(body, id) {
  const employees = await api.get("/employees");
  const data = {
    ...body,
    nome: body.nome.trim(),
    identificador: body.identificador.trim(),
    email: body.email.trim().toLowerCase(),
  };
  if (
    employees.some(
      (e) =>
        e.id !== id &&
        e.identificador.toLowerCase() === data.identificador.toLowerCase(),
    )
  )
    throw new Error("Este identificador já está em uso.");
  if (
    employees.some((e) => e.id !== id && e.email.toLowerCase() === data.email)
  )
    throw new Error("Este e-mail já está em uso.");
  if (
    id &&
    data.status === "inativo" &&
    (await api.get("/timeRecords")).some((r) => r.employeeId === id && !r.saida)
  )
    throw new Error("Finalize o ponto em aberto antes de inativar.");
  if (!data.password) delete data.password;
  return id
    ? api.patch("/employees/" + id, data)
    : api.post("/employees", { ...data, criadoEm: new Date().toISOString() });
}

export async function removeEmployee(id) {
  if ((await api.get("/timeRecords")).some((r) => r.employeeId === id))
    throw new Error(
      "Este funcionário possui histórico. Inative o cadastro para preservar os registros.",
    );
  const locations = await api.get("/localizacoes");
  for (const location of locations.filter((l) => l.funcionarioId === id))
    await api.delete("/localizacoes/" + location.id);
  await api.delete("/employees/" + id);
}

export async function registerPunch(employeeId, action) {
  const employee = await api.get("/employees/" + employeeId);
  if (employee.status !== "ativo") throw new Error("O cadastro está inativo.");
  const records = (await api.get("/timeRecords")).filter(
    (r) => r.employeeId === employeeId,
  );
  const open = records.filter((r) => !r.saida);
  if (open.length > 1)
    throw new Error(
      "Existem registros inconsistentes. Contate a administração.",
    );
  const active = open[0];
  const now = new Date().toISOString();
  if (action === "entrada") {
    if (active)
      throw new Error(
        "Finalize a entrada em aberto antes de iniciar outra jornada.",
      );
    if (records.some((r) => dayKey(r.entrada) === dayKey(now)))
      throw new Error("A jornada de hoje já foi registrada.");
    const jornada = await api.get("/schedules/" + employee.scheduleId);
    return api.post("/timeRecords", {
      employeeId,
      entrada: now,
      saida: null,
      intervalos: [],
      jornada,
      obraId: employee.obraId,
    });
  }
  if (!active) throw new Error("Não há entrada em aberto.");
  const paused = active.intervalos.some((b) => !b.fim);
  let changes;
  if (action === "intervalo") {
    if (paused) throw new Error("O intervalo já está em andamento.");
    changes = {
      intervalos: [...active.intervalos, { inicio: now, fim: null }],
    };
  } else if (action === "retorno") {
    if (!paused) throw new Error("Não há intervalo em aberto.");
    changes = {
      intervalos: active.intervalos.map((b) =>
        b.fim ? b : { ...b, fim: now },
      ),
    };
  } else if (action === "saida") {
    if (paused)
      throw new Error("Finalize o intervalo antes de registrar a saída.");
    changes = { saida: now };
  } else throw new Error("Ação de ponto inválida.");
  return api.patch("/timeRecords/" + active.id, changes);
}
