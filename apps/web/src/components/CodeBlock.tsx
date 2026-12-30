import React, { useState } from "react";
import { Copy, Check } from "lucide-react";
import { useTheme } from "../context/ThemeContext";
import { Button } from "./ui/Button";

interface CodeBlockProps {
  code: string;
  language?: string;
  title?: string;
  showLineNumbers?: boolean;
  className?: string;
}

const KEYWORDS = new Set([
  "import",
  "export",
  "from",
  "const",
  "let",
  "var",
  "await",
  "async",
  "function",
  "class",
  "className",
  "interface",
  "type",
  "new",
  "if",
  "else",
  "return",
  "try",
  "catch",
  "typeof",
  "public",
  "readonly",
  "extends",
  "implements",
  "default",
]);

const BOOLEANS = new Set(["true", "false", "null", "undefined"]);

const GLOBALS = new Set([
  "ProofLog",
  "ProofLogModule",
  "ProofLogError",
  "TimeoutError",
  "NetworkError",
  "AuthenticationError",
  "ValidationError",
  "RateLimitError",
  "ServerError",
  "console",
  "process",
  "env",
  "Math",
  "JSON",
  "Error",
  "Object",
  "Array",
  "Promise",
  "Record",
  "req",
  "res",
  "app",
]);

export function CodeBlock({
  code,
  language = "typescript",
  title,
  showLineNumbers,
  className = "",
}: CodeBlockProps) {
  const { isDark } = useTheme();
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Failed to copy code:", err);
    }
  };

  const lines = code.trim().split("\n");
  const isTerminal =
    language.toLowerCase() === "terminal" ||
    language.toLowerCase() === "bash" ||
    language.toLowerCase() === "sh";

  const displayLineNumbers =
    showLineNumbers ?? (!isTerminal && lines.length > 1);

  return (
    <div
      className={`rounded-xl border border-border overflow-hidden bg-card text-card-foreground ${className}`}
    >
      <div className="flex items-center justify-between gap-3 px-4 py-2 border-b border-border bg-secondary">
        <span className="truncate text-xs font-mono font-medium text-zinc-600 dark:text-zinc-300">
          {title || language}
        </span>
        <Button
          variant="secondary"
          size="sm"
          onClick={handleCopy}
          leftIcon={
            copied ? (
              <Check size={14} strokeWidth={2} className="text-emerald-500" />
            ) : (
              <Copy size={14} strokeWidth={2} />
            )
          }
          className="h-8 shrink-0 px-3 text-[11px] shadow-none"
        >
          {copied ? (
            <span className="text-emerald-500 font-semibold">Copied</span>
          ) : (
            <span>Copy</span>
          )}
        </Button>
      </div>

      {/* Code container */}
      <div
        className={`p-5 overflow-x-auto text-[13px] font-mono leading-6 ${
          isDark ? "text-zinc-300" : "text-zinc-800"
        }`}
      >
        <pre className="font-mono">
          {lines.map((line, idx) => (
            <div key={idx} className="flex min-h-[1.75em]">
              {displayLineNumbers && (
                <span
                  className={`hidden sm:block w-8 shrink-0 text-right pr-4 select-none border-r mr-4 ${
                    isDark
                      ? "text-zinc-400 border-border"
                      : "text-zinc-500 border-border"
                  }`}
                >
                  {idx + 1}
                </span>
              )}
              <span className="min-w-0 flex-1 whitespace-pre-wrap [overflow-wrap:anywhere] sm:whitespace-pre">
                {highlightLine(line, language, isDark)}
              </span>
            </div>
          ))}
        </pre>
      </div>
    </div>
  );
}

