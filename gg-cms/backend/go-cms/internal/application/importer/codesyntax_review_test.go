package importer

// Code syntax highlighting review: backend reproduction tests.
//
// Companion to docs/product-review/CODE_SYNTAX_REVIEW.md. Product code is NOT changed.
//
// Go has no expected-failure marker, so each test here asserts the CURRENT (defective)
// output and is named TestCodeSyntaxReview_KnownDefect_*. When the defect is fixed these
// assertions will start failing: flip them to assert the correct behaviour at that point.

import "testing"

// CODE-13: the COURSE splitter (parser.go parseMarkdownCourseStructure) is not fence-aware.
// A "## Section:" or "### Lesson:" line inside a fenced code block starts a new section.
func TestCodeSyntaxReview_KnownDefect_CourseSplitIgnoresFences(t *testing.T) {
	body := "## Section: Real Section\n" +
		"### Lesson: Real Lesson\n" +
		"Intro text.\n" +
		"```markdown\n" +
		"## Section: Example Heading In Code\n" +
		"```\n" +
		"After the code.\n"

	_, sections := parseMarkdownCourseStructure(body)

	// Correct behaviour would be 1 section. Current behaviour splits the code sample.
	if len(sections) != 2 {
		t.Fatalf("KnownDefect CODE-13 no longer reproduces: got %d sections, want current 2", len(sections))
	}
	if sections[1].Title != "Example Heading In Code" {
		t.Fatalf("unexpected second section title %q", sections[1].Title)
	}
}

// CODE-14: parseMarkdown title fallback takes the first line starting with "# ", even when
// that line is a shell comment inside a fenced block (e.g. "# install deps" in ```bash).
func TestCodeSyntaxReview_KnownDefect_TitleFromFencedComment(t *testing.T) {
	content := "Intro paragraph before the heading.\n\n" +
		"```bash\n# install deps\nnpm ci\n```\n\n" +
		"# Real Article Title\n\nBody.\n"

	item := parseMarkdown("guide.md", content)

	// Correct behaviour would be "Real Article Title". Current behaviour picks the shell comment.
	if item.Title != "install deps" {
		t.Fatalf("KnownDefect CODE-14 no longer reproduces: got title %q, want current %q", item.Title, "install deps")
	}
}

// Sanity guard (passes today): an H1 outside any fence is still picked as the title.
func TestCodeSyntaxReview_TitleFromPlainH1(t *testing.T) {
	item := parseMarkdown("guide.md", "# Plain Title\n\nBody with ```go\n```\n")
	if item.Title != "Plain Title" {
		t.Fatalf("got %q, want %q", item.Title, "Plain Title")
	}
}
