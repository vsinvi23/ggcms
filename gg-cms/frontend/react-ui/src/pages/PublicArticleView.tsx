import { useEffect, useMemo, useRef, useState } from 'react';
import { sanitizeHtml } from '@/lib/sanitize';
import hljs from 'highlight.js';
import { useParams, Link, useSearchParams } from 'react-router-dom';
import { usePageMeta } from '@/hooks/usePageMeta';
import { extractSlugFromPath, slugify, buildArticleUrl, buildCourseUrl } from '@/lib/slug';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { usePublicCmsById, usePublicCmsBody, usePublicArticlesByCategory, usePublicCoursesByCategory, usePublicCmsList } from '@/api/hooks/usePublicCms';
import { useContentTopics, useTopicContent } from '@/api/hooks/useTopics';
import { parseBodyToHtml } from '@/lib/htmlParser';
import { renderTipTapDocToHtml } from '@/lib/tiptapRenderer';
import { hydrateMermaidDiagrams } from '@/lib/renderMermaidDiagrams';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import {
  Clock,
  Calendar,
  User,
  Share2,
  ArrowLeft,
  ChevronRight,
  ChevronDown,
  BookOpen,
  Highlighter,
  List,
  CheckCircle2,
  Eye,
  Sparkles,
} from 'lucide-react';
import { InteractionBar } from '@/components/engagement/InteractionBar';
import { HighlightOverlay } from '@/components/engagement/HighlightOverlay';
import { HighlightsPanel } from '@/components/engagement/HighlightsPanel';
import { CommentsSection } from '@/components/shared/CommentsSection';
import { TutorPanel } from '@/components/ai/TutorPanel'; // AI layer
import { TldrBlock } from '@/components/ai/TldrBlock'; // AI layer
import { TopicChip } from '@/components/public/TopicChip';
import { ContentCard } from '@/components/public/ContentCard';
import { cn } from '@/lib/utils';
import { getArticleReadState, markArticleAsRead, markArticleAsReferred, ArticleReadState } from '@/lib/contentStateStore';
import { toast } from 'sonner';

interface TocEntry {
  id: string;
  text: string;
  level: 2 | 3;
}

const MIN_HEADINGS_FOR_TOC = 2;

function ArticleSkeleton() {
  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <Skeleton className="h-8 w-32" />
      <Skeleton className="h-12 w-3/4" />
      <Skeleton className="h-6 w-full" />
      <div className="flex gap-4">
        <Skeleton className="h-12 w-12 rounded-full" />
        <div className="space-y-2">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-3 w-24" />
        </div>
      </div>
      <Skeleton className="aspect-video w-full rounded-xl" />
      <div className="space-y-4">
        {[...Array(8)].map((_, i) => (
          <Skeleton key={i} className="h-4 w-full" />
        ))}
      </div>
    </div>
  );
}

import { PublicQuickEditBar } from '@/components/editor/PublicQuickEditBar';
import { InlinePageEditor } from '@/components/editor/InlinePageEditor';
import { ContentDiffOverlay, DiffViewMode } from '@/components/engagement/ContentDiffOverlay';
import { computeWordDiff } from '@/lib/wordDiff';
import { useAuth } from '@/contexts/AuthContext';
import { useContentReadTracking } from '@/hooks/useTrack';
import { useUpdateCms, useSubmitCmsForReview, useCmsById } from '@/api/hooks/useCms';

