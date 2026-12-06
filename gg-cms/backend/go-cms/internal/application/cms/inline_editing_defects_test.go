package cms_test

// Defect demonstration for the inline editing feature (docs/product-review/INLINE_EDITING_REVIEW.md).
// EXPECTED TO FAIL against the current implementation.
//
//   DEF-12  cms.Service.Update changes the body of content that is in REVIEW or APPROVED
//           without moving it out of that state. A reviewer or publisher can then approve
//           or publish text that nobody reviewed. Inline "Save Draft" on such content has
//           the same effect.

import (
	"context"
	"testing"

	cms "github.com/serenya/go-cms/internal/application/cms"
	"github.com/serenya/go-cms/internal/domain/entity"
)

// capturingArticleRepo records what Update persists; everything else comes from stubArticleRepo.
type capturingArticleRepo struct {
	*stubArticleRepo
	saved *entity.Article
}

func (r *capturingArticleRepo) Update(_ context.Context, a *entity.Article) error {
	cp := *a
	r.saved = &cp
	return nil
}

func TestDEF12_EditingContentUnderReviewDoesNotKeepItReviewable(t *testing.T) {
	for _, status := range []entity.CMSStatus{entity.CMSStatusReview, entity.CMSStatusApproved} {
		status := status
		t.Run(string(status), func(t *testing.T) {
			reviewedBody := "reviewed body"
			art := &entity.Article{
				ID:          1,
				Title:       "Title",
				Body:        &reviewedBody,
				Status:      status,
				Version:     1,
				CreatedByID: 5,
			}
			repo := &capturingArticleRepo{stubArticleRepo: &stubArticleRepo{article: art}}
			svc := newService(repo, &stubCategoryRepo{}, &stubGroupRepo{}, &stubContentReviewRepo{})

			newBody := "body edited after submission"
			if _, err := svc.Update(context.Background(), 1, entity.CMSTypeArticle, cms.UpdateRequest{
				Body:    &newBody,
				ActorID: 5,
			}); err != nil {
				t.Fatalf("Update returned unexpected error: %v", err)
			}
			if repo.saved == nil {
				t.Fatal("expected Update to persist the article")
			}
			if repo.saved.Body == nil || *repo.saved.Body != newBody {
				t.Fatalf("expected body to be persisted as %q", newBody)
			}
			if repo.saved.Status == status {
				t.Errorf("body changed while status stayed %s: the content is still reviewable/publishable with unreviewed text", status)
			}
		})
	}
}
