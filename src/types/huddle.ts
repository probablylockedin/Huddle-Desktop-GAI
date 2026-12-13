export type UserStatus = 'online' | 'idle' | 'dnd' | 'offline';

export type ChannelType = 'text' | 'announcement' | 'voice';

export interface User {
  id: string;
  username: string;
  displayName: string;
  avatarUrl?: string;
  initials: string;
  avatarColor: string;
  status: UserStatus;
  customStatus?: string;
  roleId?: string;
  bio?: string;
  joinedAt: string;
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
  friendRequests: { id: string; userId: string; direction: 'incoming' | 'outgoing' }[];
}
