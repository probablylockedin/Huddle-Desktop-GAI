import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Bell,
  BellOff,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Crown,
  ExternalLink,
  Gamepad2,
  GitBranch,
  Globe,
  Hash,
  Heart,
  Link2,
  MessageCircle,
  MoreHorizontal,
  Music,
  Pencil,
  Phone,
  Play,
  Radio,
  Repeat2,
  Tv,
  UserMinus,
  UserPlus,
  Users,
  Video,
  X,
  Zap,
} from 'lucide-react';
import { FeedPost, ProfileBadge, Server, User, UserConnection } from '../types/huddle';
import { Avatar, STATUS_COLORS, STATUS_LABELS } from './Avatar';
import { copyText } from './ContextMenu';
import { SEEDED_VIDEOS, WatchVideo } from '../data/watchData';

const WATCH_STORAGE_KEY = 'huddle_watch_state_v3';

function loadChannelVideosForUser(user: User, feedPosts: FeedPost[]): WatchVideo[] {
  let uploaded: WatchVideo[] = [];
  try {
    const raw =
      localStorage.getItem(WATCH_STORAGE_KEY) || localStorage.getItem('huddle_watch_state_v2');
    if (raw) {
      const parsed = JSON.parse(raw) as { uploadedVideos?: WatchVideo[] };
      if (Array.isArray(parsed.uploadedVideos)) uploaded = parsed.uploadedVideos;
    }
  } catch {
    // ignore storage errors
  }

  const all = [...uploaded, ...SEEDED_VIDEOS];
  const byId = new Map(all.map((v) => [v.id, v]));
  const matched = new Map<string, WatchVideo>();

  const nameLower = user.displayName.toLowerCase();
  const handleLower = user.username.toLowerCase();

  for (const vid of all) {
    const ch = vid.channel.toLowerCase();
    if (ch === nameLower || ch === handleLower) {
      matched.set(vid.id, vid);
    }
  }

  for (const post of feedPosts) {
    if (post.authorId === user.id && post.sharedVideo) {
      const existing = byId.get(post.sharedVideo.videoId);
      if (existing) {
        matched.set(existing.id, existing);
      } else {
        matched.set(post.sharedVideo.videoId, {
          id: post.sharedVideo.videoId,
          title: post.sharedVideo.title,
          channel: post.sharedVideo.channel,
          channelInitials: post.sharedVideo.channelInitials,
          channelColor: post.sharedVideo.channelColor,
          subscribers: user.subscribersCount || '2.7K',
          views: post.sharedVideo.views,
          uploadedAt: 'Recently',
          duration: post.sharedVideo.duration,
          durationSec: 180,
          thumbnail: post.sharedVideo.thumbnail,
          description: '',
          category: (['Gaming', 'Design', 'Music', 'Coding', 'Art'].includes(
            post.sharedVideo.category
          )
            ? post.sharedVideo.category
            : 'Design') as WatchVideo['category'],
          isShort: post.sharedVideo.isShort,
          likes: 0,
        });
      }
    }
  }

  return Array.from(matched.values());
}

function loadSubscribedState(channelName: string): boolean {
  try {
    const raw =
      localStorage.getItem(WATCH_STORAGE_KEY) || localStorage.getItem('huddle_watch_state_v2');
    if (!raw) return false;
    const parsed = JSON.parse(raw) as { subscribedChannels?: string[] };
    return Array.isArray(parsed.subscribedChannels)
      ? parsed.subscribedChannels.includes(channelName)
      : false;
  } catch {
    return false;
  }
}

function toggleSubscribedInStorage(channelName: string): boolean {
  try {
    const raw =
      localStorage.getItem(WATCH_STORAGE_KEY) || localStorage.getItem('huddle_watch_state_v2');
    const parsed = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
    const list = Array.isArray(parsed.subscribedChannels)
      ? (parsed.subscribedChannels as string[])
      : ['Huddle Design', 'Lo-Fi Lounge', 'Pixel Arcade'];
    const exists = list.includes(channelName);
    const next = exists ? list.filter((c) => c !== channelName) : [...list, channelName];
    localStorage.setItem(
      WATCH_STORAGE_KEY,
      JSON.stringify({
        subscribedChannels: next,
        likedIds: Array.isArray(parsed.likedIds) ? parsed.likedIds : [],
        savedIds: Array.isArray(parsed.savedIds) ? parsed.savedIds : [],
        uploadedVideos: Array.isArray(parsed.uploadedVideos) ? parsed.uploadedVideos : [],
        comments: parsed.comments || {},
      })
    );
    return !exists;
  } catch {
    return false;
  }
}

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

interface UserProfileModalProps {
  user: User;
  currentUser: User;
  servers: Server[];
  users: Record<string, User>;
  friendIds: string[];
  friendRequests: { id: string; userId: string; direction: 'incoming' | 'outgoing' }[];
  note: string;
  feedPosts?: FeedPost[];
  feedFollowingIds?: string[];
  onToggleFollow?: (userId: string) => void;
  onOpenWatchVideo?: (videoId: string) => void;
  onOpenWatchLive?: (streamId: string) => void;
  onNavigateToServer?: (serverId: string, channelId?: string) => void;
  onUpdateNote: (userId: string, note: string) => void;
  onUpdateCustomStatus?: (status: string) => void;
  onClose: () => void;
  onMessage: (userId: string) => void;
  onSelectServer: (serverId: string) => void;
  onSelectUser: (user: User) => void;
  onSendFriendRequest: (username: string) => { ok: boolean; message: string };
  onAcceptFriendRequest: (requestId: string) => void;
  onRemoveFriend: (userId: string) => void;
  onOpenSettings?: () => void;
}

function formatShortDate(iso?: string): string {
  if (!iso) return 'Jan 15, 2025';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

const ProfileBadgeIcon: React.FC<{ badge: ProfileBadge }> = ({ badge }) => {
  if (badge === 'crown') {
    return (
      <span
        title="Server Founder"
        className="w-[22px] h-[22px] rounded-full flex items-center justify-center shrink-0 ring-1 ring-white/25"
        style={{
          background: 'linear-gradient(155deg, #FDE68A 0%, #F59E0B 55%, #B45309 100%)',
          boxShadow: 'inset 0 1px 1px rgba(255,255,255,0.45)',
        }}
      >
        <Crown className="w-3 h-3 text-[#231605]" strokeWidth={2.5} />
      </span>
    );
  }
  if (badge === 'bolt') {
    return (
      <span
        title="Early Booster"
        className="w-[22px] h-[22px] rounded-full flex items-center justify-center shrink-0 ring-1 ring-white/25"
        style={{
          background: 'linear-gradient(155deg, #FDBA74 0%, #F59E0B 55%, #C2410C 100%)',
          boxShadow: 'inset 0 1px 1px rgba(255,255,255,0.45)',
        }}
      >
        <Zap className="w-3 h-3 text-[#231605] fill-[#231605]" strokeWidth={2.2} />
      </span>
    );
  }
  if (badge === 'ribbon') {
    return (
      <span
        title="Verified Creator"
        className="w-[22px] h-[22px] rounded-full flex items-center justify-center shrink-0 ring-1 ring-white/25"
        style={{
          background: 'linear-gradient(155deg, #FDE047 0%, #EAB308 55%, #A16207 100%)',
          boxShadow: 'inset 0 1px 1px rgba(255,255,255,0.45)',
        }}
      >
        <Award className="w-3 h-3 text-[#231605]" strokeWidth={2.5} />
      </span>
    );
  }
  return (
    <span
      title="Huddle Supporter"
      className="w-[22px] h-[22px] rounded-full p-[2px] flex items-center justify-center shrink-0"
      style={{ background: 'linear-gradient(135deg, #34D399 0%, #60A5FA 52%, #818CF8 100%)' }}
    >
      <span className="w-full h-full rounded-full bg-[#151621] flex items-center justify-center">
        <Play className="w-2.5 h-2.5 text-[#7DD3FC] fill-[#7DD3FC] ml-[1px]" strokeWidth={2} />
      </span>
    </span>
  );
};

function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return (parsed.protocol === 'https:' || parsed.protocol === 'http:') && Boolean(parsed.hostname);
  } catch {
    return false;
  }
}

function getConnectionUrl(conn: UserConnection): { url: string | null; displayTarget: string } {
  const explicitUrl = conn.url?.trim();
  if (explicitUrl) {
    return isValidHttpUrl(explicitUrl)
      ? { url: explicitUrl, displayTarget: explicitUrl }
      : { url: null, displayTarget: explicitUrl };
  }

  const rawHandle = conn.handle.trim();
  if (!rawHandle) {
    return { url: null, displayTarget: conn.label };
  }

  if (isValidHttpUrl(rawHandle)) {
    return { url: rawHandle, displayTarget: rawHandle };
  }

  const clean = rawHandle.replace(/^@+/, '');
  if (!clean || /\s/.test(clean)) {
    return { url: null, displayTarget: rawHandle };
  }

  let builtUrl: string | null = null;
  switch (conn.platform) {
    case 'instagram':
      builtUrl = `https://instagram.com/${clean}`;
      break;
    case 'spotify':
      builtUrl = `https://open.spotify.com/user/${clean}`;
      break;
    case 'github':
      builtUrl = `https://github.com/${clean}`;
      break;
    case 'twitch':
      builtUrl = `https://twitch.tv/${clean}`;
      break;
    case 'youtube':
      builtUrl = `https://youtube.com/@${clean}`;
      break;
    case 'tiktok':
      builtUrl = `https://tiktok.com/@${clean}`;
      break;
    case 'reddit':
      builtUrl = `https://reddit.com/u/${clean.replace(/^u\//i, '')}`;
      break;
    case 'steam':
      builtUrl = `https://steamcommunity.com/id/${clean}`;
      break;
    case 'xbox':
      builtUrl = `https://xbox.com/play/user/${encodeURIComponent(clean)}`;
      break;
    default:
      builtUrl = null;
  }

  if (builtUrl && isValidHttpUrl(builtUrl)) {
    return { url: builtUrl, displayTarget: builtUrl };
  }

  return { url: null, displayTarget: rawHandle };
}

