import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CheckCheck,
  Copy,
  CornerUpLeft,
  ExternalLink,
  FolderMinus,
  FolderOpen,
  Hash,
  LogOut,
  Megaphone,
  Menu,
  MessageSquare,
  Pencil,
  Pin,
  Plus,
  Search,
  Trash2,
  User as UserIcon,
  UserPlus,
  Users,
  Volume2,
  X,
} from 'lucide-react';
import { useHuddleState } from './store/useHuddleState';
import {
  Channel,
  DirectMessageThread,
  DiscoverTabSnapshot,
  FeedTabSnapshot,
  Message,
  Server,
  ServerFolder,
  TabTarget,
  User,
  WatchTabSnapshot,
  WorkspaceTab,
} from './types/huddle';
import { ContextMenu, copyText, useContextMenu } from './components/ContextMenu';
import { ServerRail } from './components/ServerRail';
import { ChannelSidebar } from './components/ChannelSidebar';
import { MessageList } from './components/MessageList';
import { MessageComposer } from './components/MessageComposer';
import { MemberSidebar } from './components/MemberSidebar';
import { VoiceStage } from './components/VoiceStage';
import { FriendsView } from './components/FriendsView';
import { Avatar } from './components/Avatar';
import { WorkspaceTabBar } from './components/WorkspaceTabBar';
import { NewTabView } from './components/NewTabView';
import {
  CreateChannelModal,
  CreateServerModal,
  InviteModal,
  PinnedMessagesModal,
  RenameFolderModal,
  UserProfileModal,
} from './components/Modals';
import { SettingsPage } from './components/SettingsPage';
import { DiscoverView } from './components/DiscoverView';
import { WatchView } from './components/WatchView';
import { GlobalFeedView } from './components/GlobalFeedView';
import { ForumChannelView } from './components/ForumChannelView';
import { CanvasChannelView } from './components/CanvasChannelView';
import { StageChannelView } from './components/StageChannelView';
import { BUILTIN_CANVAS_APPS, createInitialCanvasState } from './data/roomTemplates';

const TABS_STORAGE_KEY = 'huddle_workspace_tabs_v1';

