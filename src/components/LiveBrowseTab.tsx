import React, { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Flame,
  Play,
  Radio,
  Users,
} from 'lucide-react';
import {
  LiveStream,
  WATCH_CATEGORIES,
  WATCH_THUMBNAILS,
  WatchCategory,
  formatCount,
  formatTime,
} from '../data/watchData';

const CATEGORY_ART: Record<Exclude<WatchCategory, 'All'>, { img: string; accent: string }> = {
  Gaming: { img: WATCH_THUMBNAILS.arcade, accent: '#E879A9' },
  Design: { img: WATCH_THUMBNAILS.design, accent: '#6366F1' },
  Music: { img: WATCH_THUMBNAILS.lofi, accent: '#34D399' },
  Coding: { img: WATCH_THUMBNAILS.code, accent: '#60A5FA' },
  Art: { img: WATCH_THUMBNAILS.art, accent: '#FFB86B' },
};

interface LiveBrowseTabProps {
  streams: LiveStream[];
  allStreams: LiveStream[];
  activeCategory: WatchCategory;
  onSelectCategory: (cat: WatchCategory) => void;
  subscribedChannels: string[];
  onToggleFollow: (channel: string) => void;
  onOpenStream: (stream: LiveStream) => void;
  onGoLive: () => void;
  hasUserStream: boolean;
  hideHero: boolean;
}

