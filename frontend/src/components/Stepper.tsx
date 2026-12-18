"use client";

import Link from "next/link";
import { Building2, Check, FileSpreadsheet, Image as ImageIcon, LayoutTemplate, Printer } from "lucide-react";

const STEPS = [
  { num: 1, key: "school", label: "School Info", href: "/studio/school", icon: Building2, requiresBatch: false },
  { num: 2, key: "upload", label: "Upload Sheet", href: "/studio/upload", icon: FileSpreadsheet, requiresBatch: false },
  { num: 3, key: "students", label: "Photos & Edit", href: "/studio/students", icon: ImageIcon, requiresBatch: true },
  { num: 4, key: "design", label: "Templates", href: "/studio/design", icon: LayoutTemplate, requiresBatch: true },
  { num: 5, key: "export", label: "Preview & Export", href: "/studio/export", icon: Printer, requiresBatch: true },
] as const;

interface StepperProps {
  currentStep: 1 | 2 | 3 | 4 | 5;
  batchId?: string | null;
}

export function Stepper({ currentStep, batchId }: StepperProps) {
  return (
    <nav aria-label="Result card studio progress" className="w-full overflow-x-auto">
      <ol className="flex min-w-[640px] items-center justify-between gap-2">
        {STEPS.map((step, idx) => {
          const isCurrent = step.num === currentStep;
          const isCompleted = step.num < currentStep;
          const disabled = step.requiresBatch && !batchId;
          const href = batchId ? `${step.href}?batch=${encodeURIComponent(batchId)}` : step.href;
          const Icon = step.icon;

          return (
            <li key={step.key} className="flex flex-1 items-center">
              {disabled ? (
                <div
                  className="flex flex-1 items-center gap-2.5 rounded-md border border-[#E4DFD7] bg-[#FAF8F5] px-3 py-2 text-[#6B655E] opacity-55"
                  aria-disabled="true"
                >
                  <span className="tabular-nums flex h-6 w-6 shrink-0 items-center justify-center rounded border border-[#E4DFD7] bg-white text-xs font-semibold">
                    {step.num}
                  </span>
                  <span className="truncate text-xs font-medium">{step.label}</span>
                </div>
              ) : (
                <Link
                  href={href}
                  aria-current={isCurrent ? "step" : undefined}
                  className={`studio-transition flex flex-1 items-center gap-2.5 rounded-md border px-3 py-2 ${
                    isCurrent
                      ? "border-[#14532D] bg-[#14532D] text-white"
                      : isCompleted
                        ? "border-[#D6D0C4] bg-white text-[#1B1917] hover:border-[#14532D]"
                        : "border-[#E4DFD7] bg-white text-[#6B655E] hover:border-[#14532D] hover:text-[#1B1917]"
                  }`}
                >
                  <span
                    className={`tabular-nums flex h-6 w-6 shrink-0 items-center justify-center rounded text-xs font-semibold ${
                      isCurrent
                        ? "bg-white/15 text-white"
                        : isCompleted
                          ? "bg-[#14532D]/10 text-[#14532D]"
                          : "bg-[#FAF8F5] text-[#6B655E]"
                    }`}
                  >
                    {isCompleted ? <Check className="h-3.5 w-3.5 text-[#B48420]" strokeWidth={2.5} /> : <Icon className="h-3.5 w-3.5" />}
                  </span>
                  <span className="truncate text-xs font-semibold">{step.label}</span>
                </Link>
              )}
              {idx < STEPS.length - 1 && (
                <div className="mx-1.5 h-px w-3 shrink-0 bg-[#E4DFD7]" aria-hidden="true" />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
