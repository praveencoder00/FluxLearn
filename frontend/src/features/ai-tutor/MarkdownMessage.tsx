import React, { useMemo } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import 'katex/dist/katex.min.css';

interface MarkdownMessageProps {
  content: string;
}

/**
 * Normalizes LaTeX delimiters produced by LLMs (`\[...\]` and `\(...\)`)
 * into `$$...$$` and `$...$` for remark-math while leaving fenced code blocks untouched.
 */
function normalizeMathDelimiters(markdown: string): string {
  const segments = markdown.split(/(```[\s\S]*?```|`[^`\n]+`)/g);
  return segments
    .map((segment, index) => {
      // Odd indices are fenced or inline code segments; keep untouched
      if (index % 2 === 1) return segment;
      return segment
        .replace(/\\\[([\s\S]*?)\\\]/g, (_match, expr: string) => `\n$$\n${expr.trim()}\n$$\n`)
        .replace(/\\\(([\s\S]*?)\\\)/g, (_match, expr: string) => `$${expr.trim()}$`);
    })
    .join('');
}

export const MarkdownMessage: React.FC<MarkdownMessageProps> = ({ content }) => {
  const normalized = useMemo(() => normalizeMathDelimiters(content), [content]);

  return (
    <div className="ai-tutor-markdown text-[13.5px] leading-relaxed text-slate-800 dark:text-slate-100 space-y-2.5 break-words">
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[[rehypeKatex, { throwOnError: false, strict: false }]]}
        components={{
          h1: ({ children }) => (
            <h1 className="text-base font-bold tracking-tight text-slate-950 dark:text-white mt-3 mb-1.5 first:mt-0">
              {children}
            </h1>
          ),
          h2: ({ children }) => (
            <h2 className="text-[14.5px] font-bold tracking-tight text-slate-950 dark:text-white mt-3 mb-1.5 first:mt-0">
              {children}
            </h2>
          ),
          h3: ({ children }) => (
            <h3 className="text-[13.5px] font-bold text-cyan-800 dark:text-cyan-300 mt-2.5 mb-1 first:mt-0">
              {children}
            </h3>
          ),
          p: ({ children }) => <p className="leading-relaxed my-1.5 first:mt-0 last:mb-0">{children}</p>,
          ul: ({ children }) => (
            <ul className="list-disc pl-5 space-y-1 my-1.5 marker:text-cyan-600 dark:marker:text-cyan-400">
              {children}
            </ul>
          ),
          ol: ({ children }) => (
            <ol className="list-decimal pl-5 space-y-1 my-1.5 marker:text-cyan-600 dark:marker:text-cyan-400 marker:font-semibold">
              {children}
            </ol>
          ),
          li: ({ children }) => <li className="leading-relaxed">{children}</li>,
          strong: ({ children }) => (
            <strong className="font-semibold text-slate-950 dark:text-white">{children}</strong>
          ),
          blockquote: ({ children }) => (
            <blockquote className="border-l-2 border-cyan-500/70 pl-3 py-1 my-2 text-slate-700 dark:text-slate-300 bg-cyan-500/5 rounded-r-lg">
              {children}
            </blockquote>
          ),
          hr: () => <hr className="border-slate-200 dark:border-white/10 my-3" />,
          table: ({ children }) => (
            <div className="my-2.5 overflow-x-auto rounded-xl border border-slate-200/90 dark:border-white/10">
              <table className="w-full text-left border-collapse text-xs">{children}</table>
            </div>
          ),
          thead: ({ children }) => (
            <thead className="bg-slate-100/90 dark:bg-white/[0.06] text-slate-700 dark:text-slate-200 font-semibold">
              {children}
            </thead>
          ),
          tbody: ({ children }) => (
            <tbody className="divide-y divide-slate-200/70 dark:divide-white/10">{children}</tbody>
          ),
          th: ({ children }) => (
            <th className="px-3 py-2 font-semibold whitespace-nowrap">{children}</th>
          ),
          td: ({ children }) => (
            <td className="px-3 py-2 align-top text-slate-700 dark:text-slate-200">{children}</td>
          ),
          pre: ({ children }) => (
            <pre className="my-2 p-3 rounded-xl bg-slate-900 dark:bg-slate-950 text-slate-100 overflow-x-auto text-xs font-mono border border-slate-700/60">
              {children}
            </pre>
          ),
          code: ({ className, children, ...props }) => {
            const isBlock = Boolean(className?.includes('language-'));
            if (isBlock) {
              return (
                <code className={className} {...props}>
                  {children}
                </code>
              );
            }
            return (
              <code
                className="px-1.5 py-0.5 rounded-md bg-slate-200/75 dark:bg-white/10 text-cyan-800 dark:text-cyan-300 font-mono text-[12px]"
                {...props}
              >
                {children}
              </code>
            );
          },
        }}
      >
        {normalized}
      </ReactMarkdown>
    </div>
  );
};
