import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";

interface SiteHeaderProps {
  /** What goes on the right side. */
  children?: ReactNode;
}

export function SiteHeader({ children }: SiteHeaderProps) {
  return (
    <header className="page-gutter flex h-14 items-center justify-between md:h-18">
      <Link to="/" className="flex h-11 items-center">
        <img
          src="/brand/logo.svg"
          alt="Ritmo"
          width={94}
          height={37}
          className="h-auto w-19 md:w-24"
        />
      </Link>

      {children}
    </header>
  );
}
