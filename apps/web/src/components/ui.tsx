import { useEffect, useRef, type InputHTMLAttributes, type ReactNode } from 'react';
import type { ApiErrorDetail } from '../api.ts';

const MAX_VISIBLE_ERRORS = 20;

export function ErrorList({ errors }: { errors: readonly ApiErrorDetail[] }) {
  if (errors.length === 0) return null;
  const hidden = errors.length - MAX_VISIBLE_ERRORS;
  return (
    <ul className="errors" role="alert">
      {errors.slice(0, MAX_VISIBLE_ERRORS).map((error, i) => (
        <li key={i}>
          {error.line !== undefined && <strong>Line {error.line}: </strong>}
          {error.message}
        </li>
      ))}
      {hidden > 0 && <li>And {hidden} more.</li>}
    </ul>
  );
}

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <header className="modal-header">
        <h2>{title}</h2>
        <button type="button" className="quiet" onClick={onClose}>
          Close
        </button>
      </header>
      {children}
    </dialog>
  );
}

type FieldProps = InputHTMLAttributes<HTMLInputElement> & { label: string; name: string };

export function Field({ label, ...input }: FieldProps) {
  return (
    <label className="field">
      <span>{label}</span>
      <input required {...input} />
    </label>
  );
}

/** A size in centimetres. */
export function CmField(props: FieldProps) {
  return <Field type="number" min={0.1} step="any" inputMode="decimal" {...props} label={`${props.label} (cm)`} />;
}

export function SelectField({
  label,
  name,
  options,
  defaultValue,
}: {
  label: string;
  name: string;
  options: readonly string[];
  defaultValue?: string | undefined;
}) {
  return (
    <label className="field">
      <span>{label}</span>
      <select name={name} defaultValue={defaultValue}>
        {options.map((option) => (
          <option key={option} value={option}>
            {capitalize(option)}
          </option>
        ))}
      </select>
    </label>
  );
}

export function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function textValue(form: FormData, name: string): string {
  return String(form.get(name) ?? '');
}

export function numberValue(form: FormData, name: string): number {
  return Number(form.get(name));
}
