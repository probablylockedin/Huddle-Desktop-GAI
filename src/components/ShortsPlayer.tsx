import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Bookmark,
  Flame,
  MessageSquare,
  Pause,
  Play,
  Send,
  Share2,
  ThumbsUp,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { WatchComment, WatchVideo, formatCount } from '../data/watchData';

interface ShortsPlayerProps {
  shorts: WatchVideo[];
  index: number;
  onChangeIndex: (nextIndex: number) => void;
  likedIds: string[];
  savedIds: string[];
  subscribedChannels: string[];
  commentsByVideo: Record<string, WatchComment[]>;
  currentUserInitials: string;
  onToggleLike: (id: string) => void;
  onToggleSave: (id: string) => void;
  onToggleSubscribe: (channel: string) => void;
  onAddComment: (videoId: string, text: string) => void;
  onShare: (video: WatchVideo) => void;
}

export const ShortsPlayer: React.FC<ShortsPlayerProps> = ({
  shorts,
  index,
  onChangeIndex,
  likedIds,
  savedIds,
  subscribedChannels,
  commentsByVideo,
  currentUserInitials,
  onToggleLike,
  onToggleSave,
  onToggleSubscribe,
  onAddComment,
  onShare,
}) => {
  const safeIndex = shorts.length > 0 ? ((index % shorts.length) + shorts.length) % shorts.length : 0;
  const activeShort = shorts[safeIndex];

  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [progress, setProgress] = useState(0);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [draft, setDraft] = useState('');

  useEffect(() => {
    setProgress(0);
    setIsPlaying(true);
  }, [safeIndex]);

  // Progress bar ticker
  useEffect(() => {
    if (!activeShort || !isPlaying) return;
    const duration = Math.max(8, activeShort.durationSec || 25);
    const step = 100 / (duration * 10);
    const t = window.setInterval(() => {
      setProgress((p) => (p + step >= 100 ? 0 : p + step));
    }, 100);
    return () => window.clearInterval(t);
  }, [activeShort, isPlaying]);

  // Keyboard ArrowUp / ArrowDown navigation
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        onChangeIndex((safeIndex + 1) % shorts.length);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        onChangeIndex((safeIndex - 1 + shorts.length) % shorts.length);
      } else if (e.key === ' ') {
        e.preventDefault();
        setIsPlaying((p) => !p);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [safeIndex, shorts.length, onChangeIndex]);

  if (!activeShort) {
    return (
      <div className="h-full flex items-center justify-center p-6 text-sm text-[#8E91A8]">
        No Shorts found.
      </div>
    );
  }

  const isLiked = likedIds.includes(activeShort.id);
  const isSaved = savedIds.includes(activeShort.id);
  const isSubbed = subscribedChannels.includes(activeShort.channel);
  const comments = commentsByVideo[activeShort.id] || [];

  const handleCommentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;
    onAddComment(activeShort.id, text);
    setDraft('');
  };

  const goPrev = () => onChangeIndex((safeIndex - 1 + shorts.length) % shorts.length);
  const goNext = () => onChangeIndex((safeIndex + 1) % shorts.length);

  return (
    <div className="relative h-full w-full flex items-center justify-center gap-4 sm:gap-5 px-4 py-4 overflow-hidden">
      {/* Main Vertical Short Frame + External Right Action Rail */}
      <div className="flex items-end gap-3.5 h-full max-h-[680px]">
        {/* Vertical Player Card */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => setIsPlaying((p) => !p)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') setIsPlaying((p) => !p);
          }}
          className="relative h-full w-[min(360px,calc(100vw-110px))] sm:w-[370px] rounded-2xl overflow-hidden bg-[#0E0F16] shadow-2xl border border-white/10 shrink-0 cursor-pointer group select-none"
        >
          {/* Ambient blurred backdrop so 16:9 art looks rich inside 9:16 */}
          <img
            src={activeShort.thumbnail}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover scale-125 blur-2xl opacity-45"
          />

          {/* Centered crisp media */}
          <img
            src={activeShort.thumbnail}
            alt={activeShort.title}
            className={`relative z-[1] w-full h-full object-cover transition-opacity duration-200 ${
              isPlaying ? 'opacity-100' : 'opacity-75'
            }`}
          />

          {/* Top & Bottom legibility gradients */}
          <div
            className="absolute inset-0 z-[2] pointer-events-none"
            style={{
              background:
                'linear-gradient(to top, rgba(10,11,16,0.92) 0%, rgba(10,11,16,0.28) 32%, rgba(10,11,16,0) 55%, rgba(10,11,16,0.5) 100%)',
            }}
          />

          {/* Top Control Bar */}
          <div
            className="absolute top-0 left-0 right-0 z-[3] p-3.5 flex items-center justify-between"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsPlaying((p) => !p)}
                aria-label={isPlaying ? 'Pause' : 'Play'}
                className="w-8 h-8 rounded-full bg-black/45 hover:bg-black/70 text-white flex items-center justify-center cursor-pointer"
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 ml-0.5" />}
              </button>
              <button
                type="button"
                onClick={() => setIsMuted((m) => !m)}
                aria-label={isMuted ? 'Unmute' : 'Mute'}
                className="w-8 h-8 rounded-full bg-black/45 hover:bg-black/70 text-white flex items-center justify-center cursor-pointer"
              >
                {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              </button>
            </div>
            <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-black/45 text-[11px] font-semibold text-white tabular-nums">
              <Flame className="w-3.5 h-3.5 text-[#F87171]" />
              <span>
                {safeIndex + 1} / {shorts.length}
              </span>
            </div>
          </div>

          {/* Center pause indicator */}
          {!isPlaying && (
            <div className="absolute inset-0 z-[3] flex items-center justify-center pointer-events-none">
              <span className="w-14 h-14 rounded-full bg-black/60 text-white flex items-center justify-center">
                <Play className="w-6 h-6 fill-white ml-0.5" />
              </span>
            </div>
          )}

          {/* Bottom Creator Info + Caption */}
          <div
            className="absolute bottom-3 left-0 right-0 z-[3] px-4 pb-2 space-y-2"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2 min-w-0">
              <div
                className="w-8 h-8 rounded-full shrink-0 flex items-center justify-center text-[11px] font-bold text-white"
                style={{ backgroundColor: activeShort.channelColor }}
              >
                {activeShort.channelInitials}
              </div>
              <span className="text-xs font-bold text-white truncate">
                @{activeShort.channel}
              </span>
              <button
                type="button"
                onClick={() => onToggleSubscribe(activeShort.channel)}
                className={`h-7 px-3 rounded-lg text-[11px] font-bold shrink-0 transition-colors cursor-pointer ${
                  isSubbed
                    ? 'bg-white/20 text-white hover:bg-white/30'
                    : 'bg-[#6366F1] text-white hover:bg-[#4F46E5]'
                }`}
              >
                {isSubbed ? 'Subscribed' : 'Subscribe'}
              </button>
            </div>
            <h3 className="text-sm font-bold text-white leading-snug line-clamp-2">
              {activeShort.title}
            </h3>
            <p className="text-xs text-white/80 line-clamp-2">
              {activeShort.description}
            </p>
          </div>

          {/* Bottom Playback Progress Bar */}
          <div className="absolute bottom-0 left-0 right-0 z-[4] h-[3px] bg-white/20">
            <div
              className="h-full bg-[#6366F1] transition-all duration-100"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* External Right-Side Action Rail (never overlaps the video!) */}
        <div className="flex flex-col items-center gap-4 pb-2 shrink-0">
          <button
            type="button"
            onClick={() => onToggleLike(activeShort.id)}
            className="flex flex-col items-center gap-1 group cursor-pointer"
          >
            <span
              className={`w-11 h-11 rounded-full flex items-center justify-center transition-colors ${
                isLiked
                  ? 'bg-[#6366F1] text-white'
                  : 'bg-[#20212F] text-[#F5F6FA] hover:bg-[#2A2B3C]'
              }`}
            >
              <ThumbsUp className="w-5 h-5" />
            </span>
            <span className="text-[11px] font-semibold text-[#C6C8D8] tabular-nums">
              {formatCount(activeShort.likes + (isLiked ? 1 : 0))}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setCommentsOpen((c) => !c)}
            className="flex flex-col items-center gap-1 group cursor-pointer"
          >
            <span
              className={`w-11 h-11 rounded-full flex items-center justify-center transition-colors ${
                commentsOpen
                  ? 'bg-[#6366F1] text-white'
                  : 'bg-[#20212F] text-[#F5F6FA] hover:bg-[#2A2B3C]'
              }`}
            >
              <MessageSquare className="w-5 h-5" />
            </span>
            <span className="text-[11px] font-semibold text-[#C6C8D8] tabular-nums">
              {comments.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onToggleSave(activeShort.id)}
            className="flex flex-col items-center gap-1 group cursor-pointer"
          >
            <span
              className={`w-11 h-11 rounded-full flex items-center justify-center transition-colors ${
                isSaved
                  ? 'bg-[#F5A524] text-[#0E0F16]'
                  : 'bg-[#20212F] text-[#F5F6FA] hover:bg-[#2A2B3C]'
              }`}
            >
              <Bookmark className="w-5 h-5" />
            </span>
            <span className="text-[11px] font-semibold text-[#C6C8D8]">
              {isSaved ? 'Saved' : 'Save'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onShare(activeShort)}
            className="flex flex-col items-center gap-1 group cursor-pointer"
          >
            <span className="w-11 h-11 rounded-full bg-[#20212F] text-[#F5F6FA] hover:bg-[#2A2B3C] flex items-center justify-center transition-colors">
              <Share2 className="w-5 h-5" />
            </span>
            <span className="text-[11px] font-semibold text-[#C6C8D8]">Share</span>
          </button>
        </div>
      </div>

      {/* Inline Slide-Out Comments Panel */}
      {commentsOpen && (
        <aside
          className="hidden md:flex flex-col w-80 h-full max-h-[680px] rounded-2xl overflow-hidden shrink-0"
          style={{
            backgroundColor: '#14151F',
            border: '1px solid rgba(255,255,255,0.08)',
          }}
        >
          <div
            className="h-12 px-4 flex items-center justify-between shrink-0"
            style={{ borderBottom: '1px solid rgba(255,255,255,0.07)' }}
          >
            <span className="text-xs font-bold text-[#F5F6FA]">
              Comments ({comments.length})
            </span>
            <button
              type="button"
              onClick={() => setCommentsOpen(false)}
              className="p-1 rounded hover:bg-[#2A2B3C] text-[#8E91A8] hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto hd-scroll p-3.5 space-y-3.5">
            {comments.length === 0 ? (
              <p className="text-xs text-[#8E91A8] text-center py-8">
                No comments yet. Be the first!
              </p>
            ) : (
              comments.map((c) => (
                <div key={c.id} className="flex items-start gap-2.5">
                  <div
                    className="w-7 h-7 rounded-full text-white text-[10px] font-bold flex items-center justify-center shrink-0"
                    style={{ backgroundColor: c.color }}
                  >
                    {c.initials}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-[11px]">
                      <span className="font-semibold text-[#F5F6FA]">{c.author}</span>
                      <span className="text-[#8E91A8]">{c.time}</span>
                    </div>
                    <p className="text-xs text-[#C6C8D8] mt-0.5 leading-relaxed">
                      {c.text}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>

          <form
            onSubmit={handleCommentSubmit}
            className="p-3 shrink-0 flex items-center gap-2"
            style={{ borderTop: '1px solid rgba(255,255,255,0.07)' }}
          >
            <div className="w-7 h-7 rounded-full bg-[#6366F1] text-white text-[10px] font-bold flex items-center justify-center shrink-0">
              {currentUserInitials}
            </div>
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Add a comment..."
              className="flex-1 h-8 px-2.5 rounded-lg text-xs text-[#F5F6FA] placeholder-[#8E91A8] focus:outline-none focus:ring-1 focus:ring-[#6366F1]"
              style={{ backgroundColor: '#242536' }}
            />
            <button
              type="submit"
              disabled={!draft.trim()}
              className="h-8 px-2.5 rounded-lg bg-[#6366F1] hover:bg-[#4F46E5] text-white disabled:opacity-40 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </aside>
      )}

      {/* Far-Right Up / Down Navigation Arrows */}
      <div className="hidden sm:flex flex-col gap-3 shrink-0">
        <button
          type="button"
          onClick={goPrev}
          aria-label="Previous Short"
          className="w-11 h-11 rounded-full bg-[#20212F] hover:bg-[#2A2B3C] border border-white/10 flex items-center justify-center text-[#F5F6FA] cursor-pointer transition-colors"
        >
          <ArrowUp className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={goNext}
          aria-label="Next Short"
          className="w-11 h-11 rounded-full bg-[#20212F] hover:bg-[#2A2B3C] border border-white/10 flex items-center justify-center text-[#F5F6FA] cursor-pointer transition-colors"
        >
          <ArrowDown className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
};
