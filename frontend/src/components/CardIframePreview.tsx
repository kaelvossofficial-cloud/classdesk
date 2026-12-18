"use client";

import { useMemo } from "react";

interface CardIframePreviewProps {
  html: string;
  paperSize: "A4" | "A5" | "A5_2UP";
  loading?: boolean;
  scale?: number;
}

export function CardIframePreview({ html, paperSize, loading = false, scale = 0.62 }: CardIframePreviewProps) {
  // Natural CSS pixel dimensions at 96 DPI: A4 = 794x1123, A5 = 559x794
  const dims = useMemo(() => {
    if (paperSize === "A5" || paperSize === "A5_2UP") {
      return { width: 559, height: 794 };
    }
    return { width: 794, height: 1123 };
  }, [paperSize]);

  const scaledW = Math.round(dims.width * scale);
  const scaledH = Math.round(dims.height * scale);

  return (
    <div className="flex flex-col items-center">
      <div
        className="relative overflow-hidden rounded-[4px] border border-[#D6D0C4] bg-white shadow-[0_8px_28px_rgba(27,25,23,0.08)]"
        style={{ width: `${scaledW}px`, height: `${scaledH}px` }}
      >
        {loading && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-white/75 text-xs font-medium text-[#6B655E]">
            Updating card preview…
          </div>
        )}
        {html ? (
          <iframe
            title="Live Result Card Preview"
            srcDoc={html}
            style={{
              width: `${dims.width}px`,
              height: `${dims.height}px`,
              transform: `scale(${scale})`,
              transformOrigin: "top left",
              border: 0,
              background: "#FFFFFF",
              display: "block",
            }}
          />
        ) : (
          <div className="flex h-full items-center justify-center p-6 text-center text-sm text-[#6B655E]">
            Preview will appear here once student data is loaded.
          </div>
        )}
      </div>
      {paperSize === "A5_2UP" && (
        <p className="mt-2 text-xs text-[#6B655E]">
          Single A5 card shown · Combined PDF pairs 2 cards per landscape A4 sheet with a center cut guide.
        </p>
      )}
    </div>
  );
}
