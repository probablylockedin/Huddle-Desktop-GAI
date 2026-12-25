import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BarChart2,
  Bookmark,
  Calendar,
  Check,
  Compass,
  Copy,
  Hash,
  Heart,
  Home,
  ImagePlus,
  MessageCircle,
  MoreHorizontal,
  Newspaper,
  Play,
  Plus,
  Quote,
  Radio,
  Repeat2,
  Search,
  Share,
  Sparkles,
  Trash2,
  Tv,
  User as UserIcon,
  Users,
  Video,
  X,
} from 'lucide-react';
import {
  Channel,
  FeedLiveAnnouncement,
  FeedNotification,
  FeedPoll,
  FeedPost,
  FeedPostAttachment,
  FeedSharedMessage,
  FeedSharedVideo,
  FeedTabSnapshot,
  Message,
  Server,
  User,
} from '../types/huddle';
import { Avatar } from './Avatar';
import { copyText } from './ContextMenu';
import {
  SEEDED_LIVE_STREAMS,
  SEEDED_VIDEOS,
  WATCH_CATEGORIES,
  WATCH_THUMBNAILS,
  WatchCategory,
  WatchVideo,
  formatCount,
} from '../data/watchData';

type FeedNavTab = 'home' | 'explore' | 'notifications' | 'bookmarks' | 'profile';
type HomeTimelineMode = 'for-you' | 'following';
type ProfileTab = 'posts' | 'replies' | 'media' | 'likes';

interface GlobalFeedViewProps {
  currentUser: User;
  users: Record<string, User>;
  servers: Server[];
  channels: Channel[];
  messages: Record<string, Message[]>;
  feedPosts: FeedPost[];
  feedFollowingIds: string[];
  feedNotifications: FeedNotification[];
  suspendEscape?: boolean;
  initialState?: FeedTabSnapshot;
  onStateChange?: (state: FeedTabSnapshot) => void;
  onClose: () => void;
  onSelectUser: (user: User) => void;
  onNavigateToServer: (serverId: string, channelId?: string) => void;
  onOpenWatchVideo: (videoId: string) => void;
  onOpenWatchLive: (streamId: string) => void;
  onCreatePost: (input: {
    content: string;
    replyToPostId?: string;
    quotePostId?: string;
    poll?: FeedPoll;
    sharedMessage?: FeedSharedMessage;
    sharedVideo?: FeedSharedVideo;
    liveAnnouncement?: FeedLiveAnnouncement;
    images?: FeedPostAttachment[];
  }) => void;
  onDeletePost: (postId: string) => void;
  onToggleLike: (postId: string) => void;
  onToggleRepost: (postId: string) => void;
  onToggleBookmark: (postId: string) => void;
  onVotePoll: (postId: string, optionId: string) => void;
  onToggleFollow: (userId: string) => void;
  onMarkNotificationsRead: () => void;
}

const MAX_POST_CHARS = 280;

