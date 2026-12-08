import ReactMarkdown from 'react-markdown'

/**
 * Project section body. react-markdown never renders raw HTML (it is escaped), so admin text cannot
 * inject markup; external links open in a new tab.
 */
export function Markdown({ children }: { children: string }) {
  return (
    <div className="prose-folio">
      <ReactMarkdown
        components={{
          a: ({ href, children: label }) => {
            const external = !!href && /^https?:\/\//.test(href)
            return (
              <a
                href={href}
                {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
              >
                {label}
              </a>
            )
          },
          h1: ({ children: c }) => <h3 className="text-xl font-semibold">{c}</h3>,
          h2: ({ children: c }) => <h3 className="text-lg font-semibold">{c}</h3>,
          img: () => null,
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  )
}
