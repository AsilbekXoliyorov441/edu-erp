import { useState } from 'react'
import { Highlight, themes } from 'prism-react-renderer'
import { Check, Copy } from 'lucide-react'
import { useThemeStore } from '@/shared/lib/store/themeStore'

/** Syntax-highlighted code display for "kod formatida" questions — used in the question
 * editor preview, the teacher's question list, and the student quiz view alike. */
function CodeBlock({ code, language = 'jsx' }) {
  const theme = useThemeStore((s) => s.theme)
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    await navigator.clipboard.writeText(code)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  return (
    <div className="ui-code">
      <button className="icon-button ui-code-copy"
        type="button"
        onClick={handleCopy}
        aria-label="Nusxalash"
      >
        {copied ? <Check /> : <Copy />}
      </button>
      <Highlight theme={theme === 'dark' ? themes.oneDark : themes.oneLight} code={code.trim()} language={language}>
        {({ style, tokens, getLineProps, getTokenProps }) => (
          <pre  style={style}>
            {tokens.map((line, i) => {
              const lineProps = getLineProps({ line })
              return (
                <div key={i} {...lineProps}>
                  {line.map((token, tokenIndex) => {
                    const tokenProps = getTokenProps({ token })
                    return <span key={tokenIndex} {...tokenProps} />
                  })}
                </div>
              )
            })}
          </pre>
        )}
      </Highlight>
    </div>
  )
}

export { CodeBlock }
