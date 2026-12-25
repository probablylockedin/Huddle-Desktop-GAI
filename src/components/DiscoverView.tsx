import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bot,
  Check,
  Copy,
  Hash,
  Loader2,
  Search,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import {
  DISCOVER_SERVERS,
  DiscoverServer,
} from '../data/discoverServers';
import { DiscoverTabSnapshot, Server } from '../types/huddle';

interface DiscoverBot {
  id: string;
  name: string;
  handle: string;
  initials: string;
  category: 'Moderation' | 'Music' | 'Gaming' | 'Productivity' | 'Fun' | 'Utility';
  gradient: string;
  tagline: string;
  description: string;
  onlineCount: number;
  serverCount: number;
  tags: string[];
  commands: string[];
  featuredOrder?: number;
}

const DISCOVER_BOTS: DiscoverBot[] = [
  {
    id: 'bot-modguard',
    name: 'ModGuard',
    handle: '@modguard',
    initials: 'MG',
    category: 'Moderation',
    gradient: 'linear-gradient(135deg, #6366F1, #4F46E5)',
    tagline: '/automod • /shield — raid protection & logs',
    description:
      'Keeps busy servers calm with spam filters, phishing link protection, and customizable welcome verification.',
    onlineCount: 141200,
    serverCount: 142800,
    tags: ['moderation', 'automod', 'security', 'logs', 'spam'],
    commands: ['/automod', '/shield', '/timeout', '/logs'],
    featuredOrder: 1,
  },
  {
    id: 'bot-tempo',
    name: 'Tempo',
    handle: '@tempo',
    initials: 'TP',
    category: 'Music',
    gradient: 'linear-gradient(135deg, #7C5CFF, #34D399)',
    tagline: '/play • /queue — listening rooms & radio',
    description:
      'Host smooth listening sessions with shared playlists, volume normalization, and instant track skipping.',
    onlineCount: 97840,
    serverCount: 98420,
    tags: ['music', 'audio', 'playlist', 'voice', 'radio'],
    commands: ['/play', '/queue', '/skip', '/radio'],
    featuredOrder: 2,
  },
  {
    id: 'bot-questlog',
    name: 'QuestLog',
    handle: '@questlog',
    initials: 'QL',
    category: 'Gaming',
    gradient: 'linear-gradient(135deg, #F87171, #F5A524)',
    tagline: '/lfg • /pb — speedrun boards & match stats',
    description:
      'Organize trio queues, track personal best runs, and pin live tournament brackets inside any gaming server.',
    onlineCount: 64100,
    serverCount: 64910,
    tags: ['gaming', 'lfg', 'stats', 'leaderboard', 'tournaments'],
    commands: ['/lfg', '/pb', '/bracket', '/stats'],
  },
  {
    id: 'bot-focusbell',
    name: 'FocusBell',
    handle: '@focusbell',
    initials: 'FB',
    category: 'Productivity',
    gradient: 'linear-gradient(135deg, #34D399, #60A5FA)',
    tagline: '/sprint • /goal — Pomodoro timers & check-ins',
    description:
      'Run synchronized 25/5 or 50/10 study sprints in voice channels with gentle bell alerts and goal threads.',
    onlineCount: 40880,
    serverCount: 41250,
    tags: ['study', 'pomodoro', 'timer', 'focus', 'productivity'],
    commands: ['/sprint', '/pause', '/goal', '/streak'],
  },
  {
    id: 'bot-welcomer',
    name: 'Welcomer',
    handle: '@welcomer',
    initials: 'WL',
    category: 'Utility',
    gradient: 'linear-gradient(135deg, #60A5FA, #A5A8FF)',
    tagline: '/greet • /roles — custom cards & onboarding',
    description:
      'Greet new members with tailored welcome cards, self-assignable role menus, and quick server rules.',
    onlineCount: 117900,
    serverCount: 118600,
    tags: ['utility', 'welcome', 'roles', 'onboarding'],
    commands: ['/greet', '/roles', '/rules', '/embed'],
  },
  {
    id: 'bot-pixelbot',
    name: 'PixelBot',
    handle: '@pixelbot',
    initials: 'PB',
    category: 'Fun',
    gradient: 'linear-gradient(135deg, #E879A9, #FFB86B)',
    tagline: '/prompt • /poll — daily sketch prompts & polls',
    description:
      'Keep creative servers buzzing with randomized art prompts, quick community polls, and palette generators.',
    onlineCount: 33210,
    serverCount: 33740,
    tags: ['fun', 'art', 'prompts', 'polls', 'creative'],
    commands: ['/prompt', '/poll', '/palette', '/roll'],
  },
];

