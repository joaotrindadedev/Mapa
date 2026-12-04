import { useState } from "react";
import { saveEmployee } from "../services/api";
import { Dialog, Field, Notice } from "./UI";
export default function Modal({ employee, data, onClose, onSaved }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const body = Object.fromEntries(new FormData(event.currentTarget));
    try {
      await saveEmployee(body, employee?.id);
      await onSaved(
        employee ? "Cadastro atualizado." : "Funcionário cadastrado.",
      );
      onClose();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog
      title={employee ? "Editar funcionário" : "Uma nova pessoa na equipe"}
      onClose={() => {
        if (!busy) onClose();
      }}
    >
      <p className="muted">
        Dados profissionais e acesso ao portal do funcionário.
      </p>
      <Notice>{error}</Notice>
      <form onSubmit={submit}>
        <div className="form-grid">
          <Field
            label="Nome completo"
            name="nome"
            required
            minLength={3}
            maxLength={160}
            defaultValue={employee?.nome}
          />
          <Field
            label="Identificador interno (único)"
            name="identificador"
            required
            pattern="[a-zA-Z0-9._\-]{3,40}"
            maxLength={40}
            defaultValue={employee?.identificador}
          />
          <Field
            label="E-mail"
            type="email"
            name="email"
            required
            maxLength={160}
            defaultValue={employee?.email}
          />
          <Field
            label="Telefone"
            type="tel"
            name="telefone"
            maxLength={25}
            defaultValue={employee?.telefone}
          />
          <Field
            label="Cargo"
            name="cargo"
            required
            maxLength={160}
            defaultValue={employee?.cargo}
          />
          <Field
            label="Departamento"
            name="departmentId"
            required
            defaultValue={employee?.departmentId || ""}
          >
            <option value="">Selecione</option>
            {data.departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.nome}
              </option>
            ))}
          </Field>
          <Field
            label="Obra / local de trabalho"
            name="obraId"
            defaultValue={employee?.obraId || ""}
          >
            <option value="">Sem vínculo</option>
            {data.obras.map((o) => (
              <option key={o.id} value={o.id}>
                {o.nome}
              </option>
            ))}
          </Field>
          <Field
            label="Jornada"
            name="scheduleId"
            required
            defaultValue={employee?.scheduleId || ""}
          >
            <option value="">Selecione</option>
            {data.schedules.map((s) => (
              <option key={s.id} value={s.id}>
                {s.nome} · intervalo {s.intervaloMinutos}min
              </option>
            ))}
          </Field>
          <Field
            label="Data de admissão"
            name="admissao"
            type="date"
            required
            defaultValue={employee?.admissao}
          />
          <Field
            label="Situação"
            name="status"
            defaultValue={employee?.status || "ativo"}
          >
            <option value="ativo">Ativo</option>
            <option value="inativo">Inativo</option>
          </Field>
          <Field
            label={
              employee
                ? "Nova senha (opcional)"
                : "Senha de demonstração (mín. 4 caracteres)"
            }
            name="password"
            type="password"
            minLength={4}
            maxLength={128}
            required={!employee}
            autoComplete="new-password"
          />
        </div>
        <div className="dialog-actions">
          <button
            type="button"
            className="secondary"
            disabled={busy}
            onClick={onClose}
          >
            Cancelar
          </button>
          <button disabled={busy}>
            {busy ? "Salvando…" : "Salvar funcionário"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
