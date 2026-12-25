import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Compass,
  ExternalLink,
  Hash,
  LayoutGrid,
  Megaphone,
  Menu,
  MessageSquare,
  MessagesSquare,
  Mic,
  Newspaper,
  Pin,
  PinOff,
  Play,
  Radio,
  Search,
  Users,
  Volume2,
  X,
} from 'lucide-react';
import {
  Channel,
  DirectMessageThread,
  FeedPost,
  Message,
  Server,
  TabTarget,
  User,
  VoiceState,
  WorkspaceTab,
} from '../types/huddle';
import { Avatar } from './Avatar';
import {
  SEEDED_LIVE_STREAMS,
  SEEDED_VIDEOS,
  formatCount,
} from '../data/watchData';
import { DISCOVER_SERVERS } from '../data/discoverServers';

const NEWTAB_PINS_KEY = 'huddle_newtab_pins_v1';

interface PinnedShortcut {
  id: string;
  target: Extract<TabTarget, { kind: 'channel' } | { kind: 'dm' }>;
}

interface NewTabViewProps {
  servers: Server[];
  channels: Channel[];
  dmThreads: DirectMessageThread[];
  users: Record<string, User>;
  currentUserId: string;
  currentUser?: User;
  messages?: Record<string, Message[]>;
  feedPosts?: FeedPost[];
  friendIds?: string[];
  voiceState?: VoiceState;
  openTabs?: WorkspaceTab[];
  activeTabId?: string;
  onNavigateTab: (
    target: TabTarget,
    extra?: Partial<Omit<WorkspaceTab, 'id' | 'target'>>
  ) => void;
  onOpenInNewTab?: (
    target: TabTarget,
    extra?: Partial<Omit<WorkspaceTab, 'id' | 'target'>>
  ) => void;
  onSwitchToTab?: (tabId: string) => void;
  onMessageUser?: (userId: string) => void;
  onSelectUser?: (user: User) => void;
  onOpenMobileNav: () => void;
}

type DirectoryMode = 'active' | 'servers' | 'messages';

function formatRelativeShort(iso?: string): string {
  if (!iso) return '';
  const diffMs = Date.now() - new Date(iso).getTime();
  if (Number.isNaN(diffMs) || diffMs < 0) return 'now';
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 1) return 'now';
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  const days = Math.floor(hrs / 24);
  return `${days}d`;
}