export const LiveBrowseTab: React.FC<LiveBrowseTabProps> = ({
  streams,
  allStreams,
  activeCategory,
  onSelectCategory,
  subscribedChannels,
  onToggleFollow,
  onOpenStream,
  onGoLive,
  hasUserStream,
  hideHero,
}) => {
  const [heroIdx, setHeroIdx] = useState(0);
  const [sortBy, setSortBy] = useState<'viewers' | 'recent'>('viewers');

  const spotlightList = useMemo(
    () => [...allStreams].sort((a, b) => b.viewers - a.viewers).slice(0, 4),
    [allStreams]
  );
  const activeHero = spotlightList[heroIdx % Math.max(1, spotlightList.length)];

  const categoryTotals = useMemo(() => {
    const map = new Map<string, { viewers: number; count: number }>();
    for (const s of allStreams) {
      const prev = map.get(s.category) || { viewers: 0, count: 0 };
      map.set(s.category, { viewers: prev.viewers + s.viewers, count: prev.count + 1 });
    }
    return map;
  }, [allStreams]);

  const sortedStreams = useMemo(() => {
    const copy = [...streams];
    if (sortBy === 'viewers') return copy.sort((a, b) => b.viewers - a.viewers);
    return copy.sort((a, b) => a.startedSecAgo - b.startedSecAgo);
  }, [streams, sortBy]);

  return (
    <div className="space-y-9">
      {/* 1. Full-Bleed Twitch-Style Featured Live Stage */}
      {!hideHero && activeHero && (
        <section className="space-y-3">
          <div className="relative w-full min-h-[280px] sm:min-h-[340px] lg:min-h-[370px] rounded-2xl overflow-hidden bg-[#0E0F16] border border-white/[0.08] group">
            {/* Full-bleed live thumbnail */}
            <img
              src={activeHero.thumbnail}
              alt={activeHero.title}
              className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.02]"
            />

            {/* Cinematic left/bottom dark gradient scrim */}
            <div
              className="absolute inset-0"
              style={{
                background:
                  'linear-gradient(90deg, rgba(14,15,22,0.96) 0%, rgba(14,15,22,0.82) 42%, rgba(14,15,22,0.22) 100%), linear-gradient(to top, rgba(14,15,22,0.9) 0%, rgba(14,15,22,0) 45%)',
              }}
            />

            {/* Left / Right carousel controls */}
            {spotlightList.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    setHeroIdx((i) => (i - 1 + spotlightList.length) % spotlightList.length)
                  }
                  aria-label="Previous live stream"
                  className="absolute left-3 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-black/55 hover:bg-black/80 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => setHeroIdx((i) => (i + 1) % spotlightList.length)}
                  aria-label="Next live stream"
                  className="absolute right-3 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-black/55 hover:bg-black/80 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </>
            )}

            {/* Stage Content */}
            <div className="relative z-[1] h-full min-h-[280px] sm:min-h-[340px] lg:min-h-[370px] p-6 sm:p-8 flex flex-col justify-between max-w-2xl">
              {/* Top live stats */}
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#E11D48] text-white text-[11px] font-bold uppercase tracking-wider shadow-lg">
                  <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                  Live
                </span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-black/60 backdrop-blur-sm text-white text-[11px] font-semibold tabular-nums">
                  <Users className="w-3.5 h-3.5 text-[#F87171]" />
                  {activeHero.viewers.toLocaleString()} watching
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-black/60 backdrop-blur-sm text-[#C6C8D8] text-[11px] font-medium tabular-nums">
                  <Clock className="w-3 h-3" />
                  {formatTime(activeHero.startedSecAgo)}
                </span>
              </div>

              {/* Stream title & actions */}
              <div className="space-y-4 pt-10">
                <div className="flex items-center gap-3">
                  <div
                    className="w-11 h-11 rounded-full flex items-center justify-center text-xs font-bold text-white ring-2 ring-[#E11D48] ring-offset-2 ring-offset-[#0E0F16] shrink-0"
                    style={{ backgroundColor: activeHero.channelColor }}
                  >
                    {activeHero.channelInitials}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-white truncate">
                      {activeHero.channel}
                    </div>
                    <div className="text-xs font-medium text-[#A5A8FF]">
                      {activeHero.category}
                    </div>
                  </div>
                </div>

                <h3 className="font-display font-bold text-xl sm:text-2xl lg:text-[26px] leading-tight text-white">
                  {activeHero.title}
                </h3>

                <p className="text-xs sm:text-sm text-[#C6C8D8]/90 line-clamp-2 max-w-xl">
                  {activeHero.description}
                </p>

                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => onOpenStream(activeHero)}
                    className="h-10 px-5 rounded-lg bg-[#6366F1] hover:bg-[#4F46E5] text-white text-xs sm:text-[13px] font-bold flex items-center gap-2 shadow-lg cursor-pointer"
                  >
                    <Play className="w-4 h-4 fill-white" />
                    <span>Watch Live</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleFollow(activeHero.channel)}
                    className={`h-10 px-4 rounded-lg text-xs sm:text-[13px] font-semibold transition-colors cursor-pointer ${
                      subscribedChannels.includes(activeHero.channel)
                        ? 'bg-white/15 text-white hover:bg-white/25'
                        : 'bg-[#20212F]/90 text-[#F5F6FA] hover:bg-[#2A2B3C] border border-white/10'
                    }`}
                  >
                    {subscribedChannels.includes(activeHero.channel) ? 'Following' : 'Follow'}
                  </button>
                  <div className="hidden sm:flex items-center gap-1.5 ml-1">
                    {activeHero.tags.slice(0, 3).map((tag) => (
                      <span
                        key={tag}
                        className="text-[11px] font-medium text-[#C6C8D8]/80 px-2 py-1 rounded bg-black/40 border border-white/[0.08]"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Thumbnail Switcher Strip */}
          {spotlightList.length > 1 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {spotlightList.map((s, idx) => {
                const isSelected = idx === heroIdx % spotlightList.length;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setHeroIdx(idx)}
                    className={`flex items-center gap-2.5 p-2 rounded-xl text-left transition-all cursor-pointer border ${
                      isSelected
                        ? 'bg-[#20212F] border-[#6366F1]'
                        : 'bg-[#14151F] border-white/[0.06] hover:bg-[#20212F]/70'
                    }`}
                  >
                    <div className="relative w-16 aspect-video rounded-md overflow-hidden shrink-0 bg-black">
                      <img
                        src={s.thumbnail}
                        alt={s.channel}
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute top-1 left-1 w-1.5 h-1.5 rounded-full bg-[#E11D48]" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold text-[#F5F6FA] truncate">
                        {s.channel}
                      </div>
                      <div className="text-[11px] text-[#8E91A8] truncate tabular-nums">
                        {formatCount(s.viewers)} • {s.category}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* 2. Twitch-Style Browse Categories Shelf */}
      <section className="space-y-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 font-display font-bold text-base">
            <Flame className="w-4 h-4 text-[#A5A8FF]" />
            <span>Browse Categories</span>
          </div>
          {activeCategory !== 'All' && (
            <button
              type="button"
              onClick={() => onSelectCategory('All')}
              className="text-xs font-semibold text-[#A5A8FF] hover:text-white cursor-pointer"
            >
              Show all categories
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3.5">
          {WATCH_CATEGORIES.filter((c): c is Exclude<WatchCategory, 'All'> => c !== 'All').map(
            (cat) => {
              const info = CATEGORY_ART[cat];
              const totals = categoryTotals.get(cat) || { viewers: 0, count: 0 };
              const selected = activeCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => onSelectCategory(selected ? 'All' : cat)}
                  className="group text-left space-y-2 cursor-pointer focus-visible:outline-none"
                >
                  <div
                    className={`relative aspect-[16/10] w-full rounded-xl overflow-hidden bg-[#14151F] transition-all border-2 ${
                      selected
                        ? 'border-[#6366F1] shadow-[0_0_0_2px_rgba(99,102,241,0.2)]'
                        : 'border-transparent group-hover:border-white/20'
                    }`}
                  >
                    <img
                      src={info.img}
                      alt={cat}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    <div
                      className="absolute inset-0"
                      style={{
                        background:
                          'linear-gradient(to top, rgba(14,15,22,0.88) 0%, rgba(14,15,22,0.12) 100%)',
                      }}
                    />
                    <div className="absolute bottom-2 left-2.5 right-2.5 flex items-end justify-between gap-2">
                      <span className="font-display font-bold text-sm text-white leading-tight">
                        {cat}
                      </span>
                      {totals.count > 0 && (
                        <span
                          className="w-2 h-2 rounded-full shrink-0 mb-1"
                          style={{ backgroundColor: info.accent }}
                        />
                      )}
                    </div>
                  </div>
                  <div className="px-0.5 text-[11px] text-[#8E91A8] tabular-nums">
                    {totals.viewers > 0
                      ? `${formatCount(totals.viewers)} viewers • ${totals.count} live`
                      : 'No live channels'}
                  </div>
                </button>
              );
            }
          )}
        </div>
      </section>

      {/* 3. Live Channels Grid */}
      <section className="space-y-4 pt-2 border-t border-white/[0.07]">
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <div className="flex items-center gap-2.5">
            <Radio className="w-4 h-4 text-[#E11D48]" />
            <h3 className="font-display font-bold text-base">
              {activeCategory === 'All' ? 'Live Channels' : `Live in ${activeCategory}`}
            </h3>
            <span className="text-xs text-[#8E91A8] tabular-nums">
              ({sortedStreams.length})
            </span>
          </div>

          <div className="flex items-center gap-4 text-xs">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSortBy('viewers')}
                className={`pb-0.5 font-semibold border-b-2 transition-colors cursor-pointer ${
                  sortBy === 'viewers'
                    ? 'text-white border-[#6366F1]'
                    : 'text-[#8E91A8] border-transparent hover:text-[#C6C8D8]'
                }`}
              >
                Most Viewers
              </button>
              <button
                type="button"
                onClick={() => setSortBy('recent')}
                className={`pb-0.5 font-semibold border-b-2 transition-colors cursor-pointer ${
                  sortBy === 'recent'
                    ? 'text-white border-[#6366F1]'
                    : 'text-[#8E91A8] border-transparent hover:text-[#C6C8D8]'
                }`}
              >
                Just Started
              </button>
            </div>
          </div>
        </div>

        {sortedStreams.length === 0 ? (
          <div
            className="rounded-2xl p-8 text-center space-y-3"
            style={{
              backgroundColor: '#20212F',
              border: '1px solid rgba(255,255,255,0.07)',
            }}
          >
            <p className="text-sm font-semibold text-[#F5F6FA]">
              No one is live in {activeCategory} right now.
            </p>
            <p className="text-xs text-[#8E91A8]">
              Be the first to start a stream in this category on Huddle Watch.
            </p>
            <button
              type="button"
              onClick={onGoLive}
              className="mt-1 h-9 px-4 rounded-lg bg-[#E11D48] hover:bg-[#BE123C] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Radio className="w-3.5 h-3.5" />
              <span>{hasUserStream ? 'Manage Your Stream' : 'Go Live Now'}</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-7">
            {sortedStreams.map((stream) => (
              <div
                key={stream.id}
                role="button"
                tabIndex={0}
                onClick={() => onOpenStream(stream)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onOpenStream(stream);
                  }
                }}
                className="group flex flex-col gap-2.5 text-left cursor-pointer focus-visible:outline-none"
              >
                <div className="relative aspect-video w-full rounded-xl overflow-hidden bg-[#14151F]">
                  <img
                    src={stream.thumbnail}
                    alt={stream.title}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                  <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1.5 px-1.5 py-0.5 rounded bg-[#E11D48] text-white text-[10px] font-bold uppercase tracking-wider shadow">
                    <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                    Live
                  </span>
                  <span className="absolute bottom-2.5 left-2.5 px-1.5 py-0.5 rounded bg-black/80 text-white text-[11px] font-semibold tabular-nums">
                    {formatCount(stream.viewers)} viewers
                  </span>
                  <span className="absolute bottom-2.5 right-2.5 px-1.5 py-0.5 rounded bg-black/80 text-[#E2E4F0] text-[10px] font-medium tabular-nums">
                    {formatTime(stream.startedSecAgo)}
                  </span>
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center">
                    <span className="w-11 h-11 rounded-full bg-black/65 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <Play className="w-5 h-5 fill-white ml-0.5" />
                    </span>
                  </div>
                </div>

                <div className="flex items-start gap-3 px-0.5">
                  <div
                    className="w-9 h-9 rounded-full shrink-0 flex items-center justify-center text-xs font-bold text-white mt-0.5 ring-2 ring-[#E11D48]"
                    style={{ backgroundColor: stream.channelColor }}
                  >
                    {stream.channelInitials}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h4 className="text-[14px] font-semibold text-[#F5F6FA] leading-snug line-clamp-1 group-hover:text-[#A5A8FF] transition-colors">
                      {stream.title}
                    </h4>
                    <div className="text-xs text-[#8E91A8] mt-0.5 truncate">
                      {stream.channel}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-1 text-[11px]">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectCategory(stream.category);
                        }}
                        className="text-[#A5A8FF] hover:underline font-medium cursor-pointer"
                      >
                        {stream.category}
                      </button>
                      {stream.tags.slice(0, 2).map((tag) => (
                        <span key={tag} className="text-[#8E91A8]">
                          #{tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