function formatRelativeShort(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  if (Number.isNaN(diffMs) || diffMs < 0) return 'now';
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 1) return 'now';
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d`;
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function formatFullDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function formatPollRemaining(endsAt: string): string {
  const diff = new Date(endsAt).getTime() - Date.now();
  if (diff <= 0) return 'Final results';
  const hours = Math.ceil(diff / 3_600_000);
  if (hours < 24) return `${hours}h left`;
  const days = Math.ceil(hours / 24);
  return `${days}d left`;
}

function loadSavedWatchVideos(): WatchVideo[] {
  try {
    const raw =
      localStorage.getItem('huddle_watch_state_v3') ||
      localStorage.getItem('huddle_watch_state_v2');
    if (!raw) return SEEDED_VIDEOS;
    const parsed = JSON.parse(raw) as { uploadedVideos?: WatchVideo[] };
    const uploaded = Array.isArray(parsed.uploadedVideos) ? parsed.uploadedVideos : [];
    return [...uploaded, ...SEEDED_VIDEOS];
  } catch {
    return SEEDED_VIDEOS;
  }
}

const CATEGORY_THUMB_MAP: Record<Exclude<WatchCategory, 'All'>, string> = {
  Gaming: WATCH_THUMBNAILS.arcade,
  Design: WATCH_THUMBNAILS.design,
  Music: WATCH_THUMBNAILS.lofi,
  Coding: WATCH_THUMBNAILS.code,
  Art: WATCH_THUMBNAILS.art,
};

export const GlobalFeedView: React.FC<GlobalFeedViewProps> = ({
  currentUser,
  users,
  servers,
  channels,
  messages,
  feedPosts,
  feedFollowingIds,
  feedNotifications,
  suspendEscape = false,
  initialState,
  onStateChange,
  onClose,
  onSelectUser,
  onNavigateToServer,
  onOpenWatchVideo,
  onOpenWatchLive,
  onCreatePost,
  onDeletePost,
  onToggleLike,
  onToggleRepost,
  onToggleBookmark,
  onVotePoll,
  onToggleFollow,
  onMarkNotificationsRead,
}) => {
  const [navTab, setNavTab] = useState<FeedNavTab>(initialState?.navTab || 'home');
  const [timelineMode, setTimelineMode] = useState<HomeTimelineMode>(
    initialState?.timelineMode || 'for-you'
  );
  const [profileTab, setProfileTab] = useState<ProfileTab>(initialState?.profileTab || 'posts');
  const [searchQuery, setSearchQuery] = useState(initialState?.searchQuery || '');
  const [activeHashtag, setActiveHashtag] = useState<string | null>(
    initialState?.activeHashtag ?? null
  );
  const [activeThreadPostId, setActiveThreadPostId] = useState<string | null>(
    initialState?.activeThreadPostId ?? null
  );

  // Composer state
  const [draft, setDraft] = useState(initialState?.draft || '');
  const [pollOpen, setPollOpen] = useState(false);
  const [pollChoices, setPollChoices] = useState<string[]>(['', '']);
  const [pollHours, setPollHours] = useState<number>(24);
  const [queuedServerMsg, setQueuedServerMsg] = useState<FeedSharedMessage | null>(null);
  const [queuedVideo, setQueuedVideo] = useState<FeedSharedVideo | null>(null);
  const [queuedLive, setQueuedLive] = useState<FeedLiveAnnouncement | null>(null);
  const [queuedImages, setQueuedImages] = useState<FeedPostAttachment[]>([]);
  const [quoteTarget, setQuoteTarget] = useState<FeedPost | null>(null);

  // Modal composer & pickers
  const [composeModalOpen, setComposeModalOpen] = useState(false);
  const [serverPickerOpen, setServerPickerOpen] = useState(false);
  const [serverPickerQuery, setServerPickerQuery] = useState('');
  const [selectedPickerServerId, setSelectedPickerServerId] = useState<string>(
    servers[0]?.id || ''
  );
  const [watchPickerOpen, setWatchPickerOpen] = useState(false);
  const [watchPickerTab, setWatchPickerTab] = useState<'videos' | 'streams' | 'announce'>('videos');
  const [liveAnnounceTitle, setLiveAnnounceTitle] = useState('');
  const [liveAnnounceCategory, setLiveAnnounceCategory] =
    useState<Exclude<WatchCategory, 'All'>>('Design');
  const [liveAnnounceServerId, setLiveAnnounceServerId] = useState<string>('');

  // Thread reply state
  const [replyDraft, setReplyDraft] = useState('');

  // Menus & UI feedback
  const [repostMenuPostId, setRepostMenuPostId] = useState<string | null>(null);
  const [postMenuId, setPostMenuId] = useState<string | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [toast, setToast] = useState<string | null>(null);

  const inlineTextareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const feedScrollRef = useRef<HTMLDivElement>(null);
  const scrollTopRef = useRef<number>(initialState?.scrollTop || 0);
  const toastTimerRef = useRef<number | null>(null);

  const unreadNotifications = useMemo(
    () => feedNotifications.filter((n) => !n.read).length,
    [feedNotifications]
  );

  useEffect(() => {
    if (initialState?.scrollTop) {
      const raf = window.requestAnimationFrame(() => {
        if (feedScrollRef.current) {
          feedScrollRef.current.scrollTop = initialState.scrollTop;
        }
      });
      return () => window.cancelAnimationFrame(raf);
    }
  }, []);

  useEffect(() => {
    onStateChange?.({
      navTab,
      timelineMode,
      profileTab,
      activeThreadPostId,
      activeHashtag,
      searchQuery,
      draft,
      scrollTop: scrollTopRef.current,
    });
  }, [navTab, timelineMode, profileTab, activeThreadPostId, activeHashtag, searchQuery, draft]);

  const showToast = (msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2400);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const closeMenus = () => {
      setRepostMenuPostId(null);
      setPostMenuId(null);
    };
    document.addEventListener('mousedown', closeMenus);
    return () => document.removeEventListener('mousedown', closeMenus);
  }, []);

  useEffect(() => {
    if (navTab === 'notifications' && unreadNotifications > 0) {
      onMarkNotificationsRead();
    }
  }, [navTab, unreadNotifications, onMarkNotificationsRead]);

  useEffect(() => {
    if (suspendEscape) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (watchPickerOpen) setWatchPickerOpen(false);
        else if (serverPickerOpen) setServerPickerOpen(false);
        else if (composeModalOpen) setComposeModalOpen(false);
        else if (activeThreadPostId) setActiveThreadPostId(null);
        else onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [suspendEscape, watchPickerOpen, serverPickerOpen, composeModalOpen, activeThreadPostId, onClose]);

  // Top-level posts vs replies map
  const topLevelPosts = useMemo(
    () => feedPosts.filter((p) => !p.replyToPostId),
    [feedPosts]
  );

  const repliesByPostId = useMemo(() => {
    const map: Record<string, FeedPost[]> = {};
    for (const p of feedPosts) {
      if (!p.replyToPostId) continue;
      if (!map[p.replyToPostId]) map[p.replyToPostId] = [];
      map[p.replyToPostId].push(p);
    }
    for (const key of Object.keys(map)) {
      map[key].sort(
        (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
      );
    }
    return map;
  }, [feedPosts]);

  const postById = useMemo(() => {
    const m = new Map<string, FeedPost>();
    for (const p of feedPosts) m.set(p.id, p);
    return m;
  }, [feedPosts]);

  // Extract trending hashtags across posts
  const trendingTags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const post of feedPosts) {
      const matches = post.content.match(/#[A-Za-z0-9_]+/g);
      if (!matches) continue;
      for (const tag of matches) {
        counts.set(tag, (counts.get(tag) || 0) + 1);
      }
    }
    const defaults = ['#DesignSystems', '#HuddleV2', '#WeekendBuilds', '#ClipArchive', '#LoFi'];
    for (const d of defaults) {
      if (!counts.has(d)) counts.set(d, 1);
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([tag, count]) => ({ tag, count }));
  }, [feedPosts]);

  const suggestedUsers = useMemo(() => {
    return Object.values(users)
      .filter((u) => u.id !== currentUser.id)
      .sort((a, b) => {
        const aFollowed = feedFollowingIds.includes(a.id) ? 1 : 0;
        const bFollowed = feedFollowingIds.includes(b.id) ? 1 : 0;
        if (aFollowed !== bFollowed) return aFollowed - bFollowed;
        return (b.sparks || 0) - (a.sparks || 0);
      })
      .slice(0, 4);
  }, [users, currentUser.id, feedFollowingIds]);

  const allWatchVideos = useMemo(() => loadSavedWatchVideos(), []);

  // All shareable server messages flattened cleanly
  const shareableMessages = useMemo(() => {
    const items: FeedSharedMessage[] = [];
    const serverMap = new Map(servers.map((s) => [s.id, s]));
    const channelMap = new Map(channels.map((c) => [c.id, c]));

    for (const [targetId, msgList] of Object.entries(messages)) {
      const ch = channelMap.get(targetId);
      if (!ch || (ch.type !== 'text' && ch.type !== 'announcement')) continue;
      const srv = serverMap.get(ch.serverId);
      if (!srv) continue;

      for (const m of msgList) {
        if (!m.content.trim()) continue;
        items.push({
          messageId: m.id,
          serverId: srv.id,
          serverName: srv.name,
          serverInitials: srv.initials,
          serverColor: srv.accentColor,
          channelId: ch.id,
          channelName: ch.name,
          authorId: m.authorId,
          content: m.content,
          timestamp: m.timestamp,
          reactionsCount: m.reactions.reduce((acc, r) => acc + r.userIds.length, 0),
        });
      }
    }

    return items.sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
  }, [servers, channels, messages]);

  const filteredPickerMessages = useMemo(() => {
    const q = serverPickerQuery.trim().toLowerCase();
    return shareableMessages.filter((item) => {
      if (selectedPickerServerId && item.serverId !== selectedPickerServerId) return false;
      if (!q) return true;
      const authorName = users[item.authorId]?.displayName || '';
      return (
        item.content.toLowerCase().includes(q) ||
        item.channelName.toLowerCase().includes(q) ||
        authorName.toLowerCase().includes(q)
      );
    });
  }, [shareableMessages, selectedPickerServerId, serverPickerQuery, users]);

  // Visible posts for current view
  const visiblePosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const tagLower = activeHashtag?.toLowerCase() || null;

    if (navTab === 'home') {
      return topLevelPosts.filter((p) => {
        if (timelineMode === 'following') {
          const isSelf = p.authorId === currentUser.id;
          const isFollowedAuthor = feedFollowingIds.includes(p.authorId);
          const isFollowedRepost = p.repostedBy.some((id) => feedFollowingIds.includes(id));
          if (!isSelf && !isFollowedAuthor && !isFollowedRepost) return false;
        }
        return true;
      });
    }

    if (navTab === 'explore') {
      return topLevelPosts.filter((p) => {
        if (tagLower && !p.content.toLowerCase().includes(tagLower)) return false;
        if (q) {
          const author = users[p.authorId];
          const haystack = [
            p.content,
            author?.displayName || '',
            author?.username || '',
            p.sharedMessage?.serverName || '',
            p.sharedMessage?.channelName || '',
            p.sharedVideo?.title || '',
            p.liveAnnouncement?.title || '',
          ]
            .join(' ')
            .toLowerCase();
          if (!haystack.includes(q)) return false;
        }
        return true;
      });
    }

    if (navTab === 'bookmarks') {
      return feedPosts.filter((p) => p.bookmarkedBy.includes(currentUser.id));
    }

    if (navTab === 'profile') {
      if (profileTab === 'likes') {
        return feedPosts.filter((p) => p.likedBy.includes(currentUser.id));
      }
      if (profileTab === 'replies') {
        return feedPosts.filter((p) => Boolean(p.replyToPostId) && p.authorId === currentUser.id);
      }
      if (profileTab === 'media') {
        return topLevelPosts.filter(
          (p) =>
            p.authorId === currentUser.id &&
            Boolean(p.sharedVideo || p.liveAnnouncement || (p.images && p.images.length > 0))
        );
      }
      return topLevelPosts.filter(
        (p) => p.authorId === currentUser.id || p.repostedBy.includes(currentUser.id)
      );
    }

    return [];
  }, [
    navTab,
    timelineMode,
    profileTab,
    searchQuery,
    activeHashtag,
    topLevelPosts,
    feedPosts,
    currentUser.id,
    feedFollowingIds,
    users,
  ]);

  const activeThreadPost = activeThreadPostId ? postById.get(activeThreadPostId) || null : null;
  const activeThreadReplies = activeThreadPost ? repliesByPostId[activeThreadPost.id] || [] : [];

  const resetComposerAttachments = () => {
    setPollOpen(false);
    setPollChoices(['', '']);
    setPollHours(24);
    setQueuedServerMsg(null);
    setQueuedVideo(null);
    setQueuedLive(null);
    setQueuedImages([]);
    setQuoteTarget(null);
  };

  const validPollOptions = pollChoices.map((c) => c.trim()).filter(Boolean);
  const hasComposerAttachment = Boolean(
    (pollOpen && validPollOptions.length >= 2) ||
      queuedServerMsg ||
      queuedVideo ||
      queuedLive ||
      queuedImages.length > 0 ||
      quoteTarget
  );

  const remainingChars = MAX_POST_CHARS - draft.length;
  const canSubmitPost =
    remainingChars >= 0 && (draft.trim().length > 0 || hasComposerAttachment);

  const handlePublishPost = () => {
    if (!canSubmitPost) return;
    let pollPayload: FeedPoll | undefined;
    if (pollOpen && validPollOptions.length >= 2) {
      pollPayload = {
        durationHours: pollHours,
        endsAt: new Date(Date.now() + pollHours * 3_600_000).toISOString(),
        options: validPollOptions.map((text, idx) => ({
          id: `opt-${Date.now()}-${idx}`,
          text,
          voterIds: [],
        })),
      };
    }

    onCreatePost({
      content: draft,
      quotePostId: quoteTarget?.id,
      poll: pollPayload,
      sharedMessage: queuedServerMsg || undefined,
      sharedVideo: queuedVideo || undefined,
      liveAnnouncement: queuedLive || undefined,
      images: queuedImages.length > 0 ? queuedImages : undefined,
    });

    setDraft('');
    resetComposerAttachments();
    setComposeModalOpen(false);
    showToast('Posted to Global Feed');
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPollOpen(false);
        setQueuedImages([
          {
            id: `img-${Date.now()}`,
            url: reader.result,
            alt: file.name,
          },
        ]);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleAttachCustomLive = () => {
    const title = liveAnnounceTitle.trim();
    if (!title) return;
    const linkedChannel = liveAnnounceServerId
      ? channels.find(
          (c) =>
            c.serverId === liveAnnounceServerId &&
            (c.type === 'text' || c.type === 'announcement')
        )
      : undefined;

    setPollOpen(false);
    setQueuedVideo(null);
    setQueuedServerMsg(null);
    setQueuedLive({
      streamId: 'live-3',
      title,
      channel: currentUser.displayName,
      channelInitials: currentUser.initials,
      channelColor: currentUser.avatarColor,
      category: liveAnnounceCategory,
      viewers: 1,
      thumbnail: CATEGORY_THUMB_MAP[liveAnnounceCategory],
      isLive: true,
      serverId: liveAnnounceServerId || undefined,
      channelId: linkedChannel?.id,
    });
    if (!draft.trim()) {
      setDraft(`Going live now! Come hang out in the stream #${liveAnnounceCategory}`);
    }
    setLiveAnnounceTitle('');
    setWatchPickerOpen(false);
  };

  const handleSendReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeThreadPost || !replyDraft.trim()) return;
    onCreatePost({
      content: replyDraft,
      replyToPostId: activeThreadPost.id,
    });
    setReplyDraft('');
    showToast('Reply posted');
  };

  const openHashtagFilter = (tag: string) => {
    setActiveThreadPostId(null);
    setActiveHashtag(tag);
    setNavTab('explore');
  };

  const handleMentionClick = (handle: string) => {
    const clean = handle.replace(/^@/, '').toLowerCase();
    const matched = Object.values(users).find((u) => u.username.toLowerCase() === clean);
    if (matched) onSelectUser(matched);
  };

  const renderPostContent = (text: string) => {
    if (!text) return null;
    const tokens = text.split(/(#[A-Za-z0-9_]+|@[A-Za-z0-9_]+)/g);
    return (
      <p
        className="text-[15px] leading-[1.48] whitespace-pre-wrap break-words"
        style={{ color: 'var(--hd-text-primary)' }}
      >
        {tokens.map((tok, idx) => {
          if (/^#[A-Za-z0-9_]+$/.test(tok)) {
            return (
              <button
                key={idx}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  openHashtagFilter(tok);
                }}
                className="text-[#818CF8] hover:underline font-medium cursor-pointer"
              >
                {tok}
              </button>
            );
          }
          if (/^@[A-Za-z0-9_]+$/.test(tok)) {
            return (
              <button
                key={idx}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleMentionClick(tok);
                }}
                className="text-[#818CF8] hover:underline font-medium cursor-pointer"
              >
                {tok}
              </button>
            );
          }
          return <React.Fragment key={idx}>{tok}</React.Fragment>;
        })}
      </p>
    );
  };

  const renderPostRow = (post: FeedPost, options?: { isDetail?: boolean }) => {
    const author = users[post.authorId] || currentUser;
    const isOwn = author.id === currentUser.id;
    const isLiked = post.likedBy.includes(currentUser.id);
    const isReposted = post.repostedBy.includes(currentUser.id);
    const isBookmarked = post.bookmarkedBy.includes(currentUser.id);
    const replyCount = (repliesByPostId[post.id] || []).length;
    const repostByFollowed = post.repostedBy.find(
      (id) => id !== post.authorId && feedFollowingIds.includes(id)
    );
    const quotedPost = post.quotePostId ? postById.get(post.quotePostId) : undefined;
    const quotedAuthor = quotedPost ? users[quotedPost.authorId] : undefined;

    const totalPollVotes = post.poll
      ? post.poll.options.reduce((sum, opt) => sum + opt.voterIds.length, 0)
      : 0;
    const userVotedOptionId = post.poll
      ? post.poll.options.find((o) => o.voterIds.includes(currentUser.id))?.id
      : undefined;

    return (
      <article
        key={post.id}
        onClick={() => {
          if (!options?.isDetail) {
            setActiveThreadPostId(post.id);
          }
        }}
        className={`px-4 py-3.5 transition-colors ${
          options?.isDetail ? '' : 'hover:bg-white/[0.02] cursor-pointer'
        }`}
        style={{ borderBottom: '1px solid var(--hd-border)' }}
      >
        {/* Subtle Repost Context */}
        {repostByFollowed && !options?.isDetail && (
          <div
            className="flex items-center gap-2 text-xs font-medium mb-1.5 pl-7"
            style={{ color: 'var(--hd-text-muted)' }}
          >
            <Repeat2 className="w-3.5 h-3.5 shrink-0" />
            <span>{users[repostByFollowed]?.displayName || 'Someone'} reposted</span>
          </div>
        )}

        <div className="flex items-start gap-3">
          {/* Author Avatar */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSelectUser(author);
            }}
            className="shrink-0 cursor-pointer rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6366F1]"
            aria-label={`View ${author.displayName}'s profile`}
          >
            <Avatar user={author} size="md" showStatus statusBorderColor="var(--hd-canvas)" />
          </button>

          {/* Body */}
          <div className="flex-1 min-w-0">
            {/* Header line — clean unboxed metadata */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectUser(author);
                  }}
                  className="font-display font-semibold text-[14.5px] hover:underline truncate cursor-pointer"
                  style={{ color: 'var(--hd-text-primary)' }}
                >
                  {author.displayName}
                </button>
                <span
                  className="text-[13px] truncate"
                  style={{ color: 'var(--hd-text-muted)' }}
                >
                  @{author.username}
                </span>
                <span aria-hidden="true" style={{ color: 'var(--hd-text-muted)' }}>
                  ·
                </span>
                <span
                  title={formatFullDateTime(post.timestamp)}
                  className="text-[13px] tabular-nums whitespace-nowrap shrink-0"
                  style={{ color: 'var(--hd-text-muted)' }}
                >
                  {formatRelativeShort(post.timestamp)}
                </span>
              </div>

              {/* Post More Menu */}
              <div className="relative shrink-0" onMouseDown={(e) => e.stopPropagation()}>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setPostMenuId((cur) => (cur === post.id ? null : post.id));
                  }}
                  aria-label="Post options"
                  className="w-8 h-8 -mr-1.5 rounded-full flex items-center justify-center hover:bg-[#6366F1]/15 hover:text-[#A5A8FF] transition-colors cursor-pointer"
                  style={{ color: 'var(--hd-text-muted)' }}
                >
                  <MoreHorizontal className="w-4 h-4" />
                </button>

                {postMenuId === post.id && (
                  <div
                    role="menu"
                    className="absolute right-0 top-8 w-44 rounded-xl p-1.5 shadow-2xl z-30"
                    style={{
                      backgroundColor: 'var(--hd-elevated)',
                      border: '1px solid var(--hd-border)',
                    }}
                  >
                    {!isOwn && (
                      <button
                        type="button"
                        onClick={() => {
                          onToggleFollow(author.id);
                          setPostMenuId(null);
                        }}
                        className="w-full px-2.5 py-2 rounded-lg text-left text-xs font-medium hover:bg-white/[0.07] transition-colors cursor-pointer"
                        style={{ color: 'var(--hd-text-primary)' }}
                      >
                        {feedFollowingIds.includes(author.id)
                          ? `Unfollow @${author.username}`
                          : `Follow @${author.username}`}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        copyText(post.content || window.location.href);
                        setPostMenuId(null);
                        showToast('Copied post text');
                      }}
                      className="w-full px-2.5 py-2 rounded-lg text-left text-xs font-medium hover:bg-white/[0.07] transition-colors cursor-pointer flex items-center gap-2"
                      style={{ color: 'var(--hd-text-primary)' }}
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy text</span>
                    </button>
                    {isOwn && (
                      <button
                        type="button"
                        onClick={() => {
                          onDeletePost(post.id);
                          setPostMenuId(null);
                          if (activeThreadPostId === post.id) setActiveThreadPostId(null);
                          showToast('Post deleted');
                        }}
                        className="w-full px-2.5 py-2 rounded-lg text-left text-xs font-medium text-[#F87171] hover:bg-[#F87171]/10 transition-colors cursor-pointer flex items-center gap-2"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete post</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Post Text */}
            {post.content && <div className="mt-1">{renderPostContent(post.content)}</div>}

            {/* Uploaded Images */}
            {post.images && post.images.length > 0 && (
              <div className="mt-2.5 max-w-[640px] rounded-2xl overflow-hidden border border-white/[0.08]">
                {post.images.map((img) =>
                  failedImages[img.id] ? (
                    <div
                      key={img.id}
                      className="h-44 flex flex-col items-center justify-center gap-1.5 text-xs"
                      style={{
                        backgroundColor: 'var(--hd-elevated)',
                        color: 'var(--hd-text-muted)',
                      }}
                    >
                      <ImagePlus className="w-5 h-5" />
                      <span>{img.alt}</span>
                    </div>
                  ) : (
                    <img
                      key={img.id}
                      src={img.url}
                      alt={img.alt}
                      referrerPolicy="no-referrer"
                      onError={() => setFailedImages((p) => ({ ...p, [img.id]: true }))}
                      className="w-full max-h-[340px] object-cover"
                    />
                  )
                )}
              </div>
            )}

            {/* Interactive Poll Embed */}
            {post.poll && (
              <div
                onClick={(e) => e.stopPropagation()}
                className="mt-3 rounded-2xl p-3 space-y-2"
                style={{
                  backgroundColor: 'var(--hd-sidebar)',
                  border: '1px solid var(--hd-border)',
                }}
              >
                {post.poll.options.map((opt) => {
                  const pct =
                    totalPollVotes > 0
                      ? Math.round((opt.voterIds.length / totalPollVotes) * 100)
                      : 0;
                  const isSelected = userVotedOptionId === opt.id;
                  const showResults = Boolean(userVotedOptionId);

                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onVotePoll(post.id, opt.id)}
                      className="relative w-full h-9 rounded-xl overflow-hidden text-left px-3 flex items-center justify-between gap-3 transition-colors cursor-pointer group"
                      style={{
                        backgroundColor: 'var(--hd-elevated)',
                        border: isSelected
                          ? '1px solid rgba(99, 102, 241, 0.7)'
                          : '1px solid var(--hd-border)',
                      }}
                    >
                      {showResults && (
                        <span
                          className="absolute inset-y-0 left-0 transition-all duration-200"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: isSelected
                              ? 'rgba(99, 102, 241, 0.28)'
                              : 'rgba(255, 255, 255, 0.06)',
                          }}
                        />
                      )}
                      <span className="relative z-10 flex items-center gap-1.5 text-[13px] font-medium truncate">
                        <span className="truncate">{opt.text}</span>
                        {isSelected && <Check className="w-3.5 h-3.5 text-[#818CF8] shrink-0" />}
                      </span>
                      {showResults && (
                        <span
                          className="relative z-10 text-xs font-semibold tabular-nums shrink-0"
                          style={{
                            color: isSelected ? '#A5A8FF' : 'var(--hd-text-secondary)',
                          }}
                        >
                          {pct}%
                        </span>
                      )}
                    </button>
                  );
                })}
                <div
                  className="text-xs pt-0.5 flex items-center gap-1.5 tabular-nums"
                  style={{ color: 'var(--hd-text-muted)' }}
                >
                  <span>
                    {totalPollVotes} {totalPollVotes === 1 ? 'vote' : 'votes'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{formatPollRemaining(post.poll.endsAt)}</span>
                </div>
              </div>
            )}

            {/* Shared Server Message Embed */}
            {post.sharedMessage && (
              <div
                onClick={(e) => {
                  e.stopPropagation();
                  onNavigateToServer(
                    post.sharedMessage!.serverId,
                    post.sharedMessage!.channelId
                  );
                }}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    e.stopPropagation();
                    onNavigateToServer(
                      post.sharedMessage!.serverId,
                      post.sharedMessage!.channelId
                    );
                  }
                }}
                className="mt-3 rounded-2xl p-3.5 transition-colors hover:border-[#6366F1]/50 cursor-pointer"
                style={{
                  backgroundColor: 'var(--hd-sidebar)',
                  border: '1px solid var(--hd-border)',
                }}
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-5 h-5 rounded-md text-[10px] font-bold text-white flex items-center justify-center shrink-0"
                      style={{ backgroundColor: post.sharedMessage.serverColor }}
                    >
                      {post.sharedMessage.serverInitials}
                    </span>
                    <span
                      className="text-xs font-semibold truncate"
                      style={{ color: 'var(--hd-text-primary)' }}
                    >
                      {post.sharedMessage.serverName}
                    </span>
                    <span aria-hidden="true" style={{ color: 'var(--hd-text-muted)' }}>
                      ·
                    </span>
                    <span
                      className="text-xs inline-flex items-center gap-0.5 truncate"
                      style={{ color: 'var(--hd-text-muted)' }}
                    >
                      <Hash className="w-3 h-3 shrink-0" />
                      {post.sharedMessage.channelName}
                    </span>
                  </div>
                  <span className="text-[11.5px] font-semibold text-[#818CF8] whitespace-nowrap shrink-0">
                    Open channel →
                  </span>
                </div>

                {(() => {
                  const origAuthor = users[post.sharedMessage.authorId];
                  return (
                    <div className="flex items-start gap-2.5">
                      {origAuthor && (
                        <Avatar
                          user={origAuthor}
                          size="xs"
                          statusBorderColor="var(--hd-sidebar)"
                        />
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 text-xs">
                          <span
                            className="font-semibold"
                            style={{ color: 'var(--hd-text-primary)' }}
                          >
                            {origAuthor?.displayName || 'Huddle Member'}
                          </span>
                          <span
                            className="tabular-nums"
                            style={{ color: 'var(--hd-text-muted)' }}
                          >
                            {formatRelativeShort(post.sharedMessage.timestamp)}
                          </span>
                        </div>
                        <p
                          className="text-[13.5px] leading-relaxed mt-0.5 line-clamp-3"
                          style={{ color: 'var(--hd-text-secondary)' }}
                        >
                          {post.sharedMessage.content}
                        </p>
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}

            {/* Shared Watch Video / Short Embed */}
            {post.sharedVideo && (
              <div
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenWatchVideo(post.sharedVideo!.videoId);
                }}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    e.stopPropagation();
                    onOpenWatchVideo(post.sharedVideo!.videoId);
                  }
                }}
                className="mt-3 max-w-[640px] rounded-2xl overflow-hidden transition-colors hover:border-[#6366F1]/50 cursor-pointer group"
                style={{
                  backgroundColor: 'var(--hd-sidebar)',
                  border: '1px solid var(--hd-border)',
                }}
              >
                <div className="relative aspect-video w-full overflow-hidden bg-[#0E0F16]">
                  {failedImages[post.sharedVideo.videoId] ? (
                    <div
                      className="w-full h-full flex flex-col items-center justify-center gap-2 p-4 text-center"
                      style={{
                        background: `linear-gradient(135deg, ${post.sharedVideo.channelColor}33, #14151F)`,
                      }}
                    >
                      <Video className="w-8 h-8 text-[#A5A8FF]" />
                      <span className="text-xs font-medium text-[#C6C8D8]">
                        {post.sharedVideo.title}
                      </span>
                    </div>
                  ) : (
                    <img
                      src={post.sharedVideo.thumbnail}
                      alt={post.sharedVideo.title}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedImages((p) => ({
                          ...p,
                          [post.sharedVideo!.videoId]: true,
                        }))
                      }
                      className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="w-12 h-12 rounded-full bg-black/65 group-hover:bg-[#6366F1] text-white flex items-center justify-center transition-colors shadow-lg">
                      <Play className="w-5 h-5 fill-current ml-0.5" />
                    </span>
                  </div>
                  <div className="absolute bottom-2.5 right-2.5 px-2 py-0.5 rounded-md bg-black/80 text-white text-[11px] font-mono tabular-nums">
                    {post.sharedVideo.duration}
                  </div>
                </div>
                <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div
                      className="text-[14px] font-semibold leading-snug truncate"
                      style={{ color: 'var(--hd-text-primary)' }}
                    >
                      {post.sharedVideo.title}
                    </div>
                    <div
                      className="text-xs mt-0.5 flex items-center gap-1.5 truncate"
                      style={{ color: 'var(--hd-text-muted)' }}
                    >
                      <span>{post.sharedVideo.channel}</span>
                      <span aria-hidden="true">·</span>
                      <span>{post.sharedVideo.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{post.sharedVideo.views}</span>
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-[#818CF8] whitespace-nowrap shrink-0">
                    Watch →
                  </span>
                </div>
              </div>
            )}

            {/* Live Stream Announcement Embed */}
            {post.liveAnnouncement && (
              <div
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenWatchLive(post.liveAnnouncement!.streamId);
                }}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    e.stopPropagation();
                    onOpenWatchLive(post.liveAnnouncement!.streamId);
                  }
                }}
                className="mt-3 max-w-[640px] rounded-2xl overflow-hidden transition-colors hover:border-[#F87171]/60 cursor-pointer group"
                style={{
                  backgroundColor: 'var(--hd-sidebar)',
                  border: '1px solid var(--hd-border)',
                }}
              >
                <div className="relative aspect-video w-full overflow-hidden bg-[#0E0F16]">
                  {failedImages[`live-${post.id}`] ? (
                    <div
                      className="w-full h-full flex flex-col items-center justify-center gap-2 p-4 text-center"
                      style={{
                        background: `linear-gradient(135deg, ${post.liveAnnouncement.channelColor}33, #14151F)`,
                      }}
                    >
                      <Radio className="w-8 h-8 text-[#F87171]" />
                      <span className="text-xs font-medium text-[#C6C8D8]">
                        {post.liveAnnouncement.title}
                      </span>
                    </div>
                  ) : (
                    <img
                      src={post.liveAnnouncement.thumbnail}
                      alt={post.liveAnnouncement.title}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedImages((p) => ({ ...p, [`live-${post.id}`]: true }))
                      }
                      className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                  <div className="absolute top-2.5 left-2.5 flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-md bg-[#DC2626] text-white text-[11px] font-bold tracking-wide inline-flex items-center gap-1">
                      <Radio className="w-3 h-3" />
                      LIVE
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-black/75 text-white text-[11px] font-medium tabular-nums">
                      {formatCount(post.liveAnnouncement.viewers)} watching
                    </span>
                  </div>
                  <div className="absolute bottom-2.5 left-3 right-3 flex items-end justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-[14px] font-semibold text-white truncate">
                        {post.liveAnnouncement.title}
                      </div>
                      <div className="text-xs text-white/80 truncate mt-0.5">
                        {post.liveAnnouncement.channel} · {post.liveAnnouncement.category}
                      </div>
                    </div>
                    <span className="px-3 py-1.5 rounded-lg bg-[#6366F1] group-hover:bg-[#4F46E5] text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-colors">
                      Watch Live
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Quote Post Embed */}
            {quotedPost && quotedAuthor && (
              <div
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveThreadPostId(quotedPost.id);
                }}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    e.stopPropagation();
                    setActiveThreadPostId(quotedPost.id);
                  }
                }}
                className="mt-3 rounded-2xl p-3 transition-colors hover:border-[#6366F1]/50 cursor-pointer"
                style={{
                  backgroundColor: 'var(--hd-sidebar)',
                  border: '1px solid var(--hd-border)',
                }}
              >
                <div className="flex items-center gap-1.5 text-xs">
                  <Avatar
                    user={quotedAuthor}
                    size="xs"
                    statusBorderColor="var(--hd-sidebar)"
                  />
                  <span
                    className="font-semibold truncate"
                    style={{ color: 'var(--hd-text-primary)' }}
                  >
                    {quotedAuthor.displayName}
                  </span>
                  <span className="truncate" style={{ color: 'var(--hd-text-muted)' }}>
                    @{quotedAuthor.username}
                  </span>
                  <span aria-hidden="true" style={{ color: 'var(--hd-text-muted)' }}>
                    ·
                  </span>
                  <span className="tabular-nums shrink-0" style={{ color: 'var(--hd-text-muted)' }}>
                    {formatRelativeShort(quotedPost.timestamp)}
                  </span>
                </div>
                {quotedPost.content && (
                  <p
                    className="text-[13.5px] leading-relaxed mt-1.5 line-clamp-3"
                    style={{ color: 'var(--hd-text-secondary)' }}
                  >
                    {quotedPost.content}
                  </p>
                )}
              </div>
            )}

            {/* Full timestamp on thread detail view */}
            {options?.isDetail && (
              <div
                className="mt-3 pb-3 text-xs tabular-nums"
                style={{
                  color: 'var(--hd-text-muted)',
                  borderBottom: '1px solid var(--hd-border)',
                }}
              >
                {formatFullDateTime(post.timestamp)} · Huddle Global Feed
              </div>
            )}

            {/* Twitter Action Bar */}
            <div
              className="mt-2.5 flex items-center justify-between max-w-[520px] -ml-2"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Reply */}
              <button
                type="button"
                onClick={() => setActiveThreadPostId(post.id)}
                aria-label={`Reply (${replyCount})`}
                className="inline-flex items-center gap-1.5 px-2 py-1.5 rounded-full text-xs hover:bg-[#6366F1]/12 hover:text-[#818CF8] transition-colors cursor-pointer tabular-nums"
                style={{ color: 'var(--hd-text-muted)' }}
              >
                <MessageCircle className="w-4 h-4" />
                {replyCount > 0 && <span>{replyCount}</span>}
              </button>

              {/* Repost / Quote */}
              <div className="relative" onMouseDown={(e) => e.stopPropagation()}>
                <button
                  type="button"
                  onClick={() =>
                    setRepostMenuPostId((cur) => (cur === post.id ? null : post.id))
                  }
                  aria-label={`Repost (${post.repostedBy.length})`}
                  className={`inline-flex items-center gap-1.5 px-2 py-1.5 rounded-full text-xs transition-colors cursor-pointer tabular-nums ${
                    isReposted
                      ? 'text-[#34D399]'
                      : 'hover:bg-[#34D399]/12 hover:text-[#34D399]'
                  }`}
                  style={isReposted ? undefined : { color: 'var(--hd-text-muted)' }}
                >
                  <Repeat2 className="w-4 h-4" />
                  {post.repostedBy.length > 0 && <span>{post.repostedBy.length}</span>}
                </button>

                {repostMenuPostId === post.id && (
                  <div
                    role="menu"
                    className="absolute left-0 bottom-9 w-40 rounded-xl p-1.5 shadow-2xl z-30"
                    style={{
                      backgroundColor: 'var(--hd-elevated)',
                      border: '1px solid var(--hd-border)',
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onToggleRepost(post.id);
                        setRepostMenuPostId(null);
                      }}
                      className="w-full px-2.5 py-2 rounded-lg text-left text-xs font-medium hover:bg-white/[0.07] transition-colors cursor-pointer flex items-center gap-2"
                      style={{ color: 'var(--hd-text-primary)' }}
                    >
                      <Repeat2 className="w-3.5 h-3.5 text-[#34D399]" />
                      <span>{isReposted ? 'Undo Repost' : 'Repost'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        resetComposerAttachments();
                        setQuoteTarget(post);
                        setRepostMenuPostId(null);
                        setComposeModalOpen(true);
                      }}
                      className="w-full px-2.5 py-2 rounded-lg text-left text-xs font-medium hover:bg-white/[0.07] transition-colors cursor-pointer flex items-center gap-2"
                      style={{ color: 'var(--hd-text-primary)' }}
                    >
                      <Quote className="w-3.5 h-3.5 text-[#818CF8]" />
                      <span>Quote Post</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Like */}
              <button
                type="button"
                onClick={() => onToggleLike(post.id)}
                aria-label={`Like (${post.likedBy.length})`}
                className={`inline-flex items-center gap-1.5 px-2 py-1.5 rounded-full text-xs transition-colors cursor-pointer tabular-nums ${
                  isLiked
                    ? 'text-[#F43F5E]'
                    : 'hover:bg-[#F43F5E]/12 hover:text-[#F43F5E]'
                }`}
                style={isLiked ? undefined : { color: 'var(--hd-text-muted)' }}
              >
                <Heart className={`w-4 h-4 ${isLiked ? 'fill-current' : ''}`} />
                {post.likedBy.length > 0 && <span>{post.likedBy.length}</span>}
              </button>

              {/* Bookmark & Share */}
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    onToggleBookmark(post.id);
                    showToast(isBookmarked ? 'Removed from Bookmarks' : 'Added to Bookmarks');
                  }}
                  aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark post'}
                  className={`p-1.5 rounded-full transition-colors cursor-pointer ${
                    isBookmarked
                      ? 'text-[#818CF8]'
                      : 'hover:bg-[#6366F1]/12 hover:text-[#818CF8]'
                  }`}
                  style={isBookmarked ? undefined : { color: 'var(--hd-text-muted)' }}
                >
                  <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    copyText(`@${author.username}: ${post.content}`);
                    showToast('Copied post to clipboard');
                  }}
                  aria-label="Share post"
                  className="p-1.5 rounded-full hover:bg-[#6366F1]/12 hover:text-[#818CF8] transition-colors cursor-pointer"
                  style={{ color: 'var(--hd-text-muted)' }}
                >
                  <Share className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </article>
    );
  };

  const renderComposerBody = (isModal: boolean) => (
    <div className="flex items-start gap-3">
      <Avatar user={currentUser} size="md" statusBorderColor="var(--hd-canvas)" />
      <div className="flex-1 min-w-0">
        <textarea
          ref={isModal ? undefined : inlineTextareaRef}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          rows={isModal ? 4 : 2}
          placeholder="What's happening across Huddle?"
          className="w-full bg-transparent text-[15px] leading-relaxed resize-none focus:outline-none placeholder:text-[var(--hd-text-muted)]"
          style={{ color: 'var(--hd-text-primary)' }}
        />

        {/* Inline Poll Creator */}
        {pollOpen && (
          <div
            className="mt-2 rounded-2xl p-3 space-y-2"
            style={{
              backgroundColor: 'var(--hd-sidebar)',
              border: '1px solid var(--hd-border)',
            }}
          >
            <div className="flex items-center justify-between">
              <span
                className="text-xs font-semibold"
                style={{ color: 'var(--hd-text-secondary)' }}
              >
                Create Poll
              </span>
              <button
                type="button"
                onClick={() => setPollOpen(false)}
                className="text-xs text-[#F87171] hover:underline cursor-pointer"
              >
                Remove poll
              </button>
            </div>
            {pollChoices.map((choice, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <input
                  type="text"
                  value={choice}
                  maxLength={50}
                  onChange={(e) => {
                    const next = [...pollChoices];
                    next[idx] = e.target.value;
                    setPollChoices(next);
                  }}
                  placeholder={`Choice ${idx + 1}`}
                  className="flex-1 h-9 px-3 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-[#6366F1]"
                  style={{
                    backgroundColor: 'var(--hd-elevated)',
                    border: '1px solid var(--hd-border)',
                    color: 'var(--hd-text-primary)',
                  }}
                />
                {pollChoices.length > 2 && (
                  <button
                    type="button"
                    onClick={() =>
                      setPollChoices((prev) => prev.filter((_, i) => i !== idx))
                    }
                    aria-label="Remove choice"
                    className="p-1.5 rounded-lg hover:bg-white/[0.08] cursor-pointer"
                    style={{ color: 'var(--hd-text-muted)' }}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
            <div className="flex items-center justify-between gap-2 pt-1">
              {pollChoices.length < 4 ? (
                <button
                  type="button"
                  onClick={() => setPollChoices((prev) => [...prev, ''])}
                  className="text-xs font-semibold text-[#818CF8] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add choice</span>
                </button>
              ) : (
                <span />
              )}
              <select
                value={pollHours}
                onChange={(e) => setPollHours(Number(e.target.value))}
                aria-label="Poll duration"
                className="h-8 px-2.5 rounded-lg text-xs focus:outline-none cursor-pointer"
                style={{
                  backgroundColor: 'var(--hd-elevated)',
                  border: '1px solid var(--hd-border)',
                  color: 'var(--hd-text-primary)',
                }}
              >
                <option value={24}>1 day</option>
                <option value={72}>3 days</option>
                <option value={168}>7 days</option>
              </select>
            </div>
          </div>
        )}

        {/* Queued Server Message Preview */}
        {queuedServerMsg && (
          <div
            className="mt-2 rounded-2xl p-3 relative"
            style={{
              backgroundColor: 'var(--hd-sidebar)',
              border: '1px solid var(--hd-border)',
            }}
          >
            <button
              type="button"
              onClick={() => setQueuedServerMsg(null)}
              aria-label="Remove shared server message"
              className="absolute top-2.5 right-2.5 w-6 h-6 rounded-full bg-black/40 text-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
            <div className="text-xs font-semibold text-[#A5A8FF] pr-7">
              {queuedServerMsg.serverName} · #{queuedServerMsg.channelName}
            </div>
            <p
              className="text-xs mt-1 line-clamp-2"
              style={{ color: 'var(--hd-text-secondary)' }}
            >
              {queuedServerMsg.content}
            </p>
          </div>
        )}

        {/* Queued Watch Video Preview */}
        {queuedVideo && (
          <div
            className="mt-2 rounded-2xl p-2.5 flex items-center gap-3 relative"
            style={{
              backgroundColor: 'var(--hd-sidebar)',
              border: '1px solid var(--hd-border)',
            }}
          >
            <img
              src={queuedVideo.thumbnail}
              alt={queuedVideo.title}
              referrerPolicy="no-referrer"
              className="w-20 h-12 rounded-lg object-cover shrink-0"
            />
            <div className="min-w-0 flex-1 pr-6">
              <div
                className="text-xs font-semibold truncate"
                style={{ color: 'var(--hd-text-primary)' }}
              >
                {queuedVideo.title}
              </div>
              <div className="text-[11px] truncate" style={{ color: 'var(--hd-text-muted)' }}>
                Watch · {queuedVideo.channel} · {queuedVideo.duration}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setQueuedVideo(null)}
              aria-label="Remove shared video"
              className="absolute top-2 right-2 w-6 h-6 rounded-full bg-black/40 text-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Queued Live Stream Announcement Preview */}
        {queuedLive && (
          <div
            className="mt-2 rounded-2xl p-2.5 flex items-center gap-3 relative"
            style={{
              backgroundColor: 'var(--hd-sidebar)',
              border: '1px solid var(--hd-border)',
            }}
          >
            <img
              src={queuedLive.thumbnail}
              alt={queuedLive.title}
              referrerPolicy="no-referrer"
              className="w-20 h-12 rounded-lg object-cover shrink-0"
            />
            <div className="min-w-0 flex-1 pr-6">
              <div className="flex items-center gap-1.5">
                <span className="px-1.5 py-0.5 rounded bg-[#DC2626] text-white text-[10px] font-bold">
                  LIVE
                </span>
                <span
                  className="text-xs font-semibold truncate"
                  style={{ color: 'var(--hd-text-primary)' }}
                >
                  {queuedLive.title}
                </span>
              </div>
              <div className="text-[11px] truncate mt-0.5" style={{ color: 'var(--hd-text-muted)' }}>
                {queuedLive.channel} · {queuedLive.category}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setQueuedLive(null)}
              aria-label="Remove live announcement"
              className="absolute top-2 right-2 w-6 h-6 rounded-full bg-black/40 text-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Queued Uploaded Images */}
        {queuedImages.length > 0 && (
          <div className="mt-2 relative rounded-2xl overflow-hidden border border-white/[0.08]">
            <img
              src={queuedImages[0].url}
              alt={queuedImages[0].alt}
              className="w-full max-h-56 object-cover"
            />
            <button
              type="button"
              onClick={() => setQueuedImages([])}
              aria-label="Remove image"
              className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/65 text-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Queued Quote Post */}
        {quoteTarget && (
          <div
            className="mt-2 rounded-2xl p-3 relative"
            style={{
              backgroundColor: 'var(--hd-sidebar)',
              border: '1px solid var(--hd-border)',
            }}
          >
            <button
              type="button"
              onClick={() => setQuoteTarget(null)}
              aria-label="Remove quote"
              className="absolute top-2 right-2 w-6 h-6 rounded-full bg-black/40 text-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
            <div className="text-xs font-semibold pr-6" style={{ color: 'var(--hd-text-primary)' }}>
              Quoting @{users[quoteTarget.authorId]?.username || 'member'}
            </div>
            <p
              className="text-xs mt-1 line-clamp-2"
              style={{ color: 'var(--hd-text-secondary)' }}
            >
              {quoteTarget.content}
            </p>
          </div>
        )}

        {/* Composer Action Toolbar */}
        <div
          className="mt-3 pt-2.5 flex items-center justify-between gap-2 flex-wrap"
          style={{ borderTop: '1px solid var(--hd-border)' }}
        >
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="Add image"
              aria-label="Add image"
              className="w-9 h-9 rounded-full flex items-center justify-center text-[#818CF8] hover:bg-[#6366F1]/15 transition-colors cursor-pointer"
            >
              <ImagePlus className="w-[18px] h-[18px]" />
            </button>
            <button
              type="button"
              onClick={() => {
                setPollOpen((v) => !v);
                setQueuedImages([]);
              }}
              title="Create poll"
              aria-label="Create poll"
              className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                pollOpen
                  ? 'bg-[#6366F1] text-white'
                  : 'text-[#818CF8] hover:bg-[#6366F1]/15'
              }`}
            >
              <BarChart2 className="w-[18px] h-[18px]" />
            </button>
            <button
              type="button"
              onClick={() => {
                if (!selectedPickerServerId && servers[0]) {
                  setSelectedPickerServerId(servers[0].id);
                }
                setServerPickerOpen(true);
              }}
              title="Share server message"
              aria-label="Share server message"
              className={`h-9 px-2.5 rounded-full flex items-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                queuedServerMsg
                  ? 'bg-[#6366F1] text-white'
                  : 'text-[#818CF8] hover:bg-[#6366F1]/15'
              }`}
            >
              <Hash className="w-4 h-4" />
              <span className="hidden sm:inline">Server</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setWatchPickerTab('videos');
                setWatchPickerOpen(true);
              }}
              title="Share Watch video or announce live stream"
              aria-label="Share Watch video or announce live stream"
              className={`h-9 px-2.5 rounded-full flex items-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                queuedVideo || queuedLive
                  ? 'bg-[#6366F1] text-white'
                  : 'text-[#818CF8] hover:bg-[#6366F1]/15'
              }`}
            >
              <Tv className="w-4 h-4" />
              <span className="hidden sm:inline">Watch / Live</span>
            </button>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {draft.length > 0 && (
              <span
                className={`text-xs font-mono tabular-nums ${
                  remainingChars < 0
                    ? 'text-[#F87171]'
                    : remainingChars <= 20
                    ? 'text-[#F5A524]'
                    : 'text-[var(--hd-text-muted)]'
                }`}
              >
                {remainingChars}
              </span>
            )}
            <button
              type="button"
              disabled={!canSubmitPost}
              onClick={handlePublishPost}
              className="h-9 px-4 rounded-full bg-[#6366F1] hover:bg-[#4F46E5] disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
            >
              Post
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  const navItems: {
    id: FeedNavTab;
    label: string;
    icon: React.ReactNode;
    badge?: number;
  }[] = [
    { id: 'home', label: 'Home', icon: <Home className="w-5 h-5" /> },
    { id: 'explore', label: 'Explore', icon: <Compass className="w-5 h-5" /> },
    {
      id: 'notifications',
      label: 'Notifications',
      icon: <Newspaper className="w-5 h-5" />,
      badge: unreadNotifications,
    },
    { id: 'bookmarks', label: 'Bookmarks', icon: <Bookmark className="w-5 h-5" /> },
    { id: 'profile', label: 'Profile', icon: <UserIcon className="w-5 h-5" /> },
  ];

  const myFeedPostsCount = topLevelPosts.filter((p) => p.authorId === currentUser.id).length;
  const followerEstimates = feedFollowingIds.length + 2;

  return (
    <div
      className="absolute inset-0 z-30 flex flex-col overflow-hidden"
      style={{
        backgroundColor: 'var(--hd-canvas)',
        color: 'var(--hd-text-primary)',
      }}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleImageUpload}
      />

      {/* Full-Page Top Header Bar (matching Watch & Discover) */}
      <header
        className="h-14 px-4 sm:px-6 flex items-center justify-between gap-4 shrink-0"
        style={{
          backgroundColor: 'var(--hd-sidebar)',
          borderBottom: '1px solid var(--hd-border)',
        }}
      >
        {/* Left: Back + Brand */}
        <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            aria-label="Back to Huddle"
            className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-semibold hover:bg-[var(--hd-surface-hover)] transition-colors cursor-pointer"
            style={{ color: 'var(--hd-text-secondary)' }}
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>

          <span
            className="w-[1px] h-5 shrink-0"
            style={{ backgroundColor: 'var(--hd-border)' }}
          />

          <button
            type="button"
            onClick={() => {
              setActiveThreadPostId(null);
              setActiveHashtag(null);
              setNavTab('home');
            }}
            className="flex items-center gap-2 cursor-pointer"
          >
            <span
              className="w-7 h-6 rounded-md flex items-center justify-center text-white shrink-0"
              style={{ background: 'linear-gradient(135deg, #6366F1, #7C5CFF)' }}
            >
              <Newspaper className="w-3.5 h-3.5" />
            </span>
            <span className="font-display font-bold text-[15px] tracking-tight whitespace-nowrap">
              Global Feed
            </span>
          </button>
        </div>

        {/* Center: Search Bar */}
        <div className="flex-1 max-w-xl hidden sm:flex items-center">
          <div
            className="flex-1 flex items-center gap-2 px-3.5 h-9 rounded-full"
            style={{
              backgroundColor: 'var(--hd-rail)',
              border: '1px solid var(--hd-border)',
            }}
          >
            <Search className="w-4 h-4 shrink-0" style={{ color: 'var(--hd-text-muted)' }} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (e.target.value.trim() && navTab !== 'explore') {
                  setNavTab('explore');
                  setActiveThreadPostId(null);
                }
              }}
              placeholder="Search Global Feed, #tags, servers, or Watch"
              className="flex-1 bg-transparent text-xs sm:text-[13px] focus:outline-none min-w-0"
              style={{ color: 'var(--hd-text-primary)' }}
            />
            {(searchQuery || activeHashtag) && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setActiveHashtag(null);
                }}
                aria-label="Clear search"
                className="p-0.5 rounded hover:bg-[var(--hd-surface-hover)] cursor-pointer"
                style={{ color: 'var(--hd-text-muted)' }}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Right: New Post + ESC Close */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setComposeModalOpen(true)}
            className="h-9 px-3.5 rounded-lg flex items-center gap-1.5 text-xs font-semibold bg-[#6366F1] hover:bg-[#4F46E5] text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Post</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Global Feed"
            className="hidden sm:flex items-center gap-1.5 px-2.5 h-9 rounded-lg hover:bg-[var(--hd-surface-hover)] transition-colors cursor-pointer"
            style={{ color: 'var(--hd-text-muted)' }}
          >
            <span
              className="text-[10px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded"
              style={{
                backgroundColor: 'var(--hd-elevated)',
                border: '1px solid var(--hd-border)',
              }}
            >
              ESC
            </span>
            <X className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main 3-Column Twitter Feed Body */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* Left Twitter-Style Navigation Column */}
        <aside
          aria-label="Global Feed navigation"
          className="hidden sm:flex flex-col justify-between w-[72px] lg:w-56 shrink-0 h-full px-2.5 lg:px-3 py-4"
          style={{
            backgroundColor: 'var(--hd-sidebar)',
            borderRight: '1px solid var(--hd-border)',
          }}
        >
          <div className="space-y-1.5">
            <nav className="space-y-1">
              {navItems.map((item) => {
                const active = navTab === item.id && !activeThreadPostId;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveThreadPostId(null);
                      setNavTab(item.id);
                      if (item.id !== 'explore') setActiveHashtag(null);
                    }}
                    aria-label={item.label}
                    className={`w-full h-11 px-3 rounded-xl flex items-center justify-center lg:justify-start gap-3.5 text-[14.5px] transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'font-bold bg-[var(--hd-elevated)] text-[var(--hd-text-primary)]'
                        : 'font-medium text-[var(--hd-text-secondary)] hover:bg-[var(--hd-surface-hover)] hover:text-[var(--hd-text-primary)]'
                    }`}
                  >
                    <span className="relative shrink-0">
                      {item.icon}
                      {item.badge && item.badge > 0 ? (
                        <span className="absolute -top-1.5 -right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-[#6366F1] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                          {item.badge}
                        </span>
                      ) : null}
                    </span>
                    <span className="hidden lg:inline">{item.label}</span>
                  </button>
                );
              })}
            </nav>

            <div className="pt-3 px-0.5 lg:px-1">
              <button
                type="button"
                onClick={() => setComposeModalOpen(true)}
                aria-label="New Post"
                className="w-full h-11 rounded-full bg-[#6366F1] hover:bg-[#4F46E5] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-sm"
              >
                <Plus className="w-4 h-4 lg:hidden" />
                <span className="hidden lg:inline">Post</span>
              </button>
            </div>
          </div>

          {/* Bottom Current User Quick Card */}
          <button
            type="button"
            onClick={() => onSelectUser(currentUser)}
            className="w-full p-2 rounded-xl flex items-center justify-center lg:justify-start gap-2.5 hover:bg-[var(--hd-surface-hover)] transition-colors cursor-pointer text-left"
          >
            <Avatar
              user={currentUser}
              size="sm"
              showStatus
              statusBorderColor="var(--hd-sidebar)"
            />
            <div className="hidden lg:block min-w-0 flex-1">
              <div
                className="text-xs font-semibold truncate"
                style={{ color: 'var(--hd-text-primary)' }}
              >
                {currentUser.displayName}
              </div>
              <div className="text-[11px] truncate" style={{ color: 'var(--hd-text-muted)' }}>
                @{currentUser.username}
              </div>
            </div>
          </button>
        </aside>

        {/* Center Timeline Column */}
        <section className="flex-1 min-w-0 h-full flex flex-col">
          {/* Sticky Subheader */}
          <div
            className="shrink-0 backdrop-blur-md z-20"
            style={{
              backgroundColor: 'color-mix(in srgb, var(--hd-canvas) 88%, transparent)',
              borderBottom: '1px solid var(--hd-border)',
            }}
          >
            {activeThreadPost ? (
              <div className="h-12 px-4 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setActiveThreadPostId(null)}
                  aria-label="Back to timeline"
                  className="w-8 h-8 -ml-1.5 rounded-full flex items-center justify-center hover:bg-[var(--hd-surface-hover)] transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <h1 className="font-display font-bold text-[15px]">Post</h1>
              </div>
          ) : navTab === 'home' ? (
            <div className="grid grid-cols-2 h-12">
              {(
                [
                  { id: 'for-you', label: 'For You' },
                  { id: 'following', label: 'Following' },
                ] as const
              ).map((tab) => {
                const active = timelineMode === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setTimelineMode(tab.id)}
                    className="relative flex items-center justify-center text-[13.5px] font-semibold hover:bg-white/[0.03] transition-colors cursor-pointer whitespace-nowrap"
                    style={{
                      color: active ? 'var(--hd-text-primary)' : 'var(--hd-text-muted)',
                    }}
                  >
                    <span>{tab.label}</span>
                    {active && (
                      <span className="absolute bottom-0 w-14 h-[3px] rounded-full bg-[#6366F1]" />
                    )}
                  </button>
                );
              })}
            </div>
          ) : navTab === 'explore' ? (
            <div className="px-4 py-2.5 flex items-center justify-between gap-3 min-h-[48px]">
              <div className="flex items-center gap-2 min-w-0">
                <h1 className="font-display font-bold text-[15px] shrink-0">Explore</h1>
                {activeHashtag && (
                  <button
                    type="button"
                    onClick={() => setActiveHashtag(null)}
                    className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#6366F1]/20 text-[#A5A8FF] inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>{activeHashtag}</span>
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>

              {/* Mobile-only search input (desktop uses top header search bar) */}
              <div
                className="flex sm:hidden flex-1 items-center gap-2 px-3 h-9 rounded-full max-w-xs"
                style={{
                  backgroundColor: 'var(--hd-elevated)',
                  border: '1px solid var(--hd-border)',
                }}
              >
                <Search className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--hd-text-muted)' }} />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search Global Feed..."
                  className="flex-1 bg-transparent text-xs focus:outline-none min-w-0"
                  style={{ color: 'var(--hd-text-primary)' }}
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="cursor-pointer"
                    style={{ color: 'var(--hd-text-muted)' }}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <span className="hidden sm:inline text-xs tabular-nums" style={{ color: 'var(--hd-text-muted)' }}>
                {visiblePosts.length} {visiblePosts.length === 1 ? 'post' : 'posts'}
              </span>
            </div>
          ) : navTab === 'notifications' ? (
            <div className="h-12 px-4 flex items-center justify-between">
              <h1 className="font-display font-bold text-[15px]">Notifications</h1>
              <button
                type="button"
                onClick={() => {
                  onMarkNotificationsRead();
                  showToast('All notifications marked read');
                }}
                className="text-xs font-medium text-[#818CF8] hover:underline cursor-pointer"
              >
                Mark all read
              </button>
            </div>
          ) : navTab === 'bookmarks' ? (
            <div className="h-12 px-4 flex items-center justify-between">
              <h1 className="font-display font-bold text-[15px]">Bookmarks</h1>
              <span className="text-xs tabular-nums" style={{ color: 'var(--hd-text-muted)' }}>
                {visiblePosts.length} saved
              </span>
            </div>
          ) : (
            <div className="h-12 px-4 flex items-center justify-between">
              <div>
                <h1 className="font-display font-bold text-[15px] leading-tight">
                  {currentUser.displayName}
                </h1>
                <div className="text-[11px] tabular-nums" style={{ color: 'var(--hd-text-muted)' }}>
                  {myFeedPostsCount} posts
                </div>
              </div>
              <button
                type="button"
                onClick={() => onSelectUser(currentUser)}
                className="px-3 py-1.5 rounded-full text-xs font-semibold hover:bg-[var(--hd-surface-hover)] transition-colors cursor-pointer"
                style={{ border: '1px solid var(--hd-border)' }}
              >
                Open Full Profile
              </button>
            </div>
          )}
        </div>

        {/* Scrollable Feed Body */}
        <div
          ref={feedScrollRef}
          onScroll={(e) => {
            const top = e.currentTarget.scrollTop;
            scrollTopRef.current = top;
            onStateChange?.({
              navTab,
              timelineMode,
              profileTab,
              activeThreadPostId,
              activeHashtag,
              searchQuery,
              draft,
              scrollTop: top,
            });
          }}
          className="flex-1 min-h-0 overflow-y-auto hd-scroll"
        >
          {activeThreadPost ? (
            <div>
              {renderPostRow(activeThreadPost, { isDetail: true })}

              {/* Reply Composer */}
              <form
                onSubmit={handleSendReply}
                className="px-4 py-3 flex items-start gap-3"
                style={{ borderBottom: '1px solid var(--hd-border)' }}
              >
                <Avatar
                  user={currentUser}
                  size="sm"
                  statusBorderColor="var(--hd-canvas)"
                />
                <div className="flex-1 min-w-0 flex items-center gap-2">
                  <input
                    type="text"
                    value={replyDraft}
                    onChange={(e) => setReplyDraft(e.target.value)}
                    placeholder="Post your reply"
                    className="flex-1 bg-transparent text-sm py-1.5 focus:outline-none placeholder:text-[var(--hd-text-muted)]"
                    style={{ color: 'var(--hd-text-primary)' }}
                  />
                  <button
                    type="submit"
                    disabled={!replyDraft.trim()}
                    className="h-8 px-4 rounded-full bg-[#6366F1] hover:bg-[#4F46E5] disabled:opacity-45 text-white text-xs font-bold transition-colors cursor-pointer shrink-0"
                  >
                    Reply
                  </button>
                </div>
              </form>

              {/* Replies List */}
              {activeThreadReplies.length === 0 ? (
                <div
                  className="py-12 text-center text-xs"
                  style={{ color: 'var(--hd-text-muted)' }}
                >
                  No replies yet. Start the conversation above.
                </div>
              ) : (
                activeThreadReplies.map((reply) => renderPostRow(reply))
              )}
            </div>
          ) : navTab === 'notifications' ? (
            <div>
              {feedNotifications.length === 0 ? (
                <div
                  className="py-16 text-center text-xs"
                  style={{ color: 'var(--hd-text-muted)' }}
                >
                  No notifications yet.
                </div>
              ) : (
                feedNotifications.map((notif) => {
                  const actor = users[notif.actorId];
                  if (!actor) return null;
                  const targetPost = notif.postId ? postById.get(notif.postId) : undefined;
                  return (
                    <div
                      key={notif.id}
                      onClick={() => {
                        if (targetPost) setActiveThreadPostId(targetPost.id);
                        else onSelectUser(actor);
                      }}
                      className="px-4 py-3.5 flex items-start gap-3 hover:bg-white/[0.02] transition-colors cursor-pointer"
                      style={{ borderBottom: '1px solid var(--hd-border)' }}
                    >
                      <div className="w-8 flex justify-end pt-1 shrink-0">
                        {notif.type === 'like' ? (
                          <Heart className="w-4 h-4 text-[#F43F5E] fill-current" />
                        ) : notif.type === 'repost' ? (
                          <Repeat2 className="w-4 h-4 text-[#34D399]" />
                        ) : notif.type === 'reply' ? (
                          <MessageCircle className="w-4 h-4 text-[#818CF8]" />
                        ) : (
                          <Users className="w-4 h-4 text-[#A5A8FF]" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <Avatar
                            user={actor}
                            size="xs"
                            statusBorderColor="var(--hd-canvas)"
                          />
                          <span className="text-xs">
                            <strong className="font-semibold">{actor.displayName}</strong>{' '}
                            <span style={{ color: 'var(--hd-text-secondary)' }}>
                              {notif.type === 'like'
                                ? 'liked your post'
                                : notif.type === 'repost'
                                ? 'reposted your post'
                                : notif.type === 'reply'
                                ? 'replied to your thread'
                                : 'started following you'}
                            </span>
                          </span>
                          <span
                            className="text-xs ml-auto tabular-nums shrink-0"
                            style={{ color: 'var(--hd-text-muted)' }}
                          >
                            {formatRelativeShort(notif.timestamp)}
                          </span>
                        </div>
                        {notif.preview && (
                          <p
                            className="text-xs mt-1.5 line-clamp-2"
                            style={{ color: 'var(--hd-text-muted)' }}
                          >
                            {notif.preview}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          ) : (
            <>
              {/* Profile Hero when on Profile tab */}
              {navTab === 'profile' && (
                <div style={{ borderBottom: '1px solid var(--hd-border)' }}>
                  {/* Atmospheric Gradient Banner */}
                  <div
                    className="h-36 sm:h-44 w-full relative overflow-hidden"
                    style={{
                      background: `radial-gradient(circle at 20% 25%, ${
                        currentUser.avatarColor
                      }38 0%, transparent 55%), linear-gradient(180deg, ${
                        currentUser.bannerColor || '#2c2548'
                      } 0%, var(--hd-sidebar) 100%)`,
                    }}
                  >
                    <div
                      className="absolute inset-x-0 bottom-0 h-16 pointer-events-none"
                      style={{
                        background:
                          'linear-gradient(180deg, transparent 0%, color-mix(in srgb, var(--hd-canvas) 65%, transparent) 100%)',
                      }}
                    />
                  </div>

                  <div className="px-5 pb-4">
                    {/* Avatar + Right Actions / Sparks */}
                    <div className="flex items-end justify-between gap-3 -mt-12 sm:-mt-14 mb-3 relative z-10">
                      <div className="relative shrink-0">
                        <div
                          className="w-24 h-24 sm:w-28 sm:h-28 rounded-full overflow-hidden flex items-center justify-center font-display font-bold text-3xl text-white select-none"
                          style={{
                            backgroundColor: currentUser.avatarColor,
                            border: '4px solid var(--hd-canvas)',
                            boxShadow: `0 0 28px ${currentUser.avatarColor}45`,
                          }}
                        >
                          {currentUser.avatarUrl ? (
                            <img
                              src={currentUser.avatarUrl}
                              alt={currentUser.displayName}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <span>{currentUser.initials.slice(0, 2)}</span>
                          )}
                        </div>
                        <span
                          className="absolute bottom-1 right-1 w-5 h-5 rounded-full"
                          style={{
                            backgroundColor:
                              currentUser.status === 'online'
                                ? 'var(--hd-online)'
                                : currentUser.status === 'idle'
                                ? 'var(--hd-idle)'
                                : currentUser.status === 'dnd'
                                ? 'var(--hd-dnd)'
                                : 'var(--hd-offline)',
                            border: '3.5px solid var(--hd-canvas)',
                          }}
                        />
                      </div>

                      <div className="flex items-center gap-2 flex-wrap justify-end pb-1">
                        {typeof currentUser.sparks === 'number' && (
                          <div
                            title={`${currentUser.sparks.toLocaleString()} Sparks`}
                            className="hidden sm:inline-flex items-center gap-1.5 px-3 h-9 rounded-full text-xs font-semibold tabular-nums"
                            style={{
                              backgroundColor: 'var(--hd-sidebar)',
                              border: '1px solid rgba(124,92,255,0.3)',
                            }}
                          >
                            <span
                              className="w-3 h-3 rounded-full shrink-0"
                              style={{
                                background:
                                  'radial-gradient(circle at 35% 30%, #E9D5FF, #818CF8 50%, #4338CA)',
                              }}
                            />
                            <span>{currentUser.sparks.toLocaleString()}</span>
                            <span style={{ color: 'var(--hd-text-muted)' }}>Sparks</span>
                          </div>
                        )}
                        <button
                          type="button"
                          onClick={() => onSelectUser(currentUser)}
                          className="px-4 h-9 rounded-full text-xs font-semibold hover:bg-[var(--hd-surface-hover)] transition-colors cursor-pointer"
                          style={{
                            backgroundColor: 'var(--hd-elevated)',
                            border: '1px solid var(--hd-border)',
                          }}
                        >
                          View Huddle Card
                        </button>
                      </div>
                    </div>

                    {/* Display Name, Guild Tag & Handle */}
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2
                        className="font-display font-bold text-xl sm:text-2xl leading-tight"
                        style={{ color: currentUser.nameColor || 'var(--hd-text-primary)' }}
                      >
                        {currentUser.displayName}
                      </h2>
                      {currentUser.serverTag && (
                        <span
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold tracking-wide"
                          style={{
                            backgroundColor: 'rgba(99, 102, 241, 0.16)',
                            border: '1px solid rgba(99, 102, 241, 0.35)',
                            color: '#A5A8FF',
                          }}
                        >
                          {currentUser.serverTag.code}
                        </span>
                      )}
                    </div>

                    <div
                      className="text-xs sm:text-[13px] mt-0.5 flex items-center gap-1.5 flex-wrap"
                      style={{ color: 'var(--hd-text-muted)' }}
                    >
                      <span>@{currentUser.username}</span>
                      {currentUser.pronouns && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{currentUser.pronouns}</span>
                        </>
                      )}
                    </div>

                    {/* Custom Status Pill */}
                    {currentUser.customStatus && (
                      <div
                        className="mt-3 inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs"
                        style={{
                          backgroundColor: 'var(--hd-sidebar)',
                          border: '1px solid var(--hd-border)',
                          color: 'var(--hd-text-secondary)',
                        }}
                      >
                        <Sparkles className="w-3.5 h-3.5 text-[#F5A524] shrink-0" />
                        <span>{currentUser.customStatus}</span>
                      </div>
                    )}

                    {/* Bio */}
                    {currentUser.bio && (
                      <p
                        className="text-[14.5px] mt-3 leading-relaxed max-w-2xl"
                        style={{ color: 'var(--hd-text-primary)' }}
                      >
                        {currentUser.bio}
                      </p>
                    )}

                    {/* Metadata Line */}
                    <div
                      className="mt-3 flex items-center gap-4 flex-wrap text-xs"
                      style={{ color: 'var(--hd-text-muted)' }}
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 shrink-0" />
                        <span>Joined Huddle {currentUser.huddleJoinedAt || currentUser.joinedAt}</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5 shrink-0" />
                        <span>Active in {servers.length} servers</span>
                      </span>
                    </div>

                    {/* Stats Strip */}
                    <div className="mt-3 flex items-center gap-5 flex-wrap text-[13px] tabular-nums">
                      <span>
                        <strong className="font-bold" style={{ color: 'var(--hd-text-primary)' }}>
                          {feedFollowingIds.length}
                        </strong>{' '}
                        <span style={{ color: 'var(--hd-text-muted)' }}>Following</span>
                      </span>
                      <span>
                        <strong className="font-bold" style={{ color: 'var(--hd-text-primary)' }}>
                          {currentUser.followersCount || followerEstimates}
                        </strong>{' '}
                        <span style={{ color: 'var(--hd-text-muted)' }}>Followers</span>
                      </span>
                      {currentUser.subscribersCount && (
                        <span>
                          <strong className="font-bold" style={{ color: 'var(--hd-text-primary)' }}>
                            {currentUser.subscribersCount}
                          </strong>{' '}
                          <span style={{ color: 'var(--hd-text-muted)' }}>Subscribers</span>
                        </span>
                      )}
                      <span>
                        <strong className="font-bold" style={{ color: 'var(--hd-text-primary)' }}>
                          {myFeedPostsCount}
                        </strong>{' '}
                        <span style={{ color: 'var(--hd-text-muted)' }}>Posts</span>
                      </span>
                    </div>
                  </div>

                  {/* Twitter-style Profile Sub-tabs */}
                  <div
                    className="grid grid-cols-4 h-11"
                    style={{ borderTop: '1px solid var(--hd-border)' }}
                  >
                    {(
                      [
                        { id: 'posts', label: 'Posts' },
                        { id: 'replies', label: 'Replies' },
                        { id: 'media', label: 'Watch & Media' },
                        { id: 'likes', label: 'Likes' },
                      ] as const
                    ).map((pt) => {
                      const active = profileTab === pt.id;
                      return (
                        <button
                          key={pt.id}
                          type="button"
                          onClick={() => setProfileTab(pt.id)}
                          className="relative flex items-center justify-center text-xs sm:text-[13px] font-semibold hover:bg-white/[0.03] transition-colors cursor-pointer whitespace-nowrap"
                          style={{
                            color: active ? 'var(--hd-text-primary)' : 'var(--hd-text-muted)',
                          }}
                        >
                          <span>{pt.label}</span>
                          {active && (
                            <span className="absolute bottom-0 w-14 h-[3px] rounded-full bg-[#6366F1]" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Inline Composer on Home */}
              {navTab === 'home' && (
                <div
                  className="px-4 py-3.5"
                  style={{ borderBottom: '1px solid var(--hd-border)' }}
                >
                  {renderComposerBody(false)}
                </div>
              )}

              {/* Posts Feed */}
              {visiblePosts.length === 0 ? (
                <div className="py-16 px-6 text-center space-y-2.5 max-w-sm mx-auto">
                  <Newspaper
                    className="w-8 h-8 mx-auto opacity-50"
                    style={{ color: 'var(--hd-text-muted)' }}
                  />
                  <h3 className="font-display font-semibold text-base">
                    {navTab === 'bookmarks'
                      ? 'No bookmarked posts yet'
                      : navTab === 'profile'
                      ? profileTab === 'replies'
                        ? 'No replies yet'
                        : profileTab === 'media'
                        ? 'No Watch drops or media yet'
                        : profileTab === 'likes'
                        ? 'No liked posts yet'
                        : 'No posts yet'
                      : timelineMode === 'following' && navTab === 'home'
                      ? 'Your Following timeline is quiet'
                      : 'No matching posts found'}
                  </h3>
                  <p className="text-xs leading-relaxed" style={{ color: 'var(--hd-text-muted)' }}>
                    {navTab === 'bookmarks'
                      ? 'Save polls, Watch drops, or server highlights to revisit anytime.'
                      : navTab === 'profile'
                      ? 'Posts, Watch shares, server highlights, and likes you interact with will show up here.'
                      : 'Follow members across Huddle or switch back to For You to see community updates.'}
                  </p>
                  {navTab === 'home' && timelineMode === 'following' && (
                    <button
                      type="button"
                      onClick={() => setTimelineMode('for-you')}
                      className="px-4 py-2 rounded-full bg-[#6366F1] text-white text-xs font-semibold cursor-pointer"
                    >
                      Browse For You
                    </button>
                  )}
                </div>
              ) : (
                visiblePosts.map((post) => renderPostRow(post))
              )}
            </>
          )}
        </div>

        {/* Mobile Bottom Nav */}
        <div
          className="flex sm:hidden items-center justify-around h-12 shrink-0"
          style={{
            backgroundColor: 'var(--hd-sidebar)',
            borderTop: '1px solid var(--hd-border)',
          }}
        >
          {navItems.map((item) => {
            const active = navTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveThreadPostId(null);
                  setNavTab(item.id);
                }}
                aria-label={item.label}
                className="p-2 rounded-lg relative"
                style={{
                  color: active ? '#818CF8' : 'var(--hd-text-muted)',
                }}
              >
                {item.icon}
              </button>
            );
          })}
        </div>
      </section>

      {/* Right Discovery & Live Sidebar */}
      <aside
        className="hidden lg:flex flex-col w-[300px] xl:w-[340px] shrink-0 h-full overflow-y-auto hd-scroll px-4 py-4 gap-4"
        style={{
          backgroundColor: 'var(--hd-sidebar)',
          borderLeft: '1px solid var(--hd-border)',
        }}
      >
        {/* Live Now on Watch */}
        <div
          className="rounded-2xl p-4 space-y-3"
          style={{
            backgroundColor: 'var(--hd-elevated)',
            border: '1px solid var(--hd-border)',
          }}
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-[15px]">Live on Watch</h2>
            <button
              type="button"
              onClick={() => {
                setWatchPickerTab('announce');
                setWatchPickerOpen(true);
              }}
              className="text-xs font-semibold text-[#818CF8] hover:underline cursor-pointer"
            >
              Announce Live
            </button>
          </div>
          <div className="space-y-3">
            {SEEDED_LIVE_STREAMS.slice(0, 3).map((stream) => (
              <button
                key={stream.id}
                type="button"
                onClick={() => onOpenWatchLive(stream.id)}
                className="w-full flex items-center gap-2.5 text-left group cursor-pointer"
              >
                <div className="relative w-14 h-9 rounded-lg overflow-hidden shrink-0 bg-[#0E0F16]">
                  <img
                    src={stream.thumbnail}
                    alt={stream.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div
                    className="text-xs font-semibold truncate group-hover:underline"
                    style={{ color: 'var(--hd-text-primary)' }}
                  >
                    {stream.channel}
                  </div>
                  <div className="text-[11px] truncate" style={{ color: 'var(--hd-text-muted)' }}>
                    {stream.category} · {formatCount(stream.viewers)} watching
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Trending Topics */}
        <div
          className="rounded-2xl p-4 space-y-3"
          style={{
            backgroundColor: 'var(--hd-elevated)',
            border: '1px solid var(--hd-border)',
          }}
        >
          <h2 className="font-display font-bold text-[15px]">Trending in Huddle</h2>
          <div className="space-y-2.5">
            {trendingTags.map(({ tag, count }) => (
              <button
                key={tag}
                type="button"
                onClick={() => openHashtagFilter(tag)}
                className="w-full text-left group cursor-pointer flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div
                    className="text-[13.5px] font-semibold group-hover:text-[#818CF8] transition-colors truncate"
                    style={{ color: 'var(--hd-text-primary)' }}
                  >
                    {tag}
                  </div>
                  <div className="text-[11.5px] tabular-nums" style={{ color: 'var(--hd-text-muted)' }}>
                    {count} {count === 1 ? 'post' : 'posts'} across servers
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Who to Follow */}
        <div
          className="rounded-2xl p-4 space-y-3"
          style={{
            backgroundColor: 'var(--hd-elevated)',
            border: '1px solid var(--hd-border)',
          }}
        >
          <h2 className="font-display font-bold text-[15px]">Who to follow</h2>
          <div className="space-y-3">
            {suggestedUsers.map((u) => {
              const isFollowing = feedFollowingIds.includes(u.id);
              return (
                <div key={u.id} className="flex items-center justify-between gap-2.5">
                  <button
                    type="button"
                    onClick={() => onSelectUser(u)}
                    className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer group"
                  >
                    <Avatar
                      user={u}
                      size="sm"
                      showStatus
                      statusBorderColor="var(--hd-elevated)"
                    />
                    <div className="min-w-0">
                      <div
                        className="text-xs font-semibold truncate group-hover:underline"
                        style={{ color: 'var(--hd-text-primary)' }}
                      >
                        {u.displayName}
                      </div>
                      <div
                        className="text-[11px] truncate"
                        style={{ color: 'var(--hd-text-muted)' }}
                      >
                        @{u.username}
                      </div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleFollow(u.id)}
                    className={`h-8 px-3.5 rounded-full text-xs font-semibold transition-colors cursor-pointer shrink-0 ${
                      isFollowing
                        ? 'bg-[var(--hd-surface-hover)] text-[var(--hd-text-primary)] hover:bg-[#F87171]/15 hover:text-[#F87171]'
                        : 'bg-[#F5F6FA] text-[#0E0F16] hover:bg-white'
                    }`}
                  >
                    {isFollowing ? 'Following' : 'Follow'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </aside>
      </div>

      {/* Compose Post Modal */}
      {composeModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center pt-16 p-4 bg-black/70 backdrop-blur-[2px]"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setComposeModalOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Create Global Feed post"
            className="w-full max-w-[560px] rounded-2xl p-4 shadow-2xl"
            style={{
              backgroundColor: 'var(--hd-canvas)',
              border: '1px solid var(--hd-border)',
            }}
          >
            <div className="flex items-center justify-between mb-3">
              <button
                type="button"
                onClick={() => setComposeModalOpen(false)}
                aria-label="Close composer"
                className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-[var(--hd-surface-hover)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
              <span className="text-xs font-semibold" style={{ color: 'var(--hd-text-muted)' }}>
                New Global Post
              </span>
            </div>
            {renderComposerBody(true)}
          </div>
        </div>
      )}

      {/* Share Server Message Picker Modal */}
      {serverPickerOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-[2px]"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setServerPickerOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Share a message from your servers"
            className="w-full max-w-lg max-h-[80vh] rounded-2xl overflow-hidden flex flex-col shadow-2xl"
            style={{
              backgroundColor: 'var(--hd-sidebar)',
              border: '1px solid var(--hd-border)',
            }}
          >
            <div
              className="px-4 py-3 flex items-center justify-between shrink-0"
              style={{ borderBottom: '1px solid var(--hd-border)' }}
            >
              <div className="flex items-center gap-2">
                <Hash className="w-4 h-4 text-[#818CF8]" />
                <h3 className="font-display font-bold text-sm">Share from Servers</h3>
              </div>
              <button
                type="button"
                onClick={() => setServerPickerOpen(false)}
                aria-label="Close server share picker"
                className="p-1.5 rounded-lg hover:bg-[var(--hd-surface-hover)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div
              className="px-4 py-2.5 space-y-2.5 shrink-0"
              style={{ borderBottom: '1px solid var(--hd-border)' }}
            >
              <div className="flex items-center gap-1.5 overflow-x-auto hd-scroll-hidden">
                {servers.map((srv) => (
                  <button
                    key={srv.id}
                    type="button"
                    onClick={() => setSelectedPickerServerId(srv.id)}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      selectedPickerServerId === srv.id
                        ? 'bg-[#6366F1] text-white'
                        : 'text-[var(--hd-text-secondary)] hover:bg-[var(--hd-surface-hover)]'
                    }`}
                  >
                    {srv.name}
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={serverPickerQuery}
                onChange={(e) => setServerPickerQuery(e.target.value)}
                placeholder="Filter messages or #channels..."
                className="w-full h-9 px-3 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-[#6366F1]"
                style={{
                  backgroundColor: 'var(--hd-elevated)',
                  border: '1px solid var(--hd-border)',
                  color: 'var(--hd-text-primary)',
                }}
              />
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto hd-scroll p-3 space-y-2">
              {filteredPickerMessages.length === 0 ? (
                <div className="py-10 text-center text-xs" style={{ color: 'var(--hd-text-muted)' }}>
                  No messages match that filter.
                </div>
              ) : (
                filteredPickerMessages.map((msg) => {
                  const author = users[msg.authorId];
                  return (
                    <button
                      key={msg.messageId}
                      type="button"
                      onClick={() => {
                        setQueuedServerMsg(msg);
                        setPollOpen(false);
                        setServerPickerOpen(false);
                      }}
                      className="w-full text-left p-3 rounded-xl hover:border-[#6366F1]/50 transition-colors cursor-pointer"
                      style={{
                        backgroundColor: 'var(--hd-elevated)',
                        border: '1px solid var(--hd-border)',
                      }}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-[#A5A8FF]">
                          #{msg.channelName}
                        </span>
                        <span className="tabular-nums" style={{ color: 'var(--hd-text-muted)' }}>
                          {formatRelativeShort(msg.timestamp)}
                        </span>
                      </div>
                      <div className="text-xs font-semibold mt-1">
                        {author?.displayName || 'Member'}
                      </div>
                      <p
                        className="text-xs mt-0.5 line-clamp-2"
                        style={{ color: 'var(--hd-text-secondary)' }}
                      >
                        {msg.content}
                      </p>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* Share Watch Video or Announce Live Modal */}
      {watchPickerOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-[2px]"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setWatchPickerOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Share from Watch or announce live stream"
            className="w-full max-w-lg max-h-[82vh] rounded-2xl overflow-hidden flex flex-col shadow-2xl"
            style={{
              backgroundColor: 'var(--hd-sidebar)',
              border: '1px solid var(--hd-border)',
            }}
          >
            <div
              className="px-4 py-3 flex items-center justify-between shrink-0"
              style={{ borderBottom: '1px solid var(--hd-border)' }}
            >
              <div className="flex items-center gap-2">
                <Tv className="w-4 h-4 text-[#818CF8]" />
                <h3 className="font-display font-bold text-sm">Watch & Live</h3>
              </div>
              <button
                type="button"
                onClick={() => setWatchPickerOpen(false)}
                aria-label="Close Watch share picker"
                className="p-1.5 rounded-lg hover:bg-[var(--hd-surface-hover)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div
              className="grid grid-cols-3 p-1.5 gap-1 shrink-0"
              style={{ borderBottom: '1px solid var(--hd-border)' }}
            >
              {(
                [
                  { id: 'videos', label: 'Watch Videos' },
                  { id: 'streams', label: 'Live Streams' },
                  { id: 'announce', label: 'Announce Live' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setWatchPickerTab(tab.id)}
                  className={`py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    watchPickerTab === tab.id
                      ? 'bg-[#6366F1] text-white'
                      : 'text-[var(--hd-text-secondary)] hover:bg-[var(--hd-surface-hover)]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto hd-scroll p-3 space-y-2">
              {watchPickerTab === 'videos' ? (
                allWatchVideos.map((vid) => (
                  <button
                    key={vid.id}
                    type="button"
                    onClick={() => {
                      setPollOpen(false);
                      setQueuedLive(null);
                      setQueuedVideo({
                        videoId: vid.id,
                        title: vid.title,
                        channel: vid.channel,
                        channelInitials: vid.channelInitials,
                        channelColor: vid.channelColor,
                        duration: vid.duration,
                        views: vid.views,
                        thumbnail: vid.thumbnail,
                        category: vid.category,
                        isShort: vid.isShort,
                      });
                      setWatchPickerOpen(false);
                    }}
                    className="w-full p-2.5 rounded-xl flex items-center gap-3 text-left hover:border-[#6366F1]/50 transition-colors cursor-pointer"
                    style={{
                      backgroundColor: 'var(--hd-elevated)',
                      border: '1px solid var(--hd-border)',
                    }}
                  >
                    <img
                      src={vid.thumbnail}
                      alt={vid.title}
                      referrerPolicy="no-referrer"
                      className="w-24 h-14 rounded-lg object-cover shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold line-clamp-2">{vid.title}</div>
                      <div
                        className="text-[11px] mt-1 truncate"
                        style={{ color: 'var(--hd-text-muted)' }}
                      >
                        {vid.channel} · {vid.duration} · {vid.views}
                      </div>
                    </div>
                  </button>
                ))
              ) : watchPickerTab === 'streams' ? (
                SEEDED_LIVE_STREAMS.map((stream) => (
                  <button
                    key={stream.id}
                    type="button"
                    onClick={() => {
                      setPollOpen(false);
                      setQueuedVideo(null);
                      setQueuedLive({
                        streamId: stream.id,
                        title: stream.title,
                        channel: stream.channel,
                        channelInitials: stream.channelInitials,
                        channelColor: stream.channelColor,
                        category: stream.category,
                        viewers: stream.viewers,
                        thumbnail: stream.thumbnail,
                        isLive: true,
                      });
                      setWatchPickerOpen(false);
                    }}
                    className="w-full p-2.5 rounded-xl flex items-center gap-3 text-left hover:border-[#6366F1]/50 transition-colors cursor-pointer"
                    style={{
                      backgroundColor: 'var(--hd-elevated)',
                      border: '1px solid var(--hd-border)',
                    }}
                  >
                    <img
                      src={stream.thumbnail}
                      alt={stream.title}
                      referrerPolicy="no-referrer"
                      className="w-24 h-14 rounded-lg object-cover shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="px-1.5 py-0.5 rounded bg-[#DC2626] text-white text-[10px] font-bold">
                          LIVE
                        </span>
                        <span className="text-xs font-semibold truncate">{stream.channel}</span>
                      </div>
                      <div className="text-xs font-medium mt-0.5 line-clamp-1">{stream.title}</div>
                      <div
                        className="text-[11px] mt-0.5 tabular-nums"
                        style={{ color: 'var(--hd-text-muted)' }}
                      >
                        {formatCount(stream.viewers)} watching · {stream.category}
                      </div>
                    </div>
                  </button>
                ))
              ) : (
                <div className="p-2 space-y-3">
                  <div>
                    <label
                      htmlFor="live-title-input"
                      className="block text-xs font-semibold mb-1.5"
                      style={{ color: 'var(--hd-text-secondary)' }}
                    >
                      Stream title
                    </label>
                    <input
                      id="live-title-input"
                      type="text"
                      value={liveAnnounceTitle}
                      onChange={(e) => setLiveAnnounceTitle(e.target.value)}
                      placeholder="e.g. Late night ranked grind & Q&A"
                      className="w-full h-10 px-3 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-[#6366F1]"
                      style={{
                        backgroundColor: 'var(--hd-elevated)',
                        border: '1px solid var(--hd-border)',
                        color: 'var(--hd-text-primary)',
                      }}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label
                        htmlFor="live-cat-select"
                        className="block text-xs font-semibold mb-1.5"
                        style={{ color: 'var(--hd-text-secondary)' }}
                      >
                        Category
                      </label>
                      <select
                        id="live-cat-select"
                        value={liveAnnounceCategory}
                        onChange={(e) =>
                          setLiveAnnounceCategory(
                            e.target.value as Exclude<WatchCategory, 'All'>
                          )
                        }
                        className="w-full h-10 px-3 rounded-xl text-xs focus:outline-none cursor-pointer"
                        style={{
                          backgroundColor: 'var(--hd-elevated)',
                          border: '1px solid var(--hd-border)',
                          color: 'var(--hd-text-primary)',
                        }}
                      >
                        {WATCH_CATEGORIES.filter((c) => c !== 'All').map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label
                        htmlFor="live-srv-select"
                        className="block text-xs font-semibold mb-1.5"
                        style={{ color: 'var(--hd-text-secondary)' }}
                      >
                        Server (optional)
                      </label>
                      <select
                        id="live-srv-select"
                        value={liveAnnounceServerId}
                        onChange={(e) => setLiveAnnounceServerId(e.target.value)}
                        className="w-full h-10 px-3 rounded-xl text-xs focus:outline-none cursor-pointer"
                        style={{
                          backgroundColor: 'var(--hd-elevated)',
                          border: '1px solid var(--hd-border)',
                          color: 'var(--hd-text-primary)',
                        }}
                      >
                        <option value="">Watch only</option>
                        {servers.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!liveAnnounceTitle.trim()}
                    onClick={handleAttachCustomLive}
                    className="w-full h-10 rounded-xl bg-[#6366F1] hover:bg-[#4F46E5] disabled:opacity-45 text-white text-xs font-bold cursor-pointer transition-colors"
                  >
                    Attach Live Announcement
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Toast Feedback */}
      {toast && (
        <div
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full shadow-xl text-xs font-semibold flex items-center gap-2"
          style={{
            backgroundColor: 'var(--hd-elevated)',
            border: '1px solid var(--hd-border)',
            color: 'var(--hd-text-primary)',
          }}
        >
          <Check className="w-3.5 h-3.5 text-[#34D399]" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
};
