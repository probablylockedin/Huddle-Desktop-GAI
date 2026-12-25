import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Bookmark,
  Check,
  Clock,
  Film,
  Flame,
  Home,
  Library,
  MessageSquare,
  Pause,
  Play,
  Radio,
  Search,
  Send,
  Share2,
  ThumbsUp,
  Upload,
  User as UserIcon,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { User, WatchTabSnapshot } from '../types/huddle';
import { Avatar } from './Avatar';
import { LiveStreamTheater } from './LiveStreamTheater';
import { LiveBrowseTab } from './LiveBrowseTab';
import { SubscriptionsHub } from './SubscriptionsHub';
import { ShortsPlayer } from './ShortsPlayer';
import {
  INITIAL_COMMENTS,
  INITIAL_LIVE_CHAT,
  LiveChatMessage,
  LiveStream,
  SEEDED_LIVE_STREAMS,
  SEEDED_VIDEOS,
  SIMULATED_CHAT_POOL,
  WATCH_CATEGORIES,
  WATCH_THUMBNAILS,
  WatchCategory,
  WatchComment,
  WatchVideo,
  formatCount,
  formatTime,
} from '../data/watchData';

type WatchTab = 'home' | 'live' | 'shorts' | 'subscriptions' | 'library';
type LibraryFilter = 'all' | 'uploads' | 'liked' | 'saved';

const WATCH_STORAGE_KEY = 'huddle_watch_state_v3';

interface StoredWatchState {
  subscribedChannels: string[];
  likedIds: string[];
  savedIds: string[];
  uploadedVideos: WatchVideo[];
  comments: Record<string, WatchComment[]>;
}

function loadWatchState(): StoredWatchState {
  try {
    const raw = localStorage.getItem(WATCH_STORAGE_KEY) || localStorage.getItem('huddle_watch_state_v2');
    if (!raw) {
      return {
        subscribedChannels: ['Huddle Design', 'Lo-Fi Lounge', 'Pixel Arcade'],
        likedIds: [],
        savedIds: [],
        uploadedVideos: [],
        comments: INITIAL_COMMENTS,
      };
    }
    const parsed = JSON.parse(raw) as Partial<StoredWatchState>;
    return {
      subscribedChannels: Array.isArray(parsed.subscribedChannels)
        ? parsed.subscribedChannels
        : ['Huddle Design', 'Lo-Fi Lounge', 'Pixel Arcade'],
      likedIds: Array.isArray(parsed.likedIds) ? parsed.likedIds : [],
      savedIds: Array.isArray(parsed.savedIds) ? parsed.savedIds : [],
      uploadedVideos: Array.isArray(parsed.uploadedVideos) ? parsed.uploadedVideos : [],
      comments: parsed.comments || INITIAL_COMMENTS,
    };
  } catch {
    return {
      subscribedChannels: ['Huddle Design', 'Lo-Fi Lounge', 'Pixel Arcade'],
      likedIds: [],
      savedIds: [],
      uploadedVideos: [],
      comments: INITIAL_COMMENTS,
    };
  }
}

const CATEGORY_THUMBS: Record<Exclude<WatchCategory, 'All'>, string> = {
  Gaming: WATCH_THUMBNAILS.arcade,
  Design: WATCH_THUMBNAILS.design,
  Music: WATCH_THUMBNAILS.lofi,
  Coding: WATCH_THUMBNAILS.code,
  Art: WATCH_THUMBNAILS.art,
};

interface WatchViewProps {
  currentUser: User;
  onClose: () => void;
  initialVideoId?: string | null;
  initialLiveId?: string | null;
  initialState?: WatchTabSnapshot;
  onStateChange?: (state: WatchTabSnapshot) => void;
  suspendEscape?: boolean;
}

