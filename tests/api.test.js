import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtemp, readFile, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout } from "node:timers/promises";
import {
  api,
  loadPortal,
  login,
  saveEmployee,
  removeEmployee,
  registerPunch,
} from "../src/services/api.js";

test("JSON Server: login, cadastro, edição, ponto, histórico, localização e inativação", async () => {
  const dir = await mkdtemp(join(tmpdir(), "geoequipe-test-"));
  const db = JSON.parse(
    await readFile(new URL("../db.json", import.meta.url), "utf8"),
  );
  db.employees = [];
  db.timeRecords = [];
  db.localizacoes = [];
  db.users = [
    {
      id: "admin",
      nome: "Admin",
      login: "admin",
      password: "1234",
      role: "admin",
    },
  ];
  const file = join(dir, "db.json");
  await writeFile(file, JSON.stringify(db));
  const server = spawn(
    process.execPath,
    ["node_modules/json-server/lib/bin.js", file, "--port", "3019"],
    { stdio: "ignore" },
  );
  const nativeFetch = globalThis.fetch;
  globalThis.fetch = (url, options) =>
    nativeFetch("http://127.0.0.1:3019" + url.replace(/^\/api/, ""), options);
  try {
    let ready = false;
    for (let i = 0; i < 150; i++) {
      try {
        await api.get("/employees");
        ready = true;
        break;
      } catch {
        await setTimeout(100);
      }
    }
    assert.ok(ready, "JSON Server deve iniciar");
    assert.equal((await login("admin", "1234", "admin")).role, "admin");
    await assert.rejects(login("admin", "errada", "admin"));
    const body = {
      nome: "Ana Teste",
      identificador: "ana",
      email: "ana@example.com",
      cargo: "Analista",
      departmentId: db.departments[0].id,
      scheduleId: db.schedules[0].id,
      obraId: db.obras[0].id,
      admissao: "2026-01-01",
      status: "ativo",
      password: "1234",
    };
    const employee = await saveEmployee(body);
    assert.equal(
      (await login("ANA", "1234", "employee")).employeeId,
      employee.id,
    );
    await assert.rejects(saveEmployee(body), /identificador/);
    await saveEmployee(
      { ...body, nome: "Ana Editada", password: "" },
      employee.id,
    );
    assert.equal((await login("ana", "1234", "employee")).nome, "Ana Editada");
    const record = await registerPunch(employee.id, "entrada");
    assert.equal(record.jornada.inicio, db.schedules[0].inicio);
    await assert.rejects(registerPunch(employee.id, "entrada"), /em aberto/);
    await assert.rejects(
      saveEmployee({ ...body, status: "inativo" }, employee.id),
      /ponto em aberto/,
    );
    await registerPunch(employee.id, "intervalo");
    await assert.rejects(registerPunch(employee.id, "saida"), /intervalo/);
    await registerPunch(employee.id, "retorno");
    await registerPunch(employee.id, "saida");
    await assert.rejects(
      registerPunch(employee.id, "entrada"),
      /já foi registrada/,
    );
    await assert.rejects(removeEmployee(employee.id), /histórico/);
    const location = await api.post("/localizacoes", {
      funcionarioId: employee.id,
      compartilhando: true,
      latitude: -23,
      longitude: -46,
    });
    await api.put("/localizacoes/" + location.id, {
      funcionarioId: employee.id,
      compartilhando: false,
      latitude: null,
      longitude: null,
    });
    const data = await loadPortal();
    assert.ok(data.timeRecords[0].saida);
    assert.ok(data.timeRecords[0].intervalos[0].fim);
    assert.equal(data.localizacoes[0].latitude, null);
    await saveEmployee({ ...body, status: "inativo" }, employee.id);
    await assert.rejects(login("ana", "1234", "employee"));
    const removable = await saveEmployee({
      ...body,
      identificador: "bia",
      email: "bia@example.com",
    });
    await removeEmployee(removable.id);
    assert.equal((await api.get("/employees")).length, 1);
    const persisted = JSON.parse(await readFile(file, "utf8"));
    assert.equal(persisted.employees[0].status, "inativo");
    assert.equal(persisted.timeRecords.length, 1);
  } finally {
    globalThis.fetch = nativeFetch;
    if (server.exitCode === null) {
      const stopped = new Promise((resolve) => server.once("exit", resolve));
      server.kill();
      await stopped;
    }
    await rm(dir, { recursive: true, force: true });
  }
});
