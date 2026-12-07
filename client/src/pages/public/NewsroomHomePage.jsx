import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronLeft, ChevronRight, Clock3, Eye, MapPin, MessageCircle, Pause, Play, RefreshCw } from 'lucide-react';
import Seo from '../../components/common/Seo';
import ContentImage from '../../components/content/ContentImage';
import HomeMediaFallback from '../../components/content/HomeMediaFallback';
import EmptyState from '../../components/common/EmptyState';
import { LoadingBlock } from '../../components/common/Loading';
import { articleApi } from '../../api/content.api';
import { formatNumber, formatRelativeTime, truncate } from '../../utils/formatters';
import { contentPath } from '../../utils/content';
import { mediaUrl } from '../../utils/media';
import { HOME_HERO_AUTOPLAY_MS, hasHeroImage, heroStoryId, selectHomeHeroStories } from '../../utils/homeHero';
import './HomePage.css';
import './HomeUrbanPortal.css';
import './NewsroomIsolation.css';

function getItemKey(item, prefix, index) {
  return String(item?._id || item?.id || item?.slug || `${prefix}-${index}`);
}

function articleCategory(item) {
  return item?.primaryCategoryId?.name || 'Tin Hòa Lạc';
}

function itemTime(item) {
  return formatRelativeTime(item?.publishedAt || item?.createdAt);
}

function SectionHeader({ title, to, label = 'Xem tất cả' }) {
  return (
    <header className="home-ref-section-header">
      <h2>{title}</h2>
      {to ? (
        <Link to={to}>
          {label}
          <ArrowRight size={13} />
        </Link>
      ) : null}
    </header>
  );
}

function SectionState({ loading, error, items, onRetry, children, emptyTitle }) {
  if (loading) {
    return (
      <div className="home-ref-state">
        <LoadingBlock />
      </div>
    );
  }

  if (error && !items.length) {
    return (
      <div className="home-ref-state home-ref-state--error">
        <RefreshCw size={24} />
        <strong>Chưa thể tải dữ liệu</strong>
        <button type="button" onClick={onRetry}>Thử lại</button>
      </div>
    );
  }

  if (!items.length) {
    return (
      <div className="home-ref-state">
        <EmptyState
          title={emptyTitle || 'Chưa có nội dung'}
          description="Nội dung mới sẽ được cập nhật tại đây."
        />
      </div>
    );
  }

  return children;
}

function MetaLine({ item, showArea = true, showViews = true }) {
  return (
    <div className="home-card-meta">
      {showArea && item?.primaryAreaId?.name ? (
        <span><MapPin size={12} /> {item.primaryAreaId.name}</span>
      ) : null}
      <span><Clock3 size={12} /> {itemTime(item)}</span>
      {showViews ? (
        <span><Eye size={12} /> {formatNumber(item?.viewCount)}</span>
      ) : null}
      {Number(item?.commentCount || 0) > 0 ? (
        <span><MessageCircle size={12} /> {formatNumber(item.commentCount)}</span>
      ) : null}
    </div>
  );
}