export const WatchView: React.FC<WatchViewProps> = ({
  currentUser,
  onClose,
  initialVideoId,
  initialLiveId,
  initialState,
  onStateChange,
  suspendEscape = false,
}) => {
  const currentUserName = currentUser.displayName;
  const currentUserInitials = currentUser.initials;

  const [activeTab, setActiveTab] = useState<WatchTab>(() =>
    initialLiveId ? 'live' : initialState?.activeTab || 'home'
  );
  const [activeCategory, setActiveCategory] = useState<WatchCategory>(
    initialState?.activeCategory || 'All'
  );
  const [libraryFilter, setLibraryFilter] = useState<LibraryFilter>('all');
  const [selectedChannel, setSelectedChannel] = useState<string | null>(
    initialState?.selectedChannel ?? null
  );
  const [searchQuery, setSearchQuery] = useState(initialState?.searchQuery || '');
  const [watchState, setWatchState] = useState<StoredWatchState>(loadWatchState);

  // Video player state
  const [playingVideo, setPlayingVideo] = useState<WatchVideo | null>(() => {
    const vidId = initialVideoId || (!initialLiveId ? initialState?.playingVideoId : null);
    if (!vidId) return null;
    const all = [...loadWatchState().uploadedVideos, ...SEEDED_VIDEOS];
    return all.find((v) => v.id === vidId) || null;
  });
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [progressSec, setProgressSec] = useState(initialState?.progressSec || 0);
  const [commentDraft, setCommentDraft] = useState('');
  const [shortIndex, setShortIndex] = useState(initialState?.shortIndex || 0);

  // Live streaming state
  const [userLiveStream, setUserLiveStream] = useState<LiveStream | null>(null);
  const [activeStreamId, setActiveStreamId] = useState<string | null>(() => {
    const streamId = initialLiveId || (!initialVideoId ? initialState?.activeStreamId : null);
    if (!streamId) return null;
    return SEEDED_LIVE_STREAMS.some((s) => s.id === streamId) ? streamId : null;
  });
  const [liveChats, setLiveChats] = useState<Record<string, LiveChatMessage[]>>(INITIAL_LIVE_CHAT);
  const [streamElapsedSec, setStreamElapsedSec] = useState(0);
  const [viewerDelta, setViewerDelta] = useState(0);

  // Modals & profile menu
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadDesc, setUploadDesc] = useState('');
  const [uploadCategory, setUploadCategory] = useState<Exclude<WatchCategory, 'All'>>('Gaming');
  const [uploadIsShort, setUploadIsShort] = useState(false);

  const [goLiveOpen, setGoLiveOpen] = useState(false);
  const [goLiveTitle, setGoLiveTitle] = useState('');
  const [goLiveCategory, setGoLiveCategory] = useState<Exclude<WatchCategory, 'All'>>('Gaming');
  const [goLiveTags, setGoLiveTags] = useState('Chill, Community, Live');

  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);

  const [toast, setToast] = useState<string | null>(null);
  const mainScrollRef = useRef<HTMLDivElement>(null);
  const scrollTopRef = useRef<number>(initialState?.scrollTop || 0);

  useEffect(() => {
    if (initialState?.scrollTop) {
      const raf = window.requestAnimationFrame(() => {
        if (mainScrollRef.current) {
          mainScrollRef.current.scrollTop = initialState.scrollTop;
        }
      });
      return () => window.cancelAnimationFrame(raf);
    }
  }, []);

  useEffect(() => {
    onStateChange?.({
      activeTab,
      activeCategory,
      selectedChannel,
      playingVideoId: playingVideo?.id || null,
      activeStreamId,
      searchQuery,
      shortIndex,
      progressSec,
      scrollTop: scrollTopRef.current,
    });
  }, [
    activeTab,
    activeCategory,
    selectedChannel,
    playingVideo?.id,
    activeStreamId,
    searchQuery,
    shortIndex,
    progressSec,
  ]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target as Node)) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(WATCH_STORAGE_KEY, JSON.stringify(watchState));
    } catch {
      // ignore storage errors
    }
  }, [watchState]);

  const allLiveStreams = useMemo(
    () => (userLiveStream ? [userLiveStream, ...SEEDED_LIVE_STREAMS] : SEEDED_LIVE_STREAMS),
    [userLiveStream]
  );

  const activeStream = useMemo(
    () => (activeStreamId ? allLiveStreams.find((s) => s.id === activeStreamId) || null : null),
    [activeStreamId, allLiveStreams]
  );

  useEffect(() => {
    if (suspendEscape) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (goLiveOpen) setGoLiveOpen(false);
        else if (uploadOpen) setUploadOpen(false);
        else if (activeStreamId) setActiveStreamId(null);
        else if (playingVideo) setPlayingVideo(null);
        else onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [suspendEscape, goLiveOpen, uploadOpen, activeStreamId, playingVideo, onClose]);

  // Simulated video playback ticker
  useEffect(() => {
    if (!playingVideo || !isPlaying) return;
    const t = window.setInterval(() => {
      setProgressSec((p) => (p + 1 >= playingVideo.durationSec ? 0 : p + 1));
    }, 1000);
    return () => window.clearInterval(t);
  }, [playingVideo, isPlaying]);

  // Live stream uptime + viewer drift ticker
  useEffect(() => {
    if (!activeStreamId) return;
    const t = window.setInterval(() => {
      setStreamElapsedSec((s) => s + 1);
      if (Math.random() > 0.55) {
        setViewerDelta((d) => {
          const step = Math.floor(Math.random() * 11) - 4;
          return Math.max(-20, d + step);
        });
      }
    }, 1000);
    return () => window.clearInterval(t);
  }, [activeStreamId]);

  // Live chat simulated incoming messages
  useEffect(() => {
    if (!activeStreamId) return;
    const t = window.setInterval(() => {
      const sample = SIMULATED_CHAT_POOL[Math.floor(Math.random() * SIMULATED_CHAT_POOL.length)];
      const msg: LiveChatMessage = {
        id: `lc-sim-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        author: sample.author,
        color: sample.color,
        text: sample.text,
        badge: sample.badge,
        time: 'now',
      };
      setLiveChats((prev) => {
        const list = prev[activeStreamId] || [];
        return {
          ...prev,
          [activeStreamId]: [...list.slice(-79), msg],
        };
      });
    }, 4200);
    return () => window.clearInterval(t);
  }, [activeStreamId]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2400);
  };

  const allVideos = useMemo(
    () => [...watchState.uploadedVideos, ...SEEDED_VIDEOS],
    [watchState.uploadedVideos]
  );

  const liveChannelSet = useMemo(
    () => new Set(allLiveStreams.map((s) => s.channel)),
    [allLiveStreams]
  );

  const allCreators = useMemo(() => {
    const map = new Map<string, { name: string; initials: string; color: string }>();
    for (const s of allLiveStreams) {
      if (!map.has(s.channel)) {
        map.set(s.channel, {
          name: s.channel,
          initials: s.channelInitials,
          color: s.channelColor,
        });
      }
    }
    for (const v of allVideos) {
      if (!map.has(v.channel)) {
        map.set(v.channel, {
          name: v.channel,
          initials: v.channelInitials,
          color: v.channelColor,
        });
      }
    }
    return Array.from(map.values());
  }, [allVideos, allLiveStreams]);

  const query = searchQuery.trim().toLowerCase();
  const matchesSearch = (item: { title: string; channel: string; description: string; category?: string }) => {
    if (!query) return true;
    return (
      item.title.toLowerCase().includes(query) ||
      item.channel.toLowerCase().includes(query) ||
      item.description.toLowerCase().includes(query) ||
      (item.category ? item.category.toLowerCase().includes(query) : false)
    );
  };
  const matchesCategory = (cat: string) => activeCategory === 'All' || cat === activeCategory;

  const filteredLive = allLiveStreams.filter((s) => matchesCategory(s.category) && matchesSearch(s));
  const longVideos = allVideos.filter((v) => !v.isShort && matchesSearch(v));
  const shortVideos = allVideos.filter((v) => v.isShort && matchesSearch(v));
  const subVideos = allVideos.filter((v) => {
    if (selectedChannel && v.channel !== selectedChannel) return false;
    if (!selectedChannel && !watchState.subscribedChannels.includes(v.channel)) return false;
    return matchesSearch(v);
  });
  const subLive = allLiveStreams.filter((s) => {
    if (selectedChannel && s.channel !== selectedChannel) return false;
    if (!selectedChannel && !watchState.subscribedChannels.includes(s.channel)) return false;
    return matchesSearch(s);
  });
  const likedVideos = allVideos.filter((v) => watchState.likedIds.includes(v.id));
  const savedVideos = allVideos.filter((v) => watchState.savedIds.includes(v.id));

  const openVideo = (video: WatchVideo) => {
    setActiveStreamId(null);
    setPlayingVideo(video);
    setIsPlaying(true);
    setProgressSec(0);
    mainScrollRef.current?.scrollTo({ top: 0 });
  };

  const openStream = (stream: LiveStream) => {
    setPlayingVideo(null);
    setActiveStreamId(stream.id);
    setStreamElapsedSec(0);
    setViewerDelta(0);
    mainScrollRef.current?.scrollTo({ top: 0 });
  };

  const toggleSubscribe = (channel: string) => {
    setWatchState((prev) => {
      const exists = prev.subscribedChannels.includes(channel);
      return {
        ...prev,
        subscribedChannels: exists
          ? prev.subscribedChannels.filter((c) => c !== channel)
          : [...prev.subscribedChannels, channel],
      };
    });
  };

  const toggleLike = (id: string) => {
    setWatchState((prev) => {
      const exists = prev.likedIds.includes(id);
      return {
        ...prev,
        likedIds: exists ? prev.likedIds.filter((i) => i !== id) : [...prev.likedIds, id],
      };
    });
  };

  const toggleSave = (id: string) => {
    setWatchState((prev) => {
      const exists = prev.savedIds.includes(id);
      return {
        ...prev,
        savedIds: exists ? prev.savedIds.filter((i) => i !== id) : [...prev.savedIds, id],
      };
    });
  };

  const handleAddComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!playingVideo || !commentDraft.trim()) return;
    const newComment: WatchComment = {
      id: `c-${Date.now()}`,
      author: currentUserName,
      initials: currentUserInitials,
      color: '#6366F1',
      text: commentDraft.trim(),
      time: 'Just now',
    };
    setWatchState((prev) => ({
      ...prev,
      comments: {
        ...prev.comments,
        [playingVideo.id]: [newComment, ...(prev.comments[playingVideo.id] || [])],
      },
    }));
    setCommentDraft('');
  };

  const handleSendLiveChat = (text: string) => {
    if (!activeStream) return;
    const msg: LiveChatMessage = {
      id: `lc-u-${Date.now()}`,
      author: currentUser.username,
      color: '#A5A8FF',
      text,
      badge: activeStream.isUserStream ? 'HOST' : 'YOU',
      time: 'now',
    };
    setLiveChats((prev) => ({
      ...prev,
      [activeStream.id]: [...(prev[activeStream.id] || []), msg],
    }));
  };

  const handleClipStream = (stream: LiveStream) => {
    const clip: WatchVideo = {
      id: `clip-${Date.now()}`,
      title: `Clip: ${stream.title.slice(0, 48)}`,
      channel: stream.channel,
      channelInitials: stream.channelInitials,
      channelColor: stream.channelColor,
      subscribers: 'Live Clip',
      views: '1 view',
      uploadedAt: 'Just now',
      duration: '0:30',
      durationSec: 30,
      thumbnail: stream.thumbnail,
      category: stream.category,
      isClip: true,
      description: `Clipped live from ${stream.channel}'s stream on Huddle Watch.`,
      likes: 1,
    };
    setWatchState((prev) => ({
      ...prev,
      uploadedVideos: [clip, ...prev.uploadedVideos],
    }));
    showToast('30s clip saved to Your Uploads');
  };

  const handleStartLive = (e: React.FormEvent) => {
    e.preventDefault();
    const title = goLiveTitle.trim() || `${currentUserName}'s Live Stream`;
    const tags = goLiveTags
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 4);
    const stream: LiveStream = {
      id: `live-user-${Date.now()}`,
      title,
      channel: currentUserName,
      channelInitials: currentUserInitials,
      channelColor: '#6366F1',
      category: goLiveCategory,
      viewers: 18,
      startedSecAgo: 0,
      thumbnail: CATEGORY_THUMBS[goLiveCategory],
      description: `Live broadcast from @${currentUser.username} on Huddle Watch.`,
      tags: tags.length > 0 ? tags : ['Live', 'Huddle'],
      goalLabel: 'Viewers Goal',
      goalCurrent: 18,
      goalTarget: 50,
      likes: 1,
      isUserStream: true,
    };
    setUserLiveStream(stream);
    setLiveChats((prev) => ({
      ...prev,
      [stream.id]: [
        {
          id: `lc-init-${Date.now()}`,
          author: 'Huddle',
          color: '#34D399',
          text: `You are now live in ${goLiveCategory}! Share your link so friends can jump in.`,
          badge: 'MOD',
          time: 'now',
        },
      ],
    }));
    setGoLiveTitle('');
    setGoLiveOpen(false);
    openStream(stream);
    showToast('You are live on Huddle Watch');
  };

  const handleEndUserStream = (saveVod: boolean) => {
    if (!userLiveStream) return;
    if (saveVod) {
      const vod: WatchVideo = {
        id: `vod-${Date.now()}`,
        title: `${userLiveStream.title} (VOD)`,
        channel: currentUserName,
        channelInitials: currentUserInitials,
        channelColor: '#6366F1',
        subscribers: 'Your Channel',
        views: `${Math.max(1, userLiveStream.viewers + viewerDelta)} views`,
        uploadedAt: 'Just now',
        duration: formatTime(Math.max(60, streamElapsedSec)),
        durationSec: Math.max(60, streamElapsedSec),
        thumbnail: userLiveStream.thumbnail,
        category: userLiveStream.category,
        description: `Archived live stream VOD from @${currentUser.username}.`,
        likes: userLiveStream.likes,
      };
      setWatchState((prev) => ({
        ...prev,
        uploadedVideos: [vod, ...prev.uploadedVideos],
      }));
      showToast('Stream ended — VOD saved to Your Uploads');
    } else {
      showToast('Stream ended');
    }
    setUserLiveStream(null);
    setActiveStreamId(null);
    setActiveTab(saveVod ? 'library' : 'live');
    if (saveVod) setLibraryFilter('uploads');
  };

  const handleUploadSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadTitle.trim()) return;
    const newVid: WatchVideo = {
      id: `vid-upload-${Date.now()}`,
      title: uploadTitle.trim(),
      channel: currentUserName,
      channelInitials: currentUserInitials,
      channelColor: '#6366F1',
      subscribers: 'Your Channel',
      views: '1 view',
      uploadedAt: 'Just now',
      duration: uploadIsShort ? '0:24' : '4:12',
      durationSec: uploadIsShort ? 24 : 252,
      thumbnail: CATEGORY_THUMBS[uploadCategory],
      category: uploadCategory,
      description: uploadDesc.trim() || 'Uploaded from Huddle Watch.',
      isShort: uploadIsShort,
      likes: 0,
    };
    setWatchState((prev) => ({
      ...prev,
      uploadedVideos: [newVid, ...prev.uploadedVideos],
    }));
    setUploadTitle('');
    setUploadDesc('');
    setUploadIsShort(false);
    setUploadOpen(false);
    setPlayingVideo(null);
    setActiveStreamId(null);
    setActiveTab(uploadIsShort ? 'shorts' : 'home');
    showToast('Published to Huddle Watch');
  };

  // Live stream card (Twitch-style)
  const renderLiveCard = (stream: LiveStream) => (
    <div
      key={stream.id}
      role="button"
      tabIndex={0}
      onClick={() => openStream(stream)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openStream(stream);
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
        <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1.5 px-1.5 py-0.5 rounded bg-[#E11D48] text-white text-[10px] font-bold uppercase tracking-wider">
          <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
          Live
        </span>
        <span className="absolute bottom-2.5 left-2.5 px-1.5 py-0.5 rounded bg-black/80 text-white text-[11px] font-semibold tabular-nums">
          {formatCount(stream.viewers)} viewers
        </span>
      </div>

      <div className="flex items-start gap-3 px-0.5">
        <div
          className="w-9 h-9 rounded-full shrink-0 flex items-center justify-center text-xs font-bold text-white mt-0.5 ring-2 ring-[#E11D48]/80"
          style={{ backgroundColor: stream.channelColor }}
        >
          {stream.channelInitials}
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="text-[14px] font-semibold text-[#F5F6FA] leading-snug line-clamp-1 group-hover:text-[#A5A8FF] transition-colors">
            {stream.title}
          </h3>
          <div className="text-xs text-[#8E91A8] mt-0.5 truncate">{stream.channel}</div>
          <div className="flex items-center gap-2 mt-1 text-[11px] text-[#A5A8FF]">
            <span>{stream.category}</span>
            {stream.tags.slice(0, 2).map((tag) => (
              <span key={tag} className="text-[#8E91A8]">
                #{tag}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );

  // Borderless YouTube-style video item
  const renderVideoTile = (video: WatchVideo) => (
    <div
      key={video.id}
      role="button"
      tabIndex={0}
      onClick={() => openVideo(video)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openVideo(video);
        }
      }}
      className="group flex flex-col gap-2.5 text-left cursor-pointer focus-visible:outline-none"
    >
      <div className="relative aspect-video w-full rounded-xl overflow-hidden bg-[#14151F]">
        <img
          src={video.thumbnail}
          alt={video.title}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        {video.isClip && (
          <span className="absolute top-2 left-2 px-1.5 py-0.5 rounded bg-[#6366F1] text-white text-[10px] font-bold uppercase tracking-wide">
            Clip
          </span>
        )}
        <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded bg-black/80 text-white text-[11px] font-semibold tabular-nums">
          {video.duration}
        </span>
        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center">
          <span className="w-11 h-11 rounded-full bg-black/65 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
            <Play className="w-5 h-5 fill-white ml-0.5" />
          </span>
        </div>
      </div>

      <div className="flex items-start gap-3 px-0.5">
        <div
          className="w-9 h-9 rounded-full shrink-0 flex items-center justify-center text-xs font-bold text-white mt-0.5"
          style={{ backgroundColor: video.channelColor }}
        >
          {video.channelInitials}
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="text-[14px] font-semibold text-[#F5F6FA] leading-snug line-clamp-2 group-hover:text-[#A5A8FF] transition-colors">
            {video.title}
          </h3>
          <div className="text-xs text-[#8E91A8] mt-1 truncate">{video.channel}</div>
          <div className="text-xs text-[#8E91A8] tabular-nums">
            {video.views} • {video.uploadedAt}
          </div>
        </div>
      </div>
    </div>
  );

  // Horizontal "Up Next" tile
  const renderUpNextTile = (video: WatchVideo) => (
    <div
      key={video.id}
      role="button"
      tabIndex={0}
      onClick={() => openVideo(video)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openVideo(video);
        }
      }}
      className="group flex gap-2.5 text-left cursor-pointer"
    >
      <div className="relative w-40 aspect-video rounded-lg overflow-hidden shrink-0 bg-[#14151F]">
        <img
          src={video.thumbnail}
          alt={video.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
        />
        <span className="absolute bottom-1 right-1 px-1 py-0.5 rounded bg-black/80 text-white text-[10px] font-semibold tabular-nums">
          {video.duration}
        </span>
      </div>
      <div className="min-w-0 flex-1 py-0.5">
        <div className="text-[13px] font-semibold text-[#F5F6FA] leading-snug line-clamp-2 group-hover:text-[#A5A8FF]">
          {video.title}
        </div>
        <div className="text-[11px] text-[#8E91A8] mt-1 truncate">{video.channel}</div>
        <div className="text-[11px] text-[#8E91A8] tabular-nums">
          {video.views} • {video.uploadedAt}
        </div>
      </div>
    </div>
  );

  const activeShort = shortVideos[shortIndex % Math.max(1, shortVideos.length)];
  const isTheaterOpen = Boolean(playingVideo || activeStream);

  return (
    <div
      className="absolute inset-0 z-30 flex flex-col overflow-hidden"
      style={{
        backgroundColor: '#191A26',
        color: '#F5F6FA',
      }}
    >
      {/* Top Header Bar */}
      <header
        className="h-14 px-4 flex items-center justify-between gap-4 shrink-0"
        style={{
          backgroundColor: '#14151F',
          borderBottom: '1px solid rgba(255,255,255,0.07)',
        }}
      >
        {/* Left: Back + Brand */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => {
              if (activeStreamId) setActiveStreamId(null);
              else if (playingVideo) setPlayingVideo(null);
              else onClose();
            }}
            aria-label={isTheaterOpen ? 'Back to Watch' : 'Back to Huddle'}
            className="w-9 h-9 rounded-lg flex items-center justify-center hover:bg-[#2A2B3C] text-[#C6C8D8] hover:text-white cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveStreamId(null);
              setPlayingVideo(null);
              setActiveTab('home');
              setSelectedChannel(null);
            }}
            className="flex items-center gap-2 cursor-pointer"
          >
            <span
              className="w-7 h-5 rounded-md flex items-center justify-center text-white"
              style={{ background: 'linear-gradient(135deg, #6366F1, #7C5CFF)' }}
            >
              <Play className="w-3 h-3 fill-white ml-0.5" />
            </span>
            <span className="font-display font-bold text-[15px] tracking-tight text-[#F5F6FA]">
              Watch
            </span>
          </button>
        </div>

        {/* Center: Search bar */}
        <div className="flex-1 max-w-xl hidden sm:flex items-center">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              if (playingVideo) setPlayingVideo(null);
              if (activeStreamId) setActiveStreamId(null);
            }}
            placeholder="Search live streams, clips, and videos"
            className="flex-1 h-9 px-4 rounded-l-full text-sm text-[#F5F6FA] placeholder-[#8E91A8] focus:outline-none focus:ring-1 focus:ring-[#6366F1]"
            style={{
              backgroundColor: '#0E0F16',
              border: '1px solid rgba(255,255,255,0.1)',
              borderRight: 'none',
            }}
          />
          <button
            type="button"
            aria-label="Search"
            className="h-9 px-4 rounded-r-full flex items-center justify-center text-[#C6C8D8] hover:text-white hover:bg-[#2A2B3C] cursor-pointer"
            style={{
              backgroundColor: '#20212F',
              border: '1px solid rgba(255,255,255,0.1)',
            }}
          >
            <Search className="w-4 h-4" />
          </button>
        </div>

        {/* Right: Go Live + Upload + ESC Close */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              if (userLiveStream) openStream(userLiveStream);
              else setGoLiveOpen(true);
            }}
            className="h-9 px-3 rounded-lg flex items-center gap-1.5 text-xs font-semibold cursor-pointer text-white"
            style={{
              backgroundColor: userLiveStream ? '#E11D48' : '#20212F',
              border: userLiveStream ? 'none' : '1px solid rgba(255,255,255,0.1)',
            }}
          >
            <Radio className={`w-3.5 h-3.5 ${userLiveStream ? 'text-white animate-pulse' : 'text-[#F87171]'}`} />
            <span className="hidden sm:inline">{userLiveStream ? 'Live Now' : 'Go Live'}</span>
          </button>
          <button
            type="button"
            onClick={() => setUploadOpen(true)}
            className="h-9 px-3.5 rounded-lg flex items-center gap-1.5 text-xs font-semibold bg-[#6366F1] hover:bg-[#4F46E5] text-white cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Upload</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Watch"
            className="hidden sm:flex items-center gap-1.5 px-2.5 h-9 rounded-lg hover:bg-[#2A2B3C] text-[#8E91A8] hover:text-white cursor-pointer"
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

      {/* Main Body */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* Left Navigation Sidebar */}
        <aside
          className={`${
            isTheaterOpen ? 'hidden xl:flex' : 'hidden md:flex'
          } w-56 shrink-0 h-full flex-col overflow-y-auto hd-scroll py-3 px-2.5 gap-4`}
          style={{
            backgroundColor: '#14151F',
            borderRight: '1px solid rgba(255,255,255,0.07)',
          }}
        >
          {/* Primary Nav */}
          <div className="space-y-0.5">
            {(
              [
                { id: 'home', label: 'Home', icon: Home },
                { id: 'live', label: 'Live', icon: Radio, badge: allLiveStreams.length },
                { id: 'shorts', label: 'Shorts', icon: Flame },
                { id: 'subscriptions', label: 'Subscriptions', icon: Users },
                { id: 'library', label: 'Library', icon: Library },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const active = !isTheaterOpen && activeTab === item.id && !selectedChannel;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveStreamId(null);
                    setPlayingVideo(null);
                    setSelectedChannel(null);
                    setLibraryFilter('all');
                    setActiveTab(item.id);
                  }}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-[13px] font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#2A2B3C] text-[#F5F6FA] font-semibold'
                      : 'text-[#C6C8D8] hover:bg-[#20212F] hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-3.5 min-w-0">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        item.id === 'live'
                          ? 'text-[#F87171]'
                          : active
                          ? 'text-[#A5A8FF]'
                          : ''
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {'badge' in item && item.badge > 0 && (
                    <span className="text-[10px] font-bold text-[#F87171] tabular-nums">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="h-[1px] mx-2" style={{ backgroundColor: 'rgba(255,255,255,0.07)' }} />

          {/* Twitch-style Live Channels in Sidebar */}
          <div className="space-y-1">
            <div className="px-3 pb-1 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#8E91A8]">
              <span>Live Now</span>
              <span className="w-1.5 h-1.5 rounded-full bg-[#E11D48] animate-pulse" />
            </div>
            {allLiveStreams.slice(0, 5).map((stream) => {
              const active = activeStreamId === stream.id;
              return (
                <button
                  key={stream.id}
                  type="button"
                  onClick={() => openStream(stream)}
                  className={`w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#2A2B3C] text-white'
                      : 'text-[#C6C8D8] hover:bg-[#20212F]'
                  }`}
                >
                  <span
                    className="w-7 h-7 rounded-full shrink-0 flex items-center justify-center text-[10px] font-bold text-white ring-1 ring-[#E11D48]"
                    style={{ backgroundColor: stream.channelColor }}
                  >
                    {stream.channelInitials}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-[12px] font-semibold truncate leading-tight">
                      {stream.channel}
                    </div>
                    <div className="text-[10px] text-[#8E91A8] truncate">
                      {stream.category}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0 text-[10px] font-semibold tabular-nums text-[#F5F6FA]">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#E11D48]" />
                    <span>{formatCount(stream.viewers)}</span>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="h-[1px] mx-2" style={{ backgroundColor: 'rgba(255,255,255,0.07)' }} />

          {/* Subscriptions List */}
          <div className="space-y-1">
            <div className="px-3 pb-1 text-[11px] font-bold uppercase tracking-wider text-[#8E91A8]">
              Subscriptions
            </div>
            {allCreators
              .filter((c) => watchState.subscribedChannels.includes(c.name))
              .map((creator) => {
                const isLive = liveChannelSet.has(creator.name);
                const active =
                  !isTheaterOpen && activeTab === 'subscriptions' && selectedChannel === creator.name;
                return (
                  <button
                    key={creator.name}
                    type="button"
                    onClick={() => {
                      setActiveStreamId(null);
                      setPlayingVideo(null);
                      setActiveTab('subscriptions');
                      setSelectedChannel(creator.name);
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-1.5 rounded-lg text-[13px] transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#2A2B3C] text-white font-semibold'
                        : 'text-[#C6C8D8] hover:bg-[#20212F]'
                    }`}
                  >
                    <span
                      className="w-6 h-6 rounded-full shrink-0 flex items-center justify-center text-[10px] font-bold text-white"
                      style={{ backgroundColor: creator.color }}
                    >
                      {creator.initials}
                    </span>
                    <span className="truncate flex-1 text-left">{creator.name}</span>
                    {isLive ? (
                      <span className="w-1.5 h-1.5 rounded-full bg-[#E11D48] shrink-0" title="Live now" />
                    ) : (
                      <span className="w-1.5 h-1.5 rounded-full bg-[#6366F1] shrink-0" />
                    )}
                  </button>
                );
              })}
          </div>

          <div className="h-[1px] mx-2" style={{ backgroundColor: 'rgba(255,255,255,0.07)' }} />

          {/* You Shortcuts */}
          <div className="space-y-0.5">
            <div className="px-3 pb-1 text-[11px] font-bold uppercase tracking-wider text-[#8E91A8]">
              You
            </div>
            {(
              [
                { id: 'uploads', label: 'Your Uploads', icon: Film, count: watchState.uploadedVideos.length },
                { id: 'liked', label: 'Liked Videos', icon: ThumbsUp, count: likedVideos.length },
                { id: 'saved', label: 'Watch Later', icon: Clock, count: savedVideos.length },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveStreamId(null);
                    setPlayingVideo(null);
                    setActiveTab('library');
                    setLibraryFilter(item.id);
                  }}
                  className="w-full flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg text-[13px] text-[#C6C8D8] hover:bg-[#20212F] hover:text-white cursor-pointer"
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.count > 0 && (
                    <span className="text-[11px] text-[#8E91A8] tabular-nums">{item.count}</span>
                  )}
                </button>
              );
            })}
          </div>
        </aside>

        {/* Right Scrollable Main Area */}
        <div
          ref={mainScrollRef}
          onScroll={(e) => {
            const top = e.currentTarget.scrollTop;
            scrollTopRef.current = top;
            onStateChange?.({
              activeTab,
              activeCategory,
              selectedChannel,
              playingVideoId: playingVideo?.id || null,
              activeStreamId,
              searchQuery,
              shortIndex,
              progressSec,
              scrollTop: top,
            });
          }}
          className={`flex-1 min-w-0 ${
            activeStream || (activeTab === 'shorts' && !playingVideo)
              ? 'overflow-hidden'
              : 'overflow-y-auto hd-scroll'
          }`}
        >
          {/* Mobile Tab Bar */}
          {!isTheaterOpen && (
            <div
              className="flex md:hidden items-center gap-5 px-4 overflow-x-auto hd-scroll-hidden"
              style={{ borderBottom: '1px solid rgba(255,255,255,0.07)' }}
            >
              {(['home', 'live', 'shorts', 'subscriptions', 'library'] as WatchTab[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => {
                    setSelectedChannel(null);
                    setActiveTab(t);
                  }}
                  className={`py-3 text-xs font-semibold capitalize border-b-2 whitespace-nowrap cursor-pointer ${
                    activeTab === t
                      ? 'text-white border-[#6366F1]'
                      : 'text-[#8E91A8] border-transparent'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          )}

          {/* Full-page Twitch Live Stream Theater */}
          {activeStream ? (
            <LiveStreamTheater
              stream={activeStream}
              currentUser={currentUser}
              isFollowed={watchState.subscribedChannels.includes(activeStream.channel)}
              isLiked={watchState.likedIds.includes(activeStream.id)}
              chatMessages={liveChats[activeStream.id] || []}
              viewerDelta={viewerDelta}
              elapsedSec={streamElapsedSec}
              onToggleFollow={() => toggleSubscribe(activeStream.channel)}
              onToggleLike={() => toggleLike(activeStream.id)}
              onSendChat={handleSendLiveChat}
              onClip={() => handleClipStream(activeStream)}
              onShare={() => {
                navigator.clipboard?.writeText(`https://huddleapp.com/watch/live/${activeStream.id}`).catch(() => {});
                showToast('Live stream link copied!');
              }}
              onEndStream={activeStream.isUserStream ? handleEndUserStream : undefined}
              otherStreams={allLiveStreams.filter((s) => s.id !== activeStream.id)}
              onOpenStream={openStream}
            />
          ) : playingVideo ? (
            /* Full-page YouTube Watch Player View */
            (() => {
              const isLiked = watchState.likedIds.includes(playingVideo.id);
              const isSaved = watchState.savedIds.includes(playingVideo.id);
              const isSubbed = watchState.subscribedChannels.includes(playingVideo.channel);
              const comments = watchState.comments[playingVideo.id] || [];
              const pct = playingVideo.durationSec
                ? Math.min(100, (progressSec / playingVideo.durationSec) * 100)
                : 0;
              const upNext = allVideos.filter((v) => !v.isShort && v.id !== playingVideo.id);

              return (
                <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-5 grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-6">
                  <div className="min-w-0 space-y-4">
                    <div
                      className="relative aspect-video w-full rounded-xl overflow-hidden bg-black cursor-pointer group"
                      onClick={() => setIsPlaying((p) => !p)}
                    >
                      <img
                        src={playingVideo.thumbnail}
                        alt={playingVideo.title}
                        className={`w-full h-full object-cover transition-opacity duration-200 ${
                          isPlaying ? 'opacity-90' : 'opacity-70'
                        }`}
                      />
                      <div className="absolute inset-0 flex items-center justify-center">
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
                      <div
                        className="absolute bottom-0 left-0 right-0 px-4 pb-3 pt-10"
                        style={{
                          background: 'linear-gradient(to top, rgba(0,0,0,0.85), rgba(0,0,0,0))',
                        }}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <input
                          type="range"
                          min={0}
                          max={playingVideo.durationSec}
                          value={progressSec}
                          onChange={(e) => setProgressSec(Number(e.target.value))}
                          className="w-full h-1 accent-[#6366F1] cursor-pointer mb-2"
                        />
                        <div className="flex items-center justify-between text-xs text-white/90">
                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() => setIsPlaying((p) => !p)}
                              className="cursor-pointer hover:text-white"
                            >
                              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                            </button>
                            <button
                              type="button"
                              onClick={() => setIsMuted((m) => !m)}
                              className="cursor-pointer hover:text-white"
                            >
                              {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                            </button>
                            <span className="tabular-nums text-[11px]">
                              {formatTime(progressSec)} / {playingVideo.duration}
                            </span>
                          </div>
                          <span className="text-[11px] font-mono opacity-75">
                            {pct.toFixed(0)}%
                          </span>
                        </div>
                      </div>
                    </div>

                    <h1 className="font-display font-bold text-xl leading-snug text-[#F5F6FA]">
                      {playingVideo.title}
                    </h1>

                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <div
                          className="w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold text-white"
                          style={{ backgroundColor: playingVideo.channelColor }}
                        >
                          {playingVideo.channelInitials}
                        </div>
                        <div>
                          <div className="text-sm font-semibold text-[#F5F6FA]">
                            {playingVideo.channel}
                          </div>
                          <div className="text-xs text-[#8E91A8]">{playingVideo.subscribers}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleSubscribe(playingVideo.channel)}
                          className={`ml-2 h-9 px-4 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                            isSubbed
                              ? 'bg-[#2A2B3C] text-[#F5F6FA]'
                              : 'bg-[#6366F1] hover:bg-[#4F46E5] text-white'
                          }`}
                        >
                          {isSubbed ? 'Subscribed' : 'Subscribe'}
                        </button>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => toggleLike(playingVideo.id)}
                          className={`h-9 px-3.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                            isLiked
                              ? 'bg-[#6366F1]/25 text-[#A5A8FF]'
                              : 'bg-[#20212F] text-[#C6C8D8] hover:bg-[#2A2B3C]'
                          }`}
                        >
                          <ThumbsUp className="w-3.5 h-3.5" />
                          <span className="tabular-nums">
                            {(playingVideo.likes + (isLiked ? 1 : 0)).toLocaleString()}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleSave(playingVideo.id)}
                          className={`h-9 px-3.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                            isSaved
                              ? 'bg-[#F5A524]/20 text-[#F5A524]'
                              : 'bg-[#20212F] text-[#C6C8D8] hover:bg-[#2A2B3C]'
                          }`}
                        >
                          <Bookmark className="w-3.5 h-3.5" />
                          <span>{isSaved ? 'Saved' : 'Save'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(`https://huddleapp.com/watch/${playingVideo.id}`).catch(() => {});
                            showToast('Link copied');
                          }}
                          className="h-9 px-3.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 bg-[#20212F] text-[#C6C8D8] hover:bg-[#2A2B3C] cursor-pointer"
                        >
                          <Share2 className="w-3.5 h-3.5" />
                          <span>Share</span>
                        </button>
                      </div>
                    </div>

                    <div
                      className="rounded-xl p-4 text-xs leading-relaxed text-[#C6C8D8] space-y-1.5"
                      style={{
                        backgroundColor: '#20212F',
                        border: '1px solid rgba(255,255,255,0.06)',
                      }}
                    >
                      <div className="font-semibold text-[#F5F6FA]">
                        {playingVideo.views} • {playingVideo.uploadedAt}
                      </div>
                      <p className="whitespace-pre-line">{playingVideo.description}</p>
                    </div>

                    <div className="pt-2 space-y-4">
                      <h2 className="font-display font-bold text-base">
                        {comments.length} {comments.length === 1 ? 'Comment' : 'Comments'}
                      </h2>
                      <form onSubmit={handleAddComment} className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-[#6366F1] text-white text-xs font-bold flex items-center justify-center shrink-0">
                          {currentUserInitials}
                        </div>
                        <input
                          type="text"
                          value={commentDraft}
                          onChange={(e) => setCommentDraft(e.target.value)}
                          placeholder="Add a comment..."
                          className="flex-1 bg-transparent border-b border-white/15 focus:border-[#6366F1] py-2 text-sm text-[#F5F6FA] placeholder-[#8E91A8] focus:outline-none"
                        />
                        <button
                          type="submit"
                          disabled={!commentDraft.trim()}
                          className="h-9 px-3.5 rounded-lg bg-[#6366F1] hover:bg-[#4F46E5] text-white text-xs font-semibold flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>Post</span>
                        </button>
                      </form>

                      <div className="space-y-4">
                        {comments.map((c) => (
                          <div key={c.id} className="flex items-start gap-3">
                            <div
                              className="w-8 h-8 rounded-full text-white text-[11px] font-bold flex items-center justify-center shrink-0"
                              style={{ backgroundColor: c.color }}
                            >
                              {c.initials}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 text-xs">
                                <span className="font-semibold text-[#F5F6FA]">{c.author}</span>
                                <span className="text-[#8E91A8]">{c.time}</span>
                              </div>
                              <p className="text-[13px] text-[#C6C8D8] mt-0.5 leading-relaxed">
                                {c.text}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="text-xs font-bold uppercase tracking-wider text-[#8E91A8]">
                      Up Next
                    </div>
                    <div className="space-y-3">{upNext.map(renderUpNextTile)}</div>
                  </div>
                </div>
              );
            })()
          ) : activeTab === 'shorts' && !playingVideo ? (
            <ShortsPlayer
              shorts={shortVideos}
              index={shortIndex}
              onChangeIndex={setShortIndex}
              likedIds={watchState.likedIds}
              savedIds={watchState.savedIds}
              subscribedChannels={watchState.subscribedChannels}
              commentsByVideo={watchState.comments}
              currentUserInitials={currentUserInitials}
              onToggleLike={toggleLike}
              onToggleSave={toggleSave}
              onToggleSubscribe={toggleSubscribe}
              onAddComment={(videoId, text) => {
                const newComment: WatchComment = {
                  id: `c-${Date.now()}`,
                  author: currentUserName,
                  initials: currentUserInitials,
                  color: '#6366F1',
                  text,
                  time: 'Just now',
                };
                setWatchState((prev) => ({
                  ...prev,
                  comments: {
                    ...prev.comments,
                    [videoId]: [newComment, ...(prev.comments[videoId] || [])],
                  },
                }));
              }}
              onShare={(video) => {
                navigator.clipboard
                  ?.writeText(`https://huddleapp.com/watch/shorts/${video.id}`)
                  .catch(() => {});
                showToast('Short link copied!');
              }}
            />
          ) : (
            /* Home / Live / Subscriptions / Library Grid */
            <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-7 pb-16">
              {/* Heading Row + Profile Dropdown */}
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="font-display font-bold text-2xl tracking-tight text-[#F5F6FA]">
                    Watch
                  </h2>
                  <p className="text-xs sm:text-sm mt-0.5 text-[#8E91A8]">
                    clips and videos from huddle
                  </p>
                </div>
                <div className="relative shrink-0" ref={profileMenuRef}>
                  <button
                    type="button"
                    onClick={() => setProfileMenuOpen((v) => !v)}
                    title={`${currentUser.displayName} (@${currentUser.username})`}
                    aria-label="Open Watch profile menu"
                    aria-expanded={profileMenuOpen}
                    className="rounded-full p-0.5 transition-transform hover:scale-105 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6366F1]"
                  >
                    <Avatar
                      user={currentUser}
                      size="md"
                      showStatus
                      statusBorderColor="#191A26"
                    />
                  </button>

                  {profileMenuOpen && (
                    <div
                      className="absolute right-0 top-12 z-50 w-56 rounded-xl shadow-2xl overflow-hidden py-1.5"
                      style={{
                        backgroundColor: '#20212F',
                        border: '1px solid rgba(255,255,255,0.1)',
                      }}
                    >
                      <div
                        className="px-3.5 py-2.5 flex items-center gap-2.5"
                        style={{ borderBottom: '1px solid rgba(255,255,255,0.07)' }}
                      >
                        <Avatar user={currentUser} size="sm" />
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-[#F5F6FA] truncate leading-tight">
                            {currentUser.displayName}
                          </div>
                          <div className="text-xs text-[#8E91A8] truncate">
                            @{currentUser.username}
                          </div>
                        </div>
                      </div>

                      <div className="py-1 px-1.5 space-y-0.5">
                        <button
                          type="button"
                          onClick={() => {
                            setProfileMenuOpen(false);
                            setPlayingVideo(null);
                            setActiveStreamId(null);
                            setActiveTab('library');
                            setLibraryFilter('uploads');
                          }}
                          className="w-full px-2.5 py-2 rounded-lg flex items-center gap-2.5 text-xs font-medium text-[#C6C8D8] hover:text-white hover:bg-[#2A2B3C] cursor-pointer"
                        >
                          <UserIcon className="w-4 h-4 text-[#A5A8FF]" />
                          <span>My Channel</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setProfileMenuOpen(false);
                            setPlayingVideo(null);
                            setActiveStreamId(null);
                            setSelectedChannel(null);
                            setActiveTab('subscriptions');
                          }}
                          className="w-full px-2.5 py-2 rounded-lg flex items-center justify-between gap-2.5 text-xs font-medium text-[#C6C8D8] hover:text-white hover:bg-[#2A2B3C] cursor-pointer"
                        >
                          <span className="flex items-center gap-2.5">
                            <Users className="w-4 h-4" />
                            <span>Subscriptions</span>
                          </span>
                          <span className="text-[11px] text-[#8E91A8]">
                            {watchState.subscribedChannels.length}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setProfileMenuOpen(false);
                            if (userLiveStream) openStream(userLiveStream);
                            else setGoLiveOpen(true);
                          }}
                          className="w-full px-2.5 py-2 rounded-lg flex items-center gap-2.5 text-xs font-medium text-[#C6C8D8] hover:text-white hover:bg-[#2A2B3C] cursor-pointer"
                        >
                          <Radio className="w-4 h-4 text-[#F87171]" />
                          <span>{userLiveStream ? 'Manage Live Stream' : 'Go Live'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setProfileMenuOpen(false);
                            setUploadOpen(true);
                          }}
                          className="w-full px-2.5 py-2 rounded-lg flex items-center gap-2.5 text-xs font-medium text-[#C6C8D8] hover:text-white hover:bg-[#2A2B3C] cursor-pointer"
                        >
                          <Upload className="w-4 h-4" />
                          <span>Upload Video</span>
                        </button>
                      </div>

                      <div
                        className="my-1 h-[1px]"
                        style={{ backgroundColor: 'rgba(255,255,255,0.07)' }}
                      />

                      <div className="px-1.5 pb-0.5">
                        <button
                          type="button"
                          onClick={() => {
                            setProfileMenuOpen(false);
                            const url = `https://huddleapp.com/@${currentUser.username}/watch`;
                            navigator.clipboard?.writeText(url).catch(() => {});
                            showToast('Channel link copied!');
                          }}
                          className="w-full px-2.5 py-2 rounded-lg flex items-center gap-2.5 text-xs font-medium text-[#C6C8D8] hover:text-white hover:bg-[#2A2B3C] cursor-pointer"
                        >
                          <Share2 className="w-4 h-4" />
                          <span>Copy Channel Link</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {activeTab === 'home' && (
                <>
                  {/* Videos Grid */}
                  {longVideos.length === 0 ? (
                    <p className="text-xs text-[#8E91A8]">No videos match your search yet.</p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-7">
                      {longVideos.map(renderVideoTile)}
                    </div>
                  )}

                  {/* Shorts Row */}
                  {shortVideos.length > 0 && (
                    <section className="pt-4 border-t border-white/[0.07]">
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2 font-display font-bold text-base">
                          <Flame className="w-4 h-4 text-[#F87171]" />
                          <span>Shorts</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setActiveTab('shorts')}
                          className="text-xs font-semibold text-[#A5A8FF] hover:text-white cursor-pointer"
                        >
                          View all
                        </button>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
                        {shortVideos.slice(0, 5).map((s, idx) => (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => {
                              setShortIndex(idx);
                              setActiveTab('shorts');
                            }}
                            className="group text-left space-y-2 cursor-pointer"
                          >
                            <div className="relative aspect-[9/15] rounded-xl overflow-hidden bg-[#14151F]">
                              <img
                                src={s.thumbnail}
                                alt={s.title}
                                className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                              />
                              <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded bg-black/75 text-white text-[10px] font-semibold tabular-nums">
                                {s.duration}
                              </span>
                            </div>
                            <div>
                              <div className="text-[13px] font-semibold text-[#F5F6FA] line-clamp-2 leading-snug">
                                {s.title}
                              </div>
                              <div className="text-[11px] text-[#8E91A8] mt-0.5">{s.views}</div>
                            </div>
                          </button>
                        ))}
                      </div>
                    </section>
                  )}
                </>
              )}

              {activeTab === 'live' && (
                <LiveBrowseTab
                  streams={filteredLive}
                  allStreams={allLiveStreams}
                  activeCategory={activeCategory}
                  onSelectCategory={setActiveCategory}
                  subscribedChannels={watchState.subscribedChannels}
                  onToggleFollow={toggleSubscribe}
                  onOpenStream={openStream}
                  onGoLive={() => {
                    if (userLiveStream) openStream(userLiveStream);
                    else setGoLiveOpen(true);
                  }}
                  hasUserStream={Boolean(userLiveStream)}
                  hideHero={Boolean(query)}
                />
              )}

              {activeTab === 'subscriptions' && (
                <SubscriptionsHub
                  creators={allCreators}
                  subscribedChannels={watchState.subscribedChannels}
                  liveStreams={allLiveStreams}
                  allVideos={allVideos}
                  selectedChannel={selectedChannel}
                  onSelectChannel={setSelectedChannel}
                  onToggleSubscribe={toggleSubscribe}
                  onOpenStream={openStream}
                  onOpenVideo={openVideo}
                  renderVideoTile={renderVideoTile}
                />
              )}

              {activeTab === 'library' && (
                <div className="space-y-8">
                  {(libraryFilter === 'all' || libraryFilter === 'uploads') && (
                    <section className="space-y-3">
                      <div className="flex items-center gap-2 font-display font-bold text-base">
                        <Film className="w-4 h-4 text-[#A5A8FF]" />
                        <span>Your Uploads & Clips ({watchState.uploadedVideos.length})</span>
                      </div>
                      {watchState.uploadedVideos.length === 0 ? (
                        <p className="text-xs text-[#8E91A8]">
                          Upload a video, save a VOD, or clip a live stream to see it here.
                        </p>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-7">
                          {watchState.uploadedVideos.map(renderVideoTile)}
                        </div>
                      )}
                    </section>
                  )}

                  {(libraryFilter === 'all' || libraryFilter === 'liked') && (
                    <section className="space-y-3">
                      <div className="flex items-center gap-2 font-display font-bold text-base">
                        <ThumbsUp className="w-4 h-4 text-[#A5A8FF]" />
                        <span>Liked Videos ({likedVideos.length})</span>
                      </div>
                      {likedVideos.length === 0 ? (
                        <p className="text-xs text-[#8E91A8]">Videos you like will appear here.</p>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-7">
                          {likedVideos.map(renderVideoTile)}
                        </div>
                      )}
                    </section>
                  )}

                  {(libraryFilter === 'all' || libraryFilter === 'saved') && (
                    <section className="space-y-3">
                      <div className="flex items-center gap-2 font-display font-bold text-base">
                        <Clock className="w-4 h-4 text-[#F5A524]" />
                        <span>Watch Later ({savedVideos.length})</span>
                      </div>
                      {savedVideos.length === 0 ? (
                        <p className="text-xs text-[#8E91A8]">Save any video to watch it later.</p>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-7">
                          {savedVideos.map(renderVideoTile)}
                        </div>
                      )}
                    </section>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Go Live Modal */}
      {goLiveOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-[2px]"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setGoLiveOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-md rounded-2xl p-5 shadow-2xl space-y-4"
            style={{
              backgroundColor: '#20212F',
              border: '1px solid rgba(255,255,255,0.1)',
            }}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Radio className="w-4 h-4 text-[#E11D48]" />
                <h3 className="font-display font-bold text-base">Go Live on Huddle Watch</h3>
              </div>
              <button
                type="button"
                onClick={() => setGoLiveOpen(false)}
                className="p-1 rounded hover:bg-[#2A2B3C] text-[#8E91A8] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleStartLive} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#C6C8D8] mb-1">
                  Stream Title
                </label>
                <input
                  type="text"
                  autoFocus
                  value={goLiveTitle}
                  onChange={(e) => setGoLiveTitle(e.target.value)}
                  placeholder={`${currentUserName}'s Late Night Stream`}
                  className="w-full px-3 py-2 rounded-lg text-sm text-[#F5F6FA] focus:outline-none focus:ring-2 focus:ring-[#6366F1]"
                  style={{ backgroundColor: '#242536' }}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#C6C8D8] mb-1">
                  Category
                </label>
                <select
                  value={goLiveCategory}
                  onChange={(e) => setGoLiveCategory(e.target.value as Exclude<WatchCategory, 'All'>)}
                  className="w-full px-3 py-2 rounded-lg text-sm text-[#F5F6FA] focus:outline-none focus:ring-2 focus:ring-[#6366F1]"
                  style={{ backgroundColor: '#242536' }}
                >
                  {WATCH_CATEGORIES.filter((c): c is Exclude<WatchCategory, 'All'> => c !== 'All').map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#C6C8D8] mb-1">
                  Tags (comma separated)
                </label>
                <input
                  type="text"
                  value={goLiveTags}
                  onChange={(e) => setGoLiveTags(e.target.value)}
                  placeholder="Chill, Q&A, Gaming"
                  className="w-full px-3 py-2 rounded-lg text-sm text-[#F5F6FA] focus:outline-none focus:ring-2 focus:ring-[#6366F1]"
                  style={{ backgroundColor: '#242536' }}
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setGoLiveOpen(false)}
                  className="px-4 py-2 rounded-lg text-xs font-medium text-[#C6C8D8] hover:bg-[#2A2B3C] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg text-xs font-bold bg-[#E11D48] hover:bg-[#BE123C] text-white flex items-center gap-1.5 cursor-pointer"
                >
                  <Radio className="w-3.5 h-3.5" />
                  <span>Start Stream</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Upload Video Modal */}
      {uploadOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-[2px]"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setUploadOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-md rounded-2xl p-5 shadow-2xl space-y-4"
            style={{
              backgroundColor: '#20212F',
              border: '1px solid rgba(255,255,255,0.1)',
            }}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-base">Upload to Watch</h3>
              <button
                type="button"
                onClick={() => setUploadOpen(false)}
                className="p-1 rounded hover:bg-[#2A2B3C] text-[#8E91A8] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleUploadSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#C6C8D8] mb-1">
                  Title
                </label>
                <input
                  type="text"
                  autoFocus
                  value={uploadTitle}
                  onChange={(e) => setUploadTitle(e.target.value)}
                  placeholder="Give your clip or video a title"
                  className="w-full px-3 py-2 rounded-lg text-sm text-[#F5F6FA] focus:outline-none focus:ring-2 focus:ring-[#6366F1]"
                  style={{ backgroundColor: '#242536' }}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#C6C8D8] mb-1">
                  Category
                </label>
                <select
                  value={uploadCategory}
                  onChange={(e) => setUploadCategory(e.target.value as Exclude<WatchCategory, 'All'>)}
                  className="w-full px-3 py-2 rounded-lg text-sm text-[#F5F6FA] focus:outline-none focus:ring-2 focus:ring-[#6366F1]"
                  style={{ backgroundColor: '#242536' }}
                >
                  {WATCH_CATEGORIES.filter((c): c is Exclude<WatchCategory, 'All'> => c !== 'All').map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#C6C8D8] mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={uploadDesc}
                  onChange={(e) => setUploadDesc(e.target.value)}
                  placeholder="What's happening in this clip?"
                  className="w-full px-3 py-2 rounded-lg text-sm text-[#F5F6FA] resize-none focus:outline-none focus:ring-2 focus:ring-[#6366F1]"
                  style={{ backgroundColor: '#242536' }}
                />
              </div>
              <label className="flex items-center gap-2 text-xs text-[#C6C8D8] cursor-pointer">
                <input
                  type="checkbox"
                  checked={uploadIsShort}
                  onChange={(e) => setUploadIsShort(e.target.checked)}
                  className="accent-[#6366F1]"
                />
                <span>Post as a vertical Short</span>
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setUploadOpen(false)}
                  className="px-4 py-2 rounded-lg text-xs font-medium text-[#C6C8D8] hover:bg-[#2A2B3C] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!uploadTitle.trim()}
                  className="px-4 py-2 rounded-lg text-xs font-bold bg-[#6366F1] hover:bg-[#4F46E5] text-white disabled:opacity-50 cursor-pointer"
                >
                  Publish
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-lg shadow-2xl flex items-center gap-2 text-xs font-semibold"
          style={{
            backgroundColor: '#20212F',
            border: '1px solid rgba(255,255,255,0.12)',
          }}
        >
          <Check className="w-3.5 h-3.5 text-[#34D399]" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
};
