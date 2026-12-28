import type { ReactNode } from "react";
import { SiteHeader } from "./site-header";

interface MessagePageProps {
  title: string;
  text: string;
  /** What the user can do now. */
  children: ReactNode;
}

/** A page that only has something to say, like that a product doesn't exist. */
export function MessagePage({ title, text, children }: MessagePageProps) {
  return (
    <>
      <SiteHeader />

      <main className="page-gutter flex min-h-[calc(100dvh-3.5rem)] flex-col justify-center gap-5 bg-surface text-ink md:min-h-[calc(100dvh-4.5rem)] md:items-center md:text-center">
        <h1 className="max-w-120 text-title">{title}</h1>
        <p className="max-w-105 text-body">{text}</p>
        {children}
      </main>
    </>
  );
}
