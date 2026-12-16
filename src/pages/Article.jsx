import { Fragment, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Layout from '../components/layout/Layout';
import Sidebar from '../components/home/Sidebar';
import Ad from '../components/common/Ad';
import { Tag } from '../components/common/NewsCard';
import ReadingProgress from '../components/article/ReadingProgress';
import ArticleTools from '../components/article/ArticleTools';
import RelatedStories from '../components/article/RelatedStories';
// import { api } from '../api';
import { SAMPLE_ARTICLES, FALLBACK_IMAGE, ADVERTISEMENTS } from '../data/sample';
import useArticles from '../hooks/useArticles';
import { formatDateTime } from '../utils/format';

const TEXT_SIZES = ['text-[1.1rem]', 'text-[1.25rem]', 'text-[1.4rem]'];

const articleAd =
  ADVERTISEMENTS.find((ad) => ad.placement === 'article_inline') ||
  ADVERTISEMENTS.find((ad) => ad.placement === 'homepage_banner');

export default function Article() {
  const { slug } = useParams();
  const [item, setItem] = useState(null);
  const [textStep, setTextStep] = useState(1);
  const articleRef = useRef(null);
  const { items = [] } = useArticles();

  // useEffect(() => {
  //   setItem(null);
  //   window.scrollTo(0, 0);
  //   api('/articles/' + slug)
  //     .then(setItem)
  //     .catch(() =>
  //       setItem(SAMPLE_ARTICLES.find((a) => a.slug === slug) || SAMPLE_ARTICLES[0]),
  //     );
  // }, [slug]);

  const others = items.filter((article) => article.slug !== slug);
  const category = (item?.category || '').toLowerCase();
  const readAlso =
    others.find((article) => (article.category || '').toLowerCase() === category) ||
    others[0];

  const paragraphs = (item?.content || '').split(/\n+/).filter(Boolean);
  const words = (item?.content || '').trim().split(/\s+/).filter(Boolean).length;
  const readMinutes = Math.max(1, Math.round(words / 200));
  const author = item?.author || '24 Journalism Desk';

  return (
    <Layout tickerItems={items}>
      {!item ? (
        <div className="wrap py-14">
          <div className="max-w-3xl animate-pulse space-y-4" aria-label="Loading story">
            <div className="h-4 w-24 rounded bg-fog" />
            <div className="h-12 w-full rounded bg-fog" />
            <div className="h-12 w-4/5 rounded bg-fog" />
            <div className="mt-8 aspect-video w-full rounded bg-fog" />
          </div>
        </div>
      ) : (
        <>
          <ReadingProgress targetRef={articleRef} />

          <div className="wrap grid items-start gap-12 py-8 lg:py-10 xl:grid-cols-[minmax(0,1fr)_340px] xl:gap-14">
            <article ref={articleRef} className="min-w-0">
              <Tag>{item.category || 'News'}</Tag>

              <h1 className="mb-5 mt-3 max-w-[22ch] font-serif text-4xl font-bold leading-[1.06] tracking-tight text-ink sm:text-5xl lg:text-[3.6rem]">
                {item.title}
              </h1>
{/* FEATURED IMAGE */}
              <figure className="mb-9">
                <img
                  src={item.featured_image || FALLBACK_IMAGE}
                  alt=""
                  fetchPriority="high"
                  className="aspect-video w-full rounded-sm object-cover"
                />
                {item.image_caption && (
                  <figcaption className="mt-2.5 text-sm text-steel">
                    {item.image_caption}
                  </figcaption>
                )}
              </figure>
              {item.excerpt && (
                <p className="max-w-[56ch] font-serif text-xl leading-relaxed text-ink-2 lg:text-2xl">
                  {item.excerpt}
                </p>
              )}

              {/* BYLINE + TOOLS */}
              <div className="my-7 flex flex-wrap items-center justify-between gap-4 border-y border-line py-4">
                <div className="flex items-center gap-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-navy text-sm font-bold text-white">
                    {author.trim()[0]?.toUpperCase() || 'J'}
                  </span>

                  <p className="text-sm leading-snug text-steel">
                    <span className="block font-bold text-ink">{author}</span>
                    <time dateTime={item.published_at}>
                      {formatDateTime(item.published_at)}
                    </time>
                    <span className="mx-2 inline-block size-1 rounded-full bg-current align-middle opacity-50" />
                    {readMinutes} min read
                  </p>
                </div>

                <ArticleTools
                  item={item}
                  textStep={textStep}
                  onTextStep={() => setTextStep((step) => (step + 1) % TEXT_SIZES.length)}
                />
              </div>

              

              {/* BODY */}
              <div
                className={`max-w-[68ch] font-serif leading-[1.75] text-ink transition-[font-size] duration-200 ${TEXT_SIZES[textStep]}`}
              >
                {paragraphs.map((paragraph, index) => (
                  <Fragment key={index}>
                    <p className="mb-6">{paragraph}</p>

                    {readAlso && index === Math.min(2, paragraphs.length - 1) && (
                      <aside className="my-9 border-l-4 border-signal pl-5 font-sans">
                        <p className="text-sm font-bold text-signal">Read also</p>
                        <Link
                          to={'/news/' + readAlso.slug}
                          className="mt-1 block font-serif text-xl font-bold leading-snug text-ink decoration-1 underline-offset-4 hover:underline"
                        >
                          {readAlso.title}
                        </Link>
                      </aside>
                    )}
                  </Fragment>
                ))}
              </div>

              <Ad ad={articleAd} className="mt-10" />
            </article>

            <Sidebar items={others} />
          </div>

          <div className="wrap pb-16">
            <RelatedStories current={item} items={items} exclude={readAlso?.slug} />
          </div>
        </>
      )}
    </Layout>
  );
}