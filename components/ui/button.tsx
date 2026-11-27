import Link from "next/link";
import type { ComponentProps } from "react";

export type ButtonVariant = "primary" | "plank" | "danger";

const variantClass: Record<ButtonVariant, string> = {
  primary: "btn",
  plank: "btn btn-plank",
  danger: "btn btn-danger",
};

type ButtonProps = ComponentProps<"button"> & { variant?: ButtonVariant };

/**
 * Lantern-lit sign (primary), wooden plank (plank) or mulled-wine red (danger).
 * Styles live in globals.css (.btn), so the market theme can recolour them.
 */
export function Button({ variant = "primary", className = "", type = "button", ...props }: ButtonProps) {
  return <button type={type} className={`${variantClass[variant]} ${className}`} {...props} />;
}

type ButtonLinkProps = ComponentProps<typeof Link> & { variant?: ButtonVariant };

/** A link that looks like a button: for navigation, never for actions. */
export function ButtonLink({ variant = "primary", className = "", ...props }: ButtonLinkProps) {
  return <Link className={`${variantClass[variant]} ${className}`} {...props} />;
}