const ConnectionPlatformIcon: React.FC<{
  platform: UserConnection['platform'];
  size?: 'sm' | 'md';
}> = ({ platform, size = 'md' }) => {
  const boxClass = size === 'sm' ? 'w-7 h-7 rounded-md' : 'w-9 h-9 rounded-lg';
  const iconClass = size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4';

  if (platform === 'spotify') {
    return (
      <span className={`${boxClass} bg-[#22c55e] text-white flex items-center justify-center shrink-0`}>
        <Music className={iconClass} />
      </span>
    );
  }
  if (platform === 'instagram') {
    return (
      <span
        className={`${boxClass} text-white flex items-center justify-center shrink-0`}
        style={{
          background: 'linear-gradient(45deg, #f59e0b 0%, #ec4899 55%, #8b5cf6 100%)',
        }}
      >
        <Camera className={iconClass} />
      </span>
    );
  }
  if (platform === 'twitch') {
    return (
      <span className={`${boxClass} bg-[#9146ff] text-white flex items-center justify-center shrink-0`}>
        <Tv className={iconClass} />
      </span>
    );
  }
  if (platform === 'youtube') {
    return (
      <span className={`${boxClass} bg-[#ef4444] text-white flex items-center justify-center shrink-0`}>
        <Play className={iconClass} />
      </span>
    );
  }
  if (platform === 'tiktok') {
    return (
      <span className={`${boxClass} bg-[#11131d] text-white border border-white/10 flex items-center justify-center shrink-0`}>
        <Video className={iconClass} />
      </span>
    );
  }
  if (platform === 'reddit') {
    return (
      <span className={`${boxClass} bg-[#f97316] text-white flex items-center justify-center shrink-0`}>
        <Globe className={iconClass} />
      </span>
    );
  }
  if (platform === 'steam') {
    return (
      <span className={`${boxClass} bg-[#1e3a5f] text-white flex items-center justify-center shrink-0`}>
        <Gamepad2 className={iconClass} />
      </span>
    );
  }
  if (platform === 'xbox') {
    return (
      <span className={`${boxClass} bg-[#16a34a] text-white flex items-center justify-center shrink-0`}>
        <Gamepad2 className={iconClass} />
      </span>
    );
  }
  return (
    <span className={`${boxClass} bg-[#2c2f42] text-white flex items-center justify-center shrink-0`}>
      <GitBranch className={iconClass} />
    </span>
  );
};

