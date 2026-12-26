// Label + control + inline error, as one component. Create Listing, Edit
// Profile, and Login each had their own near-identical Field/FieldLabel/
// FieldError trio; this is the single version.
import { useId } from 'react';
import { cn } from '@/lib/cn';

export function FieldError({ message }: { message?: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="mt-1 text-sm text-danger">
      {message}
    </p>
  );
}

export function Field({
  label,
  hint,
  error,
  htmlFor,
  className,
  children,
}: {
  label: string;
  hint?: string;
  error?: string | null;
  /** Set when the control has its own id; otherwise the label wraps the control. */
  htmlFor?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn('flex flex-col', className)}>
      <label
        htmlFor={htmlFor}
        className="mb-1.5 block text-sm font-medium text-foreground"
      >
        {label}
      </label>
      {children}
      {hint && !error && <p className="mt-1 text-xs text-muted">{hint}</p>}
      <FieldError message={error} />
    </div>
  );
}

/**
 * Field that generates and wires its own control id, so callers don't have to
 * invent unique strings. `children` receives the id to spread onto the control.
 */
export function AutoField({
  label,
  hint,
  error,
  className,
  children,
}: {
  label: string;
  hint?: string;
  error?: string | null;
  className?: string;
  children: (id: string) => React.ReactNode;
}) {
  const id = useId();
  return (
    <Field label={label} hint={hint} error={error} htmlFor={id} className={className}>
      {children(id)}
    </Field>
  );
}
