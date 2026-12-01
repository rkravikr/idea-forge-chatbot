"use client";

import { Children, isValidElement, useState } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import rehypeHighlight from "rehype-highlight";
import remarkGfm from "remark-gfm";
import { Check, Copy } from "lucide-react";

interface MarkdownContentProps {
  content: string;
}

function extractNodeText(node: React.ReactNode): string {
  if (typeof node === "string" || typeof node === "number") {
    return String(node);
  }
  if (Array.isArray(node)) {
    return node.map(extractNodeText).join("");
  }
  if (isValidElement<{ children?: React.ReactNode }>(node)) {
    return extractNodeText(node.props.children);
  }
  return "";
}

function CodeBlock({ children }: { children: React.ReactNode }) {
  const [copied, setCopied] = useState(false);

  const childArray = Children.toArray(children);
  const firstElement = childArray.find((child) =>
    isValidElement<{ className?: string; children?: React.ReactNode }>(child)
  );

  let language = "text";
  let rawCode = extractNodeText(children);

  if (
    firstElement &&
    isValidElement<{ className?: string; children?: React.ReactNode }>(
      firstElement
    )
  ) {
    const className = firstElement.props.className ?? "";
    const langMatch = /language-([a-zA-Z0-9_+-]+)/.exec(className);
    if (langMatch?.[1]) {
      language = langMatch[1].toLowerCase();
    }
    rawCode = extractNodeText(firstElement.props.children);
  }

  const trimmedCode = rawCode.replace(/\n$/, "");

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(trimmedCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable in restricted browser context
    }
  }

  return (
    <div className="my-4 overflow-hidden rounded-xl border border-border/90 bg-[#0b0b0f] text-zinc-100 shadow-xs">
      <div className="flex items-center justify-between border-b border-white/10 bg-[#14141a] px-4 py-2">
        <span className="font-mono text-[11px] font-medium tracking-wide text-zinc-400">
          {language}
        </span>
        <button
          type="button"
          onClick={() => void handleCopy()}
          aria-label="Copy code"
          className="inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 font-mono text-[11px] text-zinc-400 transition-colors hover:bg-white/10 hover:text-zinc-100"
        >
          {copied ? (
            <>
              <Check className="size-3 text-emerald-400" />
              <span className="text-emerald-400">Copied</span>
            </>
          ) : (
            <>
              <Copy className="size-3" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <pre className="m-0 overflow-x-auto p-4 font-mono text-[13px] leading-[1.65] text-zinc-100">
        {children}
      </pre>
    </div>
  );
}

const markdownComponents: Components = {
  h1: ({ children }) => (
    <h1 className="mt-6 mb-2.5 font-display text-xl font-bold tracking-tight text-foreground first:mt-0">
      {children}
    </h1>
  ),
  h2: ({ children }) => (
    <h2 className="mt-6 mb-2 font-display text-lg font-semibold tracking-tight text-foreground first:mt-0">
      {children}
    </h2>
  ),
  h3: ({ children }) => (
    <h3 className="mt-5 mb-1.5 font-display text-[16px] font-semibold tracking-tight text-foreground first:mt-0">
      {children}
    </h3>
  ),
  h4: ({ children }) => (
    <h4 className="mt-4 mb-1 font-display text-[15px] font-semibold text-foreground first:mt-0">
      {children}
    </h4>
  ),
  p: ({ children }) => (
    <p className="my-2.5 leading-[1.72] text-foreground/92 first:mt-0 last:mb-0">
      {children}
    </p>
  ),
  strong: ({ children }) => (
    <strong className="font-semibold text-foreground">{children}</strong>
  ),
  em: ({ children }) => (
    <em className="italic text-foreground/95">{children}</em>
  ),
  ul: ({ children }) => (
    <ul className="my-2.5 list-disc space-y-1.5 pl-6 marker:text-muted-foreground">
      {children}
    </ul>
  ),
  ol: ({ children }) => (
    <ol className="my-2.5 list-decimal space-y-2 pl-6 marker:font-medium marker:text-muted-foreground">
      {children}
    </ol>
  ),
  li: ({ children }) => <li className="pl-1 leading-[1.7]">{children}</li>,
  blockquote: ({ children }) => (
    <blockquote className="my-3.5 border-l-2 border-foreground/25 pl-4 text-muted-foreground">
      {children}
    </blockquote>
  ),
  hr: () => <hr className="my-5 border-border/75" />,
  a: ({ href, children }) => (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="font-medium text-foreground underline decoration-muted-foreground/60 underline-offset-4 transition-colors hover:decoration-foreground"
    >
      {children}
    </a>
  ),
  table: ({ children }) => (
    <div className="my-4 w-full max-w-full overflow-x-auto rounded-xl border border-border bg-card/65">
      <table className="w-full border-collapse text-left text-[13px] sm:text-[13.5px]">
        {children}
      </table>
    </div>
  ),
  thead: ({ children }) => (
    <thead className="border-b border-border bg-secondary/75 text-xs font-semibold text-foreground">
      {children}
    </thead>
  ),
  tbody: ({ children }) => <tbody>{children}</tbody>,
  tr: ({ children }) => (
    <tr className="border-b border-border/55 transition-colors last:border-b-0 hover:bg-secondary/35">
      {children}
    </tr>
  ),
  th: ({ children }) => (
    <th className="px-4 py-2.5 font-semibold whitespace-nowrap">{children}</th>
  ),
  td: ({ children }) => (
    <td className="px-4 py-2.5 align-top leading-relaxed text-foreground/90">
      {children}
    </td>
  ),
  pre: ({ children }) => <CodeBlock>{children}</CodeBlock>,
  code: ({ className, children, ...props }) => (
    <code className={className} {...props}>
      {children}
    </code>
  ),
};

/**
 * Renders assistant Markdown responses with GitHub-flavored tables, nested
 * headings, lists, and syntax-highlighted fenced code blocks.
 */
export function MarkdownContent({ content }: MarkdownContentProps) {
  return (
    <div className="markdown-prose min-w-0 max-w-full overflow-x-hidden text-[15px] text-foreground/92 sm:text-[15.5px]">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[[rehypeHighlight, { ignoreMissing: true }]]}
        components={markdownComponents}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
