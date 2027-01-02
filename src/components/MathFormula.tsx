import katex from "katex";
import { useMemo } from "react";

interface MathFormulaProps {
  latex: string;
  displayMode?: boolean;
  className?: string;
}

/**
 * Safe, 100% offline KaTeX formula renderer (MIT license).
 * Uses `trust: false` and `throwOnError: false` so malformed expressions never crash the UI.
 */
export function MathFormula({ latex, displayMode = false, className = "" }: MathFormulaProps) {
  const html = useMemo(
    () =>
      katex.renderToString(latex, {
        displayMode,
        throwOnError: false,
        trust: false,
        strict: "ignore",
      }),
    [latex, displayMode],
  );

  return (
    <span
      className={className}
      // KaTeX generates sanitized math markup locally with trust: false
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