function highlightLine(
  line: string,
  language: string,
  isDark: boolean,
): React.ReactNode {
  const lang = language.toLowerCase();

  // Terminal / Bash mode
  if (lang === "terminal" || lang === "bash" || lang === "sh") {
    if (line.trim().startsWith("#")) {
      return <span className="text-zinc-500 dark:text-zinc-400 italic">{line}</span>;
    }

    const tokens: React.ReactNode[] = [];
    let remaining = line;

    // Check leading prompt $
    const promptMatch = remaining.match(/^(\s*)(\$)/);
    if (promptMatch) {
      if (promptMatch[1]) tokens.push(promptMatch[1]);
      tokens.push(
        <span
          key="prompt"
          className={`${isDark ? "text-orange-500" : "text-orange-700"} font-bold select-none`}
        >
          $
        </span>,
      );
      remaining = remaining.slice(promptMatch[0].length);
    }

    const parts = remaining.split(
      /(\b(?:pnpm|npm|yarn|bun|add|install|run|build)\b|@[a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_-]+)*)/g,
    );

    parts.forEach((part, i) => {
      if (
        [
          "pnpm",
          "npm",
          "yarn",
          "bun",
          "add",
          "install",
          "run",
          "build",
        ].includes(part)
      ) {
        tokens.push(
          <span
            key={i}
            className={`${isDark ? "text-blue-400" : "text-blue-600"} font-medium`}
          >
            {part}
          </span>,
        );
      } else if (part.startsWith("@")) {
        tokens.push(
          <span
            key={i}
            className={`${isDark ? "text-emerald-400" : "text-emerald-700"} font-mono font-medium`}
          >
            {part}
          </span>,
        );
      } else {
        tokens.push(
          <span key={i} className={isDark ? "text-zinc-300" : "text-zinc-800"}>
            {part}
          </span>,
        );
      }
    });

    return <>{tokens}</>;
  }

  // Handle single-line comments //
  const commentIndex = line.indexOf("//");
  if (commentIndex !== -1) {
    const codePart = line.slice(0, commentIndex);
    const commentPart = line.slice(commentIndex);
    return (
      <>
        {tokenizeCode(codePart, isDark)}
        <span className="text-zinc-500 dark:text-zinc-400 italic">{commentPart}</span>
      </>
    );
  }

  return tokenizeCode(line, isDark);
}

function tokenizeCode(text: string, isDark: boolean): React.ReactNode {
  if (!text) return null;

  const regex =
    /('(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|`(?:\\.|[^`\\])*`|@[A-Za-z0-9_]+|\b\d+(?:\.\d+)?\b|[A-Za-z0-9_$]+|[^\s\w]+|\s+)/g;

  const matches = text.match(regex);
  if (!matches)
    return (
      <span className={isDark ? "text-zinc-300" : "text-zinc-800"}>{text}</span>
    );

  let searchPos = 0;
  return matches.map((token, idx) => {
    const tokenPos = text.indexOf(token, searchPos);
    if (tokenPos !== -1) searchPos = tokenPos + token.length;

    // 1. Strings ('...', "...", `...`) -> Green
    if (
      (token.startsWith("'") && token.endsWith("'")) ||
      (token.startsWith('"') && token.endsWith('"')) ||
      (token.startsWith("`") && token.endsWith("`"))
    ) {
      return (
        <span
          key={idx}
          className={
            isDark ? "text-emerald-400" : "text-emerald-700 font-medium"
          }
        >
          {token}
        </span>
      );
    }

    // 2. Decorators (@Module) -> Green
    if (token.startsWith("@")) {
      return (
        <span
          key={idx}
          className={`${isDark ? "text-emerald-400" : "text-emerald-700"} font-medium`}
        >
          {token}
        </span>
      );
    }

    // 3. Keywords -> Blue
    if (KEYWORDS.has(token)) {
      return (
        <span
          key={idx}
          className={`${isDark ? "text-blue-400" : "text-blue-600"} font-medium`}
        >
          {token}
        </span>
      );
    }

    // 4. Globals / Classes -> Blue
    if (GLOBALS.has(token)) {
      return (
        <span
          key={idx}
          className={`${isDark ? "text-blue-400" : "text-blue-600"} font-medium`}
        >
          {token}
        </span>
      );
    }

    // 5. Booleans / null -> Blue
    if (BOOLEANS.has(token)) {
      return (
        <span
          key={idx}
          className={`${isDark ? "text-blue-400" : "text-blue-600"} font-medium`}
        >
          {token}
        </span>
      );
    }

    // 6. Numbers -> Orange
    if (/^\d+(\.\d+)?$/.test(token)) {
      return (
        <span
          key={idx}
          className={`${isDark ? "text-orange-400" : "text-orange-700"} font-mono`}
        >
          {token}
        </span>
      );
    }

    // 7. Identifiers -> Gray / Blue for functions
    if (/^[A-Za-z0-9_$]+$/.test(token)) {
      const remainingAfter = text.slice(searchPos).trimStart();
      if (remainingAfter.startsWith("(")) {
        return (
          <span
            key={idx}
            className={`${isDark ? "text-blue-400" : "text-blue-600"} font-medium`}
          >
            {token}
          </span>
        );
      }
      return (
        <span key={idx} className={isDark ? "text-zinc-300" : "text-zinc-800"}>
          {token}
        </span>
      );
    }

    // 8. Punctuation / Operators / Whitespace -> Gray
    return (
      <span key={idx} className={isDark ? "text-zinc-400" : "text-zinc-500"}>
        {token}
      </span>
    );
  });
}
