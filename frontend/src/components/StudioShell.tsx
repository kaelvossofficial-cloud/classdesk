"use client";

import Link from "next/link";
import { BookOpenCheck, ChevronLeft } from "lucide-react";
import { Stepper } from "./Stepper";

interface StudioShellProps {
  currentStep: 1 | 2 | 3 | 4 | 5;
  batchId?: string | null;
  batchLabel?: string | null;
  title: string;
  subtitle: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}

export function StudioShell({
  currentStep,
  batchId,
  batchLabel,
  title,
  subtitle,
  actions,
  children,
}: StudioShellProps) {
  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#1B1917]">
      <header className="border-b border-[#E4DFD7] bg-white">
        <div className="mx-auto flex max-w-[1280px] flex-col gap-3 px-6 py-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-4">
              <Link
                href="/"
                className="studio-transition inline-flex items-center gap-2 text-sm font-medium text-[#6B655E] hover:text-[#1B1917]"
              >
                <ChevronLeft className="h-4 w-4" />
                <span>Dashboard</span>
              </Link>
              <span className="h-4 w-px bg-[#E4DFD7]" aria-hidden="true" />
              <Link href="/" className="inline-flex items-center gap-2">
                <BookOpenCheck className="h-5 w-5 text-[#14532D]" />
                <span className="font-display text-lg font-semibold text-[#1B1917]">ClassDesk</span>
              </Link>
              {batchLabel && (
                <span className="rounded border border-[#E4DFD7] bg-[#FAF8F5] px-2.5 py-0.5 text-xs font-medium text-[#6B655E]">
                  {batchLabel}
                </span>
              )}
            </div>
            <div className="text-xs text-[#6B655E]">Editorial Result Card Studio</div>
          </div>

          <Stepper currentStep={currentStep} batchId={batchId} />
        </div>
      </header>

      <main className="mx-auto max-w-[1280px] px-6 py-7">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-[#E4DFD7] pb-5">
          <div>
            <h1 className="font-display text-3xl font-semibold text-[#1B1917]">{title}</h1>
            <p className="mt-1.5 text-sm text-[#6B655E]">{subtitle}</p>
          </div>
          {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
        </div>

        {children}
      </main>
    </div>
  );
}
