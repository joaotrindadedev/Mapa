import { useEffect, useId, useRef } from "react";
export function Field({ label, children, ...props }) {
  const id = useId();
  return (
    <label className="field" htmlFor={id}>
      <span id={id + "-label"}>{label}</span>
      {children ? (
        <select id={id} aria-labelledby={id + "-label"} {...props}>
          {children}
        </select>
      ) : (
        <input id={id} {...props} />
      )}
    </label>
  );
}
export function Notice({ children, success = false }) {
  return children ? (
    <div
      className={`notice ${success ? "success" : ""}`}
      role={success ? "status" : "alert"}
    >
      {children}
    </div>
  ) : null;
}
export function PageTitle({
  eyebrow = "ESPAÇO DE GESTÃO",
  title,
  description,
  children,
}) {
  return (
    <div className="page-title">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        <p className="muted">{description}</p>
      </div>
      {children}
    </div>
  );
}
export function LoadState({ loading, error, retry }) {
  return loading ? (
    <div className="panel empty" role="status">
      Carregando informações…
    </div>
  ) : error ? (
    <div className="panel">
      <Notice>{error}</Notice>
      <button onClick={retry}>Tentar novamente</button>
    </div>
  ) : null;
}
export function Badge({ children, tone = "" }) {
  return <span className={`badge ${tone}`}>{children}</span>;
}
export function Empty({ children = "Nenhum registro encontrado." }) {
  return (
    <div className="empty">
      <span className="empty-icon" aria-hidden="true">
        ○
      </span>
      <h3>{children}</h3>
      <p className="muted">
        As informações aparecerão aqui quando estiverem disponíveis.
      </p>
    </div>
  );
}
export function Dialog({ title, children, onClose }) {
  const ref = useRef(null);
  useEffect(() => {
    const node = ref.current;
    node.showModal();
    return () => node.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className="dialog"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      aria-labelledby="dialog-title"
    >
      <div className="dialog-head">
        <h2 id="dialog-title">{title}</h2>
        <button className="icon-button" onClick={onClose} aria-label="Fechar">
          ×
        </button>
      </div>
      {children}
    </dialog>
  );
}
export function Pagination({ page, count, onChange, size = 8 }) {
  const pages = Math.max(1, Math.ceil(count / size));
  const current = Math.min(page, pages);
  return (
    <div className="pagination">
      <span>
        {count} resultado{count === 1 ? "" : "s"} · página {current} de {pages}
      </span>
      <div className="actions">
        <button
          className="secondary"
          disabled={current <= 1}
          onClick={() => onChange(current - 1)}
        >
          Anterior
        </button>
        <button
          className="secondary"
          disabled={current >= pages}
          onClick={() => onChange(current + 1)}
        >
          Próxima
        </button>
      </div>
    </div>
  );
}