function HomeHeroCard({
  item,
  imageUrl,
  stories,
  activeIndex,
  onImageError,
  onSelect,
  onPrevious,
  onNext,
  manualPaused,
  onToggleAutoplay,
}) {
  if (!item) return null;
  const href = contentPath(item);
  const multiple = stories.length > 1;

  return (
    <article className="home-hero-card" role="region" aria-roledescription="carousel" aria-label="Tin nổi bật">
      <Link className="home-hero-card__media" to={href} aria-label={item.title}>
        {imageUrl ? (
          <img
            key={heroStoryId(item)}
            className="content-image home-hero-card__image"
            src={imageUrl}
            alt=""
            loading="eager"
            decoding="async"
            fetchPriority="high"
            onError={() => onImageError(heroStoryId(item))}
          />
        ) : (
          <HomeMediaFallback item={item} hero />
        )}
      </Link>
      <div className="home-hero-card__shade" />
      <div className="home-hero-card__content" aria-live="off">
        <span className="home-pill home-pill--gold">{articleCategory(item)}</span>
        <h1><Link to={href}>{item.title}</Link></h1>
        {item.summary ? <p>{truncate(item.summary, 155)}</p> : null}
        <MetaLine item={item} showArea={false} />
      </div>
      <Link className="home-hero-card__more" to={href}>
        Xem chi tiết <ArrowRight size={14} />
      </Link>

      {multiple ? (
        <>
          <button
            type="button"
            className="home-hero-card__arrow home-hero-card__arrow--previous"
            onClick={onPrevious}
            aria-label="Tin nổi bật trước"
          >
            <ChevronLeft size={19} />
          </button>
          <button
            type="button"
            className="home-hero-card__arrow home-hero-card__arrow--next"
            onClick={onNext}
            aria-label="Tin nổi bật tiếp theo"
          >
            <ChevronRight size={19} />
          </button>
          <div className="home-hero-card__controls" role="group" aria-label="Điều khiển tin nổi bật">
            <div className="home-hero-card__dots">
              {stories.map((story, index) => (
                <button
                  key={heroStoryId(story)}
                  type="button"
                  className={index === activeIndex ? 'is-active' : ''}
                  onClick={() => onSelect(index)}
                  aria-label={`Xem tin ${index + 1}: ${truncate(story.title, 56)}`}
                  aria-current={index === activeIndex ? 'true' : undefined}
                />
              ))}
            </div>
            <button
              type="button"
              className="home-hero-card__autoplay-toggle"
              onClick={onToggleAutoplay}
              aria-label={manualPaused ? 'Tiếp tục tự chuyển tin' : 'Tạm dừng tự chuyển tin'}
            >
              {manualPaused ? <Play size={13} fill="currentColor" /> : <Pause size={13} fill="currentColor" />}
            </button>
          </div>
        </>
      ) : null}
    </article>
  );
}

function HomeHeroCarousel({ articles }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [failedImageIds, setFailedImageIds] = useState([]);
  const [manualPaused, setManualPaused] = useState(false);
  const [hoverPaused, setHoverPaused] = useState(false);
  const [focusPaused, setFocusPaused] = useState(false);
  const stories = selectHomeHeroStories(articles, failedImageIds);
  const currentIndex = stories.length ? activeIndex % stories.length : 0;
  const item = stories[currentIndex] || null;

  useEffect(() => {
    if (stories.length < 2 || manualPaused || hoverPaused || focusPaused) {
      return undefined;
    }

    const timer = window.setInterval(() => {
      if (document.visibilityState === 'hidden') return;
      if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

      setActiveIndex((index) => (index + 1) % stories.length);
    }, HOME_HERO_AUTOPLAY_MS);

    return () => window.clearInterval(timer);
  }, [stories.length, manualPaused, hoverPaused, focusPaused]);

  const onImageError = useCallback((id) => {
    if (!id) return;
    setFailedImageIds((previous) => (
      previous.includes(id) ? previous : [...previous, id]
    ));
    setActiveIndex(0);
  }, []);

  if (!item) return null;

  const itemId = heroStoryId(item);
  const imageUrl = hasHeroImage(item) && !failedImageIds.includes(itemId)
    ? mediaUrl(item.thumbnailMediaId)
    : '';

  return (
    <div
      className="home-hero-carousel"
      onMouseEnter={() => setHoverPaused(true)}
      onMouseLeave={() => setHoverPaused(false)}
      onFocusCapture={() => setFocusPaused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setFocusPaused(false);
        }
      }}
    >
      <HomeHeroCard
        item={item}
        imageUrl={imageUrl}
        stories={stories}
        activeIndex={currentIndex}
        onImageError={onImageError}
        onSelect={(index) => {
          setActiveIndex(index);
          setManualPaused(true);
        }}
        onPrevious={() => {
          setActiveIndex((index) => (index + stories.length - 1) % stories.length);
          setManualPaused(true);
        }}
        onNext={() => {
          setActiveIndex((index) => (index + 1) % stories.length);
          setManualPaused(true);
        }}
        manualPaused={manualPaused}
        onToggleAutoplay={() => setManualPaused((paused) => !paused)}
      />
    </div>
  );
}

