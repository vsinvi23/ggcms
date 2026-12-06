/**
 * Code syntax highlighting review: reproduction tests.
 *
 * Companion to docs/product-review/CODE_SYNTAX_REVIEW.md. Product code is NOT changed here.
 *
 * Conventions:
 *  - `it.fails(...)` = reproduction of a known defect. The assertion describes the CORRECT
 *    behaviour, so it currently fails and `it.fails` reports the test as passing. When the
 *    defect is fixed the assertion starts passing, `it.fails` reports a failure, and the
 *    marker should be changed to `it`. Test names are prefixed with the defect ID (CODE-xx).
 *  - Plain `it(...)` = characterisation of behaviour that works today, kept as a guard.
 */
import { describe, it, expect } from 'vitest';
import hljs from 'highlight.js';
import { createLowlight, common } from 'lowlight';
import {
  markdownToContentBlocks,
  htmlToContentBlocks,
  contentBlocksToHtml,
} from './htmlParser';
import { sanitizeHtml } from './sanitize';
import { SUPPORTED_LANGUAGES } from './languages';
import { renderTipTapDocToHtml } from './tiptapRenderer';

// ---------------------------------------------------------------------------
// helpers
// ---------------------------------------------------------------------------

/** Render a single block through the legacy serializer and the sanitizer used by the readers. */
function renderAndSanitize(markdown: string): HTMLElement {
  const blocks = markdownToContentBlocks(markdown);
  const html = sanitizeHtml(contentBlocksToHtml(blocks));
  const host = document.createElement('div');
  host.innerHTML = html;
  return host;
}

function codeBlocksOf(markdown: string) {
  return markdownToContentBlocks(markdown).filter((b) => b.type === 'code');
}

