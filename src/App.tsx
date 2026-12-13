import { useEffect, useState } from 'react';
import {
  CheckCheck,
  Copy,
  CornerUpLeft,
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
import { Channel, DirectMessageThread, Message, Server, ServerFolder, User } from './types/huddle';
import { ContextMenu, copyText, useContextMenu } from './components/ContextMenu';
import { ServerRail } from './components/ServerRail';
import { ChannelSidebar } from './components/ChannelSidebar';
import { MessageList } from './components/MessageList';
import { MessageComposer } from './components/MessageComposer';
import { MemberSidebar } from './components/MemberSidebar';
import { VoiceStage } from './components/VoiceStage';
import { FriendsView } from './components/FriendsView';
import { Avatar } from './components/Avatar';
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
  const [discoverOpen, setDiscoverOpen] = useState(false);
  const [watchOpen, setWatchOpen] = useState(false);

  // Clear reply & search on channel switch
  useEffect(() => {
    setReplyTo(null);
    setSearchQuery('');
  }, [state.activeServerId, state.activeChannelId, state.activeDmId, state.activeHomeView]);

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

  const currentTargetId =
    state.activeServerId === 'home'
      ? activeDmThread?.id || null
      : activeChannel?.type !== 'voice'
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
        onClick: () => selectServer(server.id),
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
          selectServer(server.id);
          setInviteOpen(true);
        },
      },
      {
        id: 'create-channel',
        label: 'Create Channel',
        icon: <Plus className="w-3.5 h-3.5" />,
        onClick: () => {
          selectServer(server.id);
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
        onClick: () => leaveServer(server.id),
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
    openMenu(e, [
      {
        id: 'open',
        label: channel.type === 'voice' ? 'Join Voice Channel' : `Open #${channel.name}`,
        onClick: () => selectChannel(channel.id),
      },
      ...(channel.type !== 'voice'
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
        label: 'Create Channel',
        icon: <Plus className="w-3.5 h-3.5" />,
        onClick: () => setCreateChannelCatId(channel.categoryId),
      },
      {
        id: 'copy-name',
        label: 'Copy Channel Name',
        icon: <Copy className="w-3.5 h-3.5" />,
        onClick: () => copyText(channel.type === 'voice' ? channel.name : `#${channel.name}`),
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
        onClick: () => selectDm(thread.id),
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
      className="h-screen w-screen overflow-hidden flex"
      style={{
        backgroundColor: 'var(--hd-canvas)',
        color: 'var(--hd-text-primary)',
      }}
    >
      {/* Desktop Left Rails */}
      <div className="hidden md:flex h-full shrink-0">
        <ServerRail
          servers={state.servers}
          serverFolders={state.serverFolders}
          railOrder={state.railOrder}
          channels={state.channels}
          activeServerId={state.activeServerId}
          dmUnreadTotal={dmUnreadTotal}
          onSelectServer={(id) => {
            setDiscoverOpen(false);
            selectServer(id);
          }}
          onOpenCreateServer={() => setCreateServerOpen(true)}
          onToggleFolder={toggleFolderExpanded}
          onServerContextMenu={handleServerContextMenu}
          onFolderContextMenu={handleFolderContextMenu}
          onReorderItem={reorderRailItem}
          onCreateFolder={createFolderFromServers}
          onMoveServerIntoFolder={moveServerIntoFolder}
          discoverActive={discoverOpen}
          onOpenDiscover={() => setDiscoverOpen(true)}
          watchActive={watchOpen}
          onOpenWatch={() => setWatchOpen(true)}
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
            setDiscoverOpen(false);
            selectChannel(id);
          }}
          onSelectDm={(id) => {
            setDiscoverOpen(false);
            selectDm(id);
          }}
          onSetHomeView={(v) => {
            setDiscoverOpen(false);
            setHomeView(v);
          }}
          onToggleCategory={toggleCategoryCollapse}
          onOpenCreateChannel={(catId) => setCreateChannelCatId(catId ?? null)}
          onOpenInvite={() => setInviteOpen(true)}
          onLeaveServer={leaveServer}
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
          onOpenDiscover={() => setDiscoverOpen(true)}
        />
      </div>

      {/* Mobile Drawer Overlay */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-40 flex md:hidden bg-black/60"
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
              onSelectServer={(id) => {
                setDiscoverOpen(false);
                selectServer(id);
              }}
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
              onOpenDiscover={() => {
                setMobileNavOpen(false);
                setDiscoverOpen(true);
              }}
              watchActive={watchOpen}
              onOpenWatch={() => {
                setMobileNavOpen(false);
                setWatchOpen(true);
              }}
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
                setDiscoverOpen(false);
                selectChannel(id);
                setMobileNavOpen(false);
              }}
              onSelectDm={(id) => {
                setDiscoverOpen(false);
                selectDm(id);
                setMobileNavOpen(false);
              }}
              onSetHomeView={(v) => {
                setDiscoverOpen(false);
                setHomeView(v);
                setMobileNavOpen(false);
              }}
              onToggleCategory={toggleCategoryCollapse}
              onOpenCreateChannel={(catId) => {
                setMobileNavOpen(false);
                setCreateChannelCatId(catId ?? null);
              }}
              onOpenInvite={() => {
                setMobileNavOpen(false);
                setInviteOpen(true);
              }}
              onLeaveServer={leaveServer}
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
              onOpenDiscover={() => {
                setMobileNavOpen(false);
                setDiscoverOpen(true);
              }}
            />
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col h-full min-w-0">
        {state.activeServerId === 'home' && state.activeHomeView === 'friends' ? (
          <div className="flex-1 flex flex-col h-full min-w-0">
            <div className="md:hidden px-3 pt-2">
              <button
                onClick={() => setMobileNavOpen(true)}
                className="p-2 rounded-md hover:bg-[var(--hd-surface-hover)]"
                aria-label="Open navigation"
              >
                <Menu className="w-5 h-5" />
              </button>
            </div>
            <FriendsView
              users={state.users}
              currentUserId={state.currentUser.id}
              friendRequests={state.friendRequests}
              onMessageUser={openOrCreateDm}
              onAcceptRequest={acceptFriendRequest}
              onSendRequest={sendFriendRequest}
              onFriendContextMenu={handleUserContextMenu}
            />
          </div>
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
                    <Avatar
                      user={activeDmUser}
                      size="xs"
                      showStatus
                      statusBorderColor="var(--hd-canvas)"
                    />
                    <h1 className="font-display font-semibold text-[15px] truncate">
                      {activeDmUser.displayName}
                    </h1>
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
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search"
                    className="flex-1 bg-transparent text-xs focus:outline-none min-w-0"
                    style={{ color: 'var(--hd-text-primary)' }}
                  />
                  {searchQuery ? (
                    <button
                      onClick={() => setSearchQuery('')}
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
                      onReply={setReplyTo}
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
                      placeholder={
                        activeDmUser
                          ? `Message @${activeDmUser.username}`
                          : `Message #${activeChannel?.name || 'channel'}`
                      }
                      replyTo={replyTo}
                      replyAuthor={replyTo ? state.users[replyTo.authorId] : undefined}
                      onCancelReply={() => setReplyTo(null)}
                      onSend={(content, attachments) => {
                        sendMessage(currentTargetId, content, replyTo?.id, attachments);
                        setReplyTo(null);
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

      {/* Modals */}
      {createServerOpen && (
        <CreateServerModal
          onClose={() => setCreateServerOpen(false)}
          onCreate={createServer}
          onJoin={(inviteInput) => {
            const raw = inviteInput.trim().split('/').filter(Boolean).pop() || '';
            const code = raw.toLowerCase();
            if (!code) return { ok: false, message: 'Enter a valid invite link or code.' };
            const existing = state.servers.find(
              (s) => s.inviteCode.toLowerCase() === code || s.name.toLowerCase() === code
            );
            if (existing) {
              selectServer(existing.id);
              return { ok: true };
            }
            const prettyName = code
              .replace(/[-_]+/g, ' ')
              .replace(/\b\w/g, (c) => c.toUpperCase());
            createServer(prettyName, '#34D399');
            return { ok: true };
          }}
          onImportDiscord={(serverName) => {
            createServer(serverName, '#7C5CFF');
          }}
          onOpenDiscover={() => setDiscoverOpen(true)}
        />
      )}

      {createChannelCatId !== undefined && activeServer && (
        <CreateChannelModal
          server={activeServer}
          defaultCategoryId={createChannelCatId || undefined}
          onClose={() => setCreateChannelCatId(undefined)}
          onCreate={(catId, name, type, topic) =>
            createChannel(activeServer.id, catId, name, type, topic)
          }
        />
      )}

      {inviteOpen && activeServer && (
        <InviteModal server={activeServer} onClose={() => setInviteOpen(false)} />
      )}

      {discoverOpen && (
        <DiscoverView
          existingServers={state.servers}
          onJoinServer={joinDiscoverServer}
          onGoToServer={(serverId) => {
            setDiscoverOpen(false);
            selectServer(serverId);
          }}
          onClose={() => setDiscoverOpen(false)}
        />
      )}

      {watchOpen && (
        <WatchView
          currentUser={state.currentUser}
          onClose={() => setWatchOpen(false)}
        />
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
          user={profileUser}
          isSelf={profileUser.id === state.currentUser.id}
          onClose={() => setProfileUser(null)}
          onMessage={openOrCreateDm}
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
