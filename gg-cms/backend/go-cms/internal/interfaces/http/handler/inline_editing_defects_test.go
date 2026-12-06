package handler

// Defect demonstrations for the inline editing feature (docs/product-review/INLINE_EDITING_REVIEW.md).
// These tests are EXPECTED TO FAIL against the current implementation.
//
//   DEF-01  articleToPublicCMS / courseToPublicCMS serve the unpublished draft body and
//           description to anonymous visitors when has_pending_draft=true but the
//           published snapshot columns are NULL.
//   DEF-07  The CMS response has no author field for the pending revision, but the
//           frontend reads `updatedBy` to decide whether the revision banner belongs to
//           the current user.

import (
	"reflect"
	"strings"
	"testing"

	"github.com/serenya/go-cms/internal/domain/entity"
	"github.com/serenya/go-cms/internal/interfaces/http/dto"
)

func inlineStrPtr(s string) *string { return &s }

func TestDEF01_ArticlePublicView_PendingDraftWithoutSnapshot_DoesNotLeakDraft(t *testing.T) {
	a := &entity.Article{
		ID:                   1,
		Title:                "Draft title",
		Description:          inlineStrPtr("DRAFT DESCRIPTION"),
		Body:                 inlineStrPtr("<p>UNAPPROVED DRAFT BODY</p>"),
		Status:               entity.CMSStatusDraft,
		HasPendingDraft:      true,
		PublishedTitle:       "Live title",
		PublishedDescription: nil, // snapshot columns NULL: content was never published with a body/description
		PublishedBody:        nil,
	}

	r := articleToPublicCMS(a)

	if r.Body != nil && strings.Contains(*r.Body, "UNAPPROVED DRAFT BODY") {
		t.Errorf("public article response leaks unpublished draft body: %q", *r.Body)
	}
	if r.Description != nil && strings.Contains(*r.Description, "DRAFT DESCRIPTION") {
		t.Errorf("public article response leaks unpublished draft description: %q", *r.Description)
	}
	if r.Title == "Draft title" {
		t.Errorf("public article response leaks unpublished draft title")
	}
}

func TestDEF01_CoursePublicView_PendingDraftWithoutSnapshot_DoesNotLeakDraft(t *testing.T) {
	c := &entity.Course{
		ID:                   2,
		Title:                "Draft course title",
		Description:          inlineStrPtr("DRAFT COURSE DESCRIPTION"),
		Body:                 inlineStrPtr("<p>UNAPPROVED COURSE BODY</p>"),
		Status:               entity.CMSStatusDraft,
		HasPendingDraft:      true,
		PublishedTitle:       "Live course title",
		PublishedDescription: nil,
		PublishedBody:        nil,
	}

	r := courseToPublicCMS(c)

	if r.Body != nil && strings.Contains(*r.Body, "UNAPPROVED COURSE BODY") {
		t.Errorf("public course response leaks unpublished draft body: %q", *r.Body)
	}
	if r.Description != nil && strings.Contains(*r.Description, "DRAFT COURSE DESCRIPTION") {
		t.Errorf("public course response leaks unpublished draft description: %q", *r.Description)
	}
}

// DEF-07 contract: PublicArticleView/CourseViewPage pass `draftArticle?.updatedBy` as the
// revision author. Assert the CMS response DTO carries an `updatedBy` JSON field.
func TestDEF07_CMSResponse_CarriesRevisionAuthorField(t *testing.T) {
	typ := reflect.TypeOf(dto.CMSResponse{})
	found := false
	for i := 0; i < typ.NumField(); i++ {
		tag := typ.Field(i).Tag.Get("json")
		if strings.HasPrefix(tag, "updatedBy") {
			found = true
			break
		}
	}
	if !found {
		t.Errorf("dto.CMSResponse has no `updatedBy` json field; frontend pendingDraftAuthorId is always null, so revision authors never see their own pending-revision banner")
	}
}
