import NewsCard from '../common/NewsCard';
import SectionHead from '../common/SectionHead';
import CategorySection from '../home/CategorySection';

// ----------------------------------------
// TAG HELPERS
// ----------------------------------------

function getArticleTags(article) {
  if (!Array.isArray(article?.tags)) return [];

  return article.tags
    .map((tag) => {
      if (typeof tag === 'string') {
        return {
          name: tag,
          slug: tag,
        };
      }

      return {
        name: tag?.name || tag?.slug || '',
        slug: tag?.slug || tag?.name || '',
      };
    })
    .filter((tag) => tag.name && tag.slug);
}

function getTagKey(tag) {
  return String(tag.slug || tag.name)
    .trim()
    .toLowerCase();
}

// ----------------------------------------
// RELATED STORIES
// ----------------------------------------

export default function RelatedStories({
  current,
  items = [],
  exclude,
}) {
  const others = items.filter(
    (article) =>
      article.slug !== current.slug &&
      article.slug !== exclude
  );

  if (!others.length) return null;

  // ------------------------------------
  // UP NEXT
  // ------------------------------------

  const index = items.findIndex(
    (article) => article.slug === current.slug
  );

  const nextStory =
    items
      .slice(index + 1)
      .find(
        (article) =>
          article.slug !== current.slug &&
          article.slug !== exclude
      ) || others[0];

  // ------------------------------------
  // FIND ARTICLES WITH SHARED TAGS
  // ------------------------------------

  const currentTags = getArticleTags(current);

  const currentTagKeys = new Set(
    currentTags.map(getTagKey)
  );

  const tagRelated = others
    .map((article) => {
      const matchingTags = getArticleTags(article).filter(
        (tag) => currentTagKeys.has(getTagKey(tag))
      );

      return {
        article,
        matchingTags,
      };
    })
    .filter(
      (result) => result.matchingTags.length > 0
    )
    .sort((a, b) => {
      // More shared tags get priority.
      if (
        b.matchingTags.length !==
        a.matchingTags.length
      ) {
        return (
          b.matchingTags.length -
          a.matchingTags.length
        );
      }

      // Then prioritise newer articles.
      return (
        Date.parse(b.article.published_at || '') -
        Date.parse(a.article.published_at || '')
      );
    });

  // ------------------------------------
  // SAME CATEGORY FALLBACK
  // ------------------------------------

  const category = (
    current.category || ''
  ).toLowerCase();

  const sameCategory = others
    .filter(
      (article) =>
        article.slug !== nextStory?.slug &&
        (article.category || '').toLowerCase() === category
    )
    .slice(0, 3);

  // Prefer shared-tag articles.
  const tagStories = tagRelated
    .map((result) => result.article)
    .filter(
      (article) => article.slug !== nextStory?.slug
    )
    .slice(0, 3);

  const topicStories = tagStories.length
    ? tagStories
    : sameCategory;

  // Create a meaningful section heading.
  const topicTitle = tagStories.length
    ? `More on ${tagRelated[0].matchingTags[0].name}`
    : current.category || 'News';

  // ------------------------------------
  // LATEST STORIES
  // ------------------------------------

  const used = new Set(
    [nextStory, ...topicStories]
      .filter(Boolean)
      .map((article) => article.slug)
  );

  const latest = others
    .filter((article) => !used.has(article.slug))
    .slice(0, 4);

  // ------------------------------------
  // RENDER
  // ------------------------------------

  return (
    <div className="space-y-14 border-t border-line pt-12">

      {/* UP NEXT */}
      {nextStory && (
        <section aria-label="Up next">
          <SectionHead title="Up next" />

          <NewsCard
            item={nextStory}
            variant="overlay"
          />
        </section>
      )}

      {/* SHARED TAGS / SAME CATEGORY */}
      {topicStories.length > 0 && (
        <CategorySection
          title={topicTitle}
          items={topicStories}
          layout="trio"
        />
      )}

      {/* LATEST STORIES */}
      {latest.length > 0 && (
        <section aria-label="Latest stories">
          <SectionHead
            title="Latest stories"
            to="/"
            linkText="Go to homepage"
          />

          <div className="grid gap-x-10 gap-y-8 md:grid-cols-12">

            <div className="md:col-span-5">
              <NewsCard
                item={latest[0]}
                variant="media"
              />
            </div>

            {latest.length > 1 && (
              <div className="md:col-span-7 md:border-l md:border-line md:pl-9">
                {latest.slice(1).map((article) => (
                  <NewsCard
                    key={article.id || article.slug}
                    item={article}
                    variant="row"
                    large
                  />
                ))}
              </div>
            )}

          </div>
        </section>
      )}

    </div>
  );
}