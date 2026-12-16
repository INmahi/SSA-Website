"use client";
import { useFormStatus } from "react-dom";
import type { ButtonHTMLAttributes, ReactNode } from "react";

import { buttonClass, type Variant } from "./button-class";

/** Submit button that shows a spinner and blocks double submits while its form is pending. */
export function SubmitButton({
  children,
  pendingText,
  variant = "primary",
  className = "",
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { pendingText?: ReactNode; variant?: Variant }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" {...rest} disabled={pending || rest.disabled} aria-busy={pending} className={buttonClass(variant, className)}>
      {pending && <span className="spinner" aria-hidden />}
      <span>{pending ? (pendingText ?? children) : children}</span>
    </button>
  );
}
