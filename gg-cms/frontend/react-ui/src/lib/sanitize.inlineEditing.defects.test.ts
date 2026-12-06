/**
 * DEF-10 demonstration: the render-time allowlist in lib/sanitize.ts strips markup that
 * the inline editor's textarea accepts and that authors commonly type (manually or in
 * legacy HTML). The stored body is intact, but the public page silently loses the
 * formatting, and the editor offers no preview to reveal it.
 *
 * EXPECTED TO FAIL against the current allowlist. See docs/product-review/INLINE_EDITING_REVIEW.md.
 */
import { describe, it, expect } from 'vitest';
import { sanitizeHtml } from './sanitize';

describe('sanitizeHtml keeps markup the inline editor accepts (DEF-10)', () => {
  it('keeps h5 headings (heading level is lost, text kept)', () => {
    expect(sanitizeHtml('<h5>Minor heading</h5>')).toContain('<h5>Minor heading</h5>');
  });

  it('keeps underline markup', () => {
    expect(sanitizeHtml('<p><u>underlined</u></p>')).toContain('<u>underlined</u>');
  });

  it('keeps superscript and subscript used in technical articles', () => {
    expect(sanitizeHtml('<p>x<sup>2</sup> H<sub>2</sub>O</p>')).toContain('<sup>2</sup>');
  });
});
