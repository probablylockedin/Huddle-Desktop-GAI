import React, { useEffect, useRef, useState } from 'react';
import {
  Flame,
  Maximize2,
  MessageSquare,
  Minimize2,
  PanelRightClose,
  PanelRightOpen,
  Pause,
  Play,
  Radio,
  Scissors,
  Send,
  Share2,
  Square,
  ThumbsUp,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  LiveChatMessage,
  LiveStream,
  formatCount,
  formatTime,
} from '../data/watchData';
import { User } from '../types/huddle';

interface LiveStreamTheaterProps {
  stream: LiveStream;
  currentUser: User;
  isFollowed: boolean;
  isLiked: boolean;
  chatMessages: LiveChatMessage[];
  viewerDelta: number;
  elapsedSec: number;
  onToggleFollow: () => void;
  onToggleLike: () => void;
  onSendChat: (text: string) => void;
  onClip: () => void;
  onShare: () => void;
  onEndStream?: (saveVod: boolean) => void;
  otherStreams: LiveStream[];
  onOpenStream: (stream: LiveStream) => void;
}

const BADGE_STYLE: Record<NonNullable<LiveChatMessage['badge']>, { bg: string; fg: string }> = {
  HOST: { bg: '#F87171', fg: '#0E0F16' },
  MOD: { bg: '#34D399', fg: '#0E0F16' },
  VIP: { bg: '#F5A524', fg: '#0E0F16' },
  SUB: { bg: '#6366F1', fg: '#FFFFFF' },
  YOU: { bg: '#A5A8FF', fg: '#0E0F16' },
};