function getGreeting(hour: number): string {
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

function targetsMatch(a: TabTarget, b: TabTarget): boolean {
  if (a.kind !== b.kind) return false;
  if (a.kind === 'channel' && b.kind === 'channel') {
    return a.channelId === b.channelId && a.serverId === b.serverId;
  }
  if (a.kind === 'dm' && b.kind === 'dm') {
    return a.dmId === b.dmId;
  }
  return true;
}

function shortcutKey(target: TabTarget): string {
  if (target.kind === 'channel') return `ch:${target.channelId}`;
  if (target.kind === 'dm') return `dm:${target.dmId}`;
  return target.kind;
}

export const NewTabView: React.FC<NewTabViewProps> = ({
  servers,
  channels,
  dmThreads,
  users,
  currentUserId,
  currentUser,
  messages = {},
  feedPosts = [],
  friendIds = [],
  voiceState,
  openTabs = [],
  activeTabId,
  onNavigateTab,
  onOpenInNewTab,
  onSwitchToTab,
  onMessageUser,
  onSelectUser,
  onOpenMobileNav,
}) => {
  const [query, setQuery] = useState('');
  const [directoryMode, setDirectoryMode] = useState<DirectoryMode>('active');
  const [selectedSearchIndex, setSelectedSearchIndex] = useState(0);
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});
  const searchInputRef = useRef<HTMLInputElement>(null);

  const me = currentUser || users[currentUserId];
  const firstName = (me?.displayName || me?.username || 'there').split(' ')[0];

  const [pins, setPins] = useState<PinnedShortcut[]>(() => {
    try {
      const raw = localStorage.getItem(NEWTAB_PINS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as PinnedShortcut[];
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    const defaultChannels = channels.filter((c) => c.type === 'text').slice(0, 2);
    return defaultChannels.map((c) => ({
      id: `ch:${c.id}`,
      target: { kind: 'channel' as const, serverId: c.serverId, channelId: c.id },
    }));
  });

  useEffect(() => {
    try {
      localStorage.setItem(NEWTAB_PINS_KEY, JSON.stringify(pins));
    } catch {
      // ignore
    }
  }, [pins]);

  const validPins = useMemo(() => {
    const channelIds = new Set(channels.map((c) => c.id));
    const serverIds = new Set(servers.map((s) => s.id));
    const dmIds = new Set(dmThreads.map((d) => d.id));
    return pins.filter((p) =>
      p.target.kind === 'channel'
        ? channelIds.has(p.target.channelId) && serverIds.has(p.target.serverId)
        : dmIds.has(p.target.dmId)
    );
  }, [pins, channels, servers, dmThreads]);

  const pinnedIdSet = useMemo(() => new Set(validPins.map((p) => p.id)), [validPins]);

  const togglePin = (
    target: Extract<TabTarget, { kind: 'channel' } | { kind: 'dm' }>,
    e?: React.MouseEvent
  ) => {
    e?.stopPropagation();
    const id = shortcutKey(target);
    setPins((prev) => {
      if (prev.some((p) => p.id === id)) {
        return prev.filter((p) => p.id !== id);
      }
      return [...prev.slice(0, 5), { id, target }];
    });
  };

  const serverMap = useMemo(() => new Map(servers.map((s) => [s.id, s])), [servers]);
  const channelMap = useMemo(() => new Map(channels.map((c) => [c.id, c])), [channels]);
  const dmMap = useMemo(() => new Map(dmThreads.map((d) => [d.id, d])), [dmThreads]);

  const findOpenTabFor = (target: TabTarget): WorkspaceTab | undefined =>
    openTabs.find((t) => t.id !== activeTabId && targetsMatch(t.target, target));

  const getLatestMessage = (targetId: string): Message | undefined => {
    const list = messages[targetId];
    if (!list || list.length === 0) return undefined;
    return list[list.length - 1];
  };

  const unreadChannelCount = useMemo(
    () => channels.filter((c) => (c.unreadCount || 0) > 0).length,
    [channels]
  );

  const unreadDmCount = useMemo(
    () => dmThreads.filter((d) => (d.unreadCount || 0) > 0).length,
    [dmThreads]
  );

  const onlineFriends = useMemo(() => {
    const ids =
      friendIds.length > 0
        ? friendIds
        : Object.keys(users).filter((id) => id !== currentUserId);
    return ids
      .map((id) => users[id])
      .filter((u): u is User => Boolean(u && u.id !== currentUserId))
      .sort((a, b) => {
        const order: Record<string, number> = { online: 0, idle: 1, dnd: 2, offline: 3 };
        return (order[a.status] ?? 3) - (order[b.status] ?? 3);
      });
  }, [friendIds, users, currentUserId]);

  const onlineFriendCount = useMemo(
    () => onlineFriends.filter((u) => u.status !== 'offline').length,
    [onlineFriends]
  );

  // Active & Recent Items (Unread channels, active voice rooms, recent DMs)
  const activityFeed = useMemo(() => {
    type ActivityRow =
      | {
          kind: 'voice';
          id: string;
          server: Server;
          channel: Channel;
          voiceUsers: User[];
          sortWeight: number;
          target: TabTarget;
        }
      | {
          kind: 'channel';
          id: string;
          server: Server;
          channel: Channel;
          latest?: Message;
          unread: number;
          sortWeight: number;
          target: TabTarget;
        }
      | {
          kind: 'dm';
          id: string;
          thread: DirectMessageThread;
          other: User;
          latest?: Message;
          unread: number;
          sortWeight: number;
          target: TabTarget;
        };

    const items: ActivityRow[] = [];

    for (const ch of channels) {
      const srv = serverMap.get(ch.serverId);
      if (!srv) continue;

      if (ch.type === 'voice') {
        const isConnectedHere = voiceState?.connectedChannelId === ch.id;
        const userIdSet = new Set(ch.voiceUserIds || []);
        if (isConnectedHere) userIdSet.add(currentUserId);
        const voiceUsers = Array.from(userIdSet)
          .map((uid) => (uid === currentUserId ? me : users[uid]))
          .filter((u): u is User => Boolean(u));

        if (voiceUsers.length > 0) {
          items.push({
            kind: 'voice',
            id: `voice-${ch.id}`,
            server: srv,
            channel: ch,
            voiceUsers,
            sortWeight: isConnectedHere ? 10_000 : 5_000 + voiceUsers.length * 10,
            target: { kind: 'channel', serverId: srv.id, channelId: ch.id },
          });
        }
        continue;
      }

      const latest = getLatestMessage(ch.id);
      const unread = ch.unreadCount || 0;
      const recency = latest ? new Date(latest.timestamp).getTime() / 1e10 : 0;
      if (unread > 0 || latest) {
        items.push({
          kind: 'channel',
          id: `ch-${ch.id}`,
          server: srv,
          channel: ch,
          latest,
          unread,
          sortWeight: unread > 0 ? 3_000 + unread * 50 + recency : recency,
          target: { kind: 'channel', serverId: srv.id, channelId: ch.id },
        });
      }
    }

    for (const thread of dmThreads) {
      const otherId = thread.participantIds.find((id) => id !== currentUserId);
      const other = otherId ? users[otherId] : undefined;
      if (!other) continue;
      const latest = getLatestMessage(thread.id);
      const unread = thread.unreadCount || 0;
      const recency = latest
        ? new Date(latest.timestamp).getTime() / 1e10
        : new Date(thread.lastActivity).getTime() / 1e10;
      items.push({
        kind: 'dm',
        id: `dm-${thread.id}`,
        thread,
        other,
        latest,
        unread,
        sortWeight: unread > 0 ? 3_500 + unread * 50 + recency : 500 + recency,
        target: { kind: 'dm', dmId: thread.id },
      });
    }

    return items.sort((a, b) => b.sortWeight - a.sortWeight).slice(0, 7);
  }, [channels, serverMap, dmThreads, users, currentUserId, me, voiceState, messages]);

  const featuredPosts = useMemo(() => {
    const primary = feedPosts.filter((p) => !p.replyToPostId);
    const list = primary.length > 0 ? primary : feedPosts;
    return list.slice(0, 3);
  }, [feedPosts]);

  const replyCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const p of feedPosts) {
      if (p.replyToPostId) {
        counts[p.replyToPostId] = (counts[p.replyToPostId] || 0) + 1;
      }
    }
    return counts;
  }, [feedPosts]);

  const featuredStream = SEEDED_LIVE_STREAMS[0];
  const featuredVideos = useMemo(
    () => SEEDED_VIDEOS.filter((v) => !v.isShort).slice(0, 2),
    []
  );

  // Core destination tiles
  const coreDestinations = useMemo(
    () => [
      {
        id: 'feed',
        title: 'Global Feed',
        meta: `${feedPosts.length} posts`,
        icon: <Newspaper className="w-4 h-4 text-white" />,
        iconBg: 'linear-gradient(135deg, #6366F1, #7C5CFF)',
        target: { kind: 'feed' } as TabTarget,
      },
      {
        id: 'watch',
        title: 'Watch',
        meta: `${SEEDED_LIVE_STREAMS.length} live · ${SEEDED_VIDEOS.length} videos`,
        icon: <Play className="w-4 h-4 text-white fill-white ml-0.5" />,
        iconBg: 'linear-gradient(135deg, #EC4899, #6366F1)',
        target: { kind: 'watch' } as TabTarget,
      },
      {
        id: 'discover',
        title: 'Discover',
        meta: `${DISCOVER_SERVERS.length} communities`,
        icon: <Compass className="w-4 h-4 text-[#A5A8FF]" />,
        iconBg: '#232542',
        target: { kind: 'discover' } as TabTarget,
      },
      {
        id: 'friends',
        title: 'Friends',
        meta: `${onlineFriendCount} online`,
        icon: <Users className="w-4 h-4 text-[#34D399]" />,
        iconBg: '#173228',
        target: { kind: 'friends' } as TabTarget,
      },
    ],
    [feedPosts.length, onlineFriendCount]
  );

  // Unified Command Search Results
  interface SearchResultItem {
    id: string;
    group: 'Destination' | 'Channel' | 'Direct Message' | 'Watch' | 'Global Feed';
    title: string;
    subtitle: string;
    target: TabTarget;
    extra?: Partial<Omit<WorkspaceTab, 'id' | 'target'>>;
    accentColor?: string;
    user?: User;
    channelType?: Channel['type'];
  }

  const searchResults = useMemo<SearchResultItem[]>(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const results: SearchResultItem[] = [];

    for (const d of coreDestinations) {
      if (d.title.toLowerCase().includes(q) || d.meta.toLowerCase().includes(q)) {
        results.push({
          id: `dest-${d.id}`,
          group: 'Destination',
          title: d.title,
          subtitle: d.meta,
          target: d.target,
        });
      }
    }

    for (const ch of channels) {
      const srv = serverMap.get(ch.serverId);
      if (!srv) continue;
      if (
        ch.name.toLowerCase().includes(q) ||
        srv.name.toLowerCase().includes(q) ||
        (ch.topic && ch.topic.toLowerCase().includes(q))
      ) {
        results.push({
          id: `ch-${ch.id}`,
          group: 'Channel',
          title: ch.type === 'voice' || ch.type === 'stage' ? ch.name : `#${ch.name}`,
          subtitle: srv.name + (ch.topic ? ` · ${ch.topic}` : ''),
          target: { kind: 'channel', serverId: srv.id, channelId: ch.id },
          accentColor: srv.accentColor,
          channelType: ch.type,
        });
      }
    }

    for (const thread of dmThreads) {
      const otherId = thread.participantIds.find((id) => id !== currentUserId);
      const other = otherId ? users[otherId] : undefined;
      if (!other) continue;
      if (
        other.displayName.toLowerCase().includes(q) ||
        other.username.toLowerCase().includes(q)
      ) {
        results.push({
          id: `dm-${thread.id}`,
          group: 'Direct Message',
          title: other.displayName,
          subtitle: `@${other.username}`,
          target: { kind: 'dm', dmId: thread.id },
          user: other,
        });
      }
    }

    for (const stream of SEEDED_LIVE_STREAMS) {
      if (
        stream.title.toLowerCase().includes(q) ||
        stream.channel.toLowerCase().includes(q) ||
        stream.category.toLowerCase().includes(q)
      ) {
        results.push({
          id: `live-${stream.id}`,
          group: 'Watch',
          title: stream.title,
          subtitle: `LIVE · ${stream.channel} · ${formatCount(stream.viewers)} watching`,
          target: { kind: 'watch' },
          extra: {
            watchState: {
              activeTab: 'live',
              activeCategory: 'All',
              selectedChannel: null,
              playingVideoId: null,
              activeStreamId: stream.id,
              searchQuery: '',
              shortIndex: 0,
              progressSec: 0,
              scrollTop: 0,
            },
          },
        });
      }
    }

    for (const video of SEEDED_VIDEOS) {
      if (
        video.title.toLowerCase().includes(q) ||
        video.channel.toLowerCase().includes(q) ||
        video.category.toLowerCase().includes(q)
      ) {
        results.push({
          id: `vid-${video.id}`,
          group: 'Watch',
          title: video.title,
          subtitle: `${video.channel} · ${video.duration}`,
          target: { kind: 'watch' },
          extra: {
            watchState: {
              activeTab: 'home',
              activeCategory: 'All',
              selectedChannel: null,
              playingVideoId: video.id,
              activeStreamId: null,
              searchQuery: '',
              shortIndex: 0,
              progressSec: 0,
              scrollTop: 0,
            },
          },
        });
      }
    }

    for (const post of feedPosts) {
      const author = post.authorId === currentUserId ? me : users[post.authorId];
      if (
        post.content.toLowerCase().includes(q) ||
        author?.displayName.toLowerCase().includes(q) ||
        author?.username.toLowerCase().includes(q)
      ) {
        results.push({
          id: `post-${post.id}`,
          group: 'Global Feed',
          title: post.content,
          subtitle: `${author?.displayName || 'Member'} · ${formatRelativeShort(post.timestamp)}`,
          target: { kind: 'feed' },
          extra: {
            feedState: {
              navTab: 'home',
              timelineMode: 'for-you',
              profileTab: 'posts',
              activeThreadPostId: post.id,
              activeHashtag: null,
              searchQuery: '',
              draft: '',
              scrollTop: 0,
            },
          },
          user: author,
        });
      }
    }

    return results.slice(0, 12);
  }, [
    query,
    coreDestinations,
    channels,
    serverMap,
    dmThreads,
    currentUserId,
    users,
    feedPosts,
    me,
  ]);

  useEffect(() => {
    setSelectedSearchIndex(0);
  }, [query]);

  const triggerTarget = (
    target: TabTarget,
    extra?: Partial<Omit<WorkspaceTab, 'id' | 'target'>>,
    e?: React.MouseEvent | React.KeyboardEvent
  ) => {
    const newTabRequested = Boolean(
      e && (('metaKey' in e && e.metaKey) || ('ctrlKey' in e && e.ctrlKey))
    );
    if (newTabRequested && onOpenInNewTab) {
      onOpenInNewTab(target, extra);
      return;
    }
    onNavigateTab(target, extra);
  };

  const handleAuxClick = (
    e: React.MouseEvent,
    target: TabTarget,
    extra?: Partial<Omit<WorkspaceTab, 'id' | 'target'>>
  ) => {
    if (e.button === 1 && onOpenInNewTab) {
      e.preventDefault();
      onOpenInNewTab(target, extra);
    }
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      setQuery('');
      return;
    }
    if (!query.trim() || searchResults.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedSearchIndex((i) => (i + 1) % searchResults.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedSearchIndex((i) => (i - 1 + searchResults.length) % searchResults.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const chosen = searchResults[selectedSearchIndex] || searchResults[0];
      if (chosen) {
        triggerTarget(chosen.target, chosen.extra, e);
      }
    }
  };

  const nowDate = new Date();
  const greeting = getGreeting(nowDate.getHours());
  const formattedClock = nowDate.toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });
  const formattedDay = nowDate.toLocaleDateString([], {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

  const pulseParts: string[] = [];
  const totalUnreads = unreadChannelCount + unreadDmCount;
  pulseParts.push(
    totalUnreads > 0 ? `${totalUnreads} unread` : 'All caught up'
  );
  pulseParts.push(`${SEEDED_LIVE_STREAMS.length} live on Watch`);
  pulseParts.push(`${onlineFriendCount} friends online`);

  const dmEntries = useMemo(() => {
    return dmThreads
      .map((thread) => {
        const otherId = thread.participantIds.find((id) => id !== currentUserId);
        const other = otherId ? users[otherId] : undefined;
        return other ? { thread, other } : null;
      })
      .filter((x): x is { thread: DirectMessageThread; other: User } => Boolean(x));
  }, [dmThreads, currentUserId, users]);

  return (
    <div
      className="flex-1 flex flex-col h-full min-w-0 overflow-hidden"
      style={{ backgroundColor: 'var(--hd-canvas)' }}
    >
      {/* Mobile-only navigation trigger bar */}
      <div
        className="md:hidden h-11 px-3 flex items-center justify-between shrink-0"
        style={{ borderBottom: '1px solid var(--hd-border)' }}
      >
        <button
          type="button"
          onClick={onOpenMobileNav}
          className="p-2 rounded-md hover:bg-[var(--hd-surface-hover)] cursor-pointer"
          aria-label="Open navigation"
        >
          <Menu className="w-5 h-5" />
        </button>
        <span className="font-display font-semibold text-sm">Start Page</span>
        <span className="w-9" />
      </div>

      <div className="flex-1 overflow-y-auto hd-scroll">
        <div className="max-w-[1140px] mx-auto px-5 sm:px-8 lg:px-10 pt-7 sm:pt-10 pb-14 space-y-8">
          {/* Greeting + Pulse + Unified Command Search */}
          <section className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
              <div className="space-y-1">
                <h1
                  className="font-display font-bold text-2xl sm:text-[28px] leading-tight tracking-tight"
                  style={{ textWrap: 'balance' }}
                >
                  {greeting}, {firstName}
                </h1>
                <p
                  className="text-[13px] flex flex-wrap items-center gap-x-2 gap-y-0.5 tabular-nums"
                  style={{ color: 'var(--hd-text-muted)' }}
                >
                  {pulseParts.map((part, i) => (
                    <React.Fragment key={part}>
                      {i > 0 && <span aria-hidden="true">·</span>}
                      <span>{part}</span>
                    </React.Fragment>
                  ))}
                </p>
              </div>
              <div
                className="text-xs font-mono tabular-nums hidden sm:block shrink-0"
                style={{ color: 'var(--hd-text-muted)' }}
              >
                {formattedDay} · {formattedClock}
              </div>
            </div>

            {/* Command Search Input */}
            <div
              className="flex items-center gap-3 px-4 h-12 rounded-xl transition-colors focus-within:ring-2 focus-within:ring-[#6366F1]/50"
              style={{
                backgroundColor: 'var(--hd-elevated)',
                border: '1px solid var(--hd-border)',
              }}
            >
              <Search
                className="w-4 h-4 shrink-0"
                style={{ color: 'var(--hd-text-muted)' }}
              />
              <input
                ref={searchInputRef}
                type="text"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={handleSearchKeyDown}
                placeholder="Jump to a channel, DM, Watch stream, or Global Feed post..."
                className="flex-1 bg-transparent text-sm focus:outline-none min-w-0"
                style={{ color: 'var(--hd-text-primary)' }}
              />
              {query ? (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    searchInputRef.current?.focus();
                  }}
                  aria-label="Clear search"
                  className="p-1.5 rounded-md hover:bg-[var(--hd-surface-hover)] cursor-pointer"
                  style={{ color: 'var(--hd-text-muted)' }}
                >
                  <X className="w-4 h-4" />
                </button>
              ) : (
                <span
                  className="hidden md:inline text-[11px] font-mono shrink-0"
                  style={{ color: 'var(--hd-text-muted)' }}
                >
                  ↑↓ navigate · ↵ open · Cmd+↵ new tab
                </span>
              )}
            </div>
          </section>

          {/* Search Results Mode */}
          {query.trim() ? (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2
                  className="text-xs font-semibold tracking-wide"
                  style={{ color: 'var(--hd-text-muted)' }}
                >
                  Results <span className="tabular-nums">({searchResults.length})</span>
                </h2>
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="text-xs font-medium hover:underline cursor-pointer"
                  style={{ color: 'var(--hd-accent-soft, #A5A8FF)' }}
                >
                  Back to Start Page
                </button>
              </div>

              {searchResults.length === 0 ? (
                <div
                  className="rounded-xl p-10 text-center space-y-3"
                  style={{
                    backgroundColor: 'var(--hd-elevated)',
                    border: '1px solid var(--hd-border)',
                  }}
                >
                  <p className="text-sm font-medium">
                    No matches found for &ldquo;{query}&rdquo;
                  </p>
                  <p className="text-xs" style={{ color: 'var(--hd-text-muted)' }}>
                    Try searching a server name, channel topic, friend, or Watch stream.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setQuery('');
                      searchInputRef.current?.focus();
                    }}
                    className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#6366F1] hover:bg-[#4F46E5] text-white transition-colors cursor-pointer"
                  >
                    Clear Search
                  </button>
                </div>
              ) : (
                <div
                  className="rounded-xl overflow-hidden divide-y divide-[var(--hd-border)]"
                  style={{
                    backgroundColor: 'var(--hd-elevated)',
                    border: '1px solid var(--hd-border)',
                    borderColor: 'var(--hd-border)',
                  }}
                >
                  {searchResults.map((item, idx) => {
                    const isSelected = idx === selectedSearchIndex;
                    const existingTab = findOpenTabFor(item.target);
                    return (
                      <div
                        key={item.id}
                        onMouseEnter={() => setSelectedSearchIndex(idx)}
                        onClick={(e) => triggerTarget(item.target, item.extra, e)}
                        onAuxClick={(e) => handleAuxClick(e, item.target, item.extra)}
                        className="flex items-center justify-between gap-4 px-4 py-3 cursor-pointer transition-colors"
                        style={{
                          backgroundColor: isSelected
                            ? 'var(--hd-surface-hover)'
                            : 'transparent',
                          borderColor: 'var(--hd-border)',
                        }}
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          {item.user ? (
                            <Avatar user={item.user} size="sm" />
                          ) : item.group === 'Channel' ? (
                            <span
                              className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 text-white"
                              style={{ backgroundColor: item.accentColor || '#6366F1' }}
                            >
                              {item.channelType === 'voice' ? (
                                <Volume2 className="w-4 h-4" />
                              ) : item.channelType === 'announcement' ? (
                                <Megaphone className="w-4 h-4" />
                              ) : item.channelType === 'forum' ? (
                                <MessagesSquare className="w-4 h-4" />
                              ) : item.channelType === 'canvas' ? (
                                <LayoutGrid className="w-4 h-4" />
                              ) : item.channelType === 'stage' ? (
                                <Mic className="w-4 h-4" />
                              ) : (
                                <Hash className="w-4 h-4" />
                              )}
                            </span>
                          ) : item.group === 'Watch' ? (
                            <span className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 bg-[#EC4899]/15 text-[#F472B6]">
                              <Play className="w-4 h-4 fill-current" />
                            </span>
                          ) : item.group === 'Global Feed' ? (
                            <span className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 bg-[#6366F1]/15 text-[#A5A8FF]">
                              <Newspaper className="w-4 h-4" />
                            </span>
                          ) : (
                            <span className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 bg-[#6366F1]/15 text-[#A5A8FF]">
                              <Compass className="w-4 h-4" />
                            </span>
                          )}

                          <div className="min-w-0 flex-1">
                            <div className="text-sm font-medium truncate">
                              {item.title}
                            </div>
                            <div
                              className="text-xs truncate"
                              style={{ color: 'var(--hd-text-muted)' }}
                            >
                              {item.group} · {item.subtitle}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {existingTab && onSwitchToTab && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onSwitchToTab(existingTab.id);
                              }}
                              className="px-2.5 py-1 rounded-md text-xs font-medium hover:bg-[var(--hd-surface-active)] transition-colors cursor-pointer whitespace-nowrap"
                              style={{ color: 'var(--hd-accent-soft, #A5A8FF)' }}
                            >
                              Switch Tab
                            </button>
                          )}
                          {onOpenInNewTab && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onOpenInNewTab(item.target, item.extra);
                              }}
                              title="Open in new tab"
                              aria-label="Open in new tab"
                              className="p-1.5 rounded-md hover:bg-[var(--hd-surface-active)] transition-colors cursor-pointer"
                              style={{ color: 'var(--hd-text-muted)' }}
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          ) : (
            <>
              {/* Quick Launch Speed Dial: Core Destinations + Pinned Shortcuts */}
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2
                    className="font-display font-semibold text-sm"
                    style={{ color: 'var(--hd-text-secondary)' }}
                  >
                    Quick Launch
                  </h2>
                  <span className="text-xs" style={{ color: 'var(--hd-text-muted)' }}>
                    Pin favorite channels or DMs below to keep them here
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-[repeat(auto-fit,minmax(152px,1fr))] gap-3">
                  {coreDestinations.map((dest) => {
                    const existing = findOpenTabFor(dest.target);
                    return (
                      <div
                        key={dest.id}
                        role="button"
                        tabIndex={0}
                        onClick={(e) => triggerTarget(dest.target, undefined, e)}
                        onAuxClick={(e) => handleAuxClick(e, dest.target)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            triggerTarget(dest.target);
                          }
                        }}
                        className="group relative rounded-xl p-3.5 text-left transition-all duration-150 hover:-translate-y-0.5 cursor-pointer flex flex-col justify-between min-h-[104px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6366F1]"
                        style={{
                          backgroundColor: 'var(--hd-elevated)',
                          border: '1px solid var(--hd-border)',
                        }}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div
                            className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
                            style={{ background: dest.iconBg }}
                          >
                            {dest.icon}
                          </div>
                          {onOpenInNewTab && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onOpenInNewTab(dest.target);
                              }}
                              title={`Open ${dest.title} in new tab`}
                              aria-label={`Open ${dest.title} in new tab`}
                              className="opacity-0 group-hover:opacity-100 p-1 rounded-md hover:bg-[var(--hd-surface-hover)] transition-opacity cursor-pointer"
                              style={{ color: 'var(--hd-text-muted)' }}
                            >
                              <ArrowUpRight className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>

                        <div className="mt-3 min-w-0">
                          <div className="font-display font-semibold text-[13.5px] truncate group-hover:text-[#A5A8FF] transition-colors">
                            {dest.title}
                          </div>
                          <div
                            className="text-xs truncate tabular-nums mt-0.5"
                            style={{ color: 'var(--hd-text-muted)' }}
                          >
                            {existing ? 'Open in tab' : dest.meta}
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {/* User-Pinned Channels & DMs */}
                  {validPins.slice(0, 4).map((pin) => {
                    if (pin.target.kind === 'channel') {
                      const ch = channelMap.get(pin.target.channelId);
                      const srv = serverMap.get(pin.target.serverId);
                      if (!ch || !srv) return null;
                      const unread = ch.unreadCount || 0;
                      return (
                        <div
                          key={pin.id}
                          role="button"
                          tabIndex={0}
                          onClick={(e) => triggerTarget(pin.target, undefined, e)}
                          onAuxClick={(e) => handleAuxClick(e, pin.target)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              triggerTarget(pin.target);
                            }
                          }}
                          className="group relative rounded-xl p-3.5 text-left transition-all duration-150 hover:-translate-y-0.5 cursor-pointer flex flex-col justify-between min-h-[104px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6366F1]"
                          style={{
                            backgroundColor: 'var(--hd-elevated)',
                            border: '1px solid var(--hd-border)',
                          }}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span
                              className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 text-white text-xs font-bold"
                              style={{ backgroundColor: srv.accentColor }}
                            >
                              {srv.iconUrl ? (
                                <img
                                  src={srv.iconUrl}
                                  alt={srv.name}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover rounded-lg"
                                />
                              ) : (
                                srv.initials
                              )}
                            </span>
                            <button
                              type="button"
                              onClick={(e) => togglePin(pin.target, e)}
                              title="Unpin shortcut"
                              aria-label={`Unpin #${ch.name}`}
                              className="opacity-0 group-hover:opacity-100 p-1 rounded-md hover:bg-[var(--hd-surface-hover)] transition-opacity cursor-pointer"
                              style={{ color: 'var(--hd-text-muted)' }}
                            >
                              <PinOff className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <div className="mt-3 min-w-0">
                            <div className="font-display font-semibold text-[13.5px] truncate group-hover:text-[#A5A8FF] transition-colors">
                              {ch.type === 'voice' || ch.type === 'stage' ? ch.name : `#${ch.name}`}
                            </div>
                            <div
                              className="text-xs truncate tabular-nums mt-0.5"
                              style={{
                                color:
                                  unread > 0
                                    ? 'var(--hd-text-primary)'
                                    : 'var(--hd-text-muted)',
                              }}
                            >
                              {unread > 0 ? `${unread} unread · ` : ''}
                              {srv.name}
                            </div>
                          </div>
                        </div>
                      );
                    }

                    const thread = dmMap.get(pin.target.dmId);
                    const otherId = thread?.participantIds.find((id) => id !== currentUserId);
                    const other = otherId ? users[otherId] : undefined;
                    if (!thread || !other) return null;
                    const unread = thread.unreadCount || 0;
                    return (
                      <div
                        key={pin.id}
                        role="button"
                        tabIndex={0}
                        onClick={(e) => triggerTarget(pin.target, undefined, e)}
                        onAuxClick={(e) => handleAuxClick(e, pin.target)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            triggerTarget(pin.target);
                          }
                        }}
                        className="group relative rounded-xl p-3.5 text-left transition-all duration-150 hover:-translate-y-0.5 cursor-pointer flex flex-col justify-between min-h-[104px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6366F1]"
                        style={{
                          backgroundColor: 'var(--hd-elevated)',
                          border: '1px solid var(--hd-border)',
                        }}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <Avatar
                            user={other}
                            size="sm"
                            showStatus
                            statusBorderColor="var(--hd-elevated)"
                          />
                          <button
                            type="button"
                            onClick={(e) => togglePin(pin.target, e)}
                            title="Unpin shortcut"
                            aria-label={`Unpin ${other.displayName}`}
                            className="opacity-0 group-hover:opacity-100 p-1 rounded-md hover:bg-[var(--hd-surface-hover)] transition-opacity cursor-pointer"
                            style={{ color: 'var(--hd-text-muted)' }}
                          >
                            <PinOff className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="mt-3 min-w-0">
                          <div className="font-display font-semibold text-[13.5px] truncate group-hover:text-[#A5A8FF] transition-colors">
                            {other.displayName}
                          </div>
                          <div
                            className="text-xs truncate tabular-nums mt-0.5"
                            style={{
                              color:
                                unread > 0
                                  ? 'var(--hd-text-primary)'
                                  : 'var(--hd-text-muted)',
                            }}
                          >
                            {unread > 0 ? `${unread} new` : `@${other.username}`}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Main 2-Column Live Workspace Hub */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                {/* Left Column: Active & Directory + Global Feed */}
                <div className="lg:col-span-7 space-y-8 min-w-0">
                  {/* Jump Back In / Directory */}
                  <section className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <h2 className="font-display font-semibold text-base">
                        Jump Back In
                      </h2>

                      {/* Segmented Switch: Active / Servers / Messages */}
                      <div
                        className="flex items-center gap-1 p-1 rounded-lg"
                        style={{
                          backgroundColor: 'var(--hd-elevated)',
                          border: '1px solid var(--hd-border)',
                        }}
                      >
                        {(
                          [
                            { id: 'active', label: 'Active' },
                            { id: 'servers', label: 'All Servers' },
                            { id: 'messages', label: 'Messages' },
                          ] as const
                        ).map((tab) => {
                          const selected = directoryMode === tab.id;
                          return (
                            <button
                              key={tab.id}
                              type="button"
                              onClick={() => setDirectoryMode(tab.id)}
                              className="px-3 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
                              style={{
                                backgroundColor: selected
                                  ? 'var(--hd-canvas)'
                                  : 'transparent',
                                color: selected
                                  ? 'var(--hd-text-primary)'
                                  : 'var(--hd-text-muted)',
                              }}
                            >
                              {tab.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {directoryMode === 'active' && (
                      <div
                        className="rounded-xl overflow-hidden divide-y divide-[var(--hd-border)]"
                        style={{
                          backgroundColor: 'var(--hd-elevated)',
                          border: '1px solid var(--hd-border)',
                        }}
                      >
                        {activityFeed.length === 0 ? (
                          <div className="p-6 text-center text-sm" style={{ color: 'var(--hd-text-muted)' }}>
                            No recent channel or message activity yet.
                          </div>
                        ) : (
                          activityFeed.map((row) => {
                            const existingTab = findOpenTabFor(row.target);

                            if (row.kind === 'voice') {
                              return (
                                <div
                                  key={row.id}
                                  onClick={(e) => triggerTarget(row.target, undefined, e)}
                                  onAuxClick={(e) => handleAuxClick(e, row.target)}
                                  className="group flex items-center justify-between gap-3 px-4 py-3 hover:bg-[var(--hd-surface-hover)] transition-colors cursor-pointer"
                                  style={{ borderColor: 'var(--hd-border)' }}
                                >
                                  <div className="flex items-center gap-3 min-w-0 flex-1">
                                    <span className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 bg-[#34D399]/15 text-[#34D399]">
                                      <Volume2 className="w-4 h-4" />
                                    </span>
                                    <div className="min-w-0 flex-1">
                                      <div className="flex items-center gap-2">
                                        <span className="text-sm font-semibold truncate">
                                          {row.channel.name}
                                        </span>
                                        <span
                                          className="text-xs shrink-0"
                                          style={{ color: 'var(--hd-text-muted)' }}
                                        >
                                          · {row.server.name}
                                        </span>
                                      </div>
                                      <div
                                        className="text-xs truncate tabular-nums"
                                        style={{ color: '#34D399' }}
                                      >
                                        Voice active · {row.voiceUsers.length} connected
                                      </div>
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-2 shrink-0">
                                    <div className="flex -space-x-1.5">
                                      {row.voiceUsers.slice(0, 3).map((u) => (
                                        <Avatar key={u.id} user={u} size="xs" />
                                      ))}
                                    </div>
                                    <span className="text-xs font-medium px-2.5 py-1 rounded-md bg-[#34D399]/15 text-[#34D399] whitespace-nowrap">
                                      Join
                                    </span>
                                  </div>
                                </div>
                              );
                            }

                            if (row.kind === 'channel') {
                              const author = row.latest
                                ? row.latest.authorId === currentUserId
                                  ? me
                                  : users[row.latest.authorId]
                                : undefined;
                              const isPinned = pinnedIdSet.has(shortcutKey(row.target));
                              return (
                                <div
                                  key={row.id}
                                  onClick={(e) => triggerTarget(row.target, undefined, e)}
                                  onAuxClick={(e) => handleAuxClick(e, row.target)}
                                  className="group flex items-center justify-between gap-3 px-4 py-3 hover:bg-[var(--hd-surface-hover)] transition-colors cursor-pointer"
                                  style={{ borderColor: 'var(--hd-border)' }}
                                >
                                  <div className="flex items-center gap-3 min-w-0 flex-1">
                                    <span
                                      className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 text-white text-xs font-bold overflow-hidden"
                                      style={{ backgroundColor: row.server.accentColor }}
                                    >
                                      {row.server.iconUrl ? (
                                        <img
                                          src={row.server.iconUrl}
                                          alt={row.server.name}
                                          referrerPolicy="no-referrer"
                                          className="w-full h-full object-cover"
                                        />
                                      ) : (
                                        row.server.initials
                                      )}
                                    </span>
                                    <div className="min-w-0 flex-1">
                                      <div className="flex items-center gap-2 min-w-0">
                                        <span className="text-sm font-semibold truncate">
                                          #{row.channel.name}
                                        </span>
                                        <span
                                          className="text-xs truncate"
                                          style={{ color: 'var(--hd-text-muted)' }}
                                        >
                                          · {row.server.name}
                                        </span>
                                      </div>
                                      <div
                                        className="text-xs truncate mt-0.5"
                                        style={{ color: 'var(--hd-text-secondary)' }}
                                      >
                                        {row.latest
                                          ? `${author?.displayName || 'Member'}: ${row.latest.content}`
                                          : row.channel.topic || 'Open channel'}
                                      </div>
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-2 shrink-0">
                                    {row.unread > 0 && (
                                      <span className="text-xs font-semibold tabular-nums px-2 py-0.5 rounded-md bg-[#6366F1] text-white">
                                        {row.unread}
                                      </span>
                                    )}
                                    {row.latest && (
                                      <span
                                        className="text-xs font-mono tabular-nums"
                                        style={{ color: 'var(--hd-text-muted)' }}
                                      >
                                        {formatRelativeShort(row.latest.timestamp)}
                                      </span>
                                    )}
                                    {existingTab && onSwitchToTab && (
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          onSwitchToTab(existingTab.id);
                                        }}
                                        className="opacity-0 group-hover:opacity-100 text-xs font-medium px-2 py-1 rounded hover:bg-[var(--hd-surface-active)] transition-opacity cursor-pointer whitespace-nowrap"
                                        style={{ color: '#A5A8FF' }}
                                      >
                                        Switch
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      onClick={(e) =>
                                        togglePin(
                                          row.target as Extract<TabTarget, { kind: 'channel' }>,
                                          e
                                        )
                                      }
                                      title={isPinned ? 'Unpin from Quick Launch' : 'Pin to Quick Launch'}
                                      aria-label={isPinned ? 'Unpin channel' : 'Pin channel'}
                                      className="opacity-0 group-hover:opacity-100 p-1.5 rounded hover:bg-[var(--hd-surface-active)] transition-opacity cursor-pointer"
                                      style={{
                                        color: isPinned ? '#A5A8FF' : 'var(--hd-text-muted)',
                                      }}
                                    >
                                      {isPinned ? (
                                        <PinOff className="w-3.5 h-3.5" />
                                      ) : (
                                        <Pin className="w-3.5 h-3.5" />
                                      )}
                                    </button>
                                  </div>
                                </div>
                              );
                            }

                            const isPinned = pinnedIdSet.has(shortcutKey(row.target));
                            return (
                              <div
                                key={row.id}
                                onClick={(e) => triggerTarget(row.target, undefined, e)}
                                onAuxClick={(e) => handleAuxClick(e, row.target)}
                                className="group flex items-center justify-between gap-3 px-4 py-3 hover:bg-[var(--hd-surface-hover)] transition-colors cursor-pointer"
                                style={{ borderColor: 'var(--hd-border)' }}
                              >
                                <div className="flex items-center gap-3 min-w-0 flex-1">
                                  <Avatar
                                    user={row.other}
                                    size="sm"
                                    showStatus
                                    statusBorderColor="var(--hd-elevated)"
                                  />
                                  <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-2 min-w-0">
                                      <span className="text-sm font-semibold truncate">
                                        {row.other.displayName}
                                      </span>
                                      <span
                                        className="text-xs truncate"
                                        style={{ color: 'var(--hd-text-muted)' }}
                                      >
                                        · @{row.other.username}
                                      </span>
                                    </div>
                                    <div
                                      className="text-xs truncate mt-0.5"
                                      style={{ color: 'var(--hd-text-secondary)' }}
                                    >
                                      {row.latest
                                        ? row.latest.content
                                        : 'Direct message'}
                                    </div>
                                  </div>
                                </div>

                                <div className="flex items-center gap-2 shrink-0">
                                  {row.unread > 0 && (
                                    <span className="text-xs font-semibold tabular-nums px-2 py-0.5 rounded-md bg-[#6366F1] text-white">
                                      {row.unread}
                                    </span>
                                  )}
                                  <span
                                    className="text-xs font-mono tabular-nums"
                                    style={{ color: 'var(--hd-text-muted)' }}
                                  >
                                    {formatRelativeShort(
                                      row.latest?.timestamp || row.thread.lastActivity
                                    )}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={(e) =>
                                      togglePin(
                                        row.target as Extract<TabTarget, { kind: 'dm' }>,
                                        e
                                      )
                                    }
                                    title={isPinned ? 'Unpin from Quick Launch' : 'Pin to Quick Launch'}
                                    aria-label={isPinned ? 'Unpin DM' : 'Pin DM'}
                                    className="opacity-0 group-hover:opacity-100 p-1.5 rounded hover:bg-[var(--hd-surface-active)] transition-opacity cursor-pointer"
                                    style={{
                                      color: isPinned ? '#A5A8FF' : 'var(--hd-text-muted)',
                                    }}
                                  >
                                    {isPinned ? (
                                      <PinOff className="w-3.5 h-3.5" />
                                    ) : (
                                      <Pin className="w-3.5 h-3.5" />
                                    )}
                                  </button>
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>
                    )}

                    {directoryMode === 'servers' && (
                      <div
                        className="rounded-xl overflow-hidden divide-y divide-[var(--hd-border)]"
                        style={{
                          backgroundColor: 'var(--hd-elevated)',
                          border: '1px solid var(--hd-border)',
                        }}
                      >
                        {servers.map((srv) => {
                          const srvChannels = channels.filter((c) => c.serverId === srv.id);
                          return (
                            <div
                              key={srv.id}
                              className="p-4 space-y-2.5"
                              style={{ borderColor: 'var(--hd-border)' }}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <span
                                    className="w-7 h-7 rounded-lg overflow-hidden flex items-center justify-center text-xs font-bold text-white shrink-0"
                                    style={{ backgroundColor: srv.accentColor }}
                                  >
                                    {srv.iconUrl ? (
                                      <img
                                        src={srv.iconUrl}
                                        alt={srv.name}
                                        referrerPolicy="no-referrer"
                                        className="w-full h-full object-cover"
                                      />
                                    ) : (
                                      srv.initials
                                    )}
                                  </span>
                                  <span className="font-display font-semibold text-sm truncate">
                                    {srv.name}
                                  </span>
                                </div>
                                <span
                                  className="text-xs tabular-nums"
                                  style={{ color: 'var(--hd-text-muted)' }}
                                >
                                  {srvChannels.length} channels
                                </span>
                              </div>
                              <div className="flex flex-wrap gap-1.5">
                                {srvChannels.map((ch) => {
                                  const target: TabTarget = {
                                    kind: 'channel',
                                    serverId: srv.id,
                                    channelId: ch.id,
                                  };
                                  return (
                                    <button
                                      key={ch.id}
                                      type="button"
                                      onClick={(e) => triggerTarget(target, undefined, e)}
                                      onAuxClick={(e) => handleAuxClick(e, target)}
                                      className="px-2.5 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors hover:bg-[#6366F1] hover:text-white cursor-pointer whitespace-nowrap"
                                      style={{
                                        backgroundColor: 'var(--hd-canvas)',
                                        color: 'var(--hd-text-secondary)',
                                      }}
                                    >
                                      {ch.type === 'voice' ? (
                                        <Volume2 className="w-3.5 h-3.5 text-[#34D399]" />
                                      ) : ch.type === 'announcement' ? (
                                        <Megaphone className="w-3.5 h-3.5" />
                                      ) : ch.type === 'forum' ? (
                                        <MessagesSquare className="w-3.5 h-3.5" />
                                      ) : ch.type === 'canvas' ? (
                                        <LayoutGrid className="w-3.5 h-3.5" />
                                      ) : ch.type === 'stage' ? (
                                        <Mic className="w-3.5 h-3.5" />
                                      ) : (
                                        <Hash className="w-3.5 h-3.5" />
                                      )}
                                      <span>{ch.name}</span>
                                      {(ch.unreadCount || 0) > 0 && (
                                        <span className="tabular-nums opacity-80">
                                          ({ch.unreadCount})
                                        </span>
                                      )}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {directoryMode === 'messages' && (
                      <div
                        className="rounded-xl overflow-hidden divide-y divide-[var(--hd-border)]"
                        style={{
                          backgroundColor: 'var(--hd-elevated)',
                          border: '1px solid var(--hd-border)',
                        }}
                      >
                        {dmEntries.length === 0 ? (
                          <div className="p-6 text-center text-sm" style={{ color: 'var(--hd-text-muted)' }}>
                            No direct message threads yet.
                          </div>
                        ) : (
                          dmEntries.map(({ thread, other }) => {
                            const latest = getLatestMessage(thread.id);
                            const target: TabTarget = { kind: 'dm', dmId: thread.id };
                            const isPinned = pinnedIdSet.has(shortcutKey(target));
                            return (
                              <div
                                key={thread.id}
                                onClick={(e) => triggerTarget(target, undefined, e)}
                                onAuxClick={(e) => handleAuxClick(e, target)}
                                className="group flex items-center justify-between gap-3 px-4 py-3 hover:bg-[var(--hd-surface-hover)] transition-colors cursor-pointer"
                                style={{ borderColor: 'var(--hd-border)' }}
                              >
                                <div className="flex items-center gap-3 min-w-0 flex-1">
                                  <Avatar
                                    user={other}
                                    size="sm"
                                    showStatus
                                    statusBorderColor="var(--hd-elevated)"
                                  />
                                  <div className="min-w-0 flex-1">
                                    <div className="text-sm font-semibold truncate">
                                      {other.displayName}
                                    </div>
                                    <div
                                      className="text-xs truncate"
                                      style={{ color: 'var(--hd-text-muted)' }}
                                    >
                                      {latest ? latest.content : `@${other.username}`}
                                    </div>
                                  </div>
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                  {(thread.unreadCount || 0) > 0 && (
                                    <span className="text-xs font-semibold tabular-nums px-2 py-0.5 rounded-md bg-[#6366F1] text-white">
                                      {thread.unreadCount}
                                    </span>
                                  )}
                                  <button
                                    type="button"
                                    onClick={(e) => togglePin(target, e)}
                                    title={isPinned ? 'Unpin DM' : 'Pin DM'}
                                    aria-label={isPinned ? 'Unpin DM' : 'Pin DM'}
                                    className="opacity-0 group-hover:opacity-100 p-1.5 rounded hover:bg-[var(--hd-surface-active)] transition-opacity cursor-pointer"
                                    style={{
                                      color: isPinned ? '#A5A8FF' : 'var(--hd-text-muted)',
                                    }}
                                  >
                                    {isPinned ? (
                                      <PinOff className="w-3.5 h-3.5" />
                                    ) : (
                                      <Pin className="w-3.5 h-3.5" />
                                    )}
                                  </button>
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>
                    )}
                  </section>

                  {/* Global Feed Highlights */}
                  {featuredPosts.length > 0 && (
                    <section className="space-y-3">
                      <div className="flex items-center justify-between">
                        <h2 className="font-display font-semibold text-base">
                          Global Feed
                        </h2>
                        <button
                          type="button"
                          onClick={(e) => triggerTarget({ kind: 'feed' }, undefined, e)}
                          className="text-xs font-medium inline-flex items-center gap-1 hover:underline cursor-pointer whitespace-nowrap"
                          style={{ color: 'var(--hd-accent-soft, #A5A8FF)' }}
                        >
                          <span>Open Feed</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div
                        className="rounded-xl overflow-hidden divide-y divide-[var(--hd-border)]"
                        style={{
                          backgroundColor: 'var(--hd-elevated)',
                          border: '1px solid var(--hd-border)',
                        }}
                      >
                        {featuredPosts.map((post) => {
                          const author =
                            post.authorId === currentUserId ? me : users[post.authorId];
                          const extraContext = post.poll
                            ? `Poll · ${post.poll.options.reduce((s, o) => s + o.voterIds.length, 0)} votes`
                            : post.sharedMessage
                            ? `Shared from ${post.sharedMessage.serverName} #${post.sharedMessage.channelName}`
                            : post.sharedVideo
                            ? `Watch Video · ${post.sharedVideo.title}`
                            : post.liveAnnouncement
                            ? `Live Stream · ${post.liveAnnouncement.title}`
                            : null;

                          return (
                            <button
                              key={post.id}
                              type="button"
                              onClick={(e) =>
                                triggerTarget(
                                  { kind: 'feed' },
                                  {
                                    feedState: {
                                      navTab: 'home',
                                      timelineMode: 'for-you',
                                      profileTab: 'posts',
                                      activeThreadPostId: post.id,
                                      activeHashtag: null,
                                      searchQuery: '',
                                      draft: '',
                                      scrollTop: 0,
                                    },
                                  },
                                  e
                                )
                              }
                              className="w-full text-left px-4 py-3.5 hover:bg-[var(--hd-surface-hover)] transition-colors cursor-pointer block"
                              style={{ borderColor: 'var(--hd-border)' }}
                            >
                              <div className="flex items-start gap-3">
                                {author && <Avatar user={author} size="sm" />}
                                <div className="min-w-0 flex-1 space-y-1">
                                  <div className="flex items-center gap-1.5 text-xs">
                                    <span className="font-semibold text-[var(--hd-text-primary)] truncate">
                                      {author?.displayName || 'Member'}
                                    </span>
                                    <span style={{ color: 'var(--hd-text-muted)' }}>
                                      @{author?.username || 'member'} ·{' '}
                                      {formatRelativeShort(post.timestamp)}
                                    </span>
                                  </div>
                                  <p
                                    className="text-[13.5px] leading-snug line-clamp-2"
                                    style={{ color: 'var(--hd-text-secondary)' }}
                                  >
                                    {post.content}
                                  </p>
                                  <div
                                    className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs tabular-nums pt-0.5"
                                    style={{ color: 'var(--hd-text-muted)' }}
                                  >
                                    {extraContext && (
                                      <>
                                        <span className="truncate max-w-[260px]">
                                          {extraContext}
                                        </span>
                                        <span aria-hidden="true">·</span>
                                      </>
                                    )}
                                    <span>{post.likedBy.length} likes</span>
                                    <span aria-hidden="true">·</span>
                                    <span>{replyCounts[post.id] || 0} replies</span>
                                  </div>
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </section>
                  )}
                </div>

                {/* Right Column: Live on Watch + Online Friends */}
                <div className="lg:col-span-5 space-y-8 min-w-0">
                  {/* Live on Watch */}
                  <section className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h2 className="font-display font-semibold text-base">
                        Live on Watch
                      </h2>
                      <button
                        type="button"
                        onClick={(e) => triggerTarget({ kind: 'watch' }, undefined, e)}
                        className="text-xs font-medium inline-flex items-center gap-1 hover:underline cursor-pointer whitespace-nowrap"
                        style={{ color: 'var(--hd-accent-soft, #A5A8FF)' }}
                      >
                        <span>Open Watch</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Featured Live Stream */}
                    {featuredStream && (
                      <button
                        type="button"
                        onClick={(e) =>
                          triggerTarget(
                            { kind: 'watch' },
                            {
                              watchState: {
                                activeTab: 'live',
                                activeCategory: 'All',
                                selectedChannel: null,
                                playingVideoId: null,
                                activeStreamId: featuredStream.id,
                                searchQuery: '',
                                shortIndex: 0,
                                progressSec: 0,
                                scrollTop: 0,
                              },
                            },
                            e
                          )
                        }
                        className="group w-full rounded-xl overflow-hidden text-left transition-transform duration-150 hover:-translate-y-0.5 cursor-pointer block"
                        style={{
                          backgroundColor: 'var(--hd-elevated)',
                          border: '1px solid var(--hd-border)',
                        }}
                      >
                        <div className="relative aspect-video w-full overflow-hidden bg-[#0E0F16]">
                          {!imgErrors[featuredStream.id] ? (
                            <img
                              src={featuredStream.thumbnail}
                              alt={featuredStream.title}
                              referrerPolicy="no-referrer"
                              onError={() =>
                                setImgErrors((prev) => ({
                                  ...prev,
                                  [featuredStream.id]: true,
                                }))
                              }
                              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                            />
                          ) : (
                            <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#232542] to-[#14151F] px-4 text-center">
                              <Radio className="w-6 h-6 text-[#F87171]" />
                              <span className="text-xs font-medium text-white/80">
                                {featuredStream.channel}
                              </span>
                            </div>
                          )}
                          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />
                          <div className="absolute top-3 left-3 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-black/75 text-white text-[11px] font-semibold tabular-nums">
                            <Radio className="w-3 h-3 text-[#F87171]" />
                            <span>LIVE</span>
                            <span aria-hidden="true">·</span>
                            <span>{formatCount(featuredStream.viewers)} watching</span>
                          </div>
                          <div className="absolute bottom-3 left-3.5 right-3.5 text-white space-y-0.5">
                            <div className="font-display font-semibold text-sm leading-snug line-clamp-2">
                              {featuredStream.title}
                            </div>
                            <div className="text-xs text-white/80">
                              {featuredStream.channel} · {featuredStream.category}
                            </div>
                          </div>
                        </div>
                      </button>
                    )}

                    {/* Compact Video Rows */}
                    <div
                      className="rounded-xl overflow-hidden divide-y divide-[var(--hd-border)]"
                      style={{
                        backgroundColor: 'var(--hd-elevated)',
                        border: '1px solid var(--hd-border)',
                      }}
                    >
                      {featuredVideos.map((vid) => (
                        <button
                          key={vid.id}
                          type="button"
                          onClick={(e) =>
                            triggerTarget(
                              { kind: 'watch' },
                              {
                                watchState: {
                                  activeTab: 'home',
                                  activeCategory: 'All',
                                  selectedChannel: null,
                                  playingVideoId: vid.id,
                                  activeStreamId: null,
                                  searchQuery: '',
                                  shortIndex: 0,
                                  progressSec: 0,
                                  scrollTop: 0,
                                },
                              },
                              e
                            )
                          }
                          className="w-full flex items-center gap-3 p-3 text-left hover:bg-[var(--hd-surface-hover)] transition-colors cursor-pointer"
                          style={{ borderColor: 'var(--hd-border)' }}
                        >
                          <div className="relative w-28 aspect-video rounded-lg overflow-hidden shrink-0 bg-[#0E0F16]">
                            {!imgErrors[vid.id] ? (
                              <img
                                src={vid.thumbnail}
                                alt={vid.title}
                                referrerPolicy="no-referrer"
                                onError={() =>
                                  setImgErrors((prev) => ({ ...prev, [vid.id]: true }))
                                }
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center bg-[#232542]">
                                <Play className="w-4 h-4 text-white/70" />
                              </div>
                            )}
                            <span className="absolute bottom-1 right-1 px-1 py-0.5 rounded bg-black/80 text-white font-mono text-[10px] tabular-nums leading-none">
                              {vid.duration}
                            </span>
                          </div>
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="text-xs font-semibold leading-snug line-clamp-2">
                              {vid.title}
                            </div>
                            <div
                              className="text-xs truncate tabular-nums"
                              style={{ color: 'var(--hd-text-muted)' }}
                            >
                              {vid.channel} · {vid.views}
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  </section>

                  {/* Online Friends */}
                  {onlineFriends.length > 0 && (
                    <section className="space-y-3">
                      <div className="flex items-center justify-between">
                        <h2 className="font-display font-semibold text-base">
                          Friends
                        </h2>
                        <button
                          type="button"
                          onClick={(e) => triggerTarget({ kind: 'friends' }, undefined, e)}
                          className="text-xs font-medium inline-flex items-center gap-1 hover:underline cursor-pointer whitespace-nowrap"
                          style={{ color: 'var(--hd-accent-soft, #A5A8FF)' }}
                        >
                          <span>All Friends</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div
                        className="rounded-xl overflow-hidden divide-y divide-[var(--hd-border)]"
                        style={{
                          backgroundColor: 'var(--hd-elevated)',
                          border: '1px solid var(--hd-border)',
                        }}
                      >
                        {onlineFriends.slice(0, 5).map((friend) => (
                          <div
                            key={friend.id}
                            className="flex items-center justify-between gap-3 px-4 py-2.5 hover:bg-[var(--hd-surface-hover)] transition-colors"
                            style={{ borderColor: 'var(--hd-border)' }}
                          >
                            <button
                              type="button"
                              onClick={() => onSelectUser?.(friend)}
                              className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer"
                            >
                              <Avatar
                                user={friend}
                                size="sm"
                                showStatus
                                statusBorderColor="var(--hd-elevated)"
                              />
                              <div className="min-w-0 flex-1">
                                <div className="text-xs font-semibold truncate">
                                  {friend.displayName}
                                </div>
                                <div
                                  className="text-xs truncate"
                                  style={{ color: 'var(--hd-text-muted)' }}
                                >
                                  {friend.customStatus ||
                                    (friend.status === 'online'
                                      ? 'Online'
                                      : friend.status === 'idle'
                                      ? 'Idle'
                                      : friend.status === 'dnd'
                                      ? 'Do Not Disturb'
                                      : 'Offline')}
                                </div>
                              </div>
                            </button>

                            {onMessageUser && (
                              <button
                                type="button"
                                onClick={() => onMessageUser(friend.id)}
                                title={`Message ${friend.displayName}`}
                                aria-label={`Message ${friend.displayName}`}
                                className="p-2 rounded-lg hover:bg-[var(--hd-surface-active)] transition-colors cursor-pointer shrink-0"
                                style={{ color: 'var(--hd-text-secondary)' }}
                              >
                                <MessageSquare className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    </section>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
