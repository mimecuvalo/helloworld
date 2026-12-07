import 'styles/content-theme.css';
import { lazy, useState } from 'react';
import { defineMessages, useIntl } from 'i18n';
import { ClientOnly } from 'lib/client-only';
import { UserProvider } from 'lib/user-context';
import { EditorProvider } from 'lib/editor-context';
import type { HandleSetFeed, RemoteUser } from 'lib/remote-queries';
import Tools from 'components/dashboard/Tools';
import BlueskyLink from 'components/dashboard/BlueskyLink';
import MastodonLink from 'components/dashboard/MastodonLink';
import Following from 'components/dashboard/Following';
import Followers from 'components/dashboard/Followers';
import DashboardFeed from 'components/dashboard/DashboardFeed';
import Feed from 'components/content/Feed';
import styles from 'components/dashboard/dashboard.module.css';

type DashboardUser = {
  username: string;
  name?: string | null;
  title?: string | null;
  favicon?: string | null;
  logo?: string | null;
  theme?: string | null;
  blueskyHandle?: string | null;
  mastodonUrl?: string | null;
};

// Client-only — see the note in components/content/Item.tsx. The stub keeps the
// editor out of the server bundle; <ClientOnly> keeps it out of hydration.
const DashboardEditor = lazy(() =>
  import.meta.env.SSR ? Promise.resolve({ default: () => <div /> }) : import('components/dashboard/DashboardEditor')
);

const messages = defineMessages({
  menu: { defaultMessage: 'Menu' },
});

export default function DashboardPage({ user }: { user: DashboardUser }) {
  const intl = useIntl();
  const [userRemote, setUserRemote] = useState<RemoteUser | null>(null);
  const [specialFeed, setSpecialFeed] = useState('');
  const [query, setQuery] = useState('');
  const [shouldShowAllItems, setShouldShowAllItems] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const handleSetFeed: HandleSetFeed = (feed, nextQuery, allItems) => {
    setQuery(nextQuery || '');
    setShouldShowAllItems(!!allItems);
    if (typeof feed === 'string') {
      setSpecialFeed(feed);
      setUserRemote(null);
    } else {
      setSpecialFeed('');
      setUserRemote(feed);
    }
    setIsMenuOpen(false);
    // Instant, overriding the smooth scroll-behavior set globally: items mark
    // themselves read as the page scrolls past them, so an animated trip back to
    // the top would sweep through the new feed and mark it read on the way.
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  return (
    <UserProvider user={{ username: user.username }}>
      <EditorProvider>
        <div className="hw-content-theme" data-theme={(user.theme as string) || 'nightlight'}>
          <div className={styles.dashboard}>
            <button
              type="button"
              className={`${styles.navToggle} notranslate`}
              aria-label={intl.formatMessage(messages.menu)}
              aria-expanded={isMenuOpen}
              onClick={() => setIsMenuOpen((o) => !o)}
            >
              ☰
            </button>

            <nav className={`${styles.nav} ${isMenuOpen ? styles.navOpen : ''}`}>
              <Tools user={user} />
              <Following
                handleSetFeed={handleSetFeed}
                specialFeed={specialFeed}
                userRemote={userRemote}
                userFavicon={user.favicon}
              />
              <Followers handleSetFeed={handleSetFeed} />
              <BlueskyLink linkedHandle={user.blueskyHandle} />
              <MastodonLink linkedUrl={user.mastodonUrl} />
            </nav>

            <div className={styles.content}>
              <ClientOnly fallback={<div />}>
                <DashboardEditor username={user.username} />
              </ClientOnly>
              {specialFeed === 'me' ? (
                <Feed content={{ username: user.username, section: 'main', name: 'home' }} contentOwner={user} />
              ) : (
                <DashboardFeed
                  userRemote={userRemote}
                  specialFeed={specialFeed}
                  query={query}
                  shouldShowAllItems={shouldShowAllItems}
                />
              )}
            </div>
          </div>
        </div>
      </EditorProvider>
    </UserProvider>
  );
}
