import type { ComponentPropsWithoutRef } from "react";

export function Card({as: Surface = "section", className = "", ...props}: ComponentPropsWithoutRef<"section"> & {as?: "section" | "article" | "div"}) {
  return <Surface className={("rw-card " + className).trim()} {...props}/>;
}
