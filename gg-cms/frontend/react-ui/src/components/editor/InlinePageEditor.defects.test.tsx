/**
 * Defect demonstrations for the inline editing feature (see
 * docs/product-review/INLINE_EDITING_REVIEW.md). These tests are EXPECTED TO FAIL
 * against the current implementation. Each one encodes the behaviour a product
 * owner would expect; a failure proves the defect. Do not "fix" them by weakening
 * the assertions. Fixes belong in InlinePageEditor.tsx / the page components.
 *
 * Defect IDs refer to the review document.
 */
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { InlinePageEditor } from './InlinePageEditor';

type Props = React.ComponentProps<typeof InlinePageEditor>;

const baseProps = (overrides: Partial<Props> = {}): Props => ({
  contentType: 'article',
  contentId: 7,
  initialTitle: '',
  initialDescription: '',
  initialBody: '',
  contentFormat: 'html',
  isEditing: true,
  onClose: vi.fn(),
  onSave: vi.fn().mockResolvedValue(undefined),
  ...overrides,
});

// The editor renders description first, then body, inside the same panel.
const titleInput = (c: HTMLElement) => c.querySelector('input') as HTMLInputElement;
const bodyArea = (c: HTMLElement) => c.querySelectorAll('textarea')[1] as HTMLTextAreaElement;

describe('InlinePageEditor - state sync (DEF-02, DEF-03)', () => {
  it('DEF-02: shows the server body when it arrives after the editor mounted', () => {
    // Mirrors PublicArticleView: the editor mounts while the body/draft are still
    // loading (initialBody=''), then the real body arrives. useState ignores the
    // new prop, so the textarea stays empty and a later save would wipe the body.
    const props = baseProps({ isEditing: false, initialBody: '' });
    const { container, rerender } = render(<InlinePageEditor {...props} />);
    rerender(
      <InlinePageEditor {...props} isEditing initialTitle="Live title" initialBody="<p>Live body</p>" />,
    );
    expect(bodyArea(container).value).toBe('<p>Live body</p>');
    expect(titleInput(container).value).toBe('Live title');
  });

  it('DEF-02: saving after the late body arrives sends the real body, not an empty string', async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    const props = baseProps({ isEditing: false, initialBody: '', onSave });
    const { rerender } = render(<InlinePageEditor {...props} />);
    rerender(<InlinePageEditor {...props} isEditing initialBody="<p>Live body</p>" />);

    fireEvent.click(screen.getByRole('button', { name: /Save Draft/i }));

    await waitFor(() => expect(onSave).toHaveBeenCalled());
    expect(onSave.mock.calls[0][0]).toMatchObject({ body: '<p>Live body</p>' });
  });

  it('DEF-03: switching to a different item while open does not keep the previous item text', () => {
    // PublicArticleView/CourseViewPage do not key the editor by id and do not reset
    // isInlineEditing on navigation, so the previous article's text stays visible
    // and Save would write it to the newly opened item.
    const props = baseProps({ contentId: 1, initialTitle: 'Article A', initialBody: '<p>A</p>' });
    const { container, rerender } = render(<InlinePageEditor {...props} />);
    rerender(
      <InlinePageEditor {...props} contentId={2} initialTitle="Article B" initialBody="<p>B</p>" />,
    );
    expect(titleInput(container).value).toBe('Article B');
    expect(bodyArea(container).value).toBe('<p>B</p>');
  });
});

describe('InlinePageEditor - formatting tools (DEF-09)', () => {
  it('DEF-09: the Bold tool does not corrupt a JSON-blocks body', () => {
    // contentFormat "blocks" stores a JSON array of ContentBlock. The editor only
    // blocks "tiptap", so the raw JSON is shown and the toolbar appends HTML to it.
    // parseBodyToHtml then fails JSON.parse and renders the JSON text on the page.
    const blocks = JSON.stringify([{ id: 'b1', type: 'paragraph', content: 'Hello' }]);
    const { container } = render(
      <InlinePageEditor {...baseProps({ contentFormat: 'blocks', initialBody: blocks })} />,
    );
    fireEvent.click(screen.getByTitle('Bold'));
    expect(() => JSON.parse(bodyArea(container).value)).not.toThrow();
  });
});

describe('InlinePageEditor - lost edits (DEF-15)', () => {
  it('DEF-15: Cancel with unsaved edits asks for confirmation before discarding', () => {
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(false);
    const onClose = vi.fn();
    const { container } = render(<InlinePageEditor {...baseProps({ onClose, initialTitle: 'Old' })} />);

    fireEvent.change(titleInput(container), { target: { value: 'Unsaved new title' } });
    fireEvent.click(screen.getByRole('button', { name: /Cancel/i }));

    expect(confirmSpy).toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
    confirmSpy.mockRestore();
  });
});