function makeTabId(): string {
  return `tab-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function createWorkspaceTab(
  target: TabTarget,
  extra?: Partial<Omit<WorkspaceTab, 'id' | 'target'>>
): WorkspaceTab {
  return {
    id: makeTabId(),
    target,
    ...extra,
  };
}

export default function App() {
  const {
    state,
    selectServer,
    selectChannel,
    selectDm,
    openOrCreateDm,
    setHomeView,
    sendMessage,
    editMessage,
    deleteMessage,
    togglePinMessage,
    toggleReaction,
    createServer,
    leaveServer,
    createChannel,
    toggleCategoryCollapse,
    leaveVoice,
    toggleMute,
    toggleDeafen,
    toggleCamera,
    toggleScreenShare,
    updateCurrentUser,
    updateSettings,
    acceptFriendRequest,
    sendFriendRequest,
    removeFriend,
    markServerRead,
    markChannelRead,
    markDmRead,
    closeDm,
    toggleFolderExpanded,
    renameFolder,
    setFolderColor,
    markFolderRead,
    ungroupFolder,
    createFolderFromServers,
    moveServerIntoFolder,
    removeServerFromFolder,
    reorderRailItem,
    joinDiscoverServer,
    updateUserNote,
    createFeedPost,
    deleteFeedPost,
    toggleFeedLike,
    toggleFeedRepost,
    toggleFeedBookmark,
    voteFeedPoll,
    toggleFeedFollow,
    markFeedNotificationsRead,
    createForumPost,
    replyForumPost,
    toggleForumUpvote,
    toggleForumSolved,
    toggleForumPinned,
    addForumTag,
    createCustomCanvasApp,
    updateCanvasState,
    switchChannelCanvasApp,
    toggleStageRaiseHand,
    toggleStageSpeaker,
    updateStageTopic,
    resetDemoData,
  } = useHuddleState();

  const { menu, openMenu, closeMenu } = useContextMenu();

  const [replyTo, setReplyTo] = useState<Message | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Modals
  const [createServerOpen, setCreateServerOpen] = useState(false);
  const [createChannelCatId, setCreateChannelCatId] = useState<string | null | undefined>(
    undefined
  ); // undefined = closed
  const [inviteOpen, setInviteOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [pinsOpen, setPinsOpen] = useState(false);
  const [profileUser, setProfileUser] = useState<User | null>(null);
  const [renameFolderTarget, setRenameFolderTarget] = useState<ServerFolder | null>(null);

  const buildChatTargetFromState = (): TabTarget => {
    if (state.activeServerId === 'home') {
      if (state.activeHomeView === 'dm' && state.activeDmId) {
        return { kind: 'dm', dmId: state.activeDmId };
      }
      return { kind: 'friends' };
    }
    const srvChannels = state.channels.filter((c) => c.serverId === state.activeServerId);
    const ch =
      srvChannels.find((c) => c.id === state.activeChannelId) ||
      srvChannels.find((c) => c.type === 'text') ||
      srvChannels[0];
    if (ch) {
      return { kind: 'channel', serverId: state.activeServerId, channelId: ch.id };
    }
    return { kind: 'friends' };
  };

  const [tabStore, setTabStore] = useState<{ tabs: WorkspaceTab[]; activeTabId: string }>(() => {
    const initialChat = buildChatTargetFromState();
    const fallbackTabs = [
      createWorkspaceTab(initialChat),
      createWorkspaceTab({ kind: 'feed' }),
    ];
    try {
      const raw = localStorage.getItem(TABS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { tabs?: WorkspaceTab[]; activeTabId?: string };
        if (Array.isArray(parsed.tabs) && parsed.tabs.length > 0) {
          const validServerIds = new Set(state.servers.map((s) => s.id));
          const validChannelIds = new Set(state.channels.map((c) => c.id));
          const validDmIds = new Set(state.dmThreads.map((d) => d.id));
          const sanitized = parsed.tabs.map((t) => {
            if (
              t.target.kind === 'channel' &&
              (!validServerIds.has(t.target.serverId) ||
                !validChannelIds.has(t.target.channelId))
            ) {
              return { ...t, target: initialChat };
            }
            if (t.target.kind === 'dm' && !validDmIds.has(t.target.dmId)) {
              return { ...t, target: { kind: 'friends' } as TabTarget };
            }
            return t;
          });
          const activeId = sanitized.some((t) => t.id === parsed.activeTabId)
            ? (parsed.activeTabId as string)
            : sanitized[0].id;
          return { tabs: sanitized, activeTabId: activeId };
        }
      }
    } catch {
      // ignore invalid saved tabs
    }
    return { tabs: fallbackTabs, activeTabId: fallbackTabs[0].id };
  });

  const tabs = tabStore.tabs;
  const activeTab = tabs.find((t) => t.id === tabStore.activeTabId) || tabs[0];
  const activeTabId = activeTab.id;

  const feedOpen = activeTab.target.kind === 'feed';
  const watchOpen = activeTab.target.kind === 'watch';
  const discoverOpen = activeTab.target.kind === 'discover';
  const newTabOpen = activeTab.target.kind === 'new-tab';

  const pendingStoreSyncRef = useRef(false);

  useEffect(() => {
    try {
      localStorage.setItem(TABS_STORAGE_KEY, JSON.stringify({ tabs, activeTabId }));
    } catch {
      // ignore storage errors
    }
  }, [tabs, activeTabId]);

  const syncStoreToTarget = useCallback(
    (target: TabTarget) => {
      if (target.kind === 'channel') {
        selectChannel(target.channelId);
      } else if (target.kind === 'dm') {
        selectDm(target.dmId);
      } else if (target.kind === 'friends') {
        setHomeView('friends');
      }
    },
    [selectChannel, selectDm, setHomeView]
  );

  // Initial sync on mount if restored active tab points to a chat/DM/friends target
  useEffect(() => {
    syncStoreToTarget(activeTab.target);
    if (activeTab.searchQuery) setSearchQuery(activeTab.searchQuery);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync active tab when store mutations (createServer, createChannel, leaveServer, openOrCreateDm, joinDiscoverServer) change active target
  useEffect(() => {
    if (!pendingStoreSyncRef.current) return;
    pendingStoreSyncRef.current = false;
    const target = buildChatTargetFromState();
    setTabStore((prev) => ({
      ...prev,
      tabs: prev.tabs.map((t) =>
        t.id === prev.activeTabId
          ? {
              ...t,
              target,
              scrollTop: undefined,
              searchQuery: '',
              draft: '',
              replyToId: null,
            }
          : t
      ),
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.activeServerId, state.activeChannelId, state.activeHomeView, state.activeDmId]);

  const handleSelectTab = useCallback(
    (tabId: string) => {
      const targetTab = tabs.find((t) => t.id === tabId);
      if (!targetTab) return;
      setMobileNavOpen(false);
      setTabStore((prev) => ({ ...prev, activeTabId: tabId }));
      syncStoreToTarget(targetTab.target);
      setSearchQuery(targetTab.searchQuery || '');
      const restoredReply =
        targetTab.replyToId &&
        Object.values(state.messages)
          .flat()
          .find((m) => m.id === targetTab.replyToId);
      setReplyTo(restoredReply || null);
    },
    [tabs, syncStoreToTarget, state.messages]
  );

  const navigateCurrentTab = useCallback(
    (target: TabTarget, extra?: Partial<Omit<WorkspaceTab, 'id' | 'target'>>) => {
      setMobileNavOpen(false);
      setTabStore((prev) => ({
        ...prev,
        tabs: prev.tabs.map((t) =>
          t.id === prev.activeTabId
            ? {
                ...t,
                target,
                scrollTop: undefined,
                searchQuery: '',
                draft: '',
                replyToId: null,
                ...extra,
              }
            : t
        ),
      }));
      syncStoreToTarget(target);
      setSearchQuery('');
      setReplyTo(null);
    },
    [syncStoreToTarget]
  );

  const openInNewTab = useCallback(
    (target: TabTarget, extra?: Partial<Omit<WorkspaceTab, 'id' | 'target'>>) => {
      const newTab = createWorkspaceTab(target, extra);
      setMobileNavOpen(false);
      setTabStore((prev) => ({
        tabs: [...prev.tabs, newTab],
        activeTabId: newTab.id,
      }));
      syncStoreToTarget(target);
      setSearchQuery('');
      setReplyTo(null);
    },
    [syncStoreToTarget]
  );

  const handleNewTab = useCallback(() => {
    openInNewTab({ kind: 'new-tab' });
  }, [openInNewTab]);

  const handleCloseTab = useCallback(
    (tabId: string) => {
      setTabStore((prev) => {
        if (prev.tabs.length <= 1) {
          const reset = createWorkspaceTab({ kind: 'new-tab' });
          return { tabs: [reset], activeTabId: reset.id };
        }
        const idx = prev.tabs.findIndex((t) => t.id === tabId);
        const nextTabs = prev.tabs.filter((t) => t.id !== tabId);
        let nextActiveId = prev.activeTabId;
        if (prev.activeTabId === tabId) {
          const fallback = nextTabs[Math.min(idx, nextTabs.length - 1)] || nextTabs[0];
          nextActiveId = fallback.id;
          window.setTimeout(() => syncStoreToTarget(fallback.target), 0);
        }
        return { tabs: nextTabs, activeTabId: nextActiveId };
      });
    },
    [syncStoreToTarget]
  );

  const handleDuplicateTab = useCallback((tabId: string) => {
    setTabStore((prev) => {
      const idx = prev.tabs.findIndex((t) => t.id === tabId);
      if (idx === -1) return prev;
      const src = prev.tabs[idx];
      const copy: WorkspaceTab = {
        ...src,
        id: makeTabId(),
        pinned: false,
      };
      const next = [...prev.tabs];
      next.splice(idx + 1, 0, copy);
      return { tabs: next, activeTabId: copy.id };
    });
  }, []);

  const handleTogglePinTab = useCallback((tabId: string) => {
    setTabStore((prev) => ({
      ...prev,
      tabs: prev.tabs.map((t) => (t.id === tabId ? { ...t, pinned: !t.pinned } : t)),
    }));
  }, []);

  const handleCloseOtherTabs = useCallback(
    (tabId: string) => {
      setTabStore((prev) => {
        const next = prev.tabs.filter((t) => t.id === tabId || t.pinned);
        const target = next.find((t) => t.id === tabId) || next[0];
        if (target) {
          window.setTimeout(() => syncStoreToTarget(target.target), 0);
        }
        return {
          tabs: next,
          activeTabId: target ? target.id : prev.activeTabId,
        };
      });
    },
    [syncStoreToTarget]
  );

  const handleReorderTabs = useCallback((draggedId: string, targetId: string) => {
    setTabStore((prev) => {
      const from = prev.tabs.findIndex((t) => t.id === draggedId);
      const to = prev.tabs.findIndex((t) => t.id === targetId);
      if (from === -1 || to === -1 || from === to) return prev;
      const next = [...prev.tabs];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return { ...prev, tabs: next };
    });
  }, []);

  const updateTabSnapshot = useCallback(
    (tabId: string, updater: (tab: WorkspaceTab) => WorkspaceTab) => {
      setTabStore((prev) => ({
        ...prev,
        tabs: prev.tabs.map((t) => (t.id === tabId ? updater(t) : t)),
      }));
    },
    []
  );

  const serverFirstChannelTarget = (serverId: string | 'home'): TabTarget => {
    if (serverId === 'home') {
      if (state.activeHomeView === 'dm' && state.activeDmId) {
        return { kind: 'dm', dmId: state.activeDmId };
      }
      return { kind: 'friends' };
    }
    const srvChannels = state.channels.filter((c) => c.serverId === serverId);
    const first = srvChannels.find((c) => c.type === 'text') || srvChannels[0];
    if (first) {
      return { kind: 'channel', serverId, channelId: first.id };
    }
    return { kind: 'friends' };
  };

  const navigateOrCreateDm = (targetUserId: string, inNewTab = false) => {
    const existing = state.dmThreads.find((t) => t.participantIds.includes(targetUserId));
    if (existing) {
      if (inNewTab) openInNewTab({ kind: 'dm', dmId: existing.id });
      else navigateCurrentTab({ kind: 'dm', dmId: existing.id });
      return;
    }
    if (inNewTab) {
      openInNewTab({ kind: 'friends' });
    }
    pendingStoreSyncRef.current = true;
    openOrCreateDm(targetUserId);
  };

  const closeOverlayToChat = () => {
    navigateCurrentTab(buildChatTargetFromState());
  };

  const activeServer =
    state.activeServerId === 'home'
      ? null
      : state.servers.find((s) => s.id === state.activeServerId) || null;

  const activeChannel =
    activeServer && state.activeChannelId
      ? state.channels.find((c) => c.id === state.activeChannelId) || null
      : null;

  const activeDmThread =
    state.activeServerId === 'home' && state.activeHomeView === 'dm' && state.activeDmId
      ? state.dmThreads.find((t) => t.id === state.activeDmId) || null
      : null;

  const activeDmUser = activeDmThread
    ? (() => {
        const otherId = activeDmThread.participantIds.find(
          (id) => id !== state.currentUser.id
        );
        return otherId ? state.users[otherId] : undefined;
      })()
    : undefined;

  const dmUnreadTotal = state.dmThreads.reduce((s, t) => s + (t.unreadCount || 0), 0);

  const isChatChannel =
    activeChannel?.type === 'text' || activeChannel?.type === 'announcement';
  const currentTargetId =
    state.activeServerId === 'home'
      ? activeDmThread?.id || null
      : isChatChannel
      ? activeChannel?.id || null
      : null;

  const currentMessages = currentTargetId ? state.messages[currentTargetId] || [] : [];
  const pinnedCount = currentMessages.filter((m) => m.pinned).length;

  const handleServerContextMenu = (e: React.MouseEvent, server: Server) => {
    const hasUnread = state.channels
      .filter((c) => c.serverId === server.id)
      .some((c) => (c.unreadCount || 0) > 0);
    const inFolder = state.serverFolders.some((f) => f.serverIds.includes(server.id));
    openMenu(e, [
      {
        id: 'open',
        label: 'Open Server',
        onClick: () => navigateCurrentTab(serverFirstChannelTarget(server.id)),
      },
      {
        id: 'open-tab',
        label: 'Open in New Tab',
        icon: <ExternalLink className="w-3.5 h-3.5" />,
        onClick: () => openInNewTab(serverFirstChannelTarget(server.id)),
      },
      {
        id: 'mark-read',
        label: 'Mark As Read',
        icon: <CheckCheck className="w-3.5 h-3.5" />,
        disabled: !hasUnread,
        onClick: () => markServerRead(server.id),
      },
      { id: 'sep-1', separator: true },
      {
        id: 'invite',
        label: 'Invite People',
        icon: <UserPlus className="w-3.5 h-3.5" />,
        onClick: () => {
          navigateCurrentTab(serverFirstChannelTarget(server.id));
          setInviteOpen(true);
        },
      },
      {
        id: 'create-channel',
        label: 'Create Channel',
        icon: <Plus className="w-3.5 h-3.5" />,
        onClick: () => {
          navigateCurrentTab(serverFirstChannelTarget(server.id));
          setCreateChannelCatId(null);
        },
      },
      ...(inFolder
        ? [
            {
              id: 'remove-folder',
              label: 'Remove from Folder',
              icon: <FolderMinus className="w-3.5 h-3.5" />,
              onClick: () => removeServerFromFolder(server.id),
            },
          ]
        : []),
      {
        id: 'copy-id',
        label: 'Copy Server ID',
        icon: <Copy className="w-3.5 h-3.5" />,
        onClick: () => copyText(server.id),
      },
      { id: 'sep-2', separator: true },
      {
        id: 'leave',
        label: 'Leave Server',
        icon: <LogOut className="w-3.5 h-3.5" />,
        danger: true,
        onClick: () => {
          pendingStoreSyncRef.current = true;
          leaveServer(server.id);
        },
      },
    ]);
  };

  const FOLDER_COLOR_PRESETS = [
    { label: 'Indigo', value: '#6366F1' },
    { label: 'Violet', value: '#7C5CFF' },
    { label: 'Amber', value: '#F5A524' },
    { label: 'Mint', value: '#34D399' },
    { label: 'Rose', value: '#E879A9' },
  ];

  const handleFolderContextMenu = (e: React.MouseEvent, folder: ServerFolder) => {
    const serverIdSet = new Set(folder.serverIds);
    const hasUnread = state.channels
      .filter((c) => serverIdSet.has(c.serverId))
      .some((c) => (c.unreadCount || 0) > 0);
    openMenu(e, [
      {
        id: 'toggle',
        label: folder.expanded ? 'Collapse Folder' : 'Expand Folder',
        icon: <FolderOpen className="w-3.5 h-3.5" />,
        onClick: () => toggleFolderExpanded(folder.id),
      },
      {
        id: 'mark-read',
        label: 'Mark As Read',
        icon: <CheckCheck className="w-3.5 h-3.5" />,
        disabled: !hasUnread,
        onClick: () => markFolderRead(folder.id),
      },
      {
        id: 'rename',
        label: 'Rename Folder',
        icon: <Pencil className="w-3.5 h-3.5" />,
        onClick: () => setRenameFolderTarget(folder),
      },
      { id: 'sep-colors', separator: true },
      ...FOLDER_COLOR_PRESETS.map((preset) => ({
        id: `color-${preset.value}`,
        label: `Color: ${preset.label}${folder.color === preset.value ? ' ✓' : ''}`,
        icon: (
          <span
            className="w-3 h-3 rounded-full inline-block"
            style={{ backgroundColor: preset.value }}
          />
        ),
        onClick: () => setFolderColor(folder.id, preset.value),
      })),
      { id: 'sep-danger', separator: true },
      {
        id: 'ungroup',
        label: 'Ungroup Folder',
        icon: <FolderMinus className="w-3.5 h-3.5" />,
        danger: true,
        onClick: () => ungroupFolder(folder.id),
      },
    ]);
  };

  const handleChannelContextMenu = (e: React.MouseEvent, channel: Channel) => {
    const isVoiceOrStage = channel.type === 'voice' || channel.type === 'stage';
    const isChat = channel.type === 'text' || channel.type === 'announcement';
    openMenu(e, [
      {
        id: 'open',
        label:
          channel.type === 'voice'
            ? 'Join Voice Channel'
            : channel.type === 'stage'
            ? `Open ${channel.name}`
            : `Open #${channel.name}`,
        onClick: () =>
          navigateCurrentTab({
            kind: 'channel',
            serverId: channel.serverId,
            channelId: channel.id,
          }),
      },
      {
        id: 'open-tab',
        label: 'Open in New Tab',
        icon: <ExternalLink className="w-3.5 h-3.5" />,
        onClick: () =>
          openInNewTab({
            kind: 'channel',
            serverId: channel.serverId,
            channelId: channel.id,
          }),
      },
      ...(isChat
        ? [
            {
              id: 'mark-read',
              label: 'Mark As Read',
              icon: <CheckCheck className="w-3.5 h-3.5" />,
              disabled: !(channel.unreadCount && channel.unreadCount > 0),
              onClick: () => markChannelRead(channel.id),
            },
          ]
        : []),
      { id: 'sep-1', separator: true },
      {
        id: 'create',
        label: 'Create Room',
        icon: <Plus className="w-3.5 h-3.5" />,
        onClick: () => setCreateChannelCatId(channel.categoryId),
      },
      {
        id: 'copy-name',
        label: 'Copy Room Name',
        icon: <Copy className="w-3.5 h-3.5" />,
        onClick: () => copyText(isVoiceOrStage ? channel.name : `#${channel.name}`),
      },
    ]);
  };

  const handleDmContextMenu = (
    e: React.MouseEvent,
    thread: DirectMessageThread,
    other: User
  ) => {
    openMenu(e, [
      {
        id: 'open',
        label: 'Open Direct Message',
        icon: <MessageSquare className="w-3.5 h-3.5" />,
        onClick: () => navigateCurrentTab({ kind: 'dm', dmId: thread.id }),
      },
      {
        id: 'open-tab',
        label: 'Open in New Tab',
        icon: <ExternalLink className="w-3.5 h-3.5" />,
        onClick: () => openInNewTab({ kind: 'dm', dmId: thread.id }),
      },
      {
        id: 'profile',
        label: 'Profile',
        icon: <UserIcon className="w-3.5 h-3.5" />,
        onClick: () => setProfileUser(other),
      },
      {
        id: 'mark-read',
        label: 'Mark As Read',
        icon: <CheckCheck className="w-3.5 h-3.5" />,
        disabled: !(thread.unreadCount && thread.unreadCount > 0),
        onClick: () => markDmRead(thread.id),
      },
      { id: 'sep-1', separator: true },
      {
        id: 'copy-handle',
        label: 'Copy Username',
        icon: <Copy className="w-3.5 h-3.5" />,
        onClick: () => copyText(`@${other.username}`),
      },
      { id: 'sep-2', separator: true },
      {
        id: 'close-dm',
        label: 'Close DM',
        icon: <X className="w-3.5 h-3.5" />,
        danger: true,
        onClick: () => closeDm(thread.id),
      },
    ]);
  };

  const handleMessageContextMenu = (
    e: React.MouseEvent,
    message: Message,
    startEdit: () => void
  ) => {
    if (!currentTargetId) return;
    const isOwn = message.authorId === state.currentUser.id;
    openMenu(e, [
      {
        id: 'reply',
        label: 'Reply',
        icon: <CornerUpLeft className="w-3.5 h-3.5" />,
        onClick: () => setReplyTo(message),
      },
      {
        id: 'pin',
        label: message.pinned ? 'Unpin Message' : 'Pin Message',
        icon: <Pin className="w-3.5 h-3.5" />,
        onClick: () => togglePinMessage(currentTargetId, message.id),
      },
      {
        id: 'copy-text',
        label: 'Copy Text',
        icon: <Copy className="w-3.5 h-3.5" />,
        onClick: () => copyText(message.content),
      },
      ...(isOwn
        ? [
            { id: 'sep-1', separator: true },
            {
              id: 'edit',
              label: 'Edit Message',
              icon: <Pencil className="w-3.5 h-3.5" />,
              onClick: startEdit,
            },
            {
              id: 'delete',
              label: 'Delete Message',
              icon: <Trash2 className="w-3.5 h-3.5" />,
              danger: true,
              onClick: () => deleteMessage(currentTargetId, message.id),
            },
          ]
        : []),
    ]);
  };

  const handleUserContextMenu = (e: React.MouseEvent, user: User) => {
    const isSelf = user.id === state.currentUser.id;
    openMenu(e, [
      {
        id: 'profile',
        label: 'Profile',
        icon: <UserIcon className="w-3.5 h-3.5" />,
        onClick: () => setProfileUser(user),
      },
      ...(!isSelf
        ? [
            {
              id: 'message',
              label: 'Message',
              icon: <MessageSquare className="w-3.5 h-3.5" />,
              onClick: () => openOrCreateDm(user.id),
            },
          ]
        : []),
      { id: 'sep-1', separator: true },
      {
        id: 'copy-handle',
        label: 'Copy Username',
        icon: <Copy className="w-3.5 h-3.5" />,
        onClick: () => copyText(`@${user.username}`),
      },
    ]);
  };

  return (
    <div
      className="h-screen w-screen overflow-hidden flex flex-col"
      style={{
        backgroundColor: 'var(--hd-canvas)',
        color: 'var(--hd-text-primary)',
      }}
    >
      {/* Persistent Top Workspace Tab Bar */}
      <WorkspaceTabBar
        tabs={tabs}
        activeTabId={activeTabId}
        servers={state.servers}
        channels={state.channels}
        dmThreads={state.dmThreads}
        users={state.users}
        currentUserId={state.currentUser.id}
        onSelectTab={handleSelectTab}
        onCloseTab={handleCloseTab}
        onNewTab={handleNewTab}
        onDuplicateTab={handleDuplicateTab}
        onTogglePinTab={handleTogglePinTab}
        onCloseOtherTabs={handleCloseOtherTabs}
        onReorderTabs={handleReorderTabs}
      />

      {/* Workspace Body below Tabs */}
      <div className="flex-1 min-h-0 relative flex overflow-hidden">
        {/* Desktop Left Rails */}
        <div className="hidden md:flex h-full shrink-0">
          <ServerRail
            servers={state.servers}
            serverFolders={state.serverFolders}
            railOrder={state.railOrder}
            channels={state.channels}
            activeServerId={state.activeServerId}
            dmUnreadTotal={dmUnreadTotal}
            onSelectServer={(id) => navigateCurrentTab(serverFirstChannelTarget(id))}
            onOpenServerInNewTab={(id) => openInNewTab(serverFirstChannelTarget(id))}
            onOpenCreateServer={() => setCreateServerOpen(true)}
            onToggleFolder={toggleFolderExpanded}
            onServerContextMenu={handleServerContextMenu}
            onFolderContextMenu={handleFolderContextMenu}
            onReorderItem={reorderRailItem}
            onCreateFolder={createFolderFromServers}
            onMoveServerIntoFolder={moveServerIntoFolder}
            discoverActive={discoverOpen}
            onOpenDiscover={() => navigateCurrentTab({ kind: 'discover' })}
            onOpenDiscoverInNewTab={() => openInNewTab({ kind: 'discover' })}
            feedActive={feedOpen}
            onOpenFeed={() => navigateCurrentTab({ kind: 'feed' })}
            onOpenFeedInNewTab={() => openInNewTab({ kind: 'feed' })}
            watchActive={watchOpen}
            onOpenWatch={() => navigateCurrentTab({ kind: 'watch' })}
            onOpenWatchInNewTab={() => openInNewTab({ kind: 'watch' })}
          />
          <ChannelSidebar
            activeServer={activeServer}
            activeServerId={state.activeServerId}
            activeChannelId={state.activeChannelId}
            activeHomeView={state.activeHomeView}
            activeDmId={state.activeDmId}
            channels={state.channels}
            dmThreads={state.dmThreads}
            users={state.users}
            currentUser={state.currentUser}
            voice={state.voice}
            friendRequestCount={state.friendRequests.length}
            onSelectChannel={(id) => {
              const ch = state.channels.find((c) => c.id === id);
              if (ch) {
                navigateCurrentTab({
                  kind: 'channel',
                  serverId: ch.serverId,
                  channelId: ch.id,
                });
              }
            }}
            onOpenChannelInNewTab={(serverId, channelId) =>
              openInNewTab({ kind: 'channel', serverId, channelId })
            }
            onSelectDm={(id) => navigateCurrentTab({ kind: 'dm', dmId: id })}
            onOpenDmInNewTab={(dmId) => openInNewTab({ kind: 'dm', dmId })}
            onSetHomeView={(v) => {
              if (v === 'friends') {
                navigateCurrentTab({ kind: 'friends' });
              } else if (state.activeDmId) {
                navigateCurrentTab({ kind: 'dm', dmId: state.activeDmId });
              } else {
                setHomeView(v);
              }
            }}
            onOpenFriendsInNewTab={() => openInNewTab({ kind: 'friends' })}
            onToggleCategory={toggleCategoryCollapse}
            onOpenCreateChannel={(catId) => setCreateChannelCatId(catId ?? null)}
            onOpenInvite={() => setInviteOpen(true)}
            onLeaveServer={(serverId) => {
              pendingStoreSyncRef.current = true;
              leaveServer(serverId);
            }}
            onOpenSettings={() => setSettingsOpen(true)}
            onUpdateStatus={(status) => updateCurrentUser({ status })}
            onToggleMute={toggleMute}
            onToggleDeafen={toggleDeafen}
            onToggleCamera={toggleCamera}
            onToggleScreenShare={toggleScreenShare}
            onLeaveVoice={leaveVoice}
            onDmContextMenu={handleDmContextMenu}
            onChannelContextMenu={handleChannelContextMenu}
            discoverActive={discoverOpen}
            onOpenDiscover={() => navigateCurrentTab({ kind: 'discover' })}
            onOpenDiscoverInNewTab={() => openInNewTab({ kind: 'discover' })}
            onOpenSelfProfile={() => setProfileUser(state.currentUser)}
          />
        </div>

        {/* Mobile Drawer Overlay */}
        {mobileNavOpen && (
          <div
            className="absolute inset-0 z-40 flex md:hidden bg-black/60"
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) setMobileNavOpen(false);
            }}
          >
            <div className="flex h-full">
              <ServerRail
                servers={state.servers}
                serverFolders={state.serverFolders}
                railOrder={state.railOrder}
                channels={state.channels}
                activeServerId={state.activeServerId}
                dmUnreadTotal={dmUnreadTotal}
                onSelectServer={(id) => navigateCurrentTab(serverFirstChannelTarget(id))}
                onOpenServerInNewTab={(id) => openInNewTab(serverFirstChannelTarget(id))}
                onOpenCreateServer={() => {
                  setMobileNavOpen(false);
                  setCreateServerOpen(true);
                }}
                onToggleFolder={toggleFolderExpanded}
                onServerContextMenu={handleServerContextMenu}
                onFolderContextMenu={handleFolderContextMenu}
                onReorderItem={reorderRailItem}
                onCreateFolder={createFolderFromServers}
                onMoveServerIntoFolder={moveServerIntoFolder}
                discoverActive={discoverOpen}
                onOpenDiscover={() => navigateCurrentTab({ kind: 'discover' })}
                onOpenDiscoverInNewTab={() => openInNewTab({ kind: 'discover' })}
                feedActive={feedOpen}
                onOpenFeed={() => navigateCurrentTab({ kind: 'feed' })}
                onOpenFeedInNewTab={() => openInNewTab({ kind: 'feed' })}
                watchActive={watchOpen}
                onOpenWatch={() => navigateCurrentTab({ kind: 'watch' })}
                onOpenWatchInNewTab={() => openInNewTab({ kind: 'watch' })}
              />
              <ChannelSidebar
                activeServer={activeServer}
                activeServerId={state.activeServerId}
                activeChannelId={state.activeChannelId}
                activeHomeView={state.activeHomeView}
                activeDmId={state.activeDmId}
                channels={state.channels}
                dmThreads={state.dmThreads}
                users={state.users}
                currentUser={state.currentUser}
                voice={state.voice}
                friendRequestCount={state.friendRequests.length}
                onSelectChannel={(id) => {
                  const ch = state.channels.find((c) => c.id === id);
                  if (ch) {
                    navigateCurrentTab({
                      kind: 'channel',
                      serverId: ch.serverId,
                      channelId: ch.id,
                    });
                  }
                }}
                onOpenChannelInNewTab={(serverId, channelId) =>
                  openInNewTab({ kind: 'channel', serverId, channelId })
                }
                onSelectDm={(id) => navigateCurrentTab({ kind: 'dm', dmId: id })}
                onOpenDmInNewTab={(dmId) => openInNewTab({ kind: 'dm', dmId })}
                onSetHomeView={(v) => {
                  if (v === 'friends') {
                    navigateCurrentTab({ kind: 'friends' });
                  } else if (state.activeDmId) {
                    navigateCurrentTab({ kind: 'dm', dmId: state.activeDmId });
                  } else {
                    setHomeView(v);
                  }
                }}
                onOpenFriendsInNewTab={() => openInNewTab({ kind: 'friends' })}
                onToggleCategory={toggleCategoryCollapse}
                onOpenCreateChannel={(catId) => {
                  setMobileNavOpen(false);
                  setCreateChannelCatId(catId ?? null);
                }}
                onOpenInvite={() => {
                  setMobileNavOpen(false);
                  setInviteOpen(true);
                }}
                onLeaveServer={(serverId) => {
                  pendingStoreSyncRef.current = true;
                  leaveServer(serverId);
                }}
                onOpenSettings={() => {
                  setMobileNavOpen(false);
                  setSettingsOpen(true);
                }}
                onUpdateStatus={(status) => updateCurrentUser({ status })}
                onToggleMute={toggleMute}
                onToggleDeafen={toggleDeafen}
                onToggleCamera={toggleCamera}
                onToggleScreenShare={toggleScreenShare}
                onLeaveVoice={leaveVoice}
                onDmContextMenu={handleDmContextMenu}
                onChannelContextMenu={handleChannelContextMenu}
                discoverActive={discoverOpen}
                onOpenDiscover={() => navigateCurrentTab({ kind: 'discover' })}
                onOpenDiscoverInNewTab={() => openInNewTab({ kind: 'discover' })}
                onOpenSelfProfile={() => {
                  setMobileNavOpen(false);
                  setProfileUser(state.currentUser);
                }}
              />
            </div>
          </div>
        )}

        {/* Main Content Area */}
        <main className="flex-1 flex flex-col h-full min-w-0">
          {newTabOpen ? (
            <NewTabView
              servers={state.servers}
              channels={state.channels}
              dmThreads={state.dmThreads}
              users={state.users}
              currentUserId={state.currentUser.id}
              currentUser={state.currentUser}
              messages={state.messages}
              feedPosts={state.feedPosts}
              friendIds={state.friendIds}
              voiceState={state.voice}
              openTabs={tabs}
              activeTabId={activeTabId}
              onNavigateTab={(target, extra) => navigateCurrentTab(target, extra)}
              onOpenInNewTab={(target, extra) => openInNewTab(target, extra)}
              onSwitchToTab={(tabId) => handleSelectTab(tabId)}
              onMessageUser={(uid) => navigateOrCreateDm(uid)}
              onSelectUser={(user) => setProfileUser(user)}
              onOpenMobileNav={() => setMobileNavOpen(true)}
            />
          ) : state.activeServerId === 'home' && state.activeHomeView === 'friends' ? (
            <FriendsView
              users={state.users}
              currentUserId={state.currentUser.id}
              friendIds={state.friendIds}
              friendRequests={state.friendRequests}
              onMessageUser={(uid) => navigateOrCreateDm(uid)}
              onAcceptRequest={acceptFriendRequest}
              onSendRequest={sendFriendRequest}
              onSelectUser={setProfileUser}
              onFriendContextMenu={handleUserContextMenu}
              onOpenMobileNav={() => setMobileNavOpen(true)}
            />
        ) : activeChannel?.type === 'voice' ? (
          <>
            <header
              className="h-12 px-4 flex items-center justify-between gap-4 shrink-0"
              style={{
                backgroundColor: 'var(--hd-canvas)',
                borderBottom: '1px solid var(--hd-border)',
              }}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <button
                  onClick={() => setMobileNavOpen(true)}
                  className="md:hidden p-1 rounded hover:bg-[var(--hd-surface-hover)]"
                  aria-label="Open navigation"
                >
                  <Menu className="w-5 h-5" />
                </button>
                <Volume2 className="w-4 h-4 shrink-0 text-[#34D399]" />
                <h1 className="font-display font-semibold text-[15px] truncate">
                  {activeChannel.name}
                </h1>
              </div>
            </header>
            <VoiceStage
              channel={activeChannel}
              users={state.users}
              currentUser={state.currentUser}
              voice={state.voice}
              onToggleMute={toggleMute}
              onToggleDeafen={toggleDeafen}
              onToggleCamera={toggleCamera}
              onToggleScreenShare={toggleScreenShare}
              onLeaveVoice={leaveVoice}
            />
          </>
        ) : activeChannel?.type === 'forum' ? (
          <div className="flex-1 flex min-h-0 overflow-hidden">
            <ForumChannelView
              channel={activeChannel}
              posts={state.forumPosts.filter((p) => p.channelId === activeChannel.id)}
              users={state.users}
              currentUser={state.currentUser}
              showMemberList={state.settings.showMemberList}
              onToggleMemberList={() =>
                updateSettings({ showMemberList: !state.settings.showMemberList })
              }
              onOpenMobileNav={() => setMobileNavOpen(true)}
              onSelectUser={setProfileUser}
              onCreatePost={(title, content, tags) =>
                createForumPost(activeChannel.id, title, content, tags)
              }
              onReplyPost={replyForumPost}
              onToggleUpvote={toggleForumUpvote}
              onToggleSolved={toggleForumSolved}
              onTogglePinned={toggleForumPinned}
              onAddTag={(tag) => addForumTag(activeChannel.id, tag)}
            />
            {activeServer && state.settings.showMemberList && (
              <MemberSidebar
                server={activeServer}
                users={state.users}
                onSelectUser={setProfileUser}
                onMemberContextMenu={handleUserContextMenu}
              />
            )}
          </div>
        ) : activeChannel?.type === 'canvas' ? (
          <div className="flex-1 flex min-h-0 overflow-hidden">
            {(() => {
              const app =
                state.canvasApps.find((a) => a.id === activeChannel.canvasAppId) ||
                state.canvasApps[0] ||
                BUILTIN_CANVAS_APPS[0];
              const canvasState =
                state.canvasStates[activeChannel.id] ||
                createInitialCanvasState(app, state.currentUser.id, activeChannel.name);
              return (
                <CanvasChannelView
                  channel={activeChannel}
                  app={app}
                  allApps={state.canvasApps}
                  canvasState={canvasState}
                  currentUser={state.currentUser}
                  users={state.users}
                  showMemberList={state.settings.showMemberList}
                  onToggleMemberList={() =>
                    updateSettings({ showMemberList: !state.settings.showMemberList })
                  }
                  onOpenMobileNav={() => setMobileNavOpen(true)}
                  onUpdateState={(updater) => updateCanvasState(activeChannel.id, updater)}
                  onSwitchApp={(appId) => switchChannelCanvasApp(activeChannel.id, appId)}
                />
              );
            })()}
            {activeServer && state.settings.showMemberList && (
              <MemberSidebar
                server={activeServer}
                users={state.users}
                onSelectUser={setProfileUser}
                onMemberContextMenu={handleUserContextMenu}
              />
            )}
          </div>
        ) : activeChannel?.type === 'stage' ? (
          <StageChannelView
            channel={activeChannel}
            stageState={
              state.stageStates[activeChannel.id] || {
                speakerIds: ['user-alex'],
                raisedHandIds: [],
                audienceIds: [state.currentUser.id],
                liveTopic: activeChannel.topic || activeChannel.name,
              }
            }
            users={state.users}
            currentUser={state.currentUser}
            onOpenMobileNav={() => setMobileNavOpen(true)}
            onSelectUser={setProfileUser}
            onToggleRaiseHand={() => toggleStageRaiseHand(activeChannel.id)}
            onToggleSpeaker={(uid) => toggleStageSpeaker(activeChannel.id, uid)}
            onUpdateTopic={(topic) => updateStageTopic(activeChannel.id, topic)}
          />
        ) : (
          <>
            {/* Chat Header */}
            <header
              className="h-12 px-4 flex items-center justify-between gap-4 shrink-0"
              style={{ borderBottom: '1px solid var(--hd-border)' }}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <button
                  onClick={() => setMobileNavOpen(true)}
                  className="md:hidden p-1 rounded hover:bg-[var(--hd-surface-hover)] shrink-0"
                  aria-label="Open navigation"
                >
                  <Menu className="w-5 h-5" />
                </button>
                {activeDmUser ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setProfileUser(activeDmUser)}
                      className="flex items-center gap-2.5 min-w-0 hover:opacity-90 transition-opacity cursor-pointer"
                    >
                      <Avatar
                        user={activeDmUser}
                        size="xs"
                        showStatus
                        statusBorderColor="var(--hd-canvas)"
                      />
                      <h1 className="font-display font-semibold text-[15px] truncate hover:underline">
                        {activeDmUser.displayName}
                      </h1>
                    </button>
                    {activeDmUser.customStatus && (
                      <>
                        <span
                          className="hidden sm:inline w-[1px] h-4 shrink-0"
                          style={{ backgroundColor: 'var(--hd-border)' }}
                        />
                        <span
                          className="hidden sm:inline text-xs truncate"
                          style={{ color: 'var(--hd-text-muted)' }}
                        >
                          {activeDmUser.customStatus}
                        </span>
                      </>
                    )}
                  </>
                ) : activeChannel ? (
                  <>
                    {activeChannel.type === 'announcement' ? (
                      <Megaphone
                        className="w-4 h-4 shrink-0"
                        style={{ color: 'var(--hd-text-muted)' }}
                      />
                    ) : (
                      <Hash
                        className="w-4 h-4 shrink-0"
                        style={{ color: 'var(--hd-text-muted)' }}
                      />
                    )}
                    <h1 className="font-display font-semibold text-[15px] whitespace-nowrap shrink-0">
                      {activeChannel.name}
                    </h1>
                    {activeChannel.topic && (
                      <>
                        <span
                          className="hidden sm:inline w-[1px] h-4 shrink-0"
                          style={{ backgroundColor: 'var(--hd-border)' }}
                        />
                        <span
                          className="hidden sm:inline text-xs truncate"
                          style={{ color: 'var(--hd-text-muted)' }}
                        >
                          {activeChannel.topic}
                        </span>
                      </>
                    )}
                  </>
                ) : null}
              </div>

              {/* Right Controls */}
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => setPinsOpen(true)}
                  title="Pinned Messages"
                  aria-label="Pinned Messages"
                  className="relative p-1.5 rounded-md hover:bg-[var(--hd-surface-hover)] transition-colors cursor-pointer"
                  style={{ color: 'var(--hd-text-secondary)' }}
                >
                  <Pin className="w-4 h-4" />
                  {pinnedCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-[#6366F1] text-white text-[9px] font-bold flex items-center justify-center tabular-nums">
                      {pinnedCount}
                    </span>
                  )}
                </button>

                {activeServer && (
                  <button
                    onClick={() =>
                      updateSettings({ showMemberList: !state.settings.showMemberList })
                    }
                    title={state.settings.showMemberList ? 'Hide Member List' : 'Show Member List'}
                    aria-label="Toggle Member List"
                    className={`hidden lg:flex p-1.5 rounded-md transition-colors cursor-pointer ${
                      state.settings.showMemberList
                        ? 'text-[var(--hd-text-primary)] bg-[var(--hd-surface-hover)]'
                        : 'text-[var(--hd-text-secondary)] hover:bg-[var(--hd-surface-hover)]'
                    }`}
                  >
                    <Users className="w-4 h-4" />
                  </button>
                )}

                <div
                  className="hidden sm:flex items-center gap-1.5 px-2.5 h-7 rounded-md w-44"
                  style={{ backgroundColor: 'var(--hd-rail)' }}
                >
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => {
                      const next = e.target.value;
                      setSearchQuery(next);
                      updateTabSnapshot(activeTabId, (t) => ({ ...t, searchQuery: next }));
                    }}
                    placeholder="Search"
                    className="flex-1 bg-transparent text-xs focus:outline-none min-w-0"
                    style={{ color: 'var(--hd-text-primary)' }}
                  />
                  {searchQuery ? (
                    <button
                      onClick={() => {
                        setSearchQuery('');
                        updateTabSnapshot(activeTabId, (t) => ({ ...t, searchQuery: '' }));
                      }}
                      className="cursor-pointer"
                      aria-label="Clear search"
                      style={{ color: 'var(--hd-text-muted)' }}
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <Search className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--hd-text-muted)' }} />
                  )}
                </div>
              </div>
            </header>

            {/* Messages + Member Sidebar Split */}
            <div className="flex-1 flex min-h-0 overflow-hidden">
              <div className="flex-1 flex flex-col min-w-0 h-full">
                {currentTargetId ? (
                  <>
                    <MessageList
                      key={`list-${activeTabId}-${currentTargetId}`}
                      tabKey={`${activeTabId}:${currentTargetId}`}
                      initialScrollTop={activeTab.scrollTop}
                      onScrollChange={(top) =>
                        updateTabSnapshot(activeTabId, (t) => ({ ...t, scrollTop: top }))
                      }
                      targetName={activeDmUser ? activeDmUser.displayName : activeChannel?.name || ''}
                      targetType={
                        activeDmUser
                          ? 'dm'
                          : activeChannel?.type === 'announcement'
                          ? 'announcement'
                          : 'text'
                      }
                      targetTopic={activeChannel?.topic}
                      targetUser={activeDmUser}
                      messages={currentMessages}
                      users={state.users}
                      currentUserId={state.currentUser.id}
                      density={state.settings.density}
                      searchQuery={searchQuery}
                      onReply={(msg) => {
                        setReplyTo(msg);
                        updateTabSnapshot(activeTabId, (t) => ({ ...t, replyToId: msg.id }));
                      }}
                      onEdit={(msgId, content) => editMessage(currentTargetId, msgId, content)}
                      onDelete={(msgId) => deleteMessage(currentTargetId, msgId)}
                      onTogglePin={(msgId) => togglePinMessage(currentTargetId, msgId)}
                      onToggleReaction={(msgId, emoji) =>
                        toggleReaction(currentTargetId, msgId, emoji)
                      }
                      onSelectUser={setProfileUser}
                      onMessageContextMenu={handleMessageContextMenu}
                    />
                    <MessageComposer
                      key={`composer-${activeTabId}-${currentTargetId}`}
                      initialText={activeTab.draft || ''}
                      onTextChange={(draft) =>
                        updateTabSnapshot(activeTabId, (t) => ({ ...t, draft }))
                      }
                      placeholder={
                        activeDmUser
                          ? `Message @${activeDmUser.username}`
                          : `Message #${activeChannel?.name || 'channel'}`
                      }
                      replyTo={replyTo}
                      replyAuthor={replyTo ? state.users[replyTo.authorId] : undefined}
                      onCancelReply={() => {
                        setReplyTo(null);
                        updateTabSnapshot(activeTabId, (t) => ({ ...t, replyToId: null }));
                      }}
                      onSend={(content, attachments) => {
                        sendMessage(currentTargetId, content, replyTo?.id, attachments);
                        setReplyTo(null);
                        updateTabSnapshot(activeTabId, (t) => ({
                          ...t,
                          draft: '',
                          replyToId: null,
                        }));
                      }}
                    />
                  </>
                ) : (
                  <div className="flex-1 flex items-center justify-center p-6 text-center">
                    <div className="space-y-2 max-w-sm">
                      <p className="font-display font-semibold text-base">No channel selected</p>
                      <p className="text-xs" style={{ color: 'var(--hd-text-muted)' }}>
                        Pick a channel from the sidebar to start chatting.
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {activeServer && state.settings.showMemberList && (
                <MemberSidebar
                  server={activeServer}
                  users={state.users}
                  onSelectUser={setProfileUser}
                  onMemberContextMenu={handleUserContextMenu}
                />
              )}
            </div>
            </>
          )}
        </main>

        {/* Full-Area Views Rendered Inside Workspace Below Persistent Top Tabs */}
        {feedOpen && (
          <GlobalFeedView
            key={`feed-${activeTabId}`}
            currentUser={state.currentUser}
            users={state.users}
            servers={state.servers}
            channels={state.channels}
            messages={state.messages}
            feedPosts={state.feedPosts}
            feedFollowingIds={state.feedFollowingIds}
            feedNotifications={state.feedNotifications}
            initialState={activeTab.feedState}
            onStateChange={(feedState: FeedTabSnapshot) =>
              updateTabSnapshot(activeTabId, (t) => ({ ...t, feedState }))
            }
            suspendEscape={settingsOpen || Boolean(profileUser)}
            onClose={closeOverlayToChat}
            onSelectUser={setProfileUser}
            onNavigateToServer={(serverId, channelId) => {
              if (channelId) {
                openInNewTab({ kind: 'channel', serverId, channelId });
              } else {
                openInNewTab(serverFirstChannelTarget(serverId));
              }
            }}
            onOpenWatchVideo={(videoId) => {
              openInNewTab(
                { kind: 'watch' },
                {
                  watchState: {
                    activeTab: 'home',
                    activeCategory: 'All',
                    selectedChannel: null,
                    playingVideoId: videoId,
                    activeStreamId: null,
                    searchQuery: '',
                    shortIndex: 0,
                    progressSec: 0,
                    scrollTop: 0,
                  },
                }
              );
            }}
            onOpenWatchLive={(streamId) => {
              openInNewTab(
                { kind: 'watch' },
                {
                  watchState: {
                    activeTab: 'live',
                    activeCategory: 'All',
                    selectedChannel: null,
                    playingVideoId: null,
                    activeStreamId: streamId,
                    searchQuery: '',
                    shortIndex: 0,
                    progressSec: 0,
                    scrollTop: 0,
                  },
                }
              );
            }}
            onCreatePost={createFeedPost}
            onDeletePost={deleteFeedPost}
            onToggleLike={toggleFeedLike}
            onToggleRepost={toggleFeedRepost}
            onToggleBookmark={toggleFeedBookmark}
            onVotePoll={voteFeedPoll}
            onToggleFollow={toggleFeedFollow}
            onMarkNotificationsRead={markFeedNotificationsRead}
          />
        )}

        {discoverOpen && (
          <DiscoverView
            key={`discover-${activeTabId}`}
            existingServers={state.servers}
            initialState={activeTab.discoverState}
            onStateChange={(discoverState: DiscoverTabSnapshot) =>
              updateTabSnapshot(activeTabId, (t) => ({ ...t, discoverState }))
            }
            suspendEscape={settingsOpen || Boolean(profileUser)}
            onJoinServer={(server) => {
              pendingStoreSyncRef.current = true;
              return joinDiscoverServer(server);
            }}
            onGoToServer={(serverId) => navigateCurrentTab(serverFirstChannelTarget(serverId))}
            onClose={closeOverlayToChat}
          />
        )}

        {watchOpen && (
          <WatchView
            key={`watch-${activeTabId}`}
            currentUser={state.currentUser}
            initialState={activeTab.watchState}
            onStateChange={(watchState: WatchTabSnapshot) =>
              updateTabSnapshot(activeTabId, (t) => ({ ...t, watchState }))
            }
            suspendEscape={settingsOpen || Boolean(profileUser)}
            onClose={closeOverlayToChat}
          />
        )}
      </div>

      {/* Modals */}
      {createServerOpen && (
        <CreateServerModal
          onClose={() => setCreateServerOpen(false)}
          onCreate={(name, accent) => {
            pendingStoreSyncRef.current = true;
            createServer(name, accent);
          }}
          onJoin={(inviteInput) => {
            const raw = inviteInput.trim().split('/').filter(Boolean).pop() || '';
            const code = raw.toLowerCase();
            if (!code) return { ok: false, message: 'Enter a valid invite link or code.' };
            const existing = state.servers.find(
              (s) => s.inviteCode.toLowerCase() === code || s.name.toLowerCase() === code
            );
            if (existing) {
              navigateCurrentTab(serverFirstChannelTarget(existing.id));
              return { ok: true };
            }
            const prettyName = code
              .replace(/[-_]+/g, ' ')
              .replace(/\b\w/g, (c) => c.toUpperCase());
            pendingStoreSyncRef.current = true;
            createServer(prettyName, '#34D399');
            return { ok: true };
          }}
          onImportDiscord={(serverName) => {
            pendingStoreSyncRef.current = true;
            createServer(serverName, '#7C5CFF');
          }}
          onOpenDiscover={() => navigateCurrentTab({ kind: 'discover' })}
        />
      )}

      {createChannelCatId !== undefined && activeServer && (
        <CreateChannelModal
          server={activeServer}
          defaultCategoryId={createChannelCatId || undefined}
          canvasApps={state.canvasApps}
          onCreateCustomCanvasApp={createCustomCanvasApp}
          onClose={() => setCreateChannelCatId(undefined)}
          onCreate={(catId, name, type, topic, options) => {
            pendingStoreSyncRef.current = true;
            createChannel(activeServer.id, catId, name, type, topic, options);
          }}
        />
      )}

      {inviteOpen && activeServer && (
        <InviteModal server={activeServer} onClose={() => setInviteOpen(false)} />
      )}

      {settingsOpen && (
        <SettingsPage
          user={state.currentUser}
          settings={state.settings}
          onClose={() => setSettingsOpen(false)}
          onUpdateUser={updateCurrentUser}
          onUpdateSettings={updateSettings}
          onResetDemo={resetDemoData}
        />
      )}

      {pinsOpen && currentTargetId && (
        <PinnedMessagesModal
          targetName={activeDmUser ? activeDmUser.displayName : activeChannel?.name || ''}
          messages={currentMessages}
          users={state.users}
          onClose={() => setPinsOpen(false)}
          onUnpin={(id) => togglePinMessage(currentTargetId, id)}
        />
      )}

      {profileUser && (
        <UserProfileModal
          user={state.users[profileUser.id] || profileUser}
          currentUser={state.currentUser}
          servers={state.servers}
          users={state.users}
          friendIds={state.friendIds}
          friendRequests={state.friendRequests}
          note={state.userNotes[profileUser.id] || ''}
          feedPosts={state.feedPosts}
          feedFollowingIds={state.feedFollowingIds}
          onToggleFollow={toggleFeedFollow}
          onOpenWatchVideo={(videoId) => {
            openInNewTab(
              { kind: 'watch' },
              {
                watchState: {
                  activeTab: 'home',
                  activeCategory: 'All',
                  selectedChannel: null,
                  playingVideoId: videoId,
                  activeStreamId: null,
                  searchQuery: '',
                  shortIndex: 0,
                  progressSec: 0,
                  scrollTop: 0,
                },
              }
            );
          }}
          onOpenWatchLive={(streamId) => {
            openInNewTab(
              { kind: 'watch' },
              {
                watchState: {
                  activeTab: 'live',
                  activeCategory: 'All',
                  selectedChannel: null,
                  playingVideoId: null,
                  activeStreamId: streamId,
                  searchQuery: '',
                  shortIndex: 0,
                  progressSec: 0,
                  scrollTop: 0,
                },
              }
            );
          }}
          onNavigateToServer={(serverId, channelId) => {
            if (channelId) {
              openInNewTab({ kind: 'channel', serverId, channelId });
            } else {
              openInNewTab(serverFirstChannelTarget(serverId));
            }
          }}
          onUpdateNote={updateUserNote}
          onUpdateCustomStatus={(customStatus) => updateCurrentUser({ customStatus })}
          onClose={() => setProfileUser(null)}
          onMessage={(targetId) => navigateOrCreateDm(targetId)}
          onSelectServer={(serverId) => navigateCurrentTab(serverFirstChannelTarget(serverId))}
          onSelectUser={(u) => setProfileUser(u)}
          onSendFriendRequest={sendFriendRequest}
          onAcceptFriendRequest={acceptFriendRequest}
          onRemoveFriend={removeFriend}
          onOpenSettings={() => setSettingsOpen(true)}
        />
      )}

      {renameFolderTarget && (
        <RenameFolderModal
          folder={renameFolderTarget}
          onClose={() => setRenameFolderTarget(null)}
          onRename={(name) => renameFolder(renameFolderTarget.id, name)}
        />
      )}

      <ContextMenu menu={menu} onClose={closeMenu} />
    </div>
  );
}