export const UserProfileModal: React.FC<UserProfileModalProps> = ({
  user,
  currentUser,
  servers,
  users,
  friendIds,
  friendRequests,
  note,
  feedPosts = [],
  feedFollowingIds = [],
  onToggleFollow,
  onOpenWatchVideo,
  onOpenWatchLive,
  onNavigateToServer,
  onUpdateNote,
  onUpdateCustomStatus,
  onClose,
  onMessage,
  onSelectServer,
  onSelectUser,
  onSendFriendRequest,
  onAcceptFriendRequest,
  onRemoveFriend,
  onOpenSettings,
}) => {
  const isSelf = user.id === currentUser.id;
  const [subView, setSubView] = useState<'main' | 'twitter' | 'youtube'>('main');
  const [twitterTab, setTwitterTab] = useState<'posts' | 'replies' | 'media' | 'likes'>('posts');
  const [youtubeTab, setYoutubeTab] = useState<'videos' | 'shorts' | 'about'>('videos');
  const [ytSubscribed, setYtSubscribed] = useState(() => loadSubscribedState(user.displayName));
  const [ytBellOn, setYtBellOn] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [connectionsMenuOpen, setConnectionsMenuOpen] = useState(false);
  const [leavingConnection, setLeavingConnection] = useState<UserConnection | null>(null);
  const [leavingClosing, setLeavingClosing] = useState(false);
  const [mutualOpen, setMutualOpen] = useState(false);
  const [mutualTab, setMutualTab] = useState<'servers' | 'friends'>('servers');
  const [confirmUnfriendOpen, setConfirmUnfriendOpen] = useState(false);
  const [editingStatus, setEditingStatus] = useState(false);
  const [statusDraft, setStatusDraft] = useState(user.customStatus || '');
  const [joinRequested, setJoinRequested] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [actionToast, setActionToast] = useState<string | null>(null);
  const moreRef = useRef<HTMLDivElement>(null);
  const connectionsMenuRef = useRef<HTMLDivElement>(null);
  const leavingModalRef = useRef<HTMLDivElement>(null);
  const lastConnectionTriggerRef = useRef<HTMLElement | null>(null);
  const leavingCloseTimerRef = useRef<number | null>(null);
  const leavingConfirmedRef = useRef(false);

  const dismissLeavingWarning = (restoreFocus = true) => {
    if (!leavingConnection || leavingClosing) return;
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (leavingCloseTimerRef.current !== null) {
      window.clearTimeout(leavingCloseTimerRef.current);
      leavingCloseTimerRef.current = null;
    }

    const finalizeClose = () => {
      setLeavingConnection(null);
      setLeavingClosing(false);
      leavingConfirmedRef.current = false;
      if (restoreFocus && lastConnectionTriggerRef.current) {
        window.requestAnimationFrame(() => {
          lastConnectionTriggerRef.current?.focus();
        });
      }
    };

    if (prefersReducedMotion) {
      finalizeClose();
    } else {
      setLeavingClosing(true);
      leavingCloseTimerRef.current = window.setTimeout(() => {
        leavingCloseTimerRef.current = null;
        finalizeClose();
      }, 160);
    }
  };

  const openLeavingWarning = (conn: UserConnection, triggerEl: HTMLElement) => {
    if (leavingCloseTimerRef.current !== null) {
      window.clearTimeout(leavingCloseTimerRef.current);
      leavingCloseTimerRef.current = null;
    }
    leavingConfirmedRef.current = false;
    lastConnectionTriggerRef.current = triggerEl;
    setConnectionsMenuOpen(false);
    setLeavingClosing(false);
    setLeavingConnection(conn);
  };

  useEffect(() => {
    setSubView('main');
    setTwitterTab('posts');
    setYoutubeTab('videos');
    setYtSubscribed(loadSubscribedState(user.displayName));
    setYtBellOn(false);
    setImgFailed(false);
    setMutualOpen(false);
    setMutualTab('servers');
    setConfirmUnfriendOpen(false);
    setEditingStatus(false);
    setStatusDraft(user.customStatus || '');
    setJoinRequested(false);
    setMoreMenuOpen(false);
    setConnectionsMenuOpen(false);
    setLeavingConnection(null);
    setLeavingClosing(false);
    leavingConfirmedRef.current = false;
    setActionToast(null);
    return () => {
      if (leavingCloseTimerRef.current !== null) {
        window.clearTimeout(leavingCloseTimerRef.current);
        leavingCloseTimerRef.current = null;
      }
    };
  }, [user.id, user.displayName]);

  useEffect(() => {
    if (!leavingConnection) return;
    const dialogEl = leavingModalRef.current;
    if (!dialogEl) return;

    const getFocusable = () =>
      Array.from(
        dialogEl.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href]:not([aria-disabled="true"])'
        )
      );

    const frame = window.requestAnimationFrame(() => {
      const focusable = getFocusable();
      if (focusable.length > 0) {
        focusable[0].focus();
      }
    });

    const handleTrapTab = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return;
      const focusable = getFocusable();
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey) {
        if (document.activeElement === first || !dialogEl.contains(document.activeElement)) {
          e.preventDefault();
          last.focus();
        }
      } else if (document.activeElement === last || !dialogEl.contains(document.activeElement)) {
        e.preventDefault();
        first.focus();
      }
    };

    window.addEventListener('keydown', handleTrapTab);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener('keydown', handleTrapTab);
    };
  }, [leavingConnection]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (leavingConnection) {
          dismissLeavingWarning(true);
        } else if (confirmUnfriendOpen) {
          setConfirmUnfriendOpen(false);
        } else if (mutualOpen) {
          setMutualOpen(false);
        } else if (connectionsMenuOpen) {
          setConnectionsMenuOpen(false);
        } else if (editingStatus) {
          setEditingStatus(false);
        } else if (subView !== 'main') {
          setSubView('main');
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    leavingConnection,
    leavingClosing,
    confirmUnfriendOpen,
    mutualOpen,
    connectionsMenuOpen,
    editingStatus,
    subView,
    onClose,
  ]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) {
        setMoreMenuOpen(false);
      }
      if (connectionsMenuRef.current && !connectionsMenuRef.current.contains(e.target as Node)) {
        setConnectionsMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const showToast = (msg: string) => {
    setActionToast(msg);
    window.setTimeout(() => {
      setActionToast((cur) => (cur === msg ? null : cur));
    }, 2200);
  };

  const handleCopy = (key: string, value: string, label: string) => {
    copyText(value);
    setCopiedId(key);
    showToast(`Copied ${label}`);
    window.setTimeout(() => {
      setCopiedId((cur) => (cur === key ? null : cur));
    }, 1600);
  };

  // Friend state calculation
  const incomingReq = friendRequests.find(
    (r) => r.userId === user.id && r.direction === 'incoming'
  );
  const outgoingReq = friendRequests.find(
    (r) => r.userId === user.id && r.direction === 'outgoing'
  );
  const isFriend = !isSelf && friendIds.includes(user.id);

  // Mutual servers & mutual friends
  const mutualServers = isSelf
    ? servers
    : servers.filter(
        (s) => s.memberIds.includes(user.id) && s.memberIds.includes(currentUser.id)
      );

  const mutualFriends = isSelf
    ? []
    : Object.values(users).filter((other) => {
        if (other.id === user.id || other.id === currentUser.id) return false;
        if (!friendIds.includes(other.id)) return false;
        return servers.some(
          (s) => s.memberIds.includes(other.id) && s.memberIds.includes(user.id)
        );
      });

  // Roles list
  const rolesToRender =
    user.extraRoles && user.extraRoles.length > 0
      ? user.extraRoles
      : [
          { name: 'Member', color: '#60A5FA' },
          { name: STATUS_LABELS[user.status], color: STATUS_COLORS[user.status] },
        ];

  const badges: ProfileBadge[] = user.badges || ['crown', 'bolt', 'ribbon', 'play'];
  const sparksFormatted = (user.sparks ?? 2355).toLocaleString();
  const serverTag = user.serverTag || { code: 'HQ', label: 'HUDL' };
  const bannerTint = user.bannerColor || '#2f1f28';
  const nameTint = user.nameColor || '#e895a5';

  const isFollowingUser = isSelf ? false : feedFollowingIds.includes(user.id);
  const twitterFollowingCount = isSelf ? feedFollowingIds.length : 774;

  const userTopPosts = useMemo(
    () =>
      feedPosts.filter(
        (p) => !p.replyToPostId && (p.authorId === user.id || p.repostedBy.includes(user.id))
      ),
    [feedPosts, user.id]
  );

  const userReplyPosts = useMemo(
    () => feedPosts.filter((p) => Boolean(p.replyToPostId) && p.authorId === user.id),
    [feedPosts, user.id]
  );

  const userMediaPosts = useMemo(
    () =>
      feedPosts.filter(
        (p) =>
          p.authorId === user.id &&
          Boolean(p.sharedVideo || p.liveAnnouncement || (p.images && p.images.length > 0))
      ),
    [feedPosts, user.id]
  );

  const userLikedPosts = useMemo(
    () => feedPosts.filter((p) => p.likedBy.includes(user.id)),
    [feedPosts, user.id]
  );

  const activeTwitterList =
    twitterTab === 'posts'
      ? userTopPosts
      : twitterTab === 'replies'
      ? userReplyPosts
      : twitterTab === 'media'
      ? userMediaPosts
      : userLikedPosts;

  const youtubeAllVideos = useMemo(
    () => loadChannelVideosForUser(user, feedPosts),
    [user, feedPosts]
  );
  const youtubeStandardVideos = useMemo(
    () => youtubeAllVideos.filter((v) => !v.isShort),
    [youtubeAllVideos]
  );
  const youtubeShorts = useMemo(
    () => youtubeAllVideos.filter((v) => Boolean(v.isShort)),
    [youtubeAllVideos]
  );

  const leavingTarget = leavingConnection ? getConnectionUrl(leavingConnection) : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-[3px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !leavingConnection) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`${user.displayName}'s profile`}
        className="w-full max-w-[408px] max-h-[90vh] rounded-[22px] overflow-hidden flex flex-col relative"
        style={{
          backgroundColor: '#181923',
          border: '1px solid rgba(255,255,255,0.09)',
          boxShadow: '0 24px 64px rgba(0,0,0,0.8)',
          color: '#F5F6FA',
          transform: 'translateZ(0)',
        }}
      >
        {/* Non-shifting Floating Toast */}
        {actionToast && (
          <div
            className="absolute top-3 left-3 z-30 pointer-events-none px-3 py-1.5 rounded-lg text-xs font-medium text-[#34D399] shadow-lg"
            style={{
              backgroundColor: 'rgba(17, 18, 26, 0.94)',
              border: '1px solid rgba(52, 211, 153, 0.35)',
            }}
          >
            {actionToast}
          </div>
        )}

        {/* Unified Discord-Style Profile Sheet (shared look across Main, Twitter, and YouTube) */}
        <div
          aria-hidden={Boolean(leavingConnection || mutualOpen || confirmUnfriendOpen)}
          className={`flex-1 min-h-0 overflow-x-hidden overscroll-contain hd-scroll-hidden ${
            leavingConnection ? 'overflow-y-hidden pointer-events-none' : 'overflow-y-auto'
          }`}
        >
          {/* Top Banner */}
          <div
            className="h-[104px] w-full relative shrink-0"
            style={{
              background: `linear-gradient(180deg, ${bannerTint} 0%, #14141c 100%)`,
            }}
          >
            {/* Top-left floating Back pill when viewing Twitter/YouTube profile */}
            {subView !== 'main' && (
              <button
                type="button"
                onClick={() => setSubView('main')}
                title="Back to profile"
                aria-label="Back to profile"
                className="absolute top-3 left-3 z-20 h-8 px-2.5 rounded-full bg-black/45 hover:bg-black/70 border border-white/10 text-white/90 inline-flex items-center gap-1 text-xs font-medium transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Profile</span>
              </button>
            )}

            {/* Top-right floating circular actions */}
            <div className="absolute top-3 right-3 z-20 flex items-center gap-2" ref={moreRef}>
              <button
                type="button"
                onClick={() => showToast(`Calling ${user.displayName}...`)}
                title="Start Voice Call"
                aria-label="Start Voice Call"
                className="w-8 h-8 rounded-full bg-black/45 hover:bg-black/70 border border-white/10 text-white/90 flex items-center justify-center transition-colors cursor-pointer"
              >
                <Phone className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => showToast(`Starting video call with ${user.displayName}...`)}
                title="Start Video Call"
                aria-label="Start Video Call"
                className="w-8 h-8 rounded-full bg-black/45 hover:bg-black/70 border border-white/10 text-white/90 flex items-center justify-center transition-colors cursor-pointer"
              >
                <Video className="w-3.5 h-3.5" />
              </button>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setMoreMenuOpen((v) => !v)}
                  title="More Options"
                  aria-label="More Options"
                  className="w-8 h-8 rounded-full bg-black/45 hover:bg-black/70 border border-white/10 text-white/90 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <MoreHorizontal className="w-4 h-4" />
                </button>
                {moreMenuOpen && (
                  <div
                    className="absolute right-0 top-10 w-44 rounded-xl p-1.5 shadow-2xl z-30"
                    style={{
                      backgroundColor: '#20212f',
                      border: '1px solid rgba(255,255,255,0.1)',
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        handleCopy('handle', `@${user.username}`, 'username');
                        setMoreMenuOpen(false);
                      }}
                      className="w-full px-2.5 py-2 rounded-lg text-left text-xs text-[#e2e4ef] hover:bg-white/10 transition-colors cursor-pointer"
                    >
                      Copy Username
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        handleCopy('id', user.id, 'user ID');
                        setMoreMenuOpen(false);
                      }}
                      className="w-full px-2.5 py-2 rounded-lg text-left text-xs text-[#e2e4ef] hover:bg-white/10 transition-colors cursor-pointer"
                    >
                      Copy User ID
                    </button>
                    {isSelf && onOpenSettings && (
                      <button
                        type="button"
                        onClick={() => {
                          setMoreMenuOpen(false);
                          onClose();
                          onOpenSettings();
                        }}
                        className="w-full px-2.5 py-2 rounded-lg text-left text-xs text-[#a5a8ff] hover:bg-white/10 transition-colors cursor-pointer"
                      >
                        User Settings
                      </button>
                    )}
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                title="Close"
                aria-label="Close profile"
                className="w-8 h-8 rounded-full bg-black/45 hover:bg-black/70 border border-white/10 text-white/90 flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Content Container */}
          <div className="px-4 pb-5 relative">
            {/* Avatar + Right Badges & Sparks */}
            <div className="flex items-end justify-between gap-3">
              {/* Overlapping Avatar */}
              <div className="relative -mt-10 shrink-0">
                <div
                  className="w-[84px] h-[84px] rounded-full overflow-hidden flex items-center justify-center font-display font-bold text-3xl text-white select-none"
                  style={{
                    backgroundColor: user.avatarColor,
                    border: '4px solid #181923',
                    boxShadow: `0 0 24px ${user.avatarColor}45`,
                  }}
                >
                  {user.avatarUrl && !imgFailed ? (
                    <img
                      src={user.avatarUrl}
                      alt={user.displayName}
                      referrerPolicy="no-referrer"
                      onError={() => setImgFailed(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span>{user.initials.slice(0, 1)}</span>
                  )}
                </div>
                <span
                  title={STATUS_LABELS[user.status]}
                  className="absolute bottom-0.5 right-0.5 w-5 h-5 rounded-full"
                  style={{
                    backgroundColor: STATUS_COLORS[user.status],
                    border: '3.5px solid #181923',
                  }}
                />
              </div>

              {/* Right: Unified Frosted Badge Tray above Sparks Pill */}
              <div className="pt-2 flex flex-col items-end gap-1.5 min-w-0">
                <div
                  className="inline-flex items-center gap-1 px-1.5 py-1 rounded-full"
                  style={{
                    backgroundColor: '#12131d',
                    border: '1px solid rgba(255,255,255,0.08)',
                  }}
                >
                  {badges.map((b) => (
                    <ProfileBadgeIcon key={b} badge={b} />
                  ))}
                </div>
                <div
                  title={`${sparksFormatted} Sparks`}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full"
                  style={{
                    backgroundColor: '#12131d',
                    border: '1px solid rgba(124,92,255,0.28)',
                    boxShadow: '0 2px 10px rgba(99,102,241,0.12)',
                  }}
                >
                  <svg
                    viewBox="0 0 16 16"
                    className="w-3.5 h-3.5 shrink-0"
                    aria-hidden="true"
                  >
                    <defs>
                      <radialGradient id="sparkOrbGrad" cx="35%" cy="30%" r="70%">
                        <stop offset="0%" stopColor="#E9D5FF" />
                        <stop offset="45%" stopColor="#818CF8" />
                        <stop offset="100%" stopColor="#4338CA" />
                      </radialGradient>
                    </defs>
                    <circle cx="8" cy="8" r="6.5" fill="url(#sparkOrbGrad)" />
                    <path
                      d="M8 3.6L9.1 6.9L12.4 8L9.1 9.1L8 12.4L6.9 9.1L3.6 8L6.9 6.9Z"
                      fill="#FFFFFF"
                      fillOpacity="0.9"
                    />
                  </svg>
                  <span className="text-[12.5px] font-bold text-white tabular-nums leading-none">
                    {sparksFormatted}
                  </span>
                  <span className="text-[11.5px] text-[#9b9eb4] leading-none">Sparks</span>
                </div>
              </div>
            </div>

            {/* Name + Tag + Handle + Followers / Subscribers */}
            <div className="mt-2.5">
              <div className="flex items-center gap-2 flex-wrap">
                <h2
                  className="font-display font-bold text-[22px] leading-tight"
                  style={{ color: nameTint }}
                >
                  {user.displayName}
                </h2>
                <span
                  className="inline-flex items-center gap-1.5 px-1.5 py-0.5 rounded-md"
                  style={{
                    backgroundColor: '#232542',
                    border: '1px solid rgba(92,100,244,0.42)',
                  }}
                >
                  <span className="w-4 h-4 rounded-[4px] bg-[#5c64f4] text-white text-[9px] font-bold flex items-center justify-center">
                    {serverTag.code}
                  </span>
                  <span className="text-[11px] font-bold text-[#a5a8ff] tracking-wide">
                    {serverTag.label}
                  </span>
                </span>
              </div>

              <div className="mt-0.5 text-[13px] text-[#8e91a8]">
                <span>@{user.username}</span>
                {user.pronouns && (
                  <>
                    <span className="mx-1.5">·</span>
                    <span>{user.pronouns}</span>
                  </>
                )}
              </div>

              <div className="mt-2 flex items-center gap-1.5 text-[13px] tabular-nums">
                <button
                  type="button"
                  onClick={() => {
                    if (subView === 'twitter') {
                      setSubView('main');
                    } else {
                      setTwitterTab('posts');
                      setSubView('twitter');
                    }
                  }}
                  aria-pressed={subView === 'twitter'}
                  className={`inline-flex items-center gap-1 hover:underline cursor-pointer transition-colors ${
                    subView === 'twitter' ? 'underline decoration-[#5c64f4] decoration-2 underline-offset-4' : ''
                  }`}
                >
                  <strong className="font-semibold text-white">
                    {user.followersCount || '1.9K'}
                  </strong>
                  <span className={subView === 'twitter' ? 'text-[#a5a8ff] font-medium' : 'text-[#8e91a8]'}>
                    followers
                  </span>
                </button>
                <span className="text-[#8e91a8]">·</span>
                <button
                  type="button"
                  onClick={() => {
                    if (subView === 'youtube') {
                      setSubView('main');
                    } else {
                      setYoutubeTab('videos');
                      setSubView('youtube');
                    }
                  }}
                  aria-pressed={subView === 'youtube'}
                  className={`inline-flex items-center gap-1 hover:underline cursor-pointer transition-colors ${
                    subView === 'youtube' ? 'underline decoration-[#ef4444] decoration-2 underline-offset-4' : ''
                  }`}
                >
                  <strong className="font-semibold text-white">
                    {user.subscribersCount || '2.7K'}
                  </strong>
                  <span className={subView === 'youtube' ? 'text-[#fca5a5] font-medium' : 'text-[#8e91a8]'}>
                    subscribers
                  </span>
                </button>
              </div>
            </div>

            {/* Elevated Live Status Bubble */}
            {(user.customStatus || user.statusEmoji || isSelf) && (
              editingStatus && isSelf && onUpdateCustomStatus ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    onUpdateCustomStatus(statusDraft.trim());
                    setEditingStatus(false);
                    showToast('Status updated');
                  }}
                  className="mt-3 rounded-xl px-3 py-2 flex items-center gap-2"
                  style={{
                    backgroundColor: '#202231',
                    border: '1px solid rgba(92,100,244,0.55)',
                    boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.05)',
                  }}
                >
                  <span className="w-6 h-6 rounded-lg bg-white/[0.07] flex items-center justify-center text-sm leading-none shrink-0">
                    {user.statusEmoji || '✨'}
                  </span>
                  <input
                    type="text"
                    autoFocus
                    value={statusDraft}
                    onChange={(e) => setStatusDraft(e.target.value)}
                    placeholder="Set a custom status..."
                    className="flex-1 bg-transparent text-[13px] text-white placeholder-[#7f839c] focus:outline-none min-w-0"
                  />
                  <button
                    type="submit"
                    className="px-2 py-1 rounded-md bg-[#5c64f4] hover:bg-[#4e56e0] text-[11px] font-semibold text-white cursor-pointer shrink-0"
                  >
                    Save
                  </button>
                </form>
              ) : (
                <div
                  onClick={() => {
                    if (isSelf && onUpdateCustomStatus) {
                      setStatusDraft(user.customStatus || '');
                      setEditingStatus(true);
                    }
                  }}
                  className={`mt-3 rounded-xl px-3 py-2 flex items-center justify-between gap-2.5 text-[13px] text-[#eef0f8] group ${
                    isSelf && onUpdateCustomStatus ? 'cursor-pointer hover:border-white/20' : ''
                  }`}
                  style={{
                    backgroundColor: '#202231',
                    border: '1px solid rgba(255,255,255,0.09)',
                    boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.04)',
                  }}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-6 h-6 rounded-lg bg-white/[0.06] flex items-center justify-center text-sm leading-none shrink-0">
                      {user.statusEmoji || '✨'}
                    </span>
                    <span className="truncate">
                      {user.customStatus || STATUS_LABELS[user.status]}
                    </span>
                  </div>
                  {isSelf && onUpdateCustomStatus && (
                    <Pencil className="w-3.5 h-3.5 text-[#7f839c] opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                  )}
                </div>
              )
            )}

            {/* Primary Actions Row */}
            {subView === 'main' && (
              <div className="grid grid-cols-2 gap-2.5 mt-3.5">
                <button
                  type="button"
                  onClick={() => {
                    if (isSelf) {
                      showToast('Opened direct messages');
                      onClose();
                    } else {
                      onMessage(user.id);
                      onClose();
                    }
                  }}
                  className="py-2.5 px-4 rounded-xl bg-[#5c64f4] hover:bg-[#4e56e0] text-white text-[13.5px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
                >
                  Message
                </button>
                {isSelf ? (
                  <button
                    type="button"
                    onClick={() => showToast('Your Huddle profile')}
                    className="py-2.5 px-4 rounded-xl bg-[#252634] hover:bg-[#2f3042] text-white text-[13.5px] font-semibold transition-colors cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap"
                    style={{ border: '1px solid rgba(255,255,255,0.07)' }}
                  >
                    <span>Friends</span>
                    <Check className="w-3.5 h-3.5" />
                  </button>
                ) : isFriend ? (
                  <button
                    type="button"
                    onClick={() => setConfirmUnfriendOpen(true)}
                    className="py-2.5 px-4 rounded-xl bg-[#252634] hover:bg-[#2f3042] text-white text-[13.5px] font-semibold transition-colors cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap"
                    style={{ border: '1px solid rgba(255,255,255,0.07)' }}
                  >
                    <span>Friends</span>
                    <Check className="w-3.5 h-3.5" />
                  </button>
                ) : incomingReq ? (
                  <button
                    type="button"
                    onClick={() => {
                      onAcceptFriendRequest(incomingReq.id);
                      showToast(`Added ${user.displayName} as a friend`);
                    }}
                    className="py-2.5 px-4 rounded-xl bg-[#252634] hover:bg-[#2f3042] text-white text-[13.5px] font-semibold transition-colors cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap"
                    style={{ border: '1px solid rgba(255,255,255,0.07)' }}
                  >
                    <UserPlus className="w-3.5 h-3.5 text-[#34D399]" />
                    <span>Accept Friend</span>
                  </button>
                ) : outgoingReq ? (
                  <button
                    type="button"
                    onClick={() => showToast(`Friend request pending with @${user.username}`)}
                    className="py-2.5 px-4 rounded-xl bg-[#252634] hover:bg-[#2f3042] text-[#c6c8d8] text-[13.5px] font-semibold transition-colors cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap"
                    style={{ border: '1px solid rgba(255,255,255,0.07)' }}
                  >
                    <span>Pending</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      const res = onSendFriendRequest(user.username);
                      showToast(res.message);
                    }}
                    className="py-2.5 px-4 rounded-xl bg-[#252634] hover:bg-[#2f3042] text-white text-[13.5px] font-semibold transition-colors cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap"
                    style={{ border: '1px solid rgba(255,255,255,0.07)' }}
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Add Friend</span>
                  </button>
                )}
              </div>
            )}

            {subView === 'twitter' && (
              <div className="grid grid-cols-2 gap-2.5 mt-3.5">
                {!isSelf ? (
                  <button
                    type="button"
                    onClick={() => {
                      onToggleFollow?.(user.id);
                      showToast(
                        isFollowingUser
                          ? `Unfollowed @${user.username}`
                          : `Following @${user.username}`
                      );
                    }}
                    className={`py-2.5 px-4 rounded-xl text-[13.5px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      isFollowingUser
                        ? 'bg-[#5c64f4] hover:bg-[#4e56e0] text-white'
                        : 'bg-[#F5F6FA] hover:bg-white text-[#0E0F16]'
                    }`}
                  >
                    {isFollowingUser ? 'Following' : 'Follow'}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setSubView('main')}
                    className="py-2.5 px-4 rounded-xl bg-[#5c64f4] hover:bg-[#4e56e0] text-white text-[13.5px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Main Profile
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    if (isSelf) {
                      showToast('Opened direct messages');
                      onClose();
                    } else {
                      onMessage(user.id);
                      onClose();
                    }
                  }}
                  className="py-2.5 px-4 rounded-xl bg-[#252634] hover:bg-[#2f3042] text-white text-[13.5px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
                  style={{ border: '1px solid rgba(255,255,255,0.07)' }}
                >
                  Message
                </button>
              </div>
            )}

            {subView === 'youtube' && (
              <div className="flex items-center gap-2.5 mt-3.5">
                <button
                  type="button"
                  onClick={() => {
                    const next = toggleSubscribedInStorage(user.displayName);
                    setYtSubscribed(next);
                    showToast(
                      next
                        ? `Subscribed to ${user.displayName}`
                        : `Unsubscribed from ${user.displayName}`
                    );
                  }}
                  className={`flex-1 py-2.5 px-4 rounded-xl text-[13.5px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    ytSubscribed
                      ? 'bg-[#252634] hover:bg-[#2f3042] text-white'
                      : 'bg-[#dc2626] hover:bg-[#b91c1c] text-white'
                  }`}
                  style={
                    ytSubscribed ? { border: '1px solid rgba(255,255,255,0.07)' } : undefined
                  }
                >
                  {ytSubscribed ? 'Subscribed' : 'Subscribe'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (isSelf) {
                      showToast('Opened direct messages');
                      onClose();
                    } else {
                      onMessage(user.id);
                      onClose();
                    }
                  }}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-[#252634] hover:bg-[#2f3042] text-white text-[13.5px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
                  style={{ border: '1px solid rgba(255,255,255,0.07)' }}
                >
                  Message
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setYtBellOn((b) => {
                      const next = !b;
                      showToast(
                        next
                          ? `All notifications on for ${user.displayName}`
                          : 'Channel notifications muted'
                      );
                      return next;
                    });
                  }}
                  aria-label="Channel notifications"
                  title="Channel notifications"
                  className="w-[42px] h-[41px] rounded-xl bg-[#252634] hover:bg-[#2f3042] text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
                  style={{ border: '1px solid rgba(255,255,255,0.07)' }}
                >
                  {ytBellOn ? (
                    <Bell className="w-4 h-4 text-[#ef4444]" />
                  ) : (
                    <BellOff className="w-4 h-4 text-[#c6c8d8]" />
                  )}
                </button>
              </div>
            )}

            {subView === 'main' && (
              <>

            {/* Unified Details Card: About Me, Member Since, Roles */}
            <div
              className="mt-4 rounded-2xl p-4 space-y-4"
              style={{
                backgroundColor: '#1e1f2c',
                border: '1px solid rgba(255,255,255,0.07)',
              }}
            >
              {/* About Me */}
              <div className="space-y-1.5">
                <div className="text-[11px] font-bold uppercase tracking-[0.06em] text-[#7f839c]">
                  ABOUT ME
                </div>
                <p className="text-[13.5px] leading-[1.48] text-[#ececf4]">
                  {user.bio || user.customStatus || 'Huddle community member and creator.'}
                </p>
              </div>

              {/* Member Since */}
              <div className="space-y-1">
                <div className="text-[11px] font-bold uppercase tracking-[0.06em] text-[#7f839c]">
                  MEMBER SINCE
                </div>
                <div className="text-[13px] text-[#ececf4] leading-snug">
                  {user.serverJoinedAt || formatShortDate(user.joinedAt)}
                  {user.company ? ` · ${user.company}` : ''}
                </div>
                <div className="text-[13px] text-[#ececf4] leading-snug">
                  Joined Huddle {user.huddleJoinedAt || 'Dec 10, 2022'}
                </div>
              </div>

              {/* Roles */}
              <div className="space-y-2">
                <div className="text-[11px] font-bold uppercase tracking-[0.06em] text-[#7f839c]">
                  ROLES
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {rolesToRender.map((role, idx) => (
                    <span
                      key={role.name}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium"
                      style={{
                        backgroundColor: '#2a2b3a',
                        border: '1px solid rgba(255,255,255,0.06)',
                        color: idx === 0 ? role.color : '#e2e4ef',
                      }}
                    >
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: role.color }}
                      />
                      <span>{role.name}</span>
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Activity Section */}
            {user.activity && (
              <div className="mt-4 space-y-2">
                <div className="text-[11px] font-bold uppercase tracking-[0.06em] text-[#7f839c] px-0.5">
                  ACTIVITY
                </div>
                <div
                  className="rounded-2xl p-4"
                  style={{
                    background: 'linear-gradient(160deg, #281b25 0%, #1d1b24 100%)',
                    border: '1px solid rgba(224, 122, 122, 0.65)',
                    boxShadow: '0 0 22px rgba(224, 122, 122, 0.16)',
                  }}
                >
                  <div className="flex items-start gap-3">
                    {/* Game Square Artwork */}
                    <div
                      className="w-14 h-14 rounded-xl flex items-center justify-center relative shrink-0"
                      style={{
                        background:
                          'linear-gradient(135deg, #d977a6 0%, #a76be8 52%, #7c5cff 100%)',
                      }}
                    >
                      <Gamepad2 className="w-7 h-7 text-[#252635]" strokeWidth={2.2} />
                      <span
                        className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-[#181923] flex items-center justify-center"
                        style={{ border: '1.5px solid rgba(255,255,255,0.16)' }}
                      >
                        <Gamepad2 className="w-2.5 h-2.5 text-[#c6c8d8]" />
                      </span>
                    </div>

                    {/* Title & Details */}
                    <div className="flex-1 min-w-0">
                      <div className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-[#9a9cb3]">
                        {user.activity.kind}
                      </div>
                      <div className="text-[15.5px] font-bold text-white leading-snug truncate">
                        {user.activity.title}
                      </div>
                      <div className="text-xs text-[#d0d2e2] truncate">
                        {user.activity.details}
                      </div>
                      <div className="text-xs text-[#9a9cb3] truncate">
                        {user.activity.state}
                      </div>
                    </div>

                    {/* LIVE Pill + Elapsed */}
                    <div className="shrink-0 flex flex-col items-end gap-1.5">
                      {user.activity.isLive !== false && (
                        <span
                          className="px-2.5 py-0.5 rounded-full text-[10.5px] font-bold inline-flex items-center gap-1.5 text-[#4ade80]"
                          style={{
                            backgroundColor: '#173228',
                            border: '1px solid rgba(52,211,153,0.35)',
                          }}
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-[#4ade80]" />
                          LIVE
                        </span>
                      )}
                      <span className="text-xs font-mono tabular-nums text-[#c6c8d8]">
                        {user.activity.elapsed}
                      </span>
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="mt-3.5 space-y-1.5">
                    <div className="h-1 w-full rounded-full bg-[#4ade80]" />
                    <div className="text-[11px] font-mono tabular-nums text-[#8e91a8] text-right">
                      {user.activity.elapsed}
                    </div>
                  </div>

                  {/* Activity Actions */}
                  <div className="grid grid-cols-2 gap-2.5 mt-3">
                    <button
                      type="button"
                      onClick={() => {
                        setJoinRequested(true);
                        showToast(`Sent join request for ${user.activity?.title}`);
                      }}
                      className="py-2 px-3 rounded-full text-xs font-semibold text-white transition-colors cursor-pointer whitespace-nowrap"
                      style={{
                        backgroundColor: joinRequested
                          ? 'rgba(74, 222, 128, 0.14)'
                          : 'rgba(255,255,255,0.04)',
                        border: joinRequested
                          ? '1px solid rgba(74, 222, 128, 0.45)'
                          : '1px solid rgba(255,255,255,0.16)',
                      }}
                    >
                      {joinRequested ? 'Requested ✓' : 'Ask to Join'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (!isSelf) {
                          onMessage(user.id);
                          onClose();
                        } else {
                          showToast(`Playing ${user.activity?.title}`);
                        }
                      }}
                      className="py-2 px-3 rounded-full text-xs font-semibold text-white hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
                      style={{
                        backgroundColor: 'rgba(255,255,255,0.04)',
                        border: '1px solid rgba(255,255,255,0.16)',
                      }}
                    >
                      Message
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Mutual Servers & Friends Button (opens 2-tab popup) */}
            <div className="mt-3">
              <button
                type="button"
                onClick={() => {
                  setMutualTab('servers');
                  setMutualOpen(true);
                }}
                className="w-full rounded-xl px-4 py-3 flex items-center justify-between transition-colors cursor-pointer hover:bg-[#252635]"
                style={{
                  backgroundColor: '#1e1f2c',
                  border: '1px solid rgba(255,255,255,0.07)',
                }}
              >
                <span className="text-[13.5px] font-semibold text-white">Mutual</span>
                <span className="flex items-center gap-2 text-xs text-[#9b9eb4] tabular-nums">
                  <span>
                    {mutualServers.length} {mutualServers.length === 1 ? 'server' : 'servers'} ·{' '}
                    {mutualFriends.length} {mutualFriends.length === 1 ? 'friend' : 'friends'}
                  </span>
                  <ChevronRight className="w-4 h-4" />
                </span>
              </button>
            </div>

            {/* Connections */}
            {user.connections && user.connections.length > 0 && (
              <div className="mt-4 space-y-2">
                <div className="flex items-center justify-between px-0.5 relative" ref={connectionsMenuRef}>
                  <span className="text-[11px] font-bold uppercase tracking-[0.06em] text-[#7f839c]">
                    CONNECTIONS
                  </span>
                  <button
                    type="button"
                    onClick={() => setConnectionsMenuOpen((v) => !v)}
                    aria-label="Connections copy menu"
                    aria-expanded={connectionsMenuOpen}
                    aria-haspopup="menu"
                    className="p-1 -mr-1 rounded-md text-[#7f839c] hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
                  >
                    <MoreHorizontal className="w-4 h-4" />
                  </button>

                  {connectionsMenuOpen && (
                    <div
                      role="menu"
                      aria-label="Copy a connection"
                      className="absolute right-0 top-7 w-60 rounded-xl p-1.5 shadow-2xl z-30"
                      style={{
                        backgroundColor: '#14151F',
                        border: '1px solid rgba(255,255,255,0.09)',
                        boxShadow: '0 16px 40px rgba(0,0,0,0.6)',
                      }}
                    >
                      <div className="px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-[0.06em] text-[#8E91A8]">
                        Copy Connection
                      </div>
                      <div className="space-y-0.5 mt-0.5">
                        {user.connections.map((conn) => {
                          const isCopied = copiedId === conn.id;
                          return (
                            <button
                              key={`copy-${conn.id}`}
                              type="button"
                              role="menuitem"
                              onClick={() => {
                                handleCopy(conn.id, conn.handle, `${conn.label} handle`);
                                setConnectionsMenuOpen(false);
                              }}
                              className="w-full px-2 py-2 rounded-lg flex items-center justify-between gap-2.5 text-left hover:bg-white/[0.07] transition-colors cursor-pointer group"
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <ConnectionPlatformIcon platform={conn.platform} size="sm" />
                                <div className="min-w-0">
                                  <div className="text-xs font-semibold text-[#F5F6FA] leading-tight truncate">
                                    {conn.label}
                                  </div>
                                  <div className="text-[11px] text-[#8E91A8] truncate">
                                    {conn.handle}
                                  </div>
                                </div>
                              </div>
                              {isCopied ? (
                                <Check className="w-3.5 h-3.5 text-[#34D399] shrink-0" />
                              ) : (
                                <Copy className="w-3.5 h-3.5 text-[#8E91A8] group-hover:text-white shrink-0 transition-colors" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  {user.connections.map((conn) => (
                    <button
                      key={conn.id}
                      type="button"
                      onClick={(e) => openLeavingWarning(conn, e.currentTarget)}
                      aria-label={`${conn.label} ${conn.handle} — open external link`}
                      className="w-full text-left rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-3 transition-colors hover:bg-[#242535] cursor-pointer group"
                      style={{
                        backgroundColor: '#1e1f2c',
                        border: '1px solid rgba(255,255,255,0.07)',
                      }}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <ConnectionPlatformIcon platform={conn.platform} />
                        <div className="min-w-0">
                          <div className="text-[13.5px] font-semibold text-white leading-tight">
                            {conn.label}
                          </div>
                          <div className="text-xs text-[#8e91a8] truncate">{conn.handle}</div>
                        </div>
                      </div>

                      <span
                        aria-hidden="true"
                        className="p-1.5 rounded-lg text-[#8e91a8] group-hover:text-white group-hover:bg-white/10 transition-colors shrink-0"
                      >
                        <Link2 className="w-4 h-4" />
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Note */}
            <div className="mt-4 space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-[0.06em] text-[#7f839c] px-0.5">
                NOTE
              </div>
              <input
                type="text"
                value={note}
                onChange={(e) => onUpdateNote(user.id, e.target.value)}
                placeholder={`Add a note about ${user.displayName}`}
                className="w-full rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-[#5e627a] focus:outline-none focus:ring-1 focus:ring-[#5c64f4]"
                style={{
                  backgroundColor: '#11121a',
                  border: '1px solid rgba(255,255,255,0.06)',
                }}
              />
              <div className="text-[11.5px] text-[#7f839c] px-0.5">
                Only you can see this note.
              </div>
            </div>
              </>
            )}

            {/* Twitter-Style Content Card (Discord Profile Look & Card Surface) */}
            {subView === 'twitter' && (
              <div
                className="mt-4 rounded-2xl overflow-hidden"
                style={{
                  backgroundColor: '#1e1f2c',
                  border: '1px solid rgba(255,255,255,0.07)',
                }}
              >
                {/* Bio + Joined + Following/Followers/Posts */}
                <div
                  className="p-4 pb-3 space-y-2.5"
                  style={{ borderBottom: '1px solid rgba(255,255,255,0.07)' }}
                >
                  <div className="text-[11px] font-bold uppercase tracking-[0.06em] text-[#7f839c]">
                    GLOBAL FEED · POSTS
                  </div>
                  <p className="text-[13.5px] leading-[1.48] text-[#ececf4]">
                    {user.bio || user.customStatus || 'Huddle community member and creator.'}
                  </p>
                  <div className="text-[12px] text-[#8e91a8]">
                    Joined {formatShortDate(user.huddleJoinedAt)} · Member since{' '}
                    {formatShortDate(user.serverJoinedAt || user.joinedAt)}
                  </div>
                  <div className="flex items-center gap-3.5 text-[13px] tabular-nums pt-0.5">
                    <span>
                      <strong className="font-bold text-white">{twitterFollowingCount}</strong>{' '}
                      <span className="text-[#8e91a8]">Following</span>
                    </span>
                    <span>
                      <strong className="font-bold text-white">
                        {user.followersCount || '1.9K'}
                      </strong>{' '}
                      <span className="text-[#8e91a8]">Followers</span>
                    </span>
                    <span>
                      <strong className="font-bold text-white">{userTopPosts.length}</strong>{' '}
                      <span className="text-[#8e91a8]">
                        {userTopPosts.length === 1 ? 'Post' : 'Posts'}
                      </span>
                    </span>
                  </div>
                </div>

                {/* 4-Tab Bar */}
                <div
                  className="grid grid-cols-4 h-10"
                  style={{ borderBottom: '1px solid rgba(255,255,255,0.07)' }}
                >
                  {(
                    [
                      { id: 'posts', label: 'Posts' },
                      { id: 'replies', label: 'Replies' },
                      { id: 'media', label: 'Media' },
                      { id: 'likes', label: 'Likes' },
                    ] as const
                  ).map((t) => {
                    const active = twitterTab === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setTwitterTab(t.id)}
                        className={`relative flex items-center justify-center text-[13px] font-semibold transition-colors cursor-pointer ${
                          active ? 'text-white' : 'text-[#8e91a8] hover:text-[#c6c8d8]'
                        }`}
                      >
                        <span>{t.label}</span>
                        {active && (
                          <span className="absolute bottom-0 left-3 right-3 h-[2.5px] rounded-full bg-[#5c64f4]" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Posts / Empty State */}
                {activeTwitterList.length === 0 ? (
                  <div className="py-10 px-6 flex flex-col items-center text-center">
                    <div
                      className="w-14 h-14 rounded-full overflow-hidden flex items-center justify-center font-display font-bold text-xl text-white select-none mb-3.5"
                      style={{ backgroundColor: user.avatarColor }}
                    >
                      {user.avatarUrl && !imgFailed ? (
                        <img
                          src={user.avatarUrl}
                          alt={user.displayName}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span>{user.initials.slice(0, 1)}</span>
                      )}
                    </div>
                    <div className="font-display font-bold text-[15px] text-white">
                      {twitterTab === 'posts'
                        ? 'No posts yet'
                        : twitterTab === 'replies'
                        ? 'No replies yet'
                        : twitterTab === 'media'
                        ? 'No media yet'
                        : 'No likes yet'}
                    </div>
                    <p className="text-xs text-[#8e91a8] mt-1">
                      {twitterTab === 'posts'
                        ? `${user.displayName} hasn't posted yet.`
                        : twitterTab === 'replies'
                        ? `${user.displayName} hasn't replied to any posts yet.`
                        : twitterTab === 'media'
                        ? `${user.displayName} hasn't shared any media yet.`
                        : `${user.displayName} hasn't liked any posts yet.`}
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-white/[0.06]">
                    {activeTwitterList.map((post) => {
                      const postAuthor = users[post.authorId] || user;
                      return (
                        <div
                          key={post.id}
                          className="p-3.5 space-y-2 hover:bg-white/[0.025] transition-colors"
                        >
                          <div className="flex items-start gap-2.5">
                            <Avatar
                              user={postAuthor}
                              size="sm"
                              statusBorderColor="#1e1f2c"
                            />
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-1.5 text-xs">
                                <span className="font-semibold text-white truncate">
                                  {postAuthor.displayName}
                                </span>
                                <span className="text-[#8e91a8] truncate">
                                  @{postAuthor.username}
                                </span>
                                <span className="text-[#8e91a8]">·</span>
                                <span className="text-[#8e91a8] tabular-nums shrink-0">
                                  {formatRelativeShort(post.timestamp)}
                                </span>
                              </div>
                              {post.content && (
                                <p className="mt-1 text-[13px] leading-relaxed text-[#ececf4] whitespace-pre-wrap break-words">
                                  {post.content}
                                </p>
                              )}

                              {post.sharedMessage && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (onNavigateToServer) {
                                      onNavigateToServer(
                                        post.sharedMessage!.serverId,
                                        post.sharedMessage!.channelId
                                      );
                                      onClose();
                                    }
                                  }}
                                  className="mt-2 w-full text-left rounded-xl p-2.5 hover:border-[#5c64f4]/60 transition-colors cursor-pointer"
                                  style={{
                                    backgroundColor: '#151622',
                                    border: '1px solid rgba(255,255,255,0.08)',
                                  }}
                                >
                                  <div className="flex items-center justify-between text-[11px] text-[#a5a8ff] font-semibold">
                                    <span className="inline-flex items-center gap-1 truncate">
                                      <Hash className="w-3 h-3 shrink-0" />
                                      {post.sharedMessage.serverName} · #
                                      {post.sharedMessage.channelName}
                                    </span>
                                    <span>Open →</span>
                                  </div>
                                  <p className="mt-1 text-xs text-[#c6c8d8] line-clamp-2">
                                    {post.sharedMessage.content}
                                  </p>
                                </button>
                              )}

                              {post.sharedVideo && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (onOpenWatchVideo) {
                                      onOpenWatchVideo(post.sharedVideo!.videoId);
                                      onClose();
                                    }
                                  }}
                                  className="mt-2 w-full text-left rounded-xl overflow-hidden flex items-center gap-2.5 p-2 hover:border-[#5c64f4]/60 transition-colors cursor-pointer"
                                  style={{
                                    backgroundColor: '#151622',
                                    border: '1px solid rgba(255,255,255,0.08)',
                                  }}
                                >
                                  <img
                                    src={post.sharedVideo.thumbnail}
                                    alt={post.sharedVideo.title}
                                    referrerPolicy="no-referrer"
                                    className="w-20 h-12 rounded-lg object-cover shrink-0"
                                  />
                                  <div className="min-w-0 flex-1">
                                    <div className="text-xs font-semibold text-white line-clamp-1">
                                      {post.sharedVideo.title}
                                    </div>
                                    <div className="text-[11px] text-[#8e91a8] mt-0.5 truncate">
                                      {post.sharedVideo.channel} · {post.sharedVideo.duration}
                                    </div>
                                  </div>
                                </button>
                              )}

                              {post.liveAnnouncement && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (onOpenWatchLive) {
                                      onOpenWatchLive(post.liveAnnouncement!.streamId);
                                      onClose();
                                    }
                                  }}
                                  className="mt-2 w-full text-left rounded-xl overflow-hidden flex items-center gap-2.5 p-2 hover:border-[#ef4444]/60 transition-colors cursor-pointer"
                                  style={{
                                    backgroundColor: '#151622',
                                    border: '1px solid rgba(255,255,255,0.08)',
                                  }}
                                >
                                  <img
                                    src={post.liveAnnouncement.thumbnail}
                                    alt={post.liveAnnouncement.title}
                                    referrerPolicy="no-referrer"
                                    className="w-20 h-12 rounded-lg object-cover shrink-0"
                                  />
                                  <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-1.5">
                                      <span className="px-1.5 py-0.5 rounded bg-[#dc2626] text-white text-[9px] font-bold inline-flex items-center gap-0.5">
                                        <Radio className="w-2.5 h-2.5" />
                                        LIVE
                                      </span>
                                      <span className="text-xs font-semibold text-white truncate">
                                        {post.liveAnnouncement.title}
                                      </span>
                                    </div>
                                    <div className="text-[11px] text-[#8e91a8] mt-0.5 truncate">
                                      {post.liveAnnouncement.channel}
                                    </div>
                                  </div>
                                </button>
                              )}

                              <div className="mt-2 flex items-center gap-5 text-[11px] text-[#8e91a8] tabular-nums">
                                <span className="inline-flex items-center gap-1">
                                  <MessageCircle className="w-3.5 h-3.5" />
                                  {feedPosts.filter((r) => r.replyToPostId === post.id).length}
                                </span>
                                <span className="inline-flex items-center gap-1">
                                  <Repeat2 className="w-3.5 h-3.5" />
                                  {post.repostedBy.length}
                                </span>
                                <span className="inline-flex items-center gap-1">
                                  <Heart className="w-3.5 h-3.5" />
                                  {post.likedBy.length}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* YouTube-Style Content Card (Discord Profile Look & Card Surface) */}
            {subView === 'youtube' && (
              <div
                className="mt-4 rounded-2xl overflow-hidden"
                style={{
                  backgroundColor: '#1e1f2c',
                  border: '1px solid rgba(255,255,255,0.07)',
                }}
              >
                {/* Channel Stats + Bio */}
                <div
                  className="p-4 pb-3 space-y-2"
                  style={{ borderBottom: '1px solid rgba(255,255,255,0.07)' }}
                >
                  <div className="text-[11px] font-bold uppercase tracking-[0.06em] text-[#7f839c]">
                    WATCH CHANNEL · VIDEOS
                  </div>
                  <div className="text-[12.5px] text-[#8e91a8] tabular-nums">
                    {user.subscribersCount || '2.7K'} subscribers · {youtubeAllVideos.length}{' '}
                    {youtubeAllVideos.length === 1 ? 'video' : 'videos'} · Joined{' '}
                    {formatShortDate(user.huddleJoinedAt)}
                  </div>
                  <p className="text-[13.5px] leading-[1.48] text-[#ececf4]">
                    {user.bio || user.customStatus || `Official Watch channel for ${user.displayName}.`}
                  </p>
                </div>

                {/* 3-Tab Bar */}
                <div
                  className="flex items-center gap-6 px-4 h-10"
                  style={{ borderBottom: '1px solid rgba(255,255,255,0.07)' }}
                >
                  {(
                    [
                      { id: 'videos', label: 'Videos' },
                      { id: 'shorts', label: 'Shorts' },
                      { id: 'about', label: 'About' },
                    ] as const
                  ).map((t) => {
                    const active = youtubeTab === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setYoutubeTab(t.id)}
                        className={`relative h-full flex items-center text-[13px] font-semibold transition-colors cursor-pointer ${
                          active ? 'text-white' : 'text-[#8e91a8] hover:text-[#c6c8d8]'
                        }`}
                      >
                        <span>{t.label}</span>
                        {active && (
                          <span className="absolute bottom-0 left-0 right-0 h-[2.5px] rounded-full bg-[#ef4444]" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Channel Tab Body */}
                {youtubeTab === 'about' ? (
                  <div className="p-4 space-y-3">
                    <div
                      className="rounded-xl p-3.5 space-y-1.5"
                      style={{
                        backgroundColor: '#151622',
                        border: '1px solid rgba(255,255,255,0.07)',
                      }}
                    >
                      <div className="text-[11px] font-bold uppercase tracking-wider text-[#7f839c]">
                        Description
                      </div>
                      <p className="text-[13px] text-[#ececf4] leading-relaxed">
                        {user.bio || `Official Watch channel for ${user.displayName}.`}
                      </p>
                    </div>
                    <div
                      className="rounded-xl p-3.5 space-y-1.5 text-xs text-[#c6c8d8] tabular-nums"
                      style={{
                        backgroundColor: '#151622',
                        border: '1px solid rgba(255,255,255,0.07)',
                      }}
                    >
                      <div className="text-[11px] font-bold uppercase tracking-wider text-[#7f839c]">
                        Channel Details
                      </div>
                      <div>Joined {formatShortDate(user.huddleJoinedAt)}</div>
                      <div>{user.subscribersCount || '2.7K'} subscribers</div>
                      <div>{youtubeAllVideos.length} uploaded videos</div>
                    </div>
                  </div>
                ) : (youtubeTab === 'videos' ? youtubeStandardVideos : youtubeShorts).length === 0 ? (
                  <div className="py-10 px-6 flex flex-col items-center text-center">
                    <div
                      className="w-14 h-14 rounded-full overflow-hidden flex items-center justify-center font-display font-bold text-xl text-white select-none mb-3.5"
                      style={{ backgroundColor: user.avatarColor }}
                    >
                      {user.avatarUrl && !imgFailed ? (
                        <img
                          src={user.avatarUrl}
                          alt={user.displayName}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span>{user.initials.slice(0, 1)}</span>
                      )}
                    </div>
                    <div className="font-display font-bold text-[15px] text-white">
                      {youtubeTab === 'videos' ? 'No videos yet' : 'No shorts yet'}
                    </div>
                    <p className="text-xs text-[#8e91a8] mt-1">
                      {youtubeTab === 'videos'
                        ? `${user.displayName} hasn't uploaded any videos yet.`
                        : `${user.displayName} hasn't uploaded any shorts yet.`}
                    </p>
                  </div>
                ) : (
                  <div className="p-3.5 space-y-2.5">
                    {(youtubeTab === 'videos' ? youtubeStandardVideos : youtubeShorts).map((vid) => (
                      <button
                        key={vid.id}
                        type="button"
                        onClick={() => {
                          if (onOpenWatchVideo) {
                            onOpenWatchVideo(vid.id);
                            onClose();
                          }
                        }}
                        className="w-full flex items-start gap-3 p-2 rounded-xl text-left hover:bg-white/[0.04] transition-colors cursor-pointer group"
                        style={{
                          backgroundColor: '#151622',
                          border: '1px solid rgba(255,255,255,0.07)',
                        }}
                      >
                        <div className="relative w-32 aspect-video rounded-lg overflow-hidden shrink-0 bg-[#0e0f16]">
                          <img
                            src={vid.thumbnail}
                            alt={vid.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                          />
                          <span className="absolute bottom-1 right-1 px-1 py-0.5 rounded bg-black/80 text-white text-[10px] font-semibold tabular-nums">
                            {vid.duration}
                          </span>
                        </div>
                        <div className="min-w-0 flex-1 py-0.5">
                          <div className="text-[13px] font-semibold text-white leading-snug line-clamp-2 group-hover:text-[#a5a8ff]">
                            {vid.title}
                          </div>
                          <div className="text-[11px] text-[#8e91a8] mt-1 tabular-nums">
                            {vid.views} · {vid.uploadedAt}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Mutuals 2-Tab Popup */}
        {mutualOpen && (
          <div
            className="absolute inset-0 z-40 flex items-center justify-center p-4 bg-black/65 backdrop-blur-[2px]"
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) setMutualOpen(false);
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Mutual servers and friends"
              className="w-full max-w-[356px] rounded-2xl overflow-hidden flex flex-col max-h-[78vh] shadow-2xl"
              style={{
                backgroundColor: '#1a1b26',
                border: '1px solid rgba(255,255,255,0.1)',
              }}
            >
              {/* Popup Header */}
              <div
                className="px-4 py-3 flex items-center justify-between shrink-0"
                style={{ borderBottom: '1px solid rgba(255,255,255,0.07)' }}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <Users className="w-4 h-4 text-[#a5a8ff] shrink-0" />
                  <h3 className="font-display font-semibold text-sm text-white truncate">
                    Mutual with {user.displayName}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setMutualOpen(false)}
                  aria-label="Close mutuals popup"
                  className="p-1 rounded-md text-[#8e91a8] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* 2 Tabs */}
              <div className="px-4 pt-3 shrink-0">
                <div
                  className="grid grid-cols-2 gap-1 p-1 rounded-xl"
                  style={{
                    backgroundColor: '#12131c',
                    border: '1px solid rgba(255,255,255,0.06)',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setMutualTab('servers')}
                    className={`py-1.5 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                      mutualTab === 'servers'
                        ? 'bg-[#252635] text-white shadow-sm'
                        : 'text-[#8e91a8] hover:text-white'
                    }`}
                  >
                    Mutual Servers ({mutualServers.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setMutualTab('friends')}
                    className={`py-1.5 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                      mutualTab === 'friends'
                        ? 'bg-[#252635] text-white shadow-sm'
                        : 'text-[#8e91a8] hover:text-white'
                    }`}
                  >
                    Mutual Friends ({mutualFriends.length})
                  </button>
                </div>
              </div>

              {/* Tab Body */}
              <div className="flex-1 min-h-0 overflow-y-auto hd-scroll-hidden p-4 space-y-2">
                {mutualTab === 'servers' ? (
                  mutualServers.length === 0 ? (
                    <div className="py-8 text-center text-xs text-[#8e91a8]">
                      No mutual servers yet.
                    </div>
                  ) : (
                    mutualServers.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => {
                          setMutualOpen(false);
                          onSelectServer(s.id);
                          onClose();
                        }}
                        className="w-full flex items-center gap-3 p-2.5 rounded-xl text-left transition-colors cursor-pointer hover:bg-[#282a3b] group"
                        style={{
                          backgroundColor: '#20212f',
                          border: '1px solid rgba(255,255,255,0.06)',
                        }}
                      >
                        {s.iconUrl ? (
                          <img
                            src={s.iconUrl}
                            alt={s.name}
                            referrerPolicy="no-referrer"
                            className="w-9 h-9 rounded-xl object-cover shrink-0"
                          />
                        ) : (
                          <span
                            className="w-9 h-9 rounded-xl text-xs font-bold text-white flex items-center justify-center shrink-0"
                            style={{ backgroundColor: s.accentColor }}
                          >
                            {s.initials}
                          </span>
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-semibold text-white truncate">
                            {s.name}
                          </div>
                          <div className="text-[11px] text-[#8e91a8] tabular-nums">
                            {s.memberIds.length} members
                          </div>
                        </div>
                        <ChevronRight className="w-4 h-4 text-[#7f839c] group-hover:text-white transition-colors shrink-0" />
                      </button>
                    ))
                  )
                ) : mutualFriends.length === 0 ? (
                  <div className="py-8 text-center text-xs text-[#8e91a8]">
                    No mutual friends yet.
                  </div>
                ) : (
                  mutualFriends.map((mf) => (
                    <div
                      key={mf.id}
                      onClick={() => {
                        setMutualOpen(false);
                        onSelectUser(mf);
                      }}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setMutualOpen(false);
                          onSelectUser(mf);
                        }
                      }}
                      className="flex items-center justify-between gap-3 p-2.5 rounded-xl transition-colors cursor-pointer hover:bg-[#282a3b]"
                      style={{
                        backgroundColor: '#20212f',
                        border: '1px solid rgba(255,255,255,0.06)',
                      }}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Avatar
                          user={mf}
                          size="sm"
                          showStatus
                          statusBorderColor="#20212f"
                        />
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-white truncate">
                            {mf.displayName}
                          </div>
                          <div className="text-[11px] text-[#8e91a8] truncate">
                            @{mf.username}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setMutualOpen(false);
                          onMessage(mf.id);
                          onClose();
                        }}
                        className="px-2.5 py-1 rounded-lg bg-[#2a2b3c] hover:bg-[#5c64f4] text-[11px] font-medium text-white transition-colors cursor-pointer shrink-0"
                      >
                        Message
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* Unfriend Confirmation Popup */}
        {confirmUnfriendOpen && (
          <div
            className="absolute inset-0 z-40 flex items-center justify-center p-4 bg-black/65 backdrop-blur-[2px]"
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) setConfirmUnfriendOpen(false);
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label={`Remove ${user.displayName} as a friend`}
              className="w-full max-w-[332px] rounded-2xl p-5 shadow-2xl space-y-4"
              style={{
                backgroundColor: '#1a1b26',
                border: '1px solid rgba(255,255,255,0.1)',
              }}
            >
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#F23F43]/15 text-[#F87171] flex items-center justify-center shrink-0">
                  <UserMinus className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-display font-semibold text-sm text-white">
                    Remove {user.displayName}?
                  </h3>
                  <p className="text-xs text-[#9b9eb4] mt-1 leading-relaxed">
                    Are you sure you want to remove <strong className="text-white font-medium">@{user.username}</strong> from your friends list?
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setConfirmUnfriendOpen(false)}
                  className="py-2 px-3 rounded-xl bg-[#252635] hover:bg-[#2f3042] text-xs font-semibold text-white transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onRemoveFriend(user.id);
                    setConfirmUnfriendOpen(false);
                    showToast(`Removed ${user.displayName} from friends`);
                  }}
                  className="py-2 px-3 rounded-xl bg-[#F23F43] hover:bg-[#dc2626] text-xs font-semibold text-white transition-colors cursor-pointer"
                >
                  Unfriend
                </button>
              </div>
            </div>
          </div>
        )}
        {/* You're Leaving Huddle Popup */}
        {leavingConnection && leavingTarget && (
          <div
            className={`absolute inset-0 z-40 flex items-center justify-center p-3 ${
              leavingClosing ? 'hd-leaving-backdrop-out' : 'hd-leaving-backdrop-in'
            }`}
            style={{ backgroundColor: 'rgba(0, 0, 0, 0.72)' }}
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) dismissLeavingWarning(true);
            }}
          >
            <div
              ref={leavingModalRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby="leaving-huddle-title"
              aria-describedby="leaving-huddle-desc"
              className={`w-full max-w-[320px] rounded-[20px] p-5 ${
                leavingClosing ? 'hd-leaving-card-out' : 'hd-leaving-card-in'
              }`}
              style={{
                backgroundColor: '#14151F',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                boxShadow: '0 24px 60px rgba(0, 0, 0, 0.55)',
              }}
            >
              {/* 1. Header row — heading (left) and close button (right) */}
              <div className="flex items-center justify-between gap-3">
                <h3
                  id="leaving-huddle-title"
                  className="text-[18px] font-bold text-[#F5F6FA] leading-snug text-left"
                >
                  You’re leaving Huddle
                </h3>
                <button
                  type="button"
                  onClick={() => dismissLeavingWarning(true)}
                  aria-label="Close"
                  className="w-8 h-8 rounded-full flex items-center justify-center text-[#C6C8D8] hover:text-white active:opacity-85 transition-opacity cursor-pointer shrink-0"
                  style={{ backgroundColor: 'rgba(255, 255, 255, 0.08)' }}
                >
                  <X className="w-[18px] h-[18px]" />
                </button>
              </div>

              {/* 2. Body copy */}
              <p
                id="leaving-huddle-desc"
                className="mt-2 text-[13px] leading-[1.5] text-[#C6C8D8] text-left"
              >
                This link will take you to an external website. Huddle doesn’t control external
                sites, so be careful with anything you share or download there.
              </p>

              {/* 4. Link preview box (non-interactive) */}
              <div
                className="mt-[14px] min-h-[52px] rounded-[12px] px-3 py-[10px]"
                style={{ backgroundColor: '#0E0F16' }}
              >
                <div className="text-[14px] font-semibold text-[#F5F6FA] leading-tight truncate">
                  {leavingConnection.label}
                </div>
                <div className="mt-0.5 text-[12px] font-mono text-[#8E91A8] leading-tight truncate">
                  {leavingTarget.displayTarget}
                </div>
              </div>

              {/* 5. Action button row */}
              <div className="mt-4 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => dismissLeavingWarning(true)}
                  className="h-[44px] rounded-[12px] text-[14px] font-semibold text-white hover:bg-white/[0.13] active:opacity-85 transition-opacity flex items-center justify-center cursor-pointer"
                  style={{ backgroundColor: 'rgba(255, 255, 255, 0.08)' }}
                >
                  Stay Here
                </button>
                {leavingTarget.url ? (
                  <a
                    href={leavingTarget.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Continue — opens an external website"
                    onClick={(e) => {
                      if (leavingConfirmedRef.current) {
                        e.preventDefault();
                        return;
                      }
                      leavingConfirmedRef.current = true;
                      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
                        navigator.vibrate(10);
                      }
                      window.setTimeout(() => {
                        dismissLeavingWarning(false);
                      }, 0);
                    }}
                    className="h-[44px] rounded-[12px] bg-[#6366F1] hover:bg-[#5558E6] active:opacity-85 transition-opacity text-[14px] font-semibold text-white flex items-center justify-center gap-[6px] cursor-pointer no-underline"
                  >
                    <span>Continue</span>
                    <ExternalLink className="w-[15px] h-[15px] shrink-0" aria-hidden="true" />
                  </a>
                ) : (
                  <button
                    type="button"
                    disabled
                    aria-label="Continue — opens an external website"
                    className="h-[44px] rounded-[12px] bg-[#6366F1] opacity-50 text-[14px] font-semibold text-white flex items-center justify-center gap-[6px] cursor-not-allowed"
                  >
                    <span>Continue</span>
                    <ExternalLink className="w-[15px] h-[15px] shrink-0" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
