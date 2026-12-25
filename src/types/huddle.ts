export type UserStatus = 'online' | 'idle' | 'dnd' | 'offline';

export type ChannelType =
  | 'text'
  | 'voice'
  | 'forum'
  | 'announcement'
  | 'stage'
  | 'canvas';

export type ForumTemplateId =
  | 'blank'
  | 'suggestions'
  | 'ideas'
  | 'feedback'
  | 'reports';

export interface CanvasAppWidget {
  id: string;
  kind: 'poll' | 'checklist' | 'notes' | 'counter' | 'links';
  title: string;
  question?: string;
  options?: string[];
  items?: string[];
  body?: string;
  targetCount?: number;
}

export interface CanvasAppDefinition {
  id: string;
  name: string;
  description: string;
  authorType: 'huddle' | 'user';
  authorName: string;
  kind: 'polls' | 'kanban' | 'whiteboard' | 'events' | 'checklist' | 'custom';
  accentColor: string;
  widgets?: CanvasAppWidget[];
}

export interface ForumPostReply {
  id: string;
  authorId: string;
  content: string;
  timestamp: string;
}

export interface ForumPost {
  id: string;
  channelId: string;
  authorId: string;
  title: string;
  content: string;
  tags: string[];
  timestamp: string;
  upvoterIds: string[];
  pinned?: boolean;
  solved?: boolean;
  replies: ForumPostReply[];
}

export interface CanvasPollItem {
  id: string;
  question: string;
  createdBy: string;
  options: { id: string; text: string; voterIds: string[] }[];
}

export interface CanvasKanbanCard {
  id: string;
  title: string;
  column: 'todo' | 'doing' | 'done';
  authorId: string;
  priority: 'low' | 'medium' | 'high';
}

export interface CanvasStickyNote {
  id: string;
  text: string;
  color: string;
  authorId: string;
}

export interface CanvasEventItem {
  id: string;
  title: string;
  when: string;
  location: string;
  goingIds: string[];
  maybeIds: string[];
}

export interface CanvasChecklistItem {
  id: string;
  text: string;
  done: boolean;
  addedBy: string;
}

export interface CanvasChannelState {
  polls: CanvasPollItem[];
  kanbanCards: CanvasKanbanCard[];
  whiteboardDataUrl?: string;
  stickyNotes: CanvasStickyNote[];
  events: CanvasEventItem[];
  checklist: CanvasChecklistItem[];
  customNotes: Record<string, string>;
  customCounters: Record<string, number>;
  customLinks: Record<string, { label: string; url: string }[]>;
}

export interface StageChannelState {
  speakerIds: string[];
  raisedHandIds: string[];
  audienceIds: string[];
  liveTopic?: string;
}

export interface UserActivity {
  kind: string;
  title: string;
  details: string;
  state: string;
  elapsed: string;
  isLive?: boolean;
  accentColor?: string;
}

export interface UserConnection {
  id: string;
  platform:
    | 'spotify'
    | 'instagram'
    | 'github'
    | 'twitch'
    | 'youtube'
    | 'tiktok'
    | 'reddit'
    | 'steam'
    | 'xbox';
  label: string;
  handle: string;
  url?: string;
}

export type ProfileBadge = 'crown' | 'bolt' | 'ribbon' | 'play';

export interface User {
  id: string;
  username: string;
  displayName: string;
  pronouns?: string;
  avatarUrl?: string;
  initials: string;
  avatarColor: string;
  bannerColor?: string;
  nameColor?: string;
  status: UserStatus;
  statusEmoji?: string;
  customStatus?: string;
  roleId?: string;
  extraRoles?: { name: string; color: string }[];
  bio?: string;
  joinedAt: string;
  serverJoinedAt?: string;
  huddleJoinedAt?: string;
  company?: string;
  serverTag?: {
    code: string;
    label: string;
  };
  sparks?: number;
  followersCount?: string;
  subscribersCount?: string;
  badges?: ProfileBadge[];
  activity?: UserActivity;
  connections?: UserConnection[];
}

export interface Role {
  id: string;
  name: string;
  color: string;
  order: number;
}

export interface Category {
  id: string;
  name: string;
  collapsed?: boolean;
}

export interface Channel {
  id: string;
  serverId: string;
  categoryId: string;
  name: string;
  type: ChannelType;
  topic?: string;
  isPrivate?: boolean;
  forumTemplate?: ForumTemplateId;
  forumTags?: string[];
  forumGuidelines?: string;
  canvasAppId?: string;
  unreadCount?: number;
  voiceUserIds?: string[];
}

export interface Server {
  id: string;
  name: string;
  initials: string;
  iconUrl?: string;
  accentColor: string;
  inviteCode: string;
  categories: Category[];
  roles: Role[];
  memberIds: string[];
}

export interface Reaction {
  emoji: string;
  userIds: string[];
}

export interface Attachment {
  id: string;
  name: string;
  url: string;
  type: 'image' | 'file';
  size: number;
}

export interface Message {
  id: string;
  targetId: string; // channelId or dmId
  authorId: string;
  content: string;
  timestamp: string; // ISO string
  edited?: boolean;
  pinned?: boolean;
  replyToId?: string;
  reactions: Reaction[];
  attachments?: Attachment[];
}