// Helper for saving article revision
export default function PublicArticleView() {
  const { '*': wildcardPath } = useParams();
  const [searchParams] = useSearchParams();
  const isPreview = searchParams.get('preview') === 'true';
  const { user, isAdmin, isMasterAdmin, canQuickEditPublic } = useAuth();
  
  const [isViewingPending, setIsViewingPending] = useState(false);
  const [isInlineEditing, setIsInlineEditing] = useState(false);
  const [diffViewMode, setDiffViewMode] = useState<DiffViewMode>('diff');

  const updateCms = useUpdateCms();
  const submitForReview = useSubmitCmsForReview();

  // Wildcard captures "slug" or "category/slug" — always use the last segment
  const articleId = extractSlugFromPath(wildcardPath);
  const discussRef = useRef<HTMLDivElement>(null);
  const articleBodyRef = useRef<HTMLDivElement>(null);
  const [highlightsPanelOpen, setHighlightsPanelOpen] = useState(false);
  const [mobileTocOpen, setMobileTocOpen] = useState(false);
  const [tocEntries, setTocEntries] = useState<TocEntry[]>([]);
  const [activeHeadingId, setActiveHeadingId] = useState<string>('');
  
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [articleId]);


  const { data: article, isLoading: loadingArticle, error } = usePublicCmsById(articleId, true, isPreview);
  const { data: bodyHtml, isLoading: loadingBody } = usePublicCmsBody(articleId, !!article, isPreview);

  useContentReadTracking(article && !isPreview ? article.id : undefined, 'article');

  usePageMeta({
    title: article?.title ?? 'Article',
    description: article?.description?.slice(0, 160) ?? undefined,
    canonicalPath: isPreview ? undefined : window.location.pathname,
    jsonLd: article && !isPreview ? [
      {
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: article.title,
        description: article.description ?? undefined,
        datePublished: article.publishedAt ?? undefined,
        dateModified: article.updatedAt ?? article.publishedAt ?? undefined,
        image: article.thumbnailUrl ?? undefined,
        mainEntityOfPage: new URL(window.location.pathname, window.location.origin).toString(),
      },
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: window.location.origin },
          ...(article.categoryName ? [{ '@type': 'ListItem', position: 2, name: article.categoryName }] : []),
          { '@type': 'ListItem', position: article.categoryName ? 3 : 2, name: article.title },
        ],
      },
    ] : undefined,
  });

  // Fetch the real, unmasked draft via the authenticated CMS endpoint whenever this
  // content has a pending draft — the public endpoint above always substitutes the
  // published snapshot for hasPendingDraft=true content, so it can never show the
  // actual in-progress revision. Only fetched for users with quick-edit privilege.
  const { data: draftArticle } = useCmsById(
    article?.id ?? 0,
    canQuickEditPublic && !!article?.hasPendingDraft,
    'ARTICLE'
  );

  const handleSaveArticleRevision = async (data: { title: string; description: string; body: string; submitForReview: boolean }) => {
    if (article?.id) {
      await updateCms.mutateAsync({
        id: article.id,
        data: {
          type: 'ARTICLE',
          title: data.title,
          description: data.description,
          body: data.body,
        },
      });

      if (data.submitForReview) {
        await submitForReview.mutateAsync({
          id: article.id,
          type: 'ARTICLE',
        });
      }
    }
    setIsViewingPending(true);
    setDiffViewMode('diff');
  };

  const { data: topics = [] } = useContentTopics(article?.id ?? null, 'ARTICLE');
  const primaryTopicId = topics[0]?.id ?? null;
  const noTopics = topics.length === 0;

  const { data: topicContent } = useTopicContent(primaryTopicId, 'ARTICLE');
  const categoryFallbackSlug = noTopics && article?.categoryName ? slugify(article.categoryName) : '';
  const { data: categoryFallback } = usePublicArticlesByCategory(categoryFallbackSlug, { size: 4 });
  // Live recommended courses: same category first, otherwise most recent published courses.
  const articleCategorySlug = article?.categoryName ? slugify(article.categoryName) : '';
  const { data: categoryCourses } = usePublicCoursesByCategory(articleCategorySlug, { size: 4 });
  const { data: recentCourses } = usePublicCmsList({ size: 4, type: 'COURSE' });

  const [articleState, setArticleState] = useState<ArticleReadState | null>(null);

  useEffect(() => {
    if (article?.id) {
      setArticleState(getArticleReadState(article.id));
    }
  }, [article?.id]);

  const handleToggleRead = () => {
    if (article?.id) {
      const nextRead = !articleState?.isRead;
      markArticleAsRead(article.id, nextRead);
      setArticleState(getArticleReadState(article.id));
      toast.success(nextRead ? 'Marked as read' : 'Marked as unread');
    }
  };

  const hasPendingDraft = !!article?.hasPendingDraft;
  const publishedBodyText = article?.publishedBody || bodyHtml || '';
  const draftBodyText = draftArticle?.body || bodyHtml || '';
  const activeBody = hasPendingDraft && (diffViewMode === 'draft' || diffViewMode === 'diff')
    ? draftBodyText
    : bodyHtml || '';

  const syncDisplayBodyHtml = useMemo(() => {
    if (!article) return '';
    if (hasPendingDraft && diffViewMode === 'diff' && (isAdmin || isMasterAdmin)) {
      return computeWordDiff(publishedBodyText, draftBodyText);
    }
    return article.contentFormat === 'tiptap' ? '' : parseBodyToHtml(activeBody);
  }, [article, hasPendingDraft, diffViewMode, isAdmin, isMasterAdmin, publishedBodyText, draftBodyText, activeBody]);

  const [tiptapDisplayBodyHtml, setTiptapDisplayBodyHtml] = useState('');
  const isTiptapDiffMode = !!article && hasPendingDraft && diffViewMode === 'diff' && (isAdmin || isMasterAdmin);

  useEffect(() => {
    if (article?.contentFormat === 'tiptap' && !isTiptapDiffMode) {
      renderTipTapDocToHtml(activeBody).then(setTiptapDisplayBodyHtml);
    }
  }, [article?.contentFormat, isTiptapDiffMode, activeBody]);

  const [imageError, setImageError] = useState(false);

  const displayBodyHtml = article?.contentFormat === 'tiptap' && !isTiptapDiffMode
    ? tiptapDisplayBodyHtml
    : syncDisplayBodyHtml;

  useEffect(() => {
    setImageError(false);
  }, [article?.id, article?.thumbnailUrl]);

  useEffect(() => {
    if (articleBodyRef.current) {
      if (article?.contentFormat === 'tiptap') {
        hydrateMermaidDiagrams(articleBodyRef.current);
      }
      articleBodyRef.current.querySelectorAll('pre code').forEach((block) => {
        hljs.highlightElement(block as HTMLElement);
      });

      // Enhance code blocks with a Collapse / Expand toggle
      articleBodyRef.current.querySelectorAll('pre').forEach((pre) => {
        if (pre.closest('.mermaid') || pre.getAttribute('data-code-enhanced') === 'true') return;
        pre.setAttribute('data-code-enhanced', 'true');

        const wrapper = document.createElement('div');
        wrapper.className = 'code-collapsible-wrapper border border-border rounded-xl overflow-hidden my-4 bg-muted/40';

        const header = document.createElement('div');
        header.className = 'code-collapsible-header flex items-center justify-between px-3 py-1.5 bg-muted/70 border-b border-border text-xs text-muted-foreground select-none';

        const codeEl = pre.querySelector('code');
        let langName = '';
        if (codeEl) {
          const match = codeEl.className.match(/language-([a-zA-Z0-9_-]+)/);
          if (match && match[1]) {
            langName = match[1];
          }
        }
        if (!langName) {
          const parentLang = pre.closest('.code-block')?.querySelector('.code-lang');
          if (parentLang) langName = parentLang.textContent || '';
        }

        const leftDiv = document.createElement('div');
        leftDiv.className = 'flex items-center gap-2 font-mono font-semibold uppercase tracking-wider text-[11px] text-foreground/80';
        leftDiv.innerHTML = `<span class="inline-block w-2 h-2 rounded-full bg-primary/70"></span><span>${langName || 'Code'}</span>`;

        const rightDiv = document.createElement('div');
        rightDiv.className = 'flex items-center gap-1';

        const copyBtn = document.createElement('button');
        copyBtn.type = 'button';
        copyBtn.className = 'text-[11px] font-sans px-2 py-0.5 rounded hover:bg-background/80 text-muted-foreground hover:text-foreground transition-colors cursor-pointer';
        copyBtn.textContent = 'Copy';
        copyBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          const text = codeEl ? codeEl.textContent || '' : pre.textContent || '';
          navigator.clipboard.writeText(text).then(() => {
            copyBtn.textContent = 'Copied!';
            setTimeout(() => { copyBtn.textContent = 'Copy'; }, 2000);
          }).catch(() => {
            toast.error('Failed to copy code');
          });
        });

        const toggleBtn = document.createElement('button');
        toggleBtn.type = 'button';
        toggleBtn.className = 'flex items-center gap-1 text-[11px] font-sans px-2 py-0.5 rounded hover:bg-background/80 text-muted-foreground hover:text-foreground transition-colors cursor-pointer';
        toggleBtn.innerHTML = `<span>Collapse</span><svg class="code-toggle-chevron w-3.5 h-3.5 transition-transform" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>`;

        let isCollapsed = false;
        const toggleCollapse = () => {
          isCollapsed = !isCollapsed;
          const chevron = toggleBtn.querySelector('.code-toggle-chevron');
          if (isCollapsed) {
            pre.style.display = 'none';
            toggleBtn.querySelector('span')!.textContent = 'Expand';
            if (chevron) chevron.classList.add('-rotate-90');
            header.classList.remove('border-b');
          } else {
            pre.style.display = '';
            toggleBtn.querySelector('span')!.textContent = 'Collapse';
            if (chevron) chevron.classList.remove('-rotate-90');
            header.classList.add('border-b');
          }
        };

        header.style.cursor = 'pointer';
        header.addEventListener('click', toggleCollapse);

        rightDiv.appendChild(copyBtn);
        rightDiv.appendChild(toggleBtn);
        header.appendChild(leftDiv);
        header.appendChild(rightDiv);

        pre.parentNode?.insertBefore(wrapper, pre);
        wrapper.appendChild(header);
        wrapper.appendChild(pre);
      });
    }
  }, [displayBodyHtml, article?.contentFormat]);

  useEffect(() => {

    const extractHeadings = () => {
      const container = articleBodyRef.current;
      if (!container) {
        setTocEntries([]);
        return;
      }
      const headings = Array.from(container.querySelectorAll<HTMLElement>('h1, h2, h3, h4'));
      const seen = new Map<string, number>();
      const entries: TocEntry[] = [];

      headings.forEach((heading) => {
        const text = heading.textContent?.trim() || '';
        if (!text) return;

        let id = heading.id || slugify(text) || `section-${Math.random().toString(36).substring(2, 7)}`;
        const count = seen.get(id) ?? 0;
        seen.set(id, count + 1);
        if (count > 0) id = `${id}-${count}`;
        heading.id = id;

        entries.push({
          id,
          text,
          level: heading.tagName === 'H3' || heading.tagName === 'H4' ? 3 : 2,
        });
      });

      setTocEntries(entries);
      if (entries.length > 0) {
        setActiveHeadingId((prev) => (prev && entries.some((e) => e.id === prev) ? prev : entries[0].id));
      }
    };

    // Defer querySelectorAll to next frame to ensure React innerHTML has mounted
    const frameId = requestAnimationFrame(extractHeadings);

    return () => {
      cancelAnimationFrame(frameId);
    };
  }, [displayBodyHtml, bodyHtml]);

  // Dynamically update active right-rail TOC heading on scroll
  useEffect(() => {
    if (tocEntries.length === 0) return;

    setActiveHeadingId((prev) => (prev && tocEntries.some((e) => e.id === prev) ? prev : tocEntries[0].id));

    let ticking = false;

    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const container = articleBodyRef.current;
          if (!container) {
            ticking = false;
            return;
          }

          const scrollContainer = container.closest('main') || container.closest('.overflow-auto') || document.documentElement;
          const headingElements = tocEntries
            .map((entry) => container.querySelector<HTMLElement>(`[id="${CSS.escape(entry.id)}"]`))
            .filter((el): el is HTMLElement => el !== null);

          if (headingElements.length === 0) {
            ticking = false;
            return;
          }

          const isElementContainer = scrollContainer instanceof HTMLElement && scrollContainer !== document.documentElement;
          const scrollTop = isElementContainer ? scrollContainer.scrollTop : (window.scrollY || document.documentElement.scrollTop);
          const clientHeight = isElementContainer ? scrollContainer.clientHeight : window.innerHeight;
          const scrollHeight = isElementContainer ? scrollContainer.scrollHeight : document.documentElement.scrollHeight;

          // Header clearance offset (nav header is 56px / 14rem)
          const targetTopLimit = isElementContainer ? scrollContainer.getBoundingClientRect().top + 100 : 140;

          let activeId = tocEntries[0].id;
          for (const heading of headingElements) {
            const rect = heading.getBoundingClientRect();
            if (rect.top <= targetTopLimit) {
              activeId = heading.id;
            } else {
              break;
            }
          }

          // Highlight last heading if near bottom of scroll container
          if (scrollHeight > clientHeight + 100 && scrollTop + clientHeight >= scrollHeight - 60) {
            activeId = tocEntries[tocEntries.length - 1].id;
          }

          setActiveHeadingId(activeId);
          ticking = false;
        });
        ticking = true;
      }
    };

    const container = articleBodyRef.current;
    const scrollTarget = container?.closest('main') || container?.closest('.overflow-auto') || window;

    handleScroll();
    scrollTarget.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('scroll', handleScroll, { passive: true });

    return () => {
      scrollTarget.removeEventListener('scroll', handleScroll);
      window.removeEventListener('scroll', handleScroll);
    };
  }, [tocEntries]);

  if (loadingArticle) {
    return (
      <PublicLayout>
        <ArticleSkeleton />
      </PublicLayout>
    );
  }

  if (error || !article) {
    return (
      <PublicLayout>
        <div className="max-w-4xl mx-auto text-center py-20">
          <BookOpen className="h-16 w-16 mx-auto text-muted-foreground/30 mb-6" />
          <h1 className="text-2xl font-bold text-foreground mb-2">Article Not Found</h1>
          <p className="text-muted-foreground mb-6">
            This article doesn't exist or hasn't been published yet.
          </p>
          <Button asChild>
            <Link to="/">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Home
            </Link>
          </Button>
        </div>
      </PublicLayout>
    );
  }

  const thumbnailUrl = article.thumbnailUrl || '';
  const publishDate = article.publishedAt
    ? new Date(article.publishedAt).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      })
    : new Date(article.createdAt).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });

  const relatedItems = (primaryTopicId ? topicContent ?? [] : categoryFallback?.items ?? []).filter(
    (item) => item.id !== article.id
  );

  const recommendedCourses = (
    (categoryCourses?.items?.length ? categoryCourses.items : recentCourses?.items) ?? []
  ).slice(0, 2);

  const showToc = tocEntries.length >= MIN_HEADINGS_FOR_TOC;

  const handleTocClick = (id: string) => (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    const container = articleBodyRef.current;
    const element = container
      ? container.querySelector<HTMLElement>(`[id="${CSS.escape(id)}"]`) || document.getElementById(id)
      : document.getElementById(id);

    if (element) {
      const scrollContainer = container?.closest('main') || container?.closest('.overflow-auto');
      if (scrollContainer && scrollContainer instanceof HTMLElement) {
        const containerRect = scrollContainer.getBoundingClientRect();
        const elementRect = element.getBoundingClientRect();
        const yOffset = -24; // Clearance offset below top header inside main container
        const targetScrollTop = scrollContainer.scrollTop + (elementRect.top - containerRect.top) + yOffset;
        scrollContainer.scrollTo({ top: targetScrollTop, behavior: 'smooth' });
      } else {
        const yOffset = -100;
        const y = element.getBoundingClientRect().top + window.pageYOffset + yOffset;
        window.scrollTo({ top: y, behavior: 'smooth' });
      }
      setActiveHeadingId(id);
      setMobileTocOpen(false);
    }
  };

  const renderTocList = () => (
    <ul className="space-y-1.5 text-xs">
      {tocEntries.map((entry) => {
        const isActive = activeHeadingId === entry.id;
        return (
          <li key={entry.id} className={entry.level === 3 ? 'pl-3' : ''}>
            <a
              href={`#${entry.id}`}
              onClick={handleTocClick(entry.id)}
              className={`block truncate py-1 px-2 rounded-md transition-all ${
                isActive
                  ? 'bg-primary/10 text-primary font-bold border-l-2 border-primary'
                  : 'text-muted-foreground hover:text-foreground hover:bg-muted/40'
              }`}
            >
              {entry.text}
            </a>
          </li>
        );
      })}
    </ul>
  );

  // When hasPendingDraft is true, the public `article` payload already holds the
  // *published* snapshot in its title/description/body fields (see the backend's
  // articleToPublicCMS) — the real in-progress draft comes from draftArticle.
  const activeTitle = hasPendingDraft && (diffViewMode === 'draft' || diffViewMode === 'diff') && draftArticle
    ? draftArticle.title || ''
    : article.title || 'Untitled Article';
  const activeDescription = hasPendingDraft && (diffViewMode === 'draft' || diffViewMode === 'diff') && draftArticle
    ? draftArticle.description || ''
    : article.description || '';

  return (
    <PublicLayout>
      {/* ── Confluence-style Inline Page Editor Header (Super Admin) ───────── */}
      <InlinePageEditor
        contentType="article"
        contentId={article.id}
        initialTitle={draftArticle?.title ?? article.title ?? ''}
        initialDescription={draftArticle?.description ?? article.description ?? ''}
        initialBody={draftArticle?.body ?? bodyHtml ?? ''}
        contentFormat={article.contentFormat}
        isEditing={isInlineEditing}
        onClose={() => setIsInlineEditing(false)}
        onSave={handleSaveArticleRevision}
      />

      <PublicQuickEditBar
        contentType="article"
        contentId={article.id}
        currentTitle={draftArticle?.title ?? article.title ?? 'Untitled'}
        currentDescription={draftArticle?.description ?? article.description ?? ''}
        currentBody={draftArticle?.body ?? bodyHtml ?? ''}
        contentFormat={article.contentFormat}
        hasPendingDraft={hasPendingDraft}
        pendingDraftStatus={article.status}
        pendingDraftAuthorId={draftArticle?.updatedBy ?? null}
        isViewingPending={isViewingPending}
        onToggleView={setIsViewingPending}
        onStartInlineEdit={() => setIsInlineEditing(true)}
        onSaveRevision={handleSaveArticleRevision}
      />

      <div className="max-w-[1520px] mx-auto pt-6 pb-16 px-4 sm:px-6 lg:px-8">
        {/* ── Privileged Admin Visual Diff Banner Overlay ─────────────────── */}
        {hasPendingDraft && (isAdmin || isMasterAdmin) && (
          <ContentDiffOverlay
            publishedTitle={article.publishedTitle || article.title || ''}
            draftTitle={draftArticle?.title || article.title || ''}
            publishedDescription={article.publishedDescription || article.description || ''}
            draftDescription={draftArticle?.description || article.description || ''}
            publishedBody={publishedBodyText}
            draftBody={draftBodyText}
            status={draftArticle?.status || article.status || 'DRAFT'}
            hasPendingDraft={hasPendingDraft}
            version={draftArticle?.version || article.version || 2}
            publishedVersion={article.publishedVersion || 1}
            viewMode={diffViewMode}
            onViewModeChange={setDiffViewMode}
            onStartInlineEdit={() => setIsInlineEditing(true)}
            canEdit={canQuickEditPublic}
          />
        )}

        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-sm text-muted-foreground mb-6">
          <Link to="/" className="hover:text-primary transition-colors">Home</Link>
          <ChevronRight className="w-4 h-4" />
          <Link to="/explore/articles" className="hover:text-primary transition-colors">Articles</Link>
          <ChevronRight className="w-4 h-4" />
          <span className="text-foreground truncate max-w-[200px]">{article.title || 'Untitled'}</span>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 xl:gap-10 items-start">
          {/* LEFT RAIL: Related Content & Next Steps */}
          <aside className="hidden lg:block lg:col-span-3 xl:col-span-2 space-y-4 lg:sticky lg:top-24">
            {relatedItems.length > 0 && (
              <Card className="rounded-2xl border border-border p-4 space-y-3 shadow-sm bg-card">
                <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-primary" /> Related Articles
                </h3>
                <ul className="space-y-1.5">
                  {relatedItems.slice(0, 4).map((item) => (
                    <li key={item.id}>
                      <Link to={buildArticleUrl(item)} className="flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 hover:bg-primary/5 group">
                        <span className="min-w-0">
                          <span className="block text-xs font-semibold text-foreground group-hover:text-primary line-clamp-2">{item.title}</span>
                          {item.categoryName && <span className="block text-[11px] text-muted-foreground">{item.categoryName}</span>}
                        </span>
                        <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </Card>
            )}

            {recommendedCourses.length > 0 && (
              <Card className="rounded-2xl border border-border p-4 space-y-3 shadow-sm bg-card mt-4">
                <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-primary" /> Next Steps
                </h3>
                <ul className="space-y-1.5">
                  {recommendedCourses.slice(0, 3).map((course) => (
                    <li key={course.id}>
                      <Link to={buildCourseUrl(course)} className="flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 hover:bg-primary/5 group">
                        <span className="min-w-0">
                          <span className="block text-xs font-semibold text-foreground group-hover:text-primary line-clamp-2">{course.title}</span>
                          <span className="block text-[11px] text-muted-foreground">Course</span>
                        </span>
                        <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </Card>
            )}
          </aside>

          {/* MAIN ARTICLE CONTENT */}
          <article className="lg:col-span-9 xl:col-span-7 w-full min-w-0 bg-card/60 backdrop-blur-xs border border-border/70 rounded-2xl p-6 sm:p-8 lg:p-10 shadow-xs">
            {/* Header Section */}
            <header className="mb-8">
              <div className="flex items-center gap-2 mb-4 flex-wrap">
                <Badge variant="secondary">
                  <BookOpen className="w-3 h-3 mr-1" />
                  Article
                </Badge>
                {article.categoryName && (
                  <Badge variant="outline">{article.categoryName}</Badge>
                )}
              </div>

              {(() => {
                const titleDiffMode = hasPendingDraft && diffViewMode === 'diff' && (isAdmin || isMasterAdmin) && !!article.publishedTitle;
                return (
                  <h1
                    className="font-display text-3xl md:text-4xl lg:text-5xl font-bold text-foreground mb-4 leading-tight tracking-tight"
                    dangerouslySetInnerHTML={
                      titleDiffMode
                        ? { __html: computeWordDiff(article.publishedTitle || '', activeTitle) }
                        : undefined
                    }
                  >
                    {!titleDiffMode && activeTitle}
                  </h1>
                );
              })()}

              {activeDescription && (() => {
                const descDiffMode = hasPendingDraft && diffViewMode === 'diff' && (isAdmin || isMasterAdmin) && !!article.publishedDescription;
                return (
                  <p
                    className="text-xl text-muted-foreground mb-6 leading-relaxed"
                    dangerouslySetInnerHTML={
                      descDiffMode
                        ? { __html: computeWordDiff(article.publishedDescription || '', activeDescription) }
                        : undefined
                    }
                  >
                    {!descDiffMode && activeDescription}
                  </p>
                );
              })()}

              {/* Author and meta info */}
              <div className="flex flex-wrap items-center gap-6 text-sm text-muted-foreground mb-6">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                    <User className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <p className="font-medium text-foreground">Content Team</p>
                    <p className="text-xs">Author</p>
                  </div>
                </div>

                <Separator orientation="vertical" className="h-8" />

                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4" />
                  {publishDate}
                </div>

                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4" />
                  5 min read
                </div>

                {articleState?.status === 'READ' || articleState?.isRead ? (
                  <Badge className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 font-bold flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> Read
                  </Badge>
                ) : articleState?.status === 'REFERRED' || articleState?.isReferred ? (
                  <Badge variant="outline" className="border-blue-500/40 text-blue-600 dark:text-blue-400 bg-blue-500/10 font-bold flex items-center gap-1">
                    <Eye className="w-3.5 h-3.5" /> Referred
                  </Badge>
                ) : null}
              </div>

              {/* AI layer: accepted TL;DR only */}
              {article?.id && <TldrBlock contentId={article.id} />}

              {/* Topic chips */}
              {topics.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-6">
                  {topics.map((topic) => (
                    <TopicChip key={topic.id} name={topic.name} slug={topic.slug} />
                  ))}
                </div>
              )}

              {/* Action buttons */}
              <div className="pb-6 border-b border-border space-y-3">
                <InteractionBar
                  contentType="article"
                  contentId={article.id}
                  discussRef={discussRef as React.RefObject<HTMLElement>}
                />
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant={articleState?.isRead ? 'secondary' : 'outline'}
                    size="sm"
                    onClick={handleToggleRead}
                    className={cn(
                      'gap-2 font-bold rounded-xl text-xs',
                      articleState?.isRead ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30' : 'text-foreground'
                    )}
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    {articleState?.isRead ? 'Read Completed' : 'Mark as Read'}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setHighlightsPanelOpen(true)}
                    className="gap-2 text-amber-600 border-amber-300 hover:bg-amber-50 hover:border-amber-400 rounded-xl text-xs"
                  >
                    <Highlighter className="w-4 h-4" />
                    My Highlights &amp; Notes
                  </Button>
                </div>
              </div>
            </header>

            {/* Mobile table of contents (collapsible) */}
            {showToc && (
              <div className="lg:hidden mb-8 rounded-lg border border-border">
                <button
                  type="button"
                  onClick={() => setMobileTocOpen((open) => !open)}
                  className="w-full flex items-center justify-between px-4 py-3 text-sm font-medium text-foreground"
                  aria-expanded={mobileTocOpen}
                >
                  <span className="flex items-center gap-2">
                    <List className="w-4 h-4" />
                    On this page
                  </span>
                  <ChevronDown className={cn('w-4 h-4 transition-transform', mobileTocOpen && 'rotate-180')} />
                </button>
                {mobileTocOpen && <div className="px-4 pb-4">{renderTocList()}</div>}
              </div>
            )}

            {/* Featured Image */}
            {thumbnailUrl && !imageError && (
              <div className="relative aspect-video rounded-2xl overflow-hidden bg-gradient-to-br from-primary/10 to-accent/10 mb-10">
                <img
                  src={thumbnailUrl}
                  alt={article.title || 'Article thumbnail'}
                  className="w-full h-full object-cover"
                  onError={() => {
                    setImageError(true);
                  }}
                />
              </div>
            )}

            {/* Article Content */}
            <div className="prose prose-lg max-w-none">
              {loadingBody ? (
                <div className="space-y-4">
                  {[...Array(10)].map((_, i) => (
                    <Skeleton key={i} className="h-4 w-full" />
                  ))}
                </div>
              ) : bodyHtml ? (
                <HighlightOverlay
                  contentType="article"
                  contentId={article.id}
                  contentSlug={articleId}
                  contentTitle={article.title ?? undefined}
                >
                  <div
                    ref={articleBodyRef}
                    className="educative-article-reader article-content text-foreground leading-relaxed"
                    dangerouslySetInnerHTML={{ __html: sanitizeHtml(displayBodyHtml) }}
                  />
                </HighlightOverlay>
              ) : (
                <Card className="p-8 text-center border-dashed bg-muted/30">
                  <p className="text-muted-foreground">No content available for this article.</p>
                </Card>
              )}
            </div>

            {/* Attachments */}
            {article.attachments && article.attachments.length > 0 && (
              <section className="mt-12">
                <h3 className="text-xl font-semibold mb-4">Attachments</h3>
                <div className="grid gap-3">
                  {article.attachments.map((attachment) => (
                    <a
                      key={attachment.name}
                      href={attachment.url}
                      download
                      className="flex items-center gap-3 p-4 rounded-lg border border-border hover:border-primary/50 hover:bg-muted/50 transition-colors"
                    >
                      <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                        <BookOpen className="w-5 h-5 text-primary" />
                      </div>
                      <div className="flex-1">
                        <p className="font-medium text-foreground">{attachment.name}</p>
                        <p className="text-sm text-muted-foreground">
                          {(attachment.size / 1024).toFixed(1)} KB • {attachment.mimeType}
                        </p>
                      </div>
                    </a>
                  ))}
                </div>
              </section>
            )}

            {/* Removed old Related Content sections (now in Left Rail) */}

            {/* Footer actions */}
            <div className="mt-10 pt-8 border-t border-border">
              <div className="flex items-center justify-between flex-wrap gap-4">
                <Button variant="outline" asChild className="rounded-xl">
                  <Link to="/">
                    <ArrowLeft className="w-4 h-4 mr-2" />
                    Back to Home
                  </Link>
                </Button>
                <Button variant="outline" size="sm" className="rounded-xl">
                  <Share2 className="w-4 h-4 mr-2" />
                  Share Article
                </Button>
              </div>
            </div>

            {/* AI layer: article tutor (hidden unless enabled and email verified) */}
            {article?.id && <TutorPanel contentType="article" contentId={article.id} className="mt-8" />}

            {/* Discuss / Comments section anchor */}
            <div ref={discussRef} className="mt-8 pt-6 border-t border-border">
              {article?.id && (
                <CommentsSection contentType="article" contentId={article.id} />
              )}
            </div>
          </article>

          {/* Desktop right-rail table of contents */}
          {showToc && (
            <aside className="hidden xl:block xl:col-span-3 sticky top-24">
              <Card className="rounded-2xl border border-border/70 p-4 bg-card/60 backdrop-blur-xs shadow-xs">
                <h2 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
                  <List className="w-4 h-4 text-primary" />
                  On this page
                </h2>
                {renderTocList()}
              </Card>
            </aside>
          )}
        </div>
      </div>

      {/* Highlights & Notes side panel */}
      <HighlightsPanel
        open={highlightsPanelOpen}
        onClose={() => setHighlightsPanelOpen(false)}
        contentType="article"
        contentId={article.id}
        contentUrl={`/article/${articleId}`}
        contentTitle={article.title ?? undefined}
      />

      {/* Article content styles */}
      <style>{`
        .article-content h1 { font-size: 2rem; font-weight: 700; margin-top: 2rem; margin-bottom: 1rem; line-height: 1.3; }
        .article-content h2 { font-size: 1.5rem; font-weight: 600; margin-top: 1.75rem; margin-bottom: 0.75rem; line-height: 1.35; scroll-margin-top: 6rem; }
        .article-content h3 { font-size: 1.25rem; font-weight: 600; margin-top: 1.5rem; margin-bottom: 0.5rem; line-height: 1.4; scroll-margin-top: 6rem; }
        .article-content p { margin-bottom: 1rem; line-height: 1.75; }
        .article-content ul { list-style-type: disc; margin-bottom: 1rem; padding-left: 1.75rem; }
        .article-content ol { list-style-type: decimal; margin-bottom: 1rem; padding-left: 1.75rem; }
        .article-content li { margin-bottom: 0.35rem; line-height: 1.7; }
        .article-content li > p { margin-bottom: 0; }
        .article-content blockquote { border-left: 4px solid #2563eb; padding: 0.85rem 1.25rem; margin: 1.5rem 0; background: #f8fafc; border: 1px solid #e2e8f0; border-left: 4px solid #2563eb; border-radius: 0 0.375rem 0.375rem 0; }
        .article-content blockquote p { color: #0f172a; font-style: normal; font-weight: 500; margin-bottom: 0; }
        .dark .article-content blockquote { background: #0f172a; border-color: #334155; border-left-color: #3b82f6; }
        .dark .article-content blockquote p { color: #f8fafc; }
        .article-content pre { background: #f8fafc; color: #0f172a; border: 1px solid #cbd5e1; padding: 1.25rem; border-radius: 0.5rem; overflow-x: auto; margin-bottom: 1.25rem; font-family: 'JetBrains Mono', 'Fira Code', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size: 0.9em; line-height: 1.6; white-space: pre; }
        .dark .article-content pre { background: #0f172a; color: #f8fafc; border-color: #334155; }
        .article-content code { font-family: 'JetBrains Mono', 'Fira Code', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; background: #f1f5f9; color: #0f172a; border: 1px solid #e2e8f0; padding: 0.15rem 0.4rem; border-radius: 0.25rem; font-size: 0.875em; font-weight: 500; }
        .dark .article-content code { background: #1e293b; color: #f8fafc; border-color: #334155; }
        .article-content pre code { background: none; color: inherit; padding: 0; font-size: inherit; white-space: pre; border: none; }
        .article-content figure { margin: 1.5rem 0; text-align: center; }
        .article-content figure img { margin: 0 auto; }
        .article-content figcaption { font-size: 0.875rem; color: hsl(var(--muted-foreground)); margin-top: 0.5rem; }
        .article-content img { max-width: 100%; height: auto; border-radius: 0.5rem; margin: 1.5rem 0; display: block; }
        .article-content a { color: hsl(var(--primary)); text-decoration: underline; }
        .article-content a:hover { text-decoration: none; }
        .article-content hr { margin: 2rem 0; border: none; border-top: 1px solid hsl(var(--border)); }
        .article-content table { width: 100%; border-collapse: collapse; margin-bottom: 1rem; }
        .article-content th, .article-content td { border: 1px solid hsl(var(--border)); padding: 0.75rem; text-align: left; }
        .article-content th { background: hsl(var(--muted)); font-weight: 600; }
      `}</style>
    </PublicLayout>
  );
}