const BOT_STORAGE_KEY = 'huddle_added_bots_v1';

function loadAddedBots(): string[] {
  try {
    const raw = localStorage.getItem(BOT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

interface DiscoverViewProps {
  existingServers: Server[];
  initialState?: DiscoverTabSnapshot;
  onStateChange?: (state: DiscoverTabSnapshot) => void;
  suspendEscape?: boolean;
  onJoinServer: (server: DiscoverServer) => string;
  onGoToServer: (serverId: string) => void;
  onClose: () => void;
}

export const DiscoverView: React.FC<DiscoverViewProps> = ({
  existingServers,
  initialState,
  onStateChange,
  suspendEscape = false,
  onJoinServer,
  onGoToServer,
  onClose,
}) => {
  const [mode, setMode] = useState<'servers' | 'bots'>(initialState?.mode || 'servers');
  const [searchQuery, setSearchQuery] = useState(initialState?.searchQuery || '');
  const [loading, setLoading] = useState(!initialState);
  const [joiningId, setJoiningId] = useState<string | null>(null);
  const [addingBotId, setAddingBotId] = useState<string | null>(null);
  const [previewServer, setPreviewServer] = useState<DiscoverServer | null>(null);
  const [previewBot, setPreviewBot] = useState<DiscoverBot | null>(null);
  const [copiedId, setCopiedId] = useState(false);
  const [addedBotIds, setAddedBotIds] = useState<string[]>(loadAddedBots);
  const [toast, setToast] = useState<{ label: string; serverId?: string } | null>(null);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const scrollTopRef = useRef<number>(initialState?.scrollTop || 0);
  const toastTimerRef = useRef<number | null>(null);

  // Brief skeleton shimmer on first open (< 800ms)
  useEffect(() => {
    if (!loading) return;
    const timer = window.setTimeout(() => setLoading(false), 380);
    return () => window.clearTimeout(timer);
  }, [loading]);

  useEffect(() => {
    if (!loading && initialState?.scrollTop) {
      const raf = window.requestAnimationFrame(() => {
        if (scrollContainerRef.current) {
          scrollContainerRef.current.scrollTop = initialState.scrollTop;
        }
      });
      return () => window.cancelAnimationFrame(raf);
    }
  }, [loading]);

  useEffect(() => {
    onStateChange?.({
      mode,
      searchQuery,
      scrollTop: scrollTopRef.current,
    });
  }, [mode, searchQuery]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Close preview modal or Discover on Escape
  useEffect(() => {
    if (suspendEscape) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (previewServer) {
          setPreviewServer(null);
        } else if (previewBot) {
          setPreviewBot(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [suspendEscape, previewServer, previewBot, onClose]);

  const joinedMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of existingServers) {
      map.set(s.id, s.id);
      map.set(s.name.toLowerCase(), s.id);
    }
    return map;
  }, [existingServers]);

  const getJoinedServerId = (ds: DiscoverServer): string | null =>
    joinedMap.get(ds.id) || joinedMap.get(ds.name.toLowerCase()) || null;

  const trimmedQuery = searchQuery.trim().toLowerCase();
  const showFeaturedHeader = !trimmedQuery;

  const filteredServers = useMemo(() => {
    const list = DISCOVER_SERVERS.filter((s) => {
      if (!trimmedQuery) return true;
      const haystack = [
        s.name,
        s.description,
        s.category,
        s.tagline,
        ...s.tags,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(trimmedQuery);
    });

    if (showFeaturedHeader) {
      return [...list].sort((a, b) => {
        const aJoined = getJoinedServerId(a) ? 1 : 0;
        const bJoined = getJoinedServerId(b) ? 1 : 0;
        if (aJoined !== bJoined) return aJoined - bJoined;
        const aFeat = a.featuredOrder ?? 99;
        const bFeat = b.featuredOrder ?? 99;
        if (aFeat !== bFeat) return aFeat - bFeat;
        return b.onlineCount - a.onlineCount;
      });
    }

    return [...list].sort((a, b) => b.onlineCount - a.onlineCount);
  }, [trimmedQuery, showFeaturedHeader, joinedMap]);

  const filteredBots = useMemo(() => {
    const list = DISCOVER_BOTS.filter((b) => {
      if (!trimmedQuery) return true;
      const haystack = [b.name, b.handle, b.description, b.category, b.tagline, ...b.tags]
        .join(' ')
        .toLowerCase();
      return haystack.includes(trimmedQuery);
    });

    if (showFeaturedHeader) {
      return [...list].sort((a, b) => {
        const aAdded = addedBotIds.includes(a.id) ? 1 : 0;
        const bAdded = addedBotIds.includes(b.id) ? 1 : 0;
        if (aAdded !== bAdded) return aAdded - bAdded;
        const aFeat = a.featuredOrder ?? 99;
        const bFeat = b.featuredOrder ?? 99;
        if (aFeat !== bFeat) return aFeat - bFeat;
        return b.serverCount - a.serverCount;
      });
    }

    return [...list].sort((a, b) => b.serverCount - a.serverCount);
  }, [trimmedQuery, showFeaturedHeader, addedBotIds]);

  const showToast = (label: string, serverId?: string) => {
    setToast({ label, serverId });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 5000);
  };

  const handleJoin = (e: React.MouseEvent, server: DiscoverServer) => {
    e.stopPropagation();
    const existingId = getJoinedServerId(server);
    if (existingId || joiningId === server.id) return;

    setJoiningId(server.id);
    try {
      navigator.vibrate?.(12);
    } catch {
      // ignore unsupported vibrate
    }

    window.setTimeout(() => {
      const joinedId = onJoinServer(server);
      setJoiningId(null);
      showToast(`Joined ${server.name}`, joinedId);
    }, 360);
  };

  const handleAddBot = (e: React.MouseEvent, bot: DiscoverBot) => {
    e.stopPropagation();
    if (addedBotIds.includes(bot.id) || addingBotId === bot.id) return;
    setAddingBotId(bot.id);
    try {
      navigator.vibrate?.(12);
    } catch {
      // ignore unsupported vibrate
    }

    window.setTimeout(() => {
      setAddedBotIds((prev) => {
        if (prev.includes(bot.id)) return prev;
        const next = [...prev, bot.id];
        try {
          localStorage.setItem(BOT_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // ignore storage errors
        }
        return next;
      });
      setAddingBotId(null);
      showToast(`Added ${bot.name} to your bots`);
    }, 360);
  };

  const handleClearSearch = () => {
    setSearchQuery('');
    window.setTimeout(() => searchInputRef.current?.focus(), 0);
  };

  const handleCopyServerId = (id: string) => {
    navigator.clipboard?.writeText(id).catch(() => {});
    setCopiedId(true);
    window.setTimeout(() => setCopiedId(false), 1800);
  };

  return (
    <div
      className="absolute inset-0 z-30 flex flex-col overflow-hidden"
      style={{
        backgroundColor: '#191A26',
        color: '#F5F6FA',
      }}
    >
      {/* Top sticky header row */}
      <header
        className="relative h-14 px-4 sm:px-6 flex items-center justify-between shrink-0"
        style={{
          backgroundColor: '#14151F',
          borderBottom: '1px solid rgba(255,255,255,0.07)',
        }}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Back from Discover"
          className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-semibold hover:bg-[#2A2B3C] transition-colors cursor-pointer text-[#C6C8D8] hover:text-white z-10"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </button>

        <h1 className="absolute left-1/2 -translate-x-1/2 font-display font-bold text-[15px] tracking-tight pointer-events-none">
          Discover
        </h1>

        <div className="flex items-center gap-2 z-10">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Discover"
            className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg hover:bg-[#2A2B3C] transition-colors cursor-pointer text-[#8E91A8] hover:text-white"
          >
            <span
              className="text-[10px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded"
              style={{
                backgroundColor: '#20212F',
                border: '1px solid rgba(255,255,255,0.07)',
              }}
            >
              ESC
            </span>
            <X className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Fixed search + robot bot-discovery toggle + category strip */}
      <div
        className="px-4 sm:px-8 pt-6 pb-3.5 shrink-0"
        style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}
      >
        <div className="max-w-6xl mx-auto space-y-4">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="font-display font-bold text-2xl tracking-tight text-[#F5F6FA]">
                {mode === 'bots' ? 'Discover Bots' : 'Discover Servers'}
              </h2>
              <p className="text-xs sm:text-sm mt-1 text-[#8E91A8]">
                {mode === 'bots'
                  ? 'Add helpful bots to automate, play music, and level up your server.'
                  : 'Find your next community — join in one tap.'}
              </p>
            </div>
          </div>

          {/* Search bar + Robot icon button right next to it */}
          <div className="flex items-center gap-2.5">
            <div className="relative flex-1 min-w-0">
              <label htmlFor="discover-search" className="sr-only">
                {mode === 'bots'
                  ? 'Search bots by name or feature'
                  : 'Search servers, topics, or interests'}
              </label>
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8E91A8] pointer-events-none" />
              <input
                id="discover-search"
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  mode === 'bots'
                    ? 'Search bots by name, command, or category'
                    : 'Search servers, topics, or interests'
                }
                className="w-full h-11 pl-10 pr-10 rounded-xl text-sm text-[#F5F6FA] placeholder-[#8E91A8] focus:outline-none focus:ring-2 focus:ring-[#6366F1]"
                style={{
                  backgroundColor: '#242536',
                  border: '1px solid rgba(255,255,255,0.07)',
                }}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  aria-label="Clear search"
                  className="w-8 h-8 rounded-lg flex items-center justify-center absolute right-1.5 top-1/2 -translate-y-1/2 text-[#8E91A8] hover:text-white hover:bg-[#2A2B3C] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setMode((m) => (m === 'servers' ? 'bots' : 'servers'))}
              title={mode === 'bots' ? 'Back to Servers' : 'Discover Bots'}
              aria-label={mode === 'bots' ? 'Back to Servers' : 'Discover Bots'}
              aria-pressed={mode === 'bots'}
              className={`h-11 w-11 rounded-xl shrink-0 flex items-center justify-center transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6366F1] ${
                mode === 'bots'
                  ? 'bg-[#6366F1] text-white shadow-[0_0_16px_rgba(99,102,241,0.45)]'
                  : 'text-[#A5A8FF] hover:text-white hover:bg-[#2A2B3C]'
              }`}
              style={
                mode === 'bots'
                  ? undefined
                  : {
                      backgroundColor: '#242536',
                      border: '1px solid rgba(255,255,255,0.07)',
                    }
              }
            >
              <Bot className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>

      {/* Scrollable full-page card grid */}
      <div
        ref={scrollContainerRef}
        onScroll={(e) => {
          const top = e.currentTarget.scrollTop;
          scrollTopRef.current = top;
          onStateChange?.({ mode, searchQuery, scrollTop: top });
        }}
        className="flex-1 overflow-y-auto hd-scroll px-4 sm:px-8 py-6"
      >
        <div className="max-w-6xl mx-auto pb-16">
          {showFeaturedHeader && !loading && (
            <div className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#8E91A8] mb-3">
              Featured
            </div>
          )}

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="rounded-2xl p-3 space-y-3 animate-pulse"
                  style={{
                    backgroundColor: '#20212F',
                    border: '1px solid rgba(255,255,255,0.07)',
                  }}
                >
                  <div className="flex items-start gap-3">
                    <div className="w-12 h-12 rounded-xl bg-[#2A2B3C] shrink-0" />
                    <div className="flex-1 space-y-2 pt-1">
                      <div className="h-4 w-36 rounded bg-[#2A2B3C]" />
                      <div className="h-3 w-48 rounded bg-[#2A2B3C]" />
                    </div>
                    <div className="h-5 w-14 rounded-full bg-[#2A2B3C]" />
                  </div>
                  <div className="space-y-1.5">
                    <div className="h-3 w-full rounded bg-[#2A2B3C]" />
                    <div className="h-3 w-4/5 rounded bg-[#2A2B3C]" />
                  </div>
                  <div className="flex items-center justify-between pt-1">
                    <div className="h-3 w-40 rounded bg-[#2A2B3C]" />
                    <div className="h-9 w-20 rounded-full bg-[#2A2B3C]" />
                  </div>
                </div>
              ))}
            </div>
          ) : mode === 'bots' ? (
            filteredBots.length === 0 ? (
              <div className="py-16 text-center space-y-3 max-w-sm mx-auto">
                <Bot className="w-8 h-8 mx-auto text-[#8E91A8] opacity-60" />
                <h3 className="font-display font-bold text-base text-[#F5F6FA]">
                  No bots found
                </h3>
                <p className="text-xs text-[#8E91A8] leading-relaxed">
                  Try a different search term or browse all available bots.
                </p>
                <button
                  type="button"
                  onClick={handleClearSearch}
                  className="min-h-[36px] px-4 rounded-full text-xs font-semibold bg-[#6366F1] hover:bg-[#4F46E5] text-white cursor-pointer"
                >
                  Clear search
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                {filteredBots.map((bot) => {
                  const isAdded = addedBotIds.includes(bot.id);
                  const isAdding = addingBotId === bot.id;
                  return (
                    <div
                      key={bot.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => setPreviewBot(bot)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setPreviewBot(bot);
                        }
                      }}
                      className="rounded-2xl p-3 flex flex-col gap-2.5 text-left transition-all duration-150 cursor-pointer hover:border-[#6366F1]/50 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6366F1]"
                      style={{
                        backgroundColor: '#20212F',
                        border: '1px solid rgba(255,255,255,0.07)',
                      }}
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <div
                          className="w-12 h-12 rounded-xl shrink-0 flex items-center justify-center font-display font-bold text-sm text-white select-none"
                          style={{ background: bot.gradient }}
                        >
                          {bot.initials}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="font-display font-bold text-[16px] leading-tight text-[#F5F6FA] truncate">
                            {bot.name}
                          </div>
                          <div className="text-xs text-[#8E91A8] truncate mt-0.5">
                            {bot.tagline}
                          </div>
                        </div>
                        <span
                          className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider text-[#8E91A8] shrink-0"
                          style={{
                            backgroundColor: '#191A26',
                            border: '1px solid rgba(255,255,255,0.07)',
                          }}
                        >
                          {bot.category}
                        </span>
                      </div>

                      <p className="text-xs sm:text-[13px] leading-relaxed text-[#C6C8D8] line-clamp-2 min-h-[2.6em]">
                        {bot.description}
                      </p>

                      <div className="flex items-center justify-between gap-3 pt-0.5">
                        <div className="flex items-center gap-1.5 text-xs text-[#8E91A8] min-w-0">
                          <span className="w-2 h-2 rounded-full bg-[#34D399] shrink-0" />
                          <span className="truncate tabular-nums">
                            {bot.onlineCount.toLocaleString()} online •{' '}
                            {bot.serverCount.toLocaleString()} servers
                          </span>
                        </div>
                        <button
                          type="button"
                          disabled={isAdded || isAdding}
                          onClick={(e) => handleAddBot(e, bot)}
                          className={`min-w-[68px] h-9 px-4 rounded-full text-xs font-bold flex items-center justify-center gap-1.5 shrink-0 transition-all cursor-pointer active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6366F1] ${
                            isAdded
                              ? 'bg-[#34D399]/15 text-[#34D399] cursor-default'
                              : 'bg-[#6366F1] hover:bg-[#4F46E5] text-white'
                          }`}
                        >
                          {isAdding ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : isAdded ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span>Added</span>
                            </>
                          ) : (
                            <span>Add</span>
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )
          ) : filteredServers.length === 0 ? (
            <div className="py-16 text-center space-y-3 max-w-sm mx-auto">
              <Search className="w-8 h-8 mx-auto text-[#8E91A8] opacity-60" />
              <h3 className="font-display font-bold text-base text-[#F5F6FA]">
                No servers found
              </h3>
              <p className="text-xs text-[#8E91A8] leading-relaxed">
                Try a different search term to find communities.
              </p>
              <button
                type="button"
                onClick={handleClearSearch}
                className="min-h-[36px] px-4 rounded-full text-xs font-semibold bg-[#6366F1] hover:bg-[#4F46E5] text-white cursor-pointer"
              >
                Clear search
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
              {filteredServers.map((server) => {
                const joinedId = getJoinedServerId(server);
                const isJoining = joiningId === server.id;

                return (
                  <div
                    key={server.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => setPreviewServer(server)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setPreviewServer(server);
                      }
                    }}
                    className="rounded-2xl p-3 flex flex-col gap-2.5 text-left transition-all duration-150 cursor-pointer hover:border-[#6366F1]/50 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6366F1]"
                    style={{
                      backgroundColor: '#20212F',
                      border: '1px solid rgba(255,255,255,0.07)',
                    }}
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div
                        className="w-12 h-12 rounded-xl shrink-0 flex items-center justify-center font-display font-bold text-sm text-white select-none"
                        style={{ background: server.gradient }}
                      >
                        {server.initials}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="font-display font-bold text-[16px] leading-tight text-[#F5F6FA] truncate">
                          {server.name}
                        </div>
                        <div className="text-xs text-[#8E91A8] truncate mt-0.5">
                          {server.tagline}
                        </div>
                      </div>
                      <span
                        className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider text-[#8E91A8] shrink-0"
                        style={{
                          backgroundColor: '#191A26',
                          border: '1px solid rgba(255,255,255,0.07)',
                        }}
                      >
                        {server.category}
                      </span>
                    </div>

                    <p className="text-xs sm:text-[13px] leading-relaxed text-[#C6C8D8] line-clamp-2 min-h-[2.6em]">
                      {server.description}
                    </p>

                    <div className="flex items-center justify-between gap-3 pt-0.5">
                      <div className="flex items-center gap-1.5 text-xs text-[#8E91A8] min-w-0">
                        <span className="w-2 h-2 rounded-full bg-[#34D399] shrink-0" />
                        <span className="truncate tabular-nums">
                          {server.onlineCount.toLocaleString()} online •{' '}
                          {server.memberCount.toLocaleString()} members
                        </span>
                      </div>

                      <button
                        type="button"
                        disabled={Boolean(joinedId) || isJoining}
                        onClick={(e) => handleJoin(e, server)}
                        className={`min-w-[68px] h-9 px-4 rounded-full text-xs font-bold flex items-center justify-center gap-1.5 shrink-0 transition-all cursor-pointer active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6366F1] ${
                          joinedId
                            ? 'bg-[#34D399]/15 text-[#34D399] cursor-default'
                            : 'bg-[#6366F1] hover:bg-[#4F46E5] text-white'
                        }`}
                      >
                        {isJoining ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : joinedId ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>Joined</span>
                          </>
                        ) : (
                          <span>Join</span>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Server Preview Modal */}
      {previewServer && (() => {
        const joinedId = getJoinedServerId(previewServer);
        const isJoining = joiningId === previewServer.id;
        const totalChannels =
          previewServer.textChannels.length + previewServer.voiceChannels.length;

        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-[2px]"
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) setPreviewServer(null);
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              className="w-full max-w-md rounded-2xl overflow-hidden shadow-2xl"
              style={{
                backgroundColor: '#20212F',
                border: '1px solid rgba(255,255,255,0.09)',
              }}
            >
              <div
                className="relative h-24 w-full"
                style={{ background: previewServer.gradient }}
              >
                <button
                  type="button"
                  onClick={() => setPreviewServer(null)}
                  aria-label="Close server preview"
                  className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/45 hover:bg-black/65 text-white flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="px-5 pb-5">
                <div className="flex items-end justify-between -mt-8 mb-3">
                  <div
                    className="w-16 h-16 rounded-2xl flex items-center justify-center font-display font-bold text-xl text-white shadow-lg"
                    style={{
                      background: previewServer.gradient,
                      border: '4px solid #20212F',
                    }}
                  >
                    {previewServer.initials}
                  </div>
                  <span
                    className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider text-[#A5A8FF]"
                    style={{
                      backgroundColor: '#6366F122',
                      border: '1px solid #6366F155',
                    }}
                  >
                    {previewServer.guildTag}
                  </span>
                </div>

                <h3 className="font-display font-bold text-xl text-[#F5F6FA]">
                  {previewServer.name}
                </h3>
                <p className="text-xs leading-relaxed text-[#C6C8D8] mt-1.5">
                  {previewServer.description}
                </p>

                <div className="grid grid-cols-3 gap-2 my-4">
                  {[
                    {
                      label: 'Online',
                      value: previewServer.onlineCount.toLocaleString(),
                      dot: true,
                    },
                    {
                      label: 'Members',
                      value: previewServer.memberCount.toLocaleString(),
                    },
                    { label: 'Channels', value: String(totalChannels) },
                  ].map((stat) => (
                    <div
                      key={stat.label}
                      className="rounded-xl p-2.5"
                      style={{
                        backgroundColor: '#191A26',
                        border: '1px solid rgba(255,255,255,0.06)',
                      }}
                    >
                      <div className="text-[10px] uppercase tracking-wider text-[#8E91A8]">
                        {stat.label}
                      </div>
                      <div className="flex items-center gap-1.5 text-sm font-bold text-[#F5F6FA] mt-0.5 tabular-nums">
                        {stat.dot && (
                          <span className="w-2 h-2 rounded-full bg-[#34D399]" />
                        )}
                        <span>{stat.value}</span>
                      </div>
                    </div>
                  ))}
                </div>

                <div
                  className="rounded-xl p-3 space-y-2 mb-4"
                  style={{
                    backgroundColor: '#191A26',
                    border: '1px solid rgba(255,255,255,0.06)',
                  }}
                >
                  <div className="grid grid-cols-2 gap-1.5 text-xs text-[#C6C8D8]">
                    {previewServer.textChannels.slice(0, 4).map((ch) => (
                      <div key={ch} className="flex items-center gap-1.5 truncate">
                        <Hash className="w-3.5 h-3.5 text-[#8E91A8] shrink-0" />
                        <span className="truncate">{ch}</span>
                      </div>
                    ))}
                    {previewServer.voiceChannels.slice(0, 2).map((ch) => (
                      <div key={ch} className="flex items-center gap-1.5 truncate">
                        <Volume2 className="w-3.5 h-3.5 text-[#34D399] shrink-0" />
                        <span className="truncate">{ch}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 text-xs mb-4">
                  <div className="min-w-0">
                    <span className="text-[#8E91A8]">Server ID: </span>
                    <span className="font-mono text-[#C6C8D8] truncate">
                      {previewServer.id}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyServerId(previewServer.id)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium text-[#A5A8FF] hover:bg-[#6366F1]/15 shrink-0 cursor-pointer"
                  >
                    {copiedId ? (
                      <>
                        <Check className="w-3 h-3 text-[#34D399]" />
                        <span className="text-[#34D399]">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copy ID</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="flex items-center justify-between text-xs mb-4 pb-3 border-b border-white/[0.07]">
                  <span className="text-[#8E91A8]">Surge Level</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-[#F5A524]">
                    <Sparkles className="w-3.5 h-3.5" />
                    Level {previewServer.surgeLevel}
                  </span>
                </div>

                {joinedId ? (
                  <button
                    type="button"
                    onClick={() => {
                      setPreviewServer(null);
                      onGoToServer(joinedId);
                    }}
                    className="w-full h-10 rounded-full text-xs font-bold bg-[#34D399] hover:bg-[#2DD4A7] text-[#0E0F16] cursor-pointer"
                  >
                    Go to Server
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={isJoining}
                    onClick={(e) => handleJoin(e, previewServer)}
                    className="w-full h-10 rounded-full text-xs font-bold bg-[#6366F1] hover:bg-[#4F46E5] text-white flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {isJoining ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <span>Join Server</span>
                    )}
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* Bot Preview Modal */}
      {previewBot && (() => {
        const isAdded = addedBotIds.includes(previewBot.id);
        const isAdding = addingBotId === previewBot.id;

        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-[2px]"
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) setPreviewBot(null);
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              className="w-full max-w-md rounded-2xl overflow-hidden shadow-2xl"
              style={{
                backgroundColor: '#20212F',
                border: '1px solid rgba(255,255,255,0.09)',
              }}
            >
              <div
                className="relative h-24 w-full"
                style={{ background: previewBot.gradient }}
              >
                <button
                  type="button"
                  onClick={() => setPreviewBot(null)}
                  aria-label="Close bot preview"
                  className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/45 hover:bg-black/65 text-white flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="px-5 pb-5">
                <div className="flex items-end justify-between -mt-8 mb-3">
                  <div
                    className="w-16 h-16 rounded-2xl flex items-center justify-center font-display font-bold text-xl text-white shadow-lg"
                    style={{
                      background: previewBot.gradient,
                      border: '4px solid #20212F',
                    }}
                  >
                    {previewBot.initials}
                  </div>
                  <span
                    className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider text-[#A5A8FF]"
                    style={{
                      backgroundColor: '#6366F122',
                      border: '1px solid #6366F155',
                    }}
                  >
                    {previewBot.handle}
                  </span>
                </div>

                <h3 className="font-display font-bold text-xl text-[#F5F6FA]">
                  {previewBot.name}
                </h3>
                <p className="text-xs leading-relaxed text-[#C6C8D8] mt-1.5">
                  {previewBot.description}
                </p>

                <div className="grid grid-cols-3 gap-2 my-4">
                  {[
                    {
                      label: 'Online',
                      value: previewBot.onlineCount.toLocaleString(),
                      dot: true,
                    },
                    {
                      label: 'Servers',
                      value: previewBot.serverCount.toLocaleString(),
                    },
                    { label: 'Commands', value: String(previewBot.commands.length) },
                  ].map((stat) => (
                    <div
                      key={stat.label}
                      className="rounded-xl p-2.5"
                      style={{
                        backgroundColor: '#191A26',
                        border: '1px solid rgba(255,255,255,0.06)',
                      }}
                    >
                      <div className="text-[10px] uppercase tracking-wider text-[#8E91A8]">
                        {stat.label}
                      </div>
                      <div className="flex items-center gap-1.5 text-sm font-bold text-[#F5F6FA] mt-0.5 tabular-nums">
                        {stat.dot && (
                          <span className="w-2 h-2 rounded-full bg-[#34D399]" />
                        )}
                        <span>{stat.value}</span>
                      </div>
                    </div>
                  ))}
                </div>

                <div
                  className="rounded-xl p-3 space-y-2 mb-4"
                  style={{
                    backgroundColor: '#191A26',
                    border: '1px solid rgba(255,255,255,0.06)',
                  }}
                >
                  <div className="grid grid-cols-2 gap-1.5 text-xs font-mono text-[#A5A8FF]">
                    {previewBot.commands.map((cmd) => (
                      <div key={cmd} className="truncate">
                        {cmd}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 text-xs mb-4">
                  <div className="min-w-0">
                    <span className="text-[#8E91A8]">Bot ID: </span>
                    <span className="font-mono text-[#C6C8D8] truncate">
                      {previewBot.id}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyServerId(previewBot.id)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium text-[#A5A8FF] hover:bg-[#6366F1]/15 shrink-0 cursor-pointer"
                  >
                    {copiedId ? (
                      <>
                        <Check className="w-3 h-3 text-[#34D399]" />
                        <span className="text-[#34D399]">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copy ID</span>
                      </>
                    )}
                  </button>
                </div>

                {isAdded ? (
                  <button
                    type="button"
                    disabled
                    className="w-full h-10 rounded-full text-xs font-bold bg-[#34D399]/15 text-[#34D399] flex items-center justify-center gap-1.5 cursor-default"
                  >
                    <Check className="w-4 h-4" />
                    <span>Added to Bots</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={isAdding}
                    onClick={(e) => handleAddBot(e, previewBot)}
                    className="w-full h-10 rounded-full text-xs font-bold bg-[#6366F1] hover:bg-[#4F46E5] text-white flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {isAdding ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <span>Add Bot</span>
                    )}
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* Bottom Toast */}
      {toast && (
        <div
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-full shadow-2xl flex items-center gap-3 text-xs font-semibold"
          style={{
            backgroundColor: '#20212F',
            border: '1px solid rgba(255,255,255,0.12)',
            color: '#F5F6FA',
          }}
        >
          <span className="w-5 h-5 rounded-full bg-[#34D399]/20 text-[#34D399] flex items-center justify-center shrink-0">
            <Check className="w-3 h-3" />
          </span>
          <span>{toast.label}</span>
          {toast.serverId && (
            <button
              type="button"
              onClick={() => {
                const targetId = toast.serverId!;
                setToast(null);
                onGoToServer(targetId);
              }}
              className="text-[#A5A8FF] hover:text-white underline underline-offset-2 cursor-pointer"
            >
              Go to server
            </button>
          )}
        </div>
      )}
    </div>
  );
};
