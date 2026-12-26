// Text controls. These replace the `.input` class that used to live in
// globals.css — same look, but typed, themeable through the design tokens, and
// able to show an invalid state.
import type { ComponentProps } from 'react';
import { cn } from '@/lib/cn';

const BASE =
  'w-full rounded-lg border bg-surface px-3 py-2.5 text-base text-foreground ' +
  'outline-none transition-shadow placeholder:text-muted ' +
  'focus:border-brand-light focus:shadow-[0_0_0_3px_rgb(139_92_246/0.2)] ' +
  'disabled:cursor-not-allowed disabled:opacity-60';

function ring(invalid?: boolean) {
  return invalid ? 'border-danger' : 'border-hairline-strong';
}

export function Input({
  invalid,
  className,
  ...props
}: ComponentProps<'input'> & { invalid?: boolean }) {
  return (
    <input
      aria-invalid={invalid || undefined}
      className={cn(BASE, ring(invalid), className)}
      {...props}
    />
  );
}

export function Textarea({
  invalid,
  className,
  ...props
}: ComponentProps<'textarea'> & { invalid?: boolean }) {
  return (
    <textarea
      aria-invalid={invalid || undefined}
      className={cn(BASE, ring(invalid), 'resize-y', className)}
      {...props}
    />
  );
}

export function Select({
  invalid,
  className,
  children,
  ...props
}: ComponentProps<'select'> & { invalid?: boolean }) {
  return (
    <select
      aria-invalid={invalid || undefined}
      // No appearance-none: stripping the native arrow leaves a control that
      // looks like a text input, and the platform picker is the better mobile
      // experience anyway.
      className={cn(BASE, ring(invalid), 'pr-2', className)}
      {...props}
    >
      {children}
    </select>
  );
}