/** WCAG 2.x relative-luminance contrast ratio between two #rrggbb colours. */
function contrastRatio(fg: string, bg: string): number {
  const lum = (hex: string) => {
    const c = [1, 3, 5]
      .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  const [hi, lo] = [lum(fg), lum(bg)].sort((a, b) => b - a);
  return (hi + 0.05) / (lo + 0.05);
}

// ---------------------------------------------------------------------------
// CODE-01 / CODE-02 / CODE-03: markdown fence recognition (htmlParser.ts:126,133)
// ---------------------------------------------------------------------------

describe('markdown fence recognition (htmlParser.ts markdownToContentBlocks)', () => {
  it('characterisation: plain word language fences become code blocks with the language', () => {
    const blocks = codeBlocksOf('```go\nfunc main() {}\n```');
    expect(blocks).toHaveLength(1);
    expect(blocks[0].codeData?.language).toBe('go');
    expect(blocks[0].codeData?.code).toBe('func main() {}');
  });

  it.fails('DEFECT CODE-01: ```c++ fence is recognised as a code block', () => {
    const blocks = codeBlocksOf('```c++\nint main() { return 0; }\n```');
    expect(blocks).toHaveLength(1);
    expect(blocks[0].codeData?.language).toBe('c++');
  });

  it.fails('DEFECT CODE-01: ```c# fence is recognised as a code block', () => {
    const blocks = codeBlocksOf('```c#\nConsole.WriteLine("hi");\n```');
    expect(blocks).toHaveLength(1);
    expect(blocks[0].codeData?.language).toBe('c#');
  });

  it.fails('DEFECT CODE-01: ```objective-c fence keeps its full language name', () => {
    const blocks = codeBlocksOf('```objective-c\n[obj run];\n```');
    expect(blocks).toHaveLength(1);
    expect(blocks[0].codeData?.language).toBe('objective-c');
  });

  it.fails('DEFECT CODE-01b: an unrecognised ```c++ fence does not swallow the prose after it', () => {
    // The closing ``` of the rejected fence matches the bare-fence opener regex, so it opens a
    // new code block that runs to the end of the document. Actual: following prose becomes code.
    const blocks = markdownToContentBlocks('```c++\nint x;\n```\n\nThis sentence must stay prose.');
    expect(blocks.some((b) => b.type === 'paragraph' && b.content.includes('This sentence must stay prose.'))).toBe(true);
  });

  it.fails('DEFECT CODE-02: ~~~ tilde fences are recognised (backend importer accepts them)', () => {
    const blocks = codeBlocksOf('~~~bash\nls -la\n~~~');
    expect(blocks).toHaveLength(1);
    expect(blocks[0].codeData?.language).toBe('bash');
  });

  it.fails('DEFECT CODE-03: a 4-backtick fence can wrap a ``` example', () => {
    const blocks = codeBlocksOf('````md\n```go\nfmt.Println("x")\n```\n````');
    expect(blocks).toHaveLength(1);
    expect(blocks[0].codeData?.code).toContain('```go');
  });

  it('characterisation: indentation and tabs inside a fence are preserved', () => {
    const blocks = codeBlocksOf('```python\ndef f():\n\treturn 1\n    # four spaces\n```');
    expect(blocks[0].codeData?.code).toBe('def f():\n\treturn 1\n    # four spaces');
  });

  it('characterisation: blank lines inside a fence are preserved', () => {
    const blocks = codeBlocksOf('```text\na\n\nb\n```');
    expect(blocks[0].codeData?.code).toBe('a\n\nb');
  });

  it('characterisation: CRLF input is normalised and the fence still closes', () => {
    const blocks = codeBlocksOf('```bash\r\necho one\r\n```\r\n\r\nAfter.');
    expect(blocks[0].codeData?.code).toBe('echo one');
    expect(markdownToContentBlocks('```bash\r\necho one\r\n```\r\n\r\nAfter.').some((b) => b.type === 'paragraph' && b.content === 'After.')).toBe(true);
  });

  it('characterisation: bare fence falls back to plaintext', () => {
    const blocks = codeBlocksOf('```\nno language\n```');
    expect(blocks[0].codeData?.language).toBe('plaintext');
  });
});

// ---------------------------------------------------------------------------
// CODE-04: sanitizer strips language-* classes containing +, #, . (sanitize.ts:17,38-41)
// ---------------------------------------------------------------------------

describe('sanitizer and language classes (sanitize.ts SAFE_CLASS_PATTERN)', () => {
  it('characterisation: language-go and the legacy header classes survive sanitisation', () => {
    const host = renderAndSanitize('```go\nx := 1\n```');
    const code = host.querySelector('pre code');
    expect(code?.className).toContain('language-go');
    expect(host.querySelector('.code-lang')?.textContent).toBe('go');
    expect(host.querySelector('.code-block')).not.toBeNull();
  });

  it.fails('DEFECT CODE-04: language-c++ class survives sanitisation so hljs can pick the grammar', () => {
    const host = renderAndSanitize('```c++\nint x;\n```');
    const code = host.querySelector('pre code');
    expect(code?.className).toMatch(/language-c\+\+/);
  });

  it.fails('DEFECT CODE-04: language-c# class survives sanitisation', () => {
    const host = renderAndSanitize('```c#\nint x;\n```');
    const code = host.querySelector('pre code');
    expect(code?.className).toMatch(/language-c#/);
  });

  it.fails('DEFECT CODE-04: language-vb.net class survives sanitisation', () => {
    const host = renderAndSanitize('```vb.net\nDim x As Integer\n```');
    const code = host.querySelector('pre code');
    expect(code?.className).toMatch(/language-vb\.net/);
  });
});

// ---------------------------------------------------------------------------
// CODE-05 / CODE-06: HTML import path (htmlParser.ts:155-172, 109-114, 308)
// ---------------------------------------------------------------------------

describe('HTML <pre> import (htmlParser.ts htmlToContentBlocks)', () => {
  it('characterisation: single-encoded entities inside <pre> decode exactly once', () => {
    const blocks = htmlToContentBlocks('<pre><code>a &lt; b &amp;&amp; c</code></pre>');
    expect(blocks[0].codeData?.code).toBe('a < b && c');
  });

  // Hypothesis checked and REJECTED: unescapeHtml (htmlParser.ts:258-263) sets textarea.textContent
  // and reads .value, which returns the input unchanged, so there is no double decoding.
  // The helper is a no-op (see CODE_SYNTAX_REVIEW.md, Low). Literal entity text survives once.
  it('characterisation: literal entity text inside <pre> is preserved (no double decoding)', () => {
    const blocks = htmlToContentBlocks('<pre><code>&amp;lt;div&amp;gt;</code></pre>');
    expect(blocks[0].codeData?.code).toBe('&lt;div&gt;');
  });

  it.fails('DEFECT CODE-06: language-objective-c on <code> keeps the full name (regex is \\w+)', () => {
    const blocks = htmlToContentBlocks('<pre><code class="language-objective-c">[x y];</code></pre>');
    expect(blocks[0].codeData?.language).toBe('objective-c');
  });

  it.fails('DEFECT CODE-06: language-c++ on <code> is not truncated to "c"', () => {
    const blocks = htmlToContentBlocks('<pre><code class="language-c++">int x;</code></pre>');
    expect(blocks[0].codeData?.language).toBe('c++');
  });
});

// ---------------------------------------------------------------------------
// CODE-07: inline markdown rewrites code-like text in prose (htmlParser.ts:485-505)
// ---------------------------------------------------------------------------

describe('inline markdown inside paragraphs (htmlParser.ts renderInline)', () => {
  it('characterisation: backtick inline code is protected from emphasis rules', () => {
    const html = contentBlocksToHtml([{ id: '1', type: 'paragraph', content: 'Use `a*b*c` here' }]);
    expect(html).toContain('<code>a*b*c</code>');
  });

  it.fails('DEFECT CODE-07: an identifier with underscores in prose is not turned into <em>', () => {
    const html = contentBlocksToHtml([{ id: '1', type: 'paragraph', content: 'Set my_var_name first' }]);
    expect(html).not.toContain('<em>');
  });

  it.fails('DEFECT CODE-07: asterisks used as multiplication in prose are not turned into <em>', () => {
    const html = contentBlocksToHtml([{ id: '1', type: 'paragraph', content: 'Compute 2 * 3 * 4 now' }]);
    expect(html).not.toContain('<em>');
  });
});

// ---------------------------------------------------------------------------
// CODE-08: double escaping of link URLs (htmlParser.ts:414-431, 485-495)
// ---------------------------------------------------------------------------

describe('link href escaping (htmlParser.ts safeHref)', () => {
  it.fails('DEFECT CODE-08: an ampersand in a link URL is escaped once, not twice', () => {
    const html = contentBlocksToHtml([
      { id: '1', type: 'paragraph', content: 'See [docs](https://example.com/?a=1&b=2)' },
    ]);
    const host = document.createElement('div');
    host.innerHTML = html;
    expect(host.querySelector('a')?.getAttribute('href')).toBe('https://example.com/?a=1&b=2');
  });
});

// ---------------------------------------------------------------------------
// CODE-09: highlight.js runtime behaviour with the full bundle used by the readers
// ---------------------------------------------------------------------------

describe('highlight.js runtime on reader code blocks', () => {
  function highlightSnippet(lang: string | null, code: string): HTMLElement {
    const host = document.createElement('div');
    host.innerHTML = `<pre><code${lang ? ` class="language-${lang}"` : ''}></code></pre>`;
    const el = host.querySelector('code') as HTMLElement;
    el.textContent = code;
    hljs.highlightElement(el);
    return el;
  }

  it('characterisation (positive control): go is highlighted with token spans', () => {
    const el = highlightSnippet('go', 'func main() {}');
    expect(el.querySelectorAll('span[class*="hljs-"]').length).toBeGreaterThan(0);
    expect(el.className).toContain('language-go');
  });

  it('characterisation: highlighting one block does not stop later blocks', () => {
    const host = document.createElement('div');
    host.innerHTML =
      '<pre><code class="language-hcl">a = 1</code></pre>' +
      '<pre><code class="language-go">func main() {}</code></pre>';
    host.querySelectorAll('pre code').forEach((b) => hljs.highlightElement(b as HTMLElement));
    const goBlock = host.querySelectorAll('pre code')[1] as HTMLElement;
    expect(goBlock.querySelectorAll('span[class*="hljs-"]').length).toBeGreaterThan(0);
  });

  it('characterisation: a bare <pre><code> with no language is auto-detected, not left plain', () => {
    const host = document.createElement('div');
    host.innerHTML = '<pre><code>npm install express</code></pre>';
    const el = host.querySelector('code') as HTMLElement;
    hljs.highlightElement(el);
    expect(el.dataset.highlighted).toBe('yes');
    expect(el.className).toMatch(/language-/);
  });

  it.fails('DEFECT CODE-09: language-hcl (31 content fences) gets token highlighting', () => {
    const el = highlightSnippet('hcl', 'resource "aws_s3_bucket" "b" {\n  bucket = "x"\n}');
    expect(el.querySelectorAll('span[class*="hljs-"]').length).toBeGreaterThan(0);
  });

  it.fails('DEFECT CODE-09: language-mermaid / rego / sqlx (used in content/) get token highlighting', () => {
    for (const lang of ['rego', 'sqlx', 'mermaid']) {
      const el = highlightSnippet(lang, 'x');
      expect(el.querySelectorAll('span[class*="hljs-"]').length, lang).toBeGreaterThan(0);
    }
  });
});

// ---------------------------------------------------------------------------
// CODE-10: language registry and selector coverage (languages.ts, RichTextEditor/RichContentEditor)
// ---------------------------------------------------------------------------

describe('language registry coverage', () => {
  // Opening-fence languages counted across gocms/content/**/*.md (1,919 fences, 40 distinct).
  const CONTENT_FENCE_LANGUAGES = [
    'text', 'python', 'bash', 'go', 'yaml', 'sql', 'javascript', 'java', 'typescript', 'cpp',
    'json', 'hcl', 'http', 'rust', 'c', 'ini', 'dockerfile', 'nginx', 'xml', 'csharp', 'graphql',
    'rego', 'lua', 'markdown', 'html', 'protobuf', 'sqlx', 'assembly', 'haproxy', 'jinja',
    'mermaid', 'powershell', 'circom', 'conf', 'elixir', 'ignore', 'jsx', 'php', 'properties', 'redis',
  ];

  it('characterisation: every SUPPORTED_LANGUAGES value is registered in the reader (hljs full bundle)', () => {
    const missing = SUPPORTED_LANGUAGES.filter((l) => !hljs.getLanguage(l.value)).map((l) => l.value);
    expect(missing).toEqual([]);
  });

  it('characterisation: the editor (lowlight common) lacks dockerfile and powershell from the dropdown', () => {
    const lowlight = createLowlight(common);
    expect(lowlight.registered('docker')).toBe(false);
    expect(lowlight.registered('powershell')).toBe(false);
  });

  it.fails('DEFECT CODE-10: every language used by content/ fences is selectable in the editor dropdown', () => {
    const selectable = new Set(SUPPORTED_LANGUAGES.map((l) => l.value));
    const notSelectable = CONTENT_FENCE_LANGUAGES.filter((l) => !selectable.has(l));
    expect(notSelectable).toEqual([]);
  });

  it.fails('DEFECT CODE-10: every language used by content/ fences is registered for reader highlighting', () => {
    const notRegistered = CONTENT_FENCE_LANGUAGES.filter((l) => !hljs.getLanguage(l));
    expect(notRegistered).toEqual([]);
  });
});

// ---------------------------------------------------------------------------
// CODE-11: theme contrast of atom-one-dark tokens (main.tsx:5 global stylesheet)
// ---------------------------------------------------------------------------

describe('theme contrast (atom-one-dark token colours on app code backgrounds)', () => {
  const LIGHT_CODE_BG = '#f8fafc'; // index.css .educative-article-reader pre
  const DARK_CODE_BG = '#0f172a'; // index.css .dark .article-content pre
  const KEYWORD = '#c678dd';
  const STRING = '#98c379';
  const BUILT_IN = '#e6c07b';
  const COMMENT = '#5c6370';

  it('characterisation: code text colour #0f172a on the light background meets 4.5:1', () => {
    expect(contrastRatio('#0f172a', LIGHT_CODE_BG)).toBeGreaterThanOrEqual(4.5);
  });

  it.fails('DEFECT CODE-11: keyword token colour meets 4.5:1 on the light code background', () => {
    expect(contrastRatio(KEYWORD, LIGHT_CODE_BG)).toBeGreaterThanOrEqual(4.5);
  });

  it.fails('DEFECT CODE-11: string token colour meets 4.5:1 on the light code background', () => {
    expect(contrastRatio(STRING, LIGHT_CODE_BG)).toBeGreaterThanOrEqual(4.5);
  });

  it.fails('DEFECT CODE-11: built_in/type token colour meets 4.5:1 on the light code background', () => {
    expect(contrastRatio(BUILT_IN, LIGHT_CODE_BG)).toBeGreaterThanOrEqual(4.5);
  });

  it.fails('DEFECT CODE-11: comment token colour meets 4.5:1 on the dark code background', () => {
    expect(contrastRatio(COMMENT, DARK_CODE_BG)).toBeGreaterThanOrEqual(4.5);
  });
});

// ---------------------------------------------------------------------------
// CODE-12: TipTap read path (tiptapRenderer.ts -> generateHTML -> sanitize)
// ---------------------------------------------------------------------------

describe('TipTap read path (tiptapRenderer.ts)', () => {
  function tiptapCodeDoc(language: string | null, code: string) {
    return JSON.stringify({
      type: 'doc',
      content: [
        {
          type: 'codeBlock',
          attrs: { language },
          content: [{ type: 'text', text: code }],
        },
      ],
    });
  }

  // First call pays a one-off dynamic import of the TipTap/lowlight extension bundle (~10s in jsdom).
  const TIPTAP_TIMEOUT = 60_000;

  it('characterisation: TipTap generateHTML emits language-c++ before sanitisation', async () => {
    const html = await renderTipTapDocToHtml(tiptapCodeDoc('c++', 'int x;'));
    const host = document.createElement('div');
    host.innerHTML = html;
    expect(host.querySelector('pre code')?.className).toMatch(/language-c\+\+/);
  }, TIPTAP_TIMEOUT);

  it('characterisation: a go TipTap code block keeps language-go after sanitisation', async () => {
    const html = await renderTipTapDocToHtml(tiptapCodeDoc('go', 'func main() {}'));
    const host = document.createElement('div');
    host.innerHTML = sanitizeHtml(html);
    expect(host.querySelector('pre code')?.className).toContain('language-go');
  }, TIPTAP_TIMEOUT);

  it.fails('DEFECT CODE-12: a TipTap c++ code block keeps its language class after sanitisation', async () => {
    const html = await renderTipTapDocToHtml(tiptapCodeDoc('c++', 'int x;'));
    const host = document.createElement('div');
    host.innerHTML = sanitizeHtml(html);
    expect(host.querySelector('pre code')?.className).toMatch(/language-c\+\+/);
  }, TIPTAP_TIMEOUT);

  it('characterisation: a TipTap code block with no language stays a bare <pre><code>', async () => {
    const html = await renderTipTapDocToHtml(tiptapCodeDoc(null, 'plain'));
    const host = document.createElement('div');
    host.innerHTML = sanitizeHtml(html);
    expect(host.querySelector('pre code')).not.toBeNull();
    expect(host.querySelector('.code-lang')).toBeNull();
  }, TIPTAP_TIMEOUT);
});
