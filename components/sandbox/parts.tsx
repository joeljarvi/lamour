"use client";

import { Component, Suspense, type ReactNode } from "react";
import { cn } from "@/lib/utils";

// Building blocks of the sandbox page ("/sandbox")

export function Section({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className="flex scroll-mt-5 flex-col gap-y-10 pb-30">
      <h2 className="border-b border-foreground pb-2 font-baskervilleNeoText text-6">
        {title}
      </h2>
      {children}
    </section>
  );
}

// One that can't render shows why, without taking the page with it
class Catch extends Component<
  { children: ReactNode },
  { error: Error | null }
> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  render() {
    return this.state.error ? (
      <p className="font-baskervilleNeoText text-1 text-destructive">
        Couldn&apos;t render: {this.state.error.message}
      </p>
    ) : (
      this.props.children
    );
  }
}

// A component under its name. `frame`: in a box of its own (a height
// class), for those fixed to the screen or filling it: transform-gpu makes
// the box what "fixed" is measured from, so they stay in it
export function Specimen({
  name,
  note,
  frame,
  dark = false,
  className,
  children,
}: {
  name: string;
  note?: string;
  frame?: string;
  dark?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-y-3">
      <p className="font-baskervilleNeoText text-1 text-neutral-500">
        {name}
        {note && <span className="italic"> — {note}</span>}
      </p>
      <div
        className={cn(
          "min-w-0",
          frame &&
            `relative isolate transform-gpu overflow-auto border border-neutral-200 ${frame}`,
          dark && "bg-foreground text-background",
          className,
        )}
      >
        <Catch>
          <Suspense fallback="…">{children}</Suspense>
        </Catch>
      </div>
    </div>
  );
}