export const LiveStreamTheater: React.FC<LiveStreamTheaterProps> = ({
  stream,
  currentUser,
  isFollowed,
  isLiked,
  chatMessages,
  viewerDelta,
  elapsedSec,
  onToggleFollow,
  onToggleLike,
  onSendChat,
  onClip,
  onShare,
  onEndStream,
  otherStreams,
  onOpenStream,
}) => {
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [theaterMode, setTheaterMode] = useState(false);
  const [chatOpen, setChatOpen] = useState(true);
  const [chatDraft, setChatDraft] = useState('');
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages.length]);

  const liveViewers = Math.max(1, stream.viewers + viewerDelta);
  const uptime = stream.isUserStream ? elapsedSec : stream.startedSecAgo + elapsedSec;
  const goalPct = Math.min(100, Math.round((stream.goalCurrent / Math.max(1, stream.goalTarget)) * 100));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = chatDraft.trim();
    if (!trimmed) return;
    onSendChat(trimmed);
    setChatDraft('');
  };

  return (
    <div className="flex flex-col lg:flex-row h-full min-h-[calc(100vh-56px)]">
      {/* Left: Live Player + Channel Details + More Live */}
      <div className="flex-1 min-w-0 overflow-y-auto hd-scroll">
        <div
          className={`${
            theaterMode ? 'px-0 pt-0' : 'max-w-[1280px] mx-auto px-4 sm:px-6 pt-4'
          } pb-10 space-y-4`}
        >
          {/* Stream Video Surface */}
          <div
            className={`relative w-full bg-black overflow-hidden group cursor-pointer ${
              theaterMode
                ? 'h-[62vh] min-h-[340px]'
                : 'aspect-video rounded-xl border border-white/[0.08]'
            }`}
            onClick={() => setIsPlaying((p) => !p)}
          >
            <img
              src={stream.thumbnail}
              alt={stream.title}
              className={`w-full h-full object-cover transition-opacity duration-300 ${
                isPlaying ? 'opacity-95' : 'opacity-60'
              }`}
            />

            {/* Top-left LIVE & Viewer badge */}
            <div className="absolute top-3 left-3 flex items-center gap-2 pointer-events-none">
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-[#E11D48] text-white text-[11px] font-bold tracking-wider uppercase">
                <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                Live
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-black/75 text-white text-[11px] font-semibold tabular-nums">
                <Users className="w-3 h-3 text-[#F87171]" />
                {formatCount(liveViewers)}
              </span>
              {stream.isUserStream && (
                <span className="px-2 py-0.5 rounded bg-[#6366F1] text-white text-[11px] font-bold uppercase tracking-wide">
                  Broadcasting
                </span>
              )}
            </div>

            {/* Center play/pause indicator */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <span
                className={`w-16 h-16 rounded-full bg-black/60 text-white flex items-center justify-center transition-opacity ${
                  isPlaying ? 'opacity-0 group-hover:opacity-100' : 'opacity-100'
                }`}
              >
                {isPlaying ? (
                  <Pause className="w-7 h-7 fill-white" />
                ) : (
                  <Play className="w-7 h-7 fill-white ml-1" />
                )}
              </span>
            </div>

            {/* Bottom Controls */}
            <div
              className="absolute bottom-0 left-0 right-0 px-4 pb-3 pt-10 flex items-center justify-between gap-3"
              style={{
                background: 'linear-gradient(to top, rgba(0,0,0,0.88), rgba(0,0,0,0))',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-3 text-white/95">
                <button
                  type="button"
                  onClick={() => setIsPlaying((p) => !p)}
                  aria-label={isPlaying ? 'Pause stream' : 'Play stream'}
                  className="hover:text-white cursor-pointer"
                >
                  {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => setIsMuted((m) => !m)}
                  aria-label={isMuted ? 'Unmute stream' : 'Mute stream'}
                  className="hover:text-white cursor-pointer"
                >
                  {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </button>
                <div className="flex items-center gap-2 text-[11px] font-semibold tabular-nums">
                  <span className="w-2 h-2 rounded-full bg-[#E11D48]" />
                  <span>LIVE</span>
                  <span className="text-white/60">•</span>
                  <span className="text-white/85">{formatTime(uptime)}</span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClip}
                  title="Clip last 30 seconds"
                  className="h-7 px-2.5 rounded-md bg-white/15 hover:bg-white/25 text-white text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Scissors className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Clip</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTheaterMode((t) => !t)}
                  title={theaterMode ? 'Exit theater mode' : 'Theater mode'}
                  className="p-1.5 rounded-md hover:bg-white/15 text-white cursor-pointer"
                >
                  {theaterMode ? (
                    <Minimize2 className="w-4 h-4" />
                  ) : (
                    <Maximize2 className="w-4 h-4" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setChatOpen((c) => !c)}
                  title={chatOpen ? 'Collapse chat' : 'Expand chat'}
                  className="p-1.5 rounded-md hover:bg-white/15 text-white cursor-pointer"
                >
                  {chatOpen ? (
                    <PanelRightClose className="w-4 h-4" />
                  ) : (
                    <PanelRightOpen className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Stream Meta & Action Row */}
          <div className={theaterMode ? 'px-4 sm:px-6 space-y-4' : 'space-y-4'}>
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="flex items-start gap-3.5 min-w-0">
                <div className="relative shrink-0">
                  <div
                    className="w-12 h-12 rounded-full flex items-center justify-center text-sm font-bold text-white ring-2 ring-[#E11D48] ring-offset-2 ring-offset-[#191A26]"
                    style={{ backgroundColor: stream.channelColor }}
                  >
                    {stream.channelInitials}
                  </div>
                  <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 px-1.5 py-0 rounded bg-[#E11D48] text-white text-[9px] font-bold uppercase tracking-wider">
                    Live
                  </span>
                </div>
                <div className="min-w-0">
                  <h1 className="font-display font-bold text-lg sm:text-xl leading-snug text-[#F5F6FA]">
                    {stream.title}
                  </h1>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-1 text-xs text-[#8E91A8]">
                    <span className="font-semibold text-[#F5F6FA]">{stream.channel}</span>
                    <span>•</span>
                    <span className="text-[#A5A8FF] font-medium">{stream.category}</span>
                    <span>•</span>
                    <span className="tabular-nums text-[#F87171] font-medium">
                      {liveViewers.toLocaleString()} watching
                    </span>
                    <span>•</span>
                    <span className="tabular-nums">Started {formatTime(uptime)} ago</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {stream.isUserStream && onEndStream ? (
                  <>
                    <button
                      type="button"
                      onClick={() => onEndStream(true)}
                      className="h-9 px-3.5 rounded-lg text-xs font-bold bg-[#E11D48] hover:bg-[#BE123C] text-white flex items-center gap-1.5 cursor-pointer"
                    >
                      <Square className="w-3 h-3 fill-white" />
                      <span>End & Save VOD</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onEndStream(false)}
                      className="h-9 px-3 rounded-lg text-xs font-semibold bg-[#20212F] hover:bg-[#2A2B3C] text-[#C6C8D8] cursor-pointer"
                    >
                      End Stream
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={onToggleFollow}
                    className={`h-9 px-4 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                      isFollowed
                        ? 'bg-[#2A2B3C] text-[#F5F6FA] hover:bg-[#34364A]'
                        : 'bg-[#6366F1] hover:bg-[#4F46E5] text-white'
                    }`}
                  >
                    {isFollowed ? 'Following' : 'Follow'}
                  </button>
                )}

                <button
                  type="button"
                  onClick={onToggleLike}
                  className={`h-9 px-3 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                    isLiked
                      ? 'bg-[#6366F1]/25 text-[#A5A8FF]'
                      : 'bg-[#20212F] text-[#C6C8D8] hover:bg-[#2A2B3C]'
                  }`}
                >
                  <ThumbsUp className="w-3.5 h-3.5" />
                  <span className="tabular-nums">
                    {(stream.likes + (isLiked ? 1 : 0)).toLocaleString()}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={onClip}
                  className="h-9 px-3 rounded-lg text-xs font-semibold flex items-center gap-1.5 bg-[#20212F] text-[#C6C8D8] hover:bg-[#2A2B3C] cursor-pointer"
                >
                  <Scissors className="w-3.5 h-3.5" />
                  <span>Clip</span>
                </button>

                <button
                  type="button"
                  onClick={onShare}
                  aria-label="Share stream"
                  className="h-9 px-3 rounded-lg text-xs font-semibold flex items-center gap-1.5 bg-[#20212F] text-[#C6C8D8] hover:bg-[#2A2B3C] cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Stream Description & Tags */}
            <div
              className="rounded-xl p-4 space-y-2.5 text-xs text-[#C6C8D8]"
              style={{
                backgroundColor: '#20212F',
                border: '1px solid rgba(255,255,255,0.06)',
              }}
            >
              <p className="leading-relaxed">{stream.description}</p>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="text-[11px] font-semibold text-[#A5A8FF]">
                  {stream.category}
                </span>
                {stream.tags.map((tag) => (
                  <span
                    key={tag}
                    className="px-2 py-0.5 rounded text-[11px] font-medium text-[#C6C8D8]"
                    style={{
                      backgroundColor: '#191A26',
                      border: '1px solid rgba(255,255,255,0.07)',
                    }}
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            </div>

            {/* Other Live Channels */}
            {otherStreams.length > 0 && (
              <div className="pt-3 space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#8E91A8]">
                  <Radio className="w-3.5 h-3.5 text-[#E11D48]" />
                  <span>Also Live on Huddle</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                  {otherStreams.slice(0, 3).map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => onOpenStream(s)}
                      className="group text-left space-y-2 cursor-pointer"
                    >
                      <div className="relative aspect-video rounded-xl overflow-hidden bg-[#14151F]">
                        <img
                          src={s.thumbnail}
                          alt={s.title}
                          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                        />
                        <span className="absolute top-2 left-2 px-1.5 py-0.5 rounded bg-[#E11D48] text-white text-[10px] font-bold uppercase">
                          Live
                        </span>
                        <span className="absolute bottom-2 left-2 px-1.5 py-0.5 rounded bg-black/75 text-white text-[10px] font-semibold tabular-nums">
                          {formatCount(s.viewers)} viewers
                        </span>
                      </div>
                      <div className="flex items-start gap-2.5">
                        <div
                          className="w-8 h-8 rounded-full shrink-0 flex items-center justify-center text-[10px] font-bold text-white"
                          style={{ backgroundColor: s.channelColor }}
                        >
                          {s.channelInitials}
                        </div>
                        <div className="min-w-0">
                          <div className="text-[13px] font-semibold text-[#F5F6FA] line-clamp-1 group-hover:text-[#A5A8FF]">
                            {s.title}
                          </div>
                          <div className="text-[11px] text-[#8E91A8] truncate">
                            {s.channel} • {s.category}
                          </div>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Right: Twitch-style Stream Chat Sidebar */}
      {chatOpen && (
        <aside
          className="w-full lg:w-[340px] shrink-0 h-[420px] lg:h-full flex flex-col border-t lg:border-t-0 lg:border-l border-white/[0.07]"
          style={{ backgroundColor: '#14151F' }}
        >
          {/* Chat Header */}
          <div
            className="h-12 px-4 flex items-center justify-between shrink-0"
            style={{ borderBottom: '1px solid rgba(255,255,255,0.07)' }}
          >
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#F5F6FA]">
              <MessageSquare className="w-3.5 h-3.5 text-[#A5A8FF]" />
              <span>Stream Chat</span>
            </div>
            <button
              type="button"
              onClick={() => setChatOpen(false)}
              aria-label="Hide chat"
              className="p-1 rounded hover:bg-[#2A2B3C] text-[#8E91A8] hover:text-white cursor-pointer"
            >
              <PanelRightClose className="w-4 h-4" />
            </button>
          </div>

          {/* Goal Progress Strip */}
          <div
            className="px-4 py-2.5 shrink-0 space-y-1.5"
            style={{
              backgroundColor: '#191A26',
              borderBottom: '1px solid rgba(255,255,255,0.06)',
            }}
          >
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold text-[#C6C8D8] flex items-center gap-1">
                <Flame className="w-3 h-3 text-[#F5A524]" />
                {stream.goalLabel}
              </span>
              <span className="tabular-nums text-[#8E91A8]">
                <span className="text-[#F5F6FA] font-semibold">{stream.goalCurrent}</span> /{' '}
                {stream.goalTarget}
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-[#242536] overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${goalPct}%`,
                  background: 'linear-gradient(90deg, #6366F1, #7C5CFF)',
                }}
              />
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto hd-scroll px-3.5 py-3 space-y-2.5 text-[13px]">
            {chatMessages.map((msg) => {
              const badge = msg.badge ? BADGE_STYLE[msg.badge] : null;
              return (
                <div key={msg.id} className="leading-snug break-words">
                  {msg.badge && badge && (
                    <span
                      className="inline-block mr-1.5 px-1 py-0 rounded text-[9px] font-bold uppercase tracking-wide align-middle"
                      style={{ backgroundColor: badge.bg, color: badge.fg }}
                    >
                      {msg.badge}
                    </span>
                  )}
                  <span
                    className="font-semibold mr-1.5"
                    style={{ color: msg.color }}
                  >
                    {msg.author}:
                  </span>
                  <span className="text-[#E2E4F0]">{msg.text}</span>
                </div>
              );
            })}
            <div ref={chatEndRef} />
          </div>

          {/* Chat Input */}
          <form
            onSubmit={handleSubmit}
            className="p-3 shrink-0 space-y-2"
            style={{ borderTop: '1px solid rgba(255,255,255,0.07)' }}
          >
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={chatDraft}
                onChange={(e) => setChatDraft(e.target.value)}
                placeholder={`Chat as @${currentUser.username}`}
                className="flex-1 h-9 px-3 rounded-lg text-xs text-[#F5F6FA] placeholder-[#8E91A8] focus:outline-none focus:ring-1 focus:ring-[#6366F1]"
                style={{
                  backgroundColor: '#242536',
                  border: '1px solid rgba(255,255,255,0.07)',
                }}
              />
              <button
                type="submit"
                disabled={!chatDraft.trim()}
                aria-label="Send chat message"
                className="h-9 px-3 rounded-lg bg-[#6366F1] hover:bg-[#4F46E5] text-white disabled:opacity-40 flex items-center justify-center cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="flex items-center justify-between text-[10px] text-[#8E91A8] px-0.5">
              <span>{stream.isUserStream ? 'You are hosting this stream' : 'Be respectful in chat'}</span>
              <span className="tabular-nums">{formatCount(liveViewers)} live</span>
            </div>
          </form>
        </aside>
      )}
    </div>
  );
};
