import type { ComponentProps } from "react";

type Variant = "primary" | "text";
const classes = {primary: "rw-primary", text: "ws-text"};

function actionClass(variant?: Variant, className?: string) {
  return [variant && classes[variant], className].filter(Boolean).join(" ") || undefined;
}

export function Button({variant, className, ...props}: ComponentProps<"button"> & {variant?: Variant}) {
  return <button className={actionClass(variant, className)} {...props}/>;
}

export function ButtonLink({variant = "primary", className, ...props}: ComponentProps<"a"> & {variant?: Variant}) {
  return <a className={actionClass(variant, className)} {...props}/>;
}
