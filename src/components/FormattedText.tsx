import { Check, Copy } from "lucide-react";
import { useState, type ReactNode } from "react";

interface FormattedTextProps {
  content: string;
}

function CodeBlock({ language, code }: { language: string; code: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    void navigator.clipboard?.writeText(code).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    });
  };

  return (
    <div className="my-3 overflow-hidden rounded-lg border border-[#E4E7EC] bg-[#F8FAFC] dark:border-[#2A313D] dark:bg-[#0D1117]">
      <div className="flex items-center justify-between border-b border-[#E4E7EC] px-3 py-1.5 text-xs text-[#5F6368] dark:border-[#2A313D] dark:text-[#9AA5B4]">
        <span className="font-mono">{language || "code"}</span>
        <button
          type="button"
          onClick={handleCopy}
          aria-label="Copy code block"
          className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-xs font-medium text-[#475467] transition-colors hover:bg-[#EAECF0] hover:text-[#111827] dark:text-[#9AA5B4] dark:hover:bg-[#1E2530] dark:hover:text-[#F1F5F9]"
        >
          {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          <span>{copied ? "Copied" : "Copy"}</span>
        </button>
      </div>
      <pre className="overflow-x-auto p-3 font-mono text-[13px] leading-relaxed text-[#1E293B] dark:text-[#E6EDF3]">
        <code>{code}</code>
      </pre>
    </div>
  );
}

function renderInline(text: string): ReactNode[] {
  const tokens: ReactNode[] = [];
  const regex = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\(https?:\/\/[^)]+\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(text.slice(lastIndex, match.index));
    }
    const raw = match[0];
    if (raw.startsWith("**") && raw.endsWith("**")) {
      tokens.push(
        <strong key={key++} className="font-semibold text-[#111827] dark:text-[#F8FAFC]">
          {raw.slice(2, -2)}
        </strong>,
      );
    } else if (raw.startsWith("`") && raw.endsWith("`")) {
      tokens.push(
        <code
          key={key++}
          className="rounded bg-[#EEF2F6] px-1.5 py-0.5 font-mono text-[0.88em] text-[#1E293B] dark:bg-[#1E2633] dark:text-[#E2E8F0]"
        >
          {raw.slice(1, -1)}
        </code>,
      );
    } else {
      const linkMatch = /^\[([^\]]+)\]\((https?:\/\/[^)]+)\)$/.exec(raw);
      if (linkMatch) {
        tokens.push(
          <a
            key={key++}
            href={linkMatch[2]}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#1A73E8] underline decoration-[#1A73E8]/35 underline-offset-2 hover:decoration-[#1A73E8] dark:text-[#6BA5FF] dark:decoration-[#6BA5FF]/40"
          >
            {linkMatch[1]}
          </a>,
        );
      } else {
        tokens.push(raw);
      }
    }
    lastIndex = match.index + raw.length;
  }

  if (lastIndex < text.length) {
    tokens.push(text.slice(lastIndex));
  }
  return tokens;
}

export function FormattedText({ content }: FormattedTextProps) {
  const parts = content.split(/(```[\s\S]*?```)/g);

  return (
    <div className="space-y-2.5 text-[14.5px] leading-relaxed text-[#1F2937] dark:text-[#DDE4EE]">
      {parts.map((part, partIdx) => {
        if (part.startsWith("```") && part.endsWith("```")) {
          const inner = part.slice(3, -3);
          const firstNewline = inner.indexOf("\n");
          const language = firstNewline >= 0 ? inner.slice(0, firstNewline).trim() : "";
          const code = firstNewline >= 0 ? inner.slice(firstNewline + 1) : inner;
          return <CodeBlock key={partIdx} language={language} code={code.replace(/\n$/, "")} />;
        }

        const lines = part.split("\n");
        const blocks: ReactNode[] = [];
        let listItems: string[] = [];
        let orderedItems: string[] = [];
        let blockKey = 0;

        const flushLists = () => {
          if (listItems.length > 0) {
            blocks.push(
              <ul key={`ul-${blockKey++}`} className="list-disc space-y-1 pl-5">
                {listItems.map((item, idx) => (
                  <li key={idx}>{renderInline(item)}</li>
                ))}
              </ul>,
            );
            listItems = [];
          }
          if (orderedItems.length > 0) {
            blocks.push(
              <ol key={`ol-${blockKey++}`} className="list-decimal space-y-1 pl-5">
                {orderedItems.map((item, idx) => (
                  <li key={idx}>{renderInline(item)}</li>
                ))}
              </ol>,
            );
            orderedItems = [];
          }
        };

        for (const rawLine of lines) {
          const line = rawLine.trim();
          if (!line) {
            flushLists();
            continue;
          }
          if (/^[-*]\s+/.test(line)) {
            if (orderedItems.length > 0) flushLists();
            listItems.push(line.replace(/^[-*]\s+/, ""));
            continue;
          }
          if (/^\d+\.\s+/.test(line)) {
            if (listItems.length > 0) flushLists();
            orderedItems.push(line.replace(/^\d+\.\s+/, ""));
            continue;
          }
          flushLists();
          if (/^###\s+/.test(line)) {
            blocks.push(
              <h4
                key={`h4-${blockKey++}`}
                className="pt-1 text-sm font-semibold text-[#111827] dark:text-[#F8FAFC]"
              >
                {renderInline(line.replace(/^###\s+/, ""))}
              </h4>,
            );
          } else if (/^##\s+/.test(line) || /^#\s+/.test(line)) {
            blocks.push(
              <h3
                key={`h3-${blockKey++}`}
                className="pt-1 text-[15.5px] font-semibold text-[#111827] dark:text-[#F8FAFC]"
              >
                {renderInline(line.replace(/^#{1,2}\s+/, ""))}
              </h3>,
            );
          } else {
            blocks.push(<p key={`p-${blockKey++}`}>{renderInline(line)}</p>);
          }
        }
        flushLists();
        return <div key={partIdx} className="space-y-2">{blocks}</div>;
      })}
    </div>
  );
}
