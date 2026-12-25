import type { ComponentProps } from "react";

export function FormField(props: ComponentProps<"label">) {
  return <label {...props}/>;
}
