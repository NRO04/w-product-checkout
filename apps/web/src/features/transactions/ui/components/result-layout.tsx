import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";

type ResultTone = "pending" | "success" | "failure";

const TONES: Record<ResultTone, { panel: string; logo: string }> = {
  pending: { panel: "bg-surface text-ink", logo: "/brand/logo.svg" },
  success: { panel: "bg-coral text-ink", logo: "/brand/logo-on-coral.svg" },
  failure: { panel: "bg-ink text-white", logo: "/brand/logo-on-ink.svg" },
};

interface ResultLayoutProps {
  tone: ResultTone;
  title: string;
  children: ReactNode;
}

/** The result in big letters, and its details next to it, or below on a phone. */
export function ResultLayout({ tone, title, children }: ResultLayoutProps) {
  const { panel, logo } = TONES[tone];

  return (
    <main className="flex min-h-dvh bg-line text-ink md:items-center md:justify-center md:p-12">
      <div className="flex w-full flex-col overflow-hidden bg-white md:grid md:min-h-154 md:max-w-230 md:grid-cols-[5fr_6fr] md:rounded-2xl">
        <div className={`flex min-h-65 flex-col justify-between gap-8 p-5 md:p-9 ${panel}`}>
          <Link to="/" className="flex h-11 items-center self-start">
            <img src={logo} alt="Ritmo" width={94} height={37} className="h-auto w-19" />
          </Link>
          {tone === "pending" && (
            <img src="/brand/loader.svg" alt="" width={94} height={24} className="w-38" />
          )}
          {/* A screen reader says it when the payment finishes. */}
          <div role="alert">
            <h1 className="text-display">{title}</h1>
          </div>
        </div>

        <div className="flex flex-1 flex-col gap-5 p-5 md:justify-center md:gap-6 md:p-9">
          {children}
        </div>
      </div>
    </main>
  );
}