export interface DirectMessageThread {
  id: string;
  participantIds: string[];
  unreadCount?: number;
  lastActivity: string;
}

export interface VoiceState {
  connectedChannelId: string | null;
  connectedServerId: string | null;
  muted: boolean;
  deafened: boolean;
  cameraOn: boolean;
  screenSharing: boolean;
  speakingUserIds: string[];
}

export interface AppSettings {
  theme: 'dark' | 'light';
  density: 'cozy' | 'compact';
  showMemberList: boolean;
  soundEnabled: boolean;
}

export interface ServerFolder {
  id: string;
  name: string;
  color: string;
  serverIds: string[];
  expanded: boolean;
}

export type RailItem =
  | { type: 'server'; id: string }
  | { type: 'folder'; id: string };

export interface FeedPollOption {
  id: string;
  text: string;
  voterIds: string[];
}

export interface FeedPoll {
  options: FeedPollOption[];
  durationHours: number;
  endsAt: string;
}

export interface FeedSharedMessage {
  messageId: string;
  serverId: string;
  serverName: string;
  serverInitials: string;
  serverColor: string;
  channelId: string;
  channelName: string;
  authorId: string;
  content: string;
  timestamp: string;
  reactionsCount: number;
}

export interface FeedSharedVideo {
  videoId: string;
  title: string;
  channel: string;
  channelInitials: string;
  channelColor: string;
  duration: string;
  views: string;
  thumbnail: string;
  category: string;
  isShort?: boolean;
}

export interface FeedLiveAnnouncement {
  streamId: string;
  title: string;
  channel: string;
  channelInitials: string;
  channelColor: string;
  category: string;
  viewers: number;
  thumbnail: string;
  isLive: boolean;
  serverId?: string;
  channelId?: string;
}

export interface FeedPostAttachment {
  id: string;
  url: string;
  alt: string;
}

export interface FeedPost {
  id: string;
  authorId: string;
  content: string;
  timestamp: string;
  likedBy: string[];
  repostedBy: string[];
  bookmarkedBy: string[];
  replyToPostId?: string;
  quotePostId?: string;
  poll?: FeedPoll;
  sharedMessage?: FeedSharedMessage;
  sharedVideo?: FeedSharedVideo;
  liveAnnouncement?: FeedLiveAnnouncement;
  images?: FeedPostAttachment[];
  pinned?: boolean;
}

export interface FeedNotification {
  id: string;
  type: 'like' | 'repost' | 'reply' | 'follow';
  actorId: string;
  postId?: string;
  preview?: string;
  timestamp: string;
  read: boolean;
}

export interface HuddleState {
  currentUser: User;
  users: Record<string, User>;
  servers: Server[];
  serverFolders: ServerFolder[];
  railOrder: RailItem[];
  channels: Channel[];
  dmThreads: DirectMessageThread[];
  messages: Record<string, Message[]>;
  activeServerId: string | 'home';
  activeChannelId: string | null;
  activeHomeView: 'friends' | 'dm';
  activeDmId: string | null;
  voice: VoiceState;
  settings: AppSettings;
  friendIds: string[];
  friendRequests: { id: string; userId: string; direction: 'incoming' | 'outgoing' }[];
  userNotes: Record<string, string>;
  feedPosts: FeedPost[];
  feedFollowingIds: string[];
  feedNotifications: FeedNotification[];
  forumPosts: ForumPost[];
  canvasApps: CanvasAppDefinition[];
  canvasStates: Record<string, CanvasChannelState>;
  stageStates: Record<string, StageChannelState>;
}

export type TabTarget =
  | { kind: 'channel'; serverId: string; channelId: string }
  | { kind: 'dm'; dmId: string }
  | { kind: 'friends' }
  | { kind: 'feed' }
  | { kind: 'watch' }
  | { kind: 'discover' }
  | { kind: 'new-tab' };

export interface FeedTabSnapshot {
  navTab: 'home' | 'explore' | 'notifications' | 'bookmarks' | 'profile';
  timelineMode: 'for-you' | 'following';
  profileTab: 'posts' | 'replies' | 'media' | 'likes';
  activeThreadPostId: string | null;
  activeHashtag: string | null;
  searchQuery: string;
  draft: string;
  scrollTop: number;
}

export interface WatchTabSnapshot {
  activeTab: 'home' | 'live' | 'shorts' | 'subscriptions' | 'library';
  activeCategory: 'All' | 'Gaming' | 'Design' | 'Music' | 'Coding' | 'Art';
  selectedChannel: string | null;
  playingVideoId: string | null;
  activeStreamId: string | null;
  searchQuery: string;
  shortIndex: number;
  progressSec: number;
  scrollTop: number;
}

export interface DiscoverTabSnapshot {
  mode: 'servers' | 'bots';
  searchQuery: string;
  scrollTop: number;
}

export interface WorkspaceTab {
  id: string;
  target: TabTarget;
  pinned?: boolean;
  scrollTop?: number;
  searchQuery?: string;
  draft?: string;
  replyToId?: string | null;
  feedState?: FeedTabSnapshot;
  watchState?: WatchTabSnapshot;
  discoverState?: DiscoverTabSnapshot;
}

