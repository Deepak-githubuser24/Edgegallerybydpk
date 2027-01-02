/**
 * Detects whether the app is running inside a standalone Capacitor native shell
 * (Android/iOS APK), where relative `/api/*` requests fall through to `index.html`
 * instead of reaching a backend Express server.
 */
export function isCapacitorNativeApp(): boolean {
  if (typeof window === "undefined") return false;
  const cap = (window as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
  if (typeof cap?.isNativePlatform === "function") {
    return Boolean(cap.isNativePlatform());
  }
  return false;
}

/**
 * Safely parses JSON from a `fetch` response without throwing cryptic
 * `Unexpected token '<', "<!doctype "... is not valid JSON` errors when an
 * offline APK serves its SPA fallback HTML for missing `/api/*` routes.
 */
export async function safeParseJsonResponse<T>(
  res: Response,
  fallbackMessage: string,
): Promise<T> {
  const contentType = res.headers.get("content-type") ?? "";
  if (contentType.toLowerCase().includes("application/json")) {
    return (await res.json()) as T;
  }
  const raw = await res.text();
  const trimmed = raw.trimStart();
  if (trimmed.startsWith("<")) {
    throw new Error(fallbackMessage);
  }
  try {
    return JSON.parse(trimmed) as T;
  } catch {
    throw new Error(fallbackMessage);
  }
}

/**
 * Validates that an external link uses an explicit http/https scheme before
 * binding it to an anchor href, blocking javascript:, data:, or malformed URLs.
 */
export function sanitizeExternalUrl(rawUrl: string): string | null {
  if (!rawUrl || typeof rawUrl !== "string") return null;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.href;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Pure recursive-descent arithmetic evaluator supporting +, -, *, /, %, ^,
 * unary +/-, decimals, and parentheses without using eval or new Function.
 * Bounds exponentiation and nesting depth to avoid runaway CPU/memory usage.
 */
export function safeEvaluateArithmetic(expression: string): number {
  const src = String(expression ?? "").trim();
  if (!src || src.length > 200) {
    throw new Error("Only basic arithmetic expressions are supported.");
  }
  if (!/^[0-9+\-*/().%\s^]+$/.test(src)) {
    throw new Error("Only basic arithmetic expressions are supported.");
  }

  let pos = 0;
  let depth = 0;
  const MAX_DEPTH = 32;

  const skipWs = () => {
    while (pos < src.length && /\s/.test(src[pos])) pos += 1;
  };

  const parseExpression = (): number => {
    let left = parseTerm();
    for (;;) {
      skipWs();
      const ch = src[pos];
      if (ch === "+" || ch === "-") {
        pos += 1;
        const right = parseTerm();
        left = ch === "+" ? left + right : left - right;
      } else {
        break;
      }
    }
    return left;
  };

  const parseTerm = (): number => {
    let left = parseUnary();
    for (;;) {
      skipWs();
      const ch = src[pos];
      if (ch === "*" || ch === "/" || ch === "%") {
        pos += 1;
        const right = parseUnary();
        if (ch === "*") left *= right;
        else if (ch === "/") {
          if (right === 0) throw new Error("Division by zero is not allowed.");
          left /= right;
        } else {
          if (right === 0) throw new Error("Modulo by zero is not allowed.");
          left %= right;
        }
      } else {
        break;
      }
    }
    return left;
  };

  const parseUnary = (): number => {
    skipWs();
    if (src[pos] === "+") {
      pos += 1;
      return parseUnary();
    }
    if (src[pos] === "-") {
      pos += 1;
      return -parseUnary();
    }
    return parsePower();
  };

  const parsePower = (): number => {
    const base = parsePrimary();
    skipWs();
    if (src[pos] === "^") {
      pos += 1;
      const exp = parseUnary();
      if (Math.abs(exp) > 100 || (Math.abs(base) > 1e6 && Math.abs(exp) > 6)) {
        throw new Error("Exponent is too large to evaluate safely.");
      }
      return Math.pow(base, exp);
    }
    return base;
  };

  const parsePrimary = (): number => {
    skipWs();
    if (src[pos] === "(") {
      depth += 1;
      if (depth > MAX_DEPTH) {
        throw new Error("Expression is nested too deeply.");
      }
      pos += 1;
      const val = parseExpression();
      skipWs();
      if (src[pos] !== ")") {
        throw new Error("Unmatched parenthesis in expression.");
      }
      pos += 1;
      depth -= 1;
      return val;
    }
    const start = pos;
    let seenDot = false;
    while (pos < src.length) {
      const c = src[pos];
      if (c >= "0" && c <= "9") {
        pos += 1;
      } else if (c === "." && !seenDot) {
        seenDot = true;
        pos += 1;
      } else {
        break;
      }
    }
    if (pos === start || (pos === start + 1 && src[start] === ".")) {
      throw new Error("Invalid arithmetic expression.");
    }
    const num = Number(src.slice(start, pos));
    if (!Number.isFinite(num)) {
      throw new Error("Expression did not evaluate to a finite number.");
    }
    return num;
  };

  const value = parseExpression();
  skipWs();
  if (pos !== src.length) {
    throw new Error("Invalid trailing characters in expression.");
  }
  if (!Number.isFinite(value)) {
    throw new Error("Expression did not evaluate to a finite number.");
  }
  return Math.round(value * 1_000_000) / 1_000_000;
}