function HomeSideStory({ item }) {
  const href = contentPath(item);
  return (
    <article className="home-side-story">
      <Link className="home-side-story__image" to={href} aria-label={item.title}>
        <ContentImage media={item.thumbnailMediaId} alt={item.title} ratio="wide" fallback={<HomeMediaFallback item={item} />} />
      </Link>
      <div className="home-side-story__body">
        <span className="home-pill">{articleCategory(item)}</span>
        <h3><Link to={href}>{item.title}</Link></h3>
        <MetaLine item={item} />
      </div>
    </article>
  );
}

function HomeSpotlightStory({ item }) {
  const href = contentPath(item);
  return (
    <article className="home-spotlight-story">
      <Link to={href} className="home-spotlight-story__image" aria-label={item.title}>
        <ContentImage media={item.thumbnailMediaId} alt={item.title} ratio="wide" fallback={<HomeMediaFallback item={item} />} />
      </Link>
      <h3><Link to={href}>{item.title}</Link></h3>
      <MetaLine item={item} />
    </article>
  );
}


function newsItems(response) {
  return Array.isArray(response?.items) ? response.items.filter(item => item?.contentType === 'article') : [];
}
export default function NewsroomHomePage() {
  const [state,setState] = useState({ latest:[], planning:[], loading:true, error:false, planningError:false });
  const [revision,setRevision] = useState(0);
  const retry = () => setRevision(value => value + 1);
  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    Promise.allSettled([
      articleApi.list({ limit:12 }, { signal:controller.signal, cache:false }),
      articleApi.list({ category:'quy-hoach', limit:4 }, { signal:controller.signal, cache:false }),
    ]).then(([latest,planning]) => {
      if (!active) return;
      setState({ latest:latest.status === 'fulfilled' ? newsItems(latest.value) : [], planning:planning.status === 'fulfilled' ? newsItems(planning.value) : [], loading:false, error:latest.status === 'rejected', planningError:planning.status === 'rejected' });
    });
    return () => { active = false; controller.abort(); };
  },[revision]);
  const main = state.latest.slice(0,8);
  const latest = state.latest.slice(4,12);
  return <div className="dth-home home-ref home-reference-v2 newsroom-isolation">
    <Seo title="Đô Thị Hòa Lạc – Tin tức địa phương" description="Tin mới Hòa Lạc về quy hoạch, hạ tầng, kinh tế và đời sống." canonical="/" />
    <section className="home-reference-main"><div className="container">
      <SectionHeader title="Tiêu điểm hôm nay" to="/tin-tuc" />
      <SectionState loading={state.loading} error={state.error} items={main} onRetry={retry} emptyTitle="Chưa có tin nổi bật">
        <div className="home-reference-hero"><HomeHeroCarousel articles={main} /><div className="home-reference-side-list">{main.slice(1,4).map((item,index) => <HomeSideStory key={getItemKey(item,'side',index)} item={item} />)}</div></div>
      </SectionState>
      <section className="newsroom-isolation__section"><SectionHeader title="Tin mới nhất" to="/tin-tuc" />
        <SectionState loading={state.loading} error={state.error} items={latest} onRetry={retry} emptyTitle="Xem các tin nổi bật phía trên hoặc danh sách tin tức">
          <div className="newsroom-isolation__grid">{latest.map((item,index) => <HomeSpotlightStory key={getItemKey(item,'latest',index)} item={item} />)}</div>
        </SectionState>
      </section>
      <section className="newsroom-isolation__section"><SectionHeader title="Quy hoạch & phát triển đô thị" to="/tin-tuc?category=quy-hoach" />
        <SectionState loading={state.loading} error={state.planningError} items={state.planning} onRetry={retry} emptyTitle="Chưa có tin quy hoạch">
          <div className="newsroom-isolation__grid">{state.planning.map((item,index) => <HomeSpotlightStory key={getItemKey(item,'planning',index)} item={item} />)}</div>
        </SectionState>
      </section>
    </div></section>
  </div>;
}
