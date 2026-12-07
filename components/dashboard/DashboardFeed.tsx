import { useEffect, useRef } from 'react';
import Masonry from 'react-masonry-css';
import { F } from 'i18n';
import { useFeedPaginated, type RemoteUser } from 'lib/remote-queries';
import DashboardItem from './DashboardItem';
import contentStyles from '../content/content.module.css';
import styles from './dashboard.module.css';

export default function DashboardFeed({
  userRemote,
  specialFeed,
  query,
  shouldShowAllItems,
}: {
  userRemote: RemoteUser | null;
  specialFeed: string;
  query: string;
  shouldShowAllItems: boolean;
}) {
  const profileUrlOrSpecialFeed = userRemote ? userRemote.profileUrl : specialFeed;
  const { data, isPending, hasNextPage, isFetchingNextPage, fetchNextPage } = useFeedPaginated(
    profileUrlOrSpecialFeed,
    query,
    shouldShowAllItems,
    userRemote?.sortType
  );
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const feedRef = useRef<HTMLDivElement | null>(null);
  const headerRef = useRef<HTMLHeadingElement | null>(null);
  const hasHeader = !!(userRemote || query);

  // On a single column the post headers stick at the same spot as the feed
  // title; they have to know how tall it is to stack beneath it instead.
  useEffect(() => {
    const feedEl = feedRef.current;
    const headerEl = headerRef.current;
    if (!feedEl) return;
    if (!headerEl) {
      feedEl.style.removeProperty('--feed-header-height');
      return;
    }
    const observer = new ResizeObserver(() => {
      feedEl.style.setProperty('--feed-header-height', `${headerEl.offsetHeight}px`);
    });
    observer.observe(headerEl);
    return () => observer.disconnect();
  }, [hasHeader, isPending]);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const observer = new IntersectionObserver((entries) => {
      if (entries[0]?.isIntersecting && hasNextPage && !isFetchingNextPage) fetchNextPage();
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  if (isPending || !data) return null;

  // Belt and braces: keyset pagination shouldn't hand back an item twice, but a
  // duplicate postId would collide on the React key below and corrupt the list.
  const feed = Array.from(new Map(data.pages.flat().map((item) => [item.postId, item])).values());
  const breakpointColumnsObj = { default: 3, 960: 1 };

  return (
    <div ref={feedRef} className={styles.feed}>
      {hasHeader ? (
        <h1 ref={headerRef} className={styles.feedHeader}>
          {userRemote ? (
            <a href={userRemote.profileUrl} target="_blank" rel="noreferrer noopener" className="notranslate">
              {userRemote.username}
            </a>
          ) : (
            <>
              <F defaultMessage="Search:" /> {query}
            </>
          )}
        </h1>
      ) : null}

      {!feed.length ? (
        <div>
          <F defaultMessage="Nothing to read right now!" />
        </div>
      ) : (
        <Masonry breakpointCols={breakpointColumnsObj} className="masonry-grid" columnClassName="masonry-grid_column">
          {feed.map((item) => (
            <div className={`${contentStyles.feedItem} hw-item`} key={item.postId}>
              <DashboardItem contentRemote={item} />
            </div>
          ))}
        </Masonry>
      )}
      <div ref={sentinelRef} className={styles.feedSentinel} aria-hidden="true" />
    </div>
  );
}
