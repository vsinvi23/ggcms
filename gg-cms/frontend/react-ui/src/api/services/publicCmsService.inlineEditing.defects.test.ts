/**
 * DEF-13 demonstration: publicCmsService.getBody() falls back to description/excerpt when
 * the body is empty. PublicArticleView and CourseViewPage use that value as the inline
 * editor's initialBody (`draftArticle?.body ?? bodyHtml`), so opening the inline editor on
 * an article with no body and clicking Save Draft writes the summary into the body.
 *
 * EXPECTED TO FAIL against the current implementation. See docs/product-review/INLINE_EDITING_REVIEW.md.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';

const getMock = vi.hoisted(() => vi.fn());

vi.mock('axios', () => ({
  default: { create: () => ({ get: getMock, interceptors: { request: { use: vi.fn() }, response: { use: vi.fn() } } }) },
}));

import { publicCmsService } from './publicCmsService';

describe('publicCmsService.getBody (DEF-13)', () => {
  beforeEach(() => {
    getMock.mockReset();
  });

  it('returns an empty string when the article has no body (never the summary)', async () => {
    getMock.mockResolvedValue({
      data: { data: { id: 1, body: null, description: 'Short summary shown on cards', excerpt: null } },
    });

    const body = await publicCmsService.getBody(1, 'ARTICLE');

    expect(body).toBe('');
  });
});
