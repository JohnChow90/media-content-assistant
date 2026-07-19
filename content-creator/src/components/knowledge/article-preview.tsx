'use client';

import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeHighlight from 'rehype-highlight';

interface ArticlePreviewProps {
  content: string;
}

// 将标题文本转为安全的 DOM id
export function slugifyHeading(text: string): string {
  return `heading-${text
    .replace(/[^\u4e00-\u9fa5a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase()}`;
}

export function ArticlePreview({ content }: ArticlePreviewProps) {
  return (
    <div
      className="max-w-none prose prose-neutral dark:prose-invert"
      style={{
        fontFamily: 'var(--font-serif)',
        color: 'var(--card-foreground)',
      }}
    >
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeHighlight]}
        components={{
          h1: ({ children }) => (
            <h1
              className="font-display"
              style={{
                fontSize: 26,
                fontWeight: 500,
                color: 'var(--foreground)',
                marginTop: '1.5em',
                marginBottom: '0.6em',
                lineHeight: 1.3,
              }}
            >
              {children}
            </h1>
          ),
          h2: ({ children }) => {
            const text = extractText(children);
            return (
              <h2
                id={slugifyHeading(text)}
                className="font-sans"
                style={{
                  fontSize: 20,
                  fontWeight: 600,
                  color: 'var(--foreground)',
                  marginTop: '1.8em',
                  marginBottom: '0.6em',
                  scrollMarginTop: 80,
                }}
              >
                {children}
              </h2>
            );
          },
          h3: ({ children }) => (
            <h3
              className="font-sans"
              style={{
                fontSize: 16,
                fontWeight: 600,
                color: 'var(--foreground)',
                marginTop: '1.4em',
                marginBottom: '0.5em',
              }}
            >
              {children}
            </h3>
          ),
          p: ({ children }) => (
            <p
              style={{
                fontSize: 16,
                lineHeight: 1.8,
                marginBottom: '1em',
                color: 'var(--card-foreground)',
              }}
            >
              {children}
            </p>
          ),
          a: ({ children, href }) => (
            <a
              href={href}
              style={{
                color: 'var(--primary)',
                textDecoration: 'underline',
                textUnderlineOffset: 4,
              }}
            >
              {children}
            </a>
          ),
          ul: ({ children }) => (
            <ul
              style={{
                marginBottom: '1em',
                paddingLeft: '1.2em',
                listStyleType: 'none',
              }}
            >
              {children}
            </ul>
          ),
          ol: ({ children }) => (
            <ol
              style={{
                marginBottom: '1em',
                paddingLeft: '1.5em',
                color: 'var(--card-foreground)',
              }}
            >
              {children}
            </ol>
          ),
          li: ({ children, ...props }) => {
            const isOrdered = (props as { node?: { properties?: { className?: string } } })?.node?.properties?.className;
            return (
              <li
                style={{
                  fontSize: 16,
                  lineHeight: 1.8,
                  marginBottom: '0.4em',
                  color: 'var(--card-foreground)',
                  position: 'relative',
                  paddingLeft: isOrdered ? 0 : '1em',
                  listStyleType: isOrdered ? 'decimal' : 'none',
                }}
              >
                {!isOrdered && (
                  <span
                    aria-hidden
                    style={{
                      position: 'absolute',
                      left: 0,
                      top: '0.7em',
                      width: 6,
                      height: 6,
                      borderRadius: '50%',
                      background: 'var(--primary)',
                    }}
                  />
                )}
                {children}
              </li>
            );
          },
          blockquote: ({ children }) => (
            <blockquote
              style={{
                margin: '1em 0',
                padding: '0.5em 1em',
                borderLeft: '3px solid var(--primary)',
                background: 'var(--brand-50)',
                color: 'var(--secondary-foreground)',
                borderRadius: '0 var(--radius-sm) var(--radius-sm) 0',
              }}
            >
              {children}
            </blockquote>
          ),
          code: ({ className, children, ...props }) => {
            const isInline = !className;
            if (isInline) {
              return (
                <code
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: 13,
                    background: 'var(--muted)',
                    color: 'var(--primary)',
                    padding: '0.1em 0.4em',
                    borderRadius: 'var(--radius-sm)',
                  }}
                  {...props}
                >
                  {children}
                </code>
              );
            }
            return (
              <code className={className} {...props}>
                {children}
              </code>
            );
          },
          pre: ({ children }) => (
            <pre
              style={{
                margin: '1em 0',
                padding: '1em',
                background: 'var(--background)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-md)',
                overflowX: 'auto',
                fontFamily: 'var(--font-mono)',
                fontSize: 13,
                lineHeight: 1.6,
              }}
            >
              {children}
            </pre>
          ),
          table: ({ children }) => (
            <div
              style={{
                margin: '1em 0',
                overflowX: 'auto',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-md)',
              }}
            >
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                {children}
              </table>
            </div>
          ),
          th: ({ children }) => (
            <th
              style={{
                padding: '0.6em 0.8em',
                background: 'var(--muted)',
                fontFamily: 'var(--font-sans)',
                fontSize: 13,
                fontWeight: 600,
                color: 'var(--foreground)',
                textAlign: 'left',
                borderBottom: '1px solid var(--border)',
              }}
            >
              {children}
            </th>
          ),
          td: ({ children }) => (
            <td
              style={{
                padding: '0.6em 0.8em',
                fontFamily: 'var(--font-serif)',
                fontSize: 14,
                color: 'var(--card-foreground)',
                borderBottom: '1px solid var(--border)',
              }}
            >
              {children}
            </td>
          ),
          img: ({ src, alt }) => (
            // C28: markdown 内嵌图片 src 是任意外部 URL 或 base64，next/image 需配置 remotePatterns 且要求 width/height，保留 <img>
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={typeof src === 'string' ? src : undefined}
              alt={alt}
              style={{
                maxWidth: '100%',
                borderRadius: 'var(--radius-md)',
                margin: '1em 0',
              }}
            />
          ),
          hr: () => (
            <hr
              style={{
                margin: '2em 0',
                border: 'none',
                borderTop: '1px solid var(--border)',
              }}
            />
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}

// 从 ReactNode 中提取纯文本，用于生成 heading id
function extractText(node: React.ReactNode): string {
  if (typeof node === 'string') return node;
  if (typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(extractText).join('');
  if (node && typeof node === 'object' && 'props' in node) {
    return extractText((node as { props: { children?: React.ReactNode } }).props.children);
  }
  return '';
}
