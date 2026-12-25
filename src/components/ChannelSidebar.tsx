import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Compass,
  Hash,
  Headphones,
  HeadphoneOff,
  LayoutGrid,
  Lock,
  LogOut,
  Megaphone,
  MessagesSquare,
  Mic,
  MicOff,
  MonitorUp,
  PhoneOff,
  Plus,
  Search,
  Settings,
  UserPlus,
  Users,
  Video,
  VideoOff,
  Volume2,
} from 'lucide-react';
import {
  Channel,
  DirectMessageThread,
  Server,
  User,
  UserStatus,
  VoiceState,
} from '../types/huddle';
import { Avatar, STATUS_COLORS, STATUS_LABELS } from './Avatar';

interface ChannelSidebarProps {
  activeServer: Server | null;
  activeServerId: string | 'home';
  activeChannelId: string | null;
  activeHomeView: 'friends' | 'dm';
  activeDmId: string | null;
  channels: Channel[];
  dmThreads: DirectMessageThread[];
  users: Record<string, User>;
  currentUser: User;
  voice: VoiceState;
  friendRequestCount: number;
  onSelectChannel: (id: string) => void;
  onSelectDm: (id: string) => void;
  onSetHomeView: (view: 'friends' | 'dm') => void;
  onToggleCategory: (serverId: string, categoryId: string) => void;
  onOpenCreateChannel: (categoryId?: string) => void;
  onOpenInvite: () => void;
  onLeaveServer: (serverId: string) => void;
  onOpenSettings: () => void;
  onUpdateStatus: (status: UserStatus) => void;
  onToggleMute: () => void;
  onToggleDeafen: () => void;
  onToggleCamera: () => void;
  onToggleScreenShare: () => void;
  onLeaveVoice: () => void;
  onDmContextMenu?: (e: React.MouseEvent, thread: DirectMessageThread, other: User) => void;
  onChannelContextMenu?: (e: React.MouseEvent, channel: Channel) => void;
  discoverActive?: boolean;
  onOpenDiscover?: () => void;
  onOpenSelfProfile?: () => void;
  onOpenChannelInNewTab?: (serverId: string, channelId: string) => void;
  onOpenDmInNewTab?: (dmId: string) => void;
  onOpenFriendsInNewTab?: () => void;
  onOpenDiscoverInNewTab?: () => void;
}

export const ChannelSidebar: React.FC<ChannelSidebarProps> = ({
  activeServer,
  activeServerId,
  activeChannelId,
  activeHomeView,
  activeDmId,
  channels,
  dmThreads,
  users,
  currentUser,
  voice,
  friendRequestCount,
  onSelectChannel,
  onSelectDm,
  onSetHomeView,
  onToggleCategory,
  onOpenCreateChannel,
  onOpenInvite,
  onLeaveServer,
  onOpenSettings,
  onUpdateStatus,
  onToggleMute,
  onToggleDeafen,
  onToggleCamera,
  onToggleScreenShare,
  onLeaveVoice,
  onDmContextMenu,
  onChannelContextMenu,
  discoverActive,
  onOpenDiscover,
  onOpenSelfProfile,
  onOpenChannelInNewTab,
  onOpenDmInNewTab,
  onOpenFriendsInNewTab,
  onOpenDiscoverInNewTab,
}) => {
  const [serverMenuOpen, setServerMenuOpen] = useState(false);
  const [statusMenuOpen, setStatusMenuOpen] = useState(false);
  const [dmSearch, setDmSearch] = useState('');
  const serverMenuRef = useRef<HTMLDivElement>(null);
  const statusMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (serverMenuRef.current && !serverMenuRef.current.contains(e.target as Node)) {
        setServerMenuOpen(false);
      }
      if (statusMenuRef.current && !statusMenuRef.current.contains(e.target as Node)) {
        setStatusMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const connectedVoiceChannel = voice.connectedChannelId
    ? channels.find((c) => c.id === voice.connectedChannelId)
    : null;

  return (
    <aside
      className="w-[240px] shrink-0 h-full flex flex-col select-none"
      style={{
        backgroundColor: 'var(--hd-sidebar)',
        borderRight: '1px solid var(--hd-border)',
      }}
    >
      {/* Top Header: Server title dropdown OR Quick Search bar */}
      {activeServerId === 'home' ? (
        <div
          className="h-12 px-4 flex items-center shrink-0"
          style={{ borderBottom: '1px solid var(--hd-border)' }}
        >
          <span
            className="font-display font-semibold text-[15px] truncate"
            style={{ color: 'var(--hd-text-primary)' }}
          >
            Private Chats
          </span>
        </div>
      ) : (
        <div className="relative shrink-0" ref={serverMenuRef}>
          <button
            onClick={() => setServerMenuOpen((v) => !v)}
            className="w-full h-12 px-4 flex items-center justify-between transition-colors cursor-pointer hover:bg-[var(--hd-surface-hover)]"
            style={{ borderBottom: '1px solid var(--hd-border)' }}
          >
            <span
              className="font-display font-semibold text-[15px] truncate"
              style={{ color: 'var(--hd-text-primary)' }}
            >
              {activeServer?.name}
            </span>
            <ChevronDown
              className={`w-4 h-4 shrink-0 transition-transform duration-150 ${
                serverMenuOpen ? 'rotate-180' : ''
              }`}
              style={{ color: 'var(--hd-text-secondary)' }}
            />
          </button>

          {serverMenuOpen && activeServer && (
            <div
              className="absolute top-[52px] left-2.5 right-2.5 z-40 rounded-lg p-1.5 shadow-xl"
              style={{
                backgroundColor: 'var(--hd-elevated)',
                border: '1px solid var(--hd-border)',
              }}
            >
              <button
                onClick={() => {
                  setServerMenuOpen(false);
                  onOpenInvite();
                }}
                className="w-full px-2.5 py-2 rounded-md text-xs font-medium flex items-center justify-between text-[#A5A8FF] hover:bg-[#6366F1] hover:text-white transition-colors cursor-pointer"
              >
                <span>Invite People</span>
                <UserPlus className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => {
                  setServerMenuOpen(false);
                  onOpenCreateChannel();
                }}
                className="w-full px-2.5 py-2 rounded-md text-xs font-medium flex items-center justify-between transition-colors cursor-pointer hover:bg-[var(--hd-surface-active)]"
                style={{ color: 'var(--hd-text-primary)' }}
              >
                <span>Create Room</span>
                <Plus className="w-3.5 h-3.5" />
              </button>
              <div
                className="my-1 h-[1px]"
                style={{ backgroundColor: 'var(--hd-border)' }}
              />
              <button
                onClick={() => {
                  setServerMenuOpen(false);
                  onLeaveServer(activeServer.id);
                }}
                className="w-full px-2.5 py-2 rounded-md text-xs font-medium flex items-center justify-between text-[#F23F43] hover:bg-[#F23F43] hover:text-white transition-colors cursor-pointer"
              >
                <span>Leave Server</span>
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* Middle Scroll Area */}
      <div className="flex-1 overflow-y-auto hd-scroll px-2 py-3 space-y-4">
        {activeServerId === 'home' ? (
          <>
            <div className="space-y-0.5">
              <button
                onClick={(e) => {
                  if ((e.metaKey || e.ctrlKey) && onOpenFriendsInNewTab) {
                    e.preventDefault();
                    onOpenFriendsInNewTab();
                    return;
                  }
                  onSetHomeView('friends');
                }}
                onAuxClick={(e) => {
                  if (e.button === 1 && onOpenFriendsInNewTab) {
                    e.preventDefault();
                    onOpenFriendsInNewTab();
                  }
                }}
                className={`w-full px-2.5 py-2 rounded-md flex items-center justify-between text-sm font-medium transition-colors cursor-pointer ${
                  activeHomeView === 'friends'
                    ? 'bg-[var(--hd-surface-active)] text-[var(--hd-text-primary)]'
                    : 'text-[var(--hd-text-secondary)] hover:bg-[var(--hd-surface-hover)] hover:text-[var(--hd-text-primary)]'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Users className="w-4 h-4 shrink-0" />
                  <span>Friends</span>
                </span>
                {friendRequestCount > 0 && (
                  <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#F23F43] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {friendRequestCount}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={(e) => {
                  if ((e.metaKey || e.ctrlKey) && onOpenDiscoverInNewTab) {
                    e.preventDefault();
                    onOpenDiscoverInNewTab();
                    return;
                  }
                  onOpenDiscover?.();
                }}
                onAuxClick={(e) => {
                  if (e.button === 1 && onOpenDiscoverInNewTab) {
                    e.preventDefault();
                    onOpenDiscoverInNewTab();
                  }
                }}
                className={`w-full px-2.5 py-2 rounded-md flex items-center justify-between text-sm font-medium transition-colors cursor-pointer ${
                  discoverActive
                    ? 'bg-[var(--hd-surface-active)] text-[var(--hd-text-primary)]'
                    : 'text-[var(--hd-text-secondary)] hover:bg-[var(--hd-surface-hover)] hover:text-[var(--hd-text-primary)]'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Compass className="w-4 h-4 shrink-0" />
                  <span>Discovery</span>
                </span>
              </button>
              <div className="pt-1.5 pb-0.5">
                <div
                  className="w-full h-8 px-2.5 rounded-md flex items-center gap-2 text-xs"
                  style={{
                    backgroundColor: 'var(--hd-rail)',
                    color: 'var(--hd-text-muted)',
                  }}
                >
                  <Search className="w-3.5 h-3.5 shrink-0" />
                  <input
                    type="text"
                    value={dmSearch}
                    onChange={(e) => setDmSearch(e.target.value)}
                    placeholder="Find or start a conversation"
                    className="flex-1 bg-transparent text-xs focus:outline-none min-w-0"
                    style={{ color: 'var(--hd-text-primary)' }}
                  />
                </div>
              </div>
            </div>

            <div className="space-y-1">
              <div className="px-2 flex items-center justify-between">
                <span
                  className="text-[11px] font-semibold tracking-wide"
                  style={{ color: 'var(--hd-text-muted)' }}
                >
                  Direct Messages
                </span>
                <button
                  onClick={() => onSetHomeView('friends')}
                  title="New direct message"
                  className="p-0.5 rounded hover:bg-[var(--hd-surface-hover)] transition-colors cursor-pointer"
                  style={{ color: 'var(--hd-text-muted)' }}
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="space-y-0.5 pt-1">
                {dmThreads
                  .filter((thread) => {
                    if (!dmSearch.trim()) return true;
                    const otherId = thread.participantIds.find((id) => id !== currentUser.id);
                    const other = otherId ? users[otherId] : undefined;
                    if (!other) return false;
                    const q = dmSearch.toLowerCase();
                    return (
                      other.displayName.toLowerCase().includes(q) ||
                      other.username.toLowerCase().includes(q)
                    );
                  })
                  .map((thread) => {
                  const otherId = thread.participantIds.find((id) => id !== currentUser.id);
                  const other = otherId ? users[otherId] : undefined;
                  if (!other) return null;
                  const active = activeHomeView === 'dm' && activeDmId === thread.id;
                  return (
                    <button
                      key={thread.id}
                      onClick={(e) => {
                        if ((e.metaKey || e.ctrlKey) && onOpenDmInNewTab) {
                          e.preventDefault();
                          onOpenDmInNewTab(thread.id);
                          return;
                        }
                        onSelectDm(thread.id);
                      }}
                      onAuxClick={(e) => {
                        if (e.button === 1 && onOpenDmInNewTab) {
                          e.preventDefault();
                          onOpenDmInNewTab(thread.id);
                        }
                      }}
                      onContextMenu={(e) => onDmContextMenu?.(e, thread, other)}
                      className={`w-full px-2 py-1.5 rounded-md flex items-center gap-2.5 transition-colors cursor-pointer ${
                        active
                          ? 'bg-[var(--hd-surface-active)] text-[var(--hd-text-primary)]'
                          : 'text-[var(--hd-text-secondary)] hover:bg-[var(--hd-surface-hover)] hover:text-[var(--hd-text-primary)]'
                      }`}
                    >
                      <Avatar user={other} size="sm" showStatus />
                      <div className="flex-1 min-w-0 text-left">
                        <div className="text-[13px] font-medium truncate">
                          {other.displayName}
                        </div>
                        {other.customStatus && (
                          <div
                            className="text-[11px] truncate"
                            style={{ color: 'var(--hd-text-muted)' }}
                          >
                            {other.customStatus}
                          </div>
                        )}
                      </div>
                      {(thread.unreadCount || 0) > 0 && (
                        <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#F23F43] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                          {thread.unreadCount}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        ) : (
          activeServer?.categories.map((cat) => {
            const catChannels = channels.filter(
              (c) => c.serverId === activeServer.id && c.categoryId === cat.id
            );
            return (
              <div key={cat.id} className="space-y-0.5">
                <div className="flex items-center justify-between px-1 group">
                  <button
                    onClick={() => onToggleCategory(activeServer.id, cat.id)}
                    className="flex items-center gap-1 py-1 text-[11px] font-semibold tracking-wide cursor-pointer hover:text-[var(--hd-text-primary)] transition-colors"
                    style={{ color: 'var(--hd-text-muted)' }}
                  >
                    {cat.collapsed ? (
                      <ChevronRight className="w-3 h-3 shrink-0" />
                    ) : (
                      <ChevronDown className="w-3 h-3 shrink-0" />
                    )}
                    <span className="truncate">{cat.name}</span>
                  </button>
                  <button
                    onClick={() => onOpenCreateChannel(cat.id)}
                    title={`Create channel in ${cat.name}`}
                    className="p-0.5 rounded opacity-60 group-hover:opacity-100 hover:bg-[var(--hd-surface-hover)] transition-opacity cursor-pointer"
                    style={{ color: 'var(--hd-text-muted)' }}
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                {!cat.collapsed &&
                  catChannels.map((ch) => {
                    const isSelected = activeChannelId === ch.id;
                    const isVoice = ch.type === 'voice';
                    const isUnread = (ch.unreadCount || 0) > 0;
                    const voiceUsers = (ch.voiceUserIds || [])
                      .map((id) => users[id])
                      .filter(Boolean);
                    const typeLabel =
                      ch.type === 'announcement'
                        ? 'annc.'
                        : ch.type === 'forum'
                        ? 'forum'
                        : ch.type === 'canvas'
                        ? 'canvas'
                        : ch.type === 'stage'
                        ? 'stage'
                        : ch.type === 'voice'
                        ? 'voice'
                        : 'text';

                    return (
                      <div key={ch.id}>
                        <button
                          onClick={(e) => {
                            if ((e.metaKey || e.ctrlKey) && onOpenChannelInNewTab && activeServer) {
                              e.preventDefault();
                              onOpenChannelInNewTab(activeServer.id, ch.id);
                              return;
                            }
                            onSelectChannel(ch.id);
                          }}
                          onAuxClick={(e) => {
                            if (e.button === 1 && onOpenChannelInNewTab && activeServer) {
                              e.preventDefault();
                              onOpenChannelInNewTab(activeServer.id, ch.id);
                            }
                          }}
                          onContextMenu={(e) => onChannelContextMenu?.(e, ch)}
                          className={`w-full px-2 py-1.5 rounded-md flex items-center justify-between gap-2 text-[14px] transition-colors cursor-pointer group ${
                            isSelected
                              ? 'bg-[var(--hd-surface-active)] text-[var(--hd-text-primary)] font-medium'
                              : isUnread
                              ? 'text-[var(--hd-text-primary)] font-medium hover:bg-[var(--hd-surface-hover)]'
                              : 'text-[var(--hd-text-secondary)] hover:bg-[var(--hd-surface-hover)] hover:text-[var(--hd-text-primary)]'
                          }`}
                        >
                          <span className="flex items-center gap-2 min-w-0 flex-1">
                            {ch.type === 'announcement' ? (
                              <Megaphone className="w-4 h-4 shrink-0 opacity-75" />
                            ) : isVoice ? (
                              <Volume2 className="w-4 h-4 shrink-0 opacity-75" />
                            ) : ch.type === 'forum' ? (
                              <MessagesSquare className="w-4 h-4 shrink-0 opacity-75" />
                            ) : ch.type === 'canvas' ? (
                              <LayoutGrid className="w-4 h-4 shrink-0 opacity-75" />
                            ) : ch.type === 'stage' ? (
                              <Mic className="w-4 h-4 shrink-0 opacity-75" />
                            ) : (
                              <Hash className="w-4 h-4 shrink-0 opacity-70" />
                            )}
                            <span className="truncate">{ch.name}</span>
                            {ch.isPrivate && (
                              <Lock className="w-3 h-3 shrink-0 opacity-60" />
                            )}
                          </span>
                          <span className="flex items-center gap-1.5 shrink-0">
                            <span
                              className="text-[10.5px] font-medium lowercase tracking-tight opacity-65"
                              style={{ color: 'var(--hd-text-muted)' }}
                            >
                              {typeLabel}
                            </span>
                            {isUnread && !isSelected && (
                              <span className="min-w-[16px] h-[16px] px-1 rounded-full bg-[#F23F43] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                                {ch.unreadCount}
                              </span>
                            )}
                            {isVoice && voiceUsers.length > 0 && (
                              <span
                                className="text-[11px] tabular-nums"
                                style={{ color: 'var(--hd-text-muted)' }}
                              >
                                {voiceUsers.length}
                              </span>
                            )}
                          </span>
                        </button>

                        {/* Voice participants nested cleanly below voice channel */}
                        {isVoice && voiceUsers.length > 0 && (
                          <div className="pl-7 pr-2 py-1 space-y-1">
                            {voiceUsers.map((vu) => {
                              const speaking = voice.speakingUserIds.includes(vu.id);
                              return (
                                <div
                                  key={vu.id}
                                  className="flex items-center gap-2 py-0.5 text-[12px]"
                                  style={{ color: 'var(--hd-text-secondary)' }}
                                >
                                  <div
                                    className={`rounded-full p-[1.5px] transition-colors ${
                                      speaking ? 'ring-2 ring-[#34D399]' : ''
                                    }`}
                                  >
                                    <Avatar user={vu} size="xs" />
                                  </div>
                                  <span className="truncate">{vu.displayName}</span>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
              </div>
            );
          })
        )}
      </div>

      {/* Active Voice Connection Panel */}
      {connectedVoiceChannel && (
        <div
          className="px-3 py-2.5 shrink-0"
          style={{
            backgroundColor: 'var(--hd-rail)',
            borderTop: '1px solid var(--hd-border)',
          }}
        >
          <div className="flex items-center justify-between gap-2 mb-2">
            <button
              onClick={() => onSelectChannel(connectedVoiceChannel.id)}
              className="text-left min-w-0 cursor-pointer"
            >
              <div className="text-[12px] font-semibold text-[#34D399] truncate">
                Voice Connected
              </div>
              <div
                className="text-[11px] truncate"
                style={{ color: 'var(--hd-text-muted)' }}
              >
                {connectedVoiceChannel.name}
              </div>
            </button>
            <button
              onClick={onLeaveVoice}
              title="Disconnect"
              aria-label="Disconnect voice"
              className="p-1.5 rounded-md text-[var(--hd-text-secondary)] hover:bg-[#F23F43] hover:text-white transition-colors cursor-pointer"
            >
              <PhoneOff className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              onClick={onToggleCamera}
              className={`h-7 rounded-md text-[11px] font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                voice.cameraOn
                  ? 'bg-[#34D399]/20 text-[#34D399]'
                  : 'bg-[var(--hd-elevated)] text-[var(--hd-text-secondary)] hover:text-[var(--hd-text-primary)]'
              }`}
            >
              {voice.cameraOn ? <Video className="w-3.5 h-3.5" /> : <VideoOff className="w-3.5 h-3.5" />}
              <span>Video</span>
            </button>
            <button
              onClick={onToggleScreenShare}
              className={`h-7 rounded-md text-[11px] font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                voice.screenSharing
                  ? 'bg-[#6366F1]/20 text-[#A5A8FF]'
                  : 'bg-[var(--hd-elevated)] text-[var(--hd-text-secondary)] hover:text-[var(--hd-text-primary)]'
              }`}
            >
              <MonitorUp className="w-3.5 h-3.5" />
              <span>Share</span>
            </button>
          </div>
        </div>
      )}

      {/* Bottom User Control Bar */}
      <div
        className="h-[54px] px-2 flex items-center justify-between gap-1 shrink-0 relative"
        style={{
          backgroundColor: 'var(--hd-rail)',
          borderTop: '1px solid var(--hd-border)',
        }}
        ref={statusMenuRef}
      >
        <button
          onClick={() => setStatusMenuOpen((v) => !v)}
          className="flex items-center gap-2 min-w-0 flex-1 px-1.5 py-1 rounded-md hover:bg-[var(--hd-surface-hover)] transition-colors cursor-pointer text-left"
        >
          <Avatar
            user={currentUser}
            size="sm"
            showStatus
            statusBorderColor="var(--hd-rail)"
          />
          <div className="min-w-0 flex-1">
            <div
              className="text-[13px] font-semibold leading-tight truncate"
              style={{ color: 'var(--hd-text-primary)' }}
            >
              {currentUser.displayName}
            </div>
            <div
              className="text-[11px] leading-tight truncate"
              style={{ color: 'var(--hd-text-muted)' }}
            >
              {currentUser.customStatus || STATUS_LABELS[currentUser.status]}
            </div>
          </div>
        </button>

        <div className="flex items-center shrink-0">
          <button
            onClick={onToggleMute}
            title={voice.muted ? 'Unmute' : 'Mute'}
            aria-label={voice.muted ? 'Unmute microphone' : 'Mute microphone'}
            className={`w-8 h-8 rounded-md flex items-center justify-center transition-colors cursor-pointer ${
              voice.muted
                ? 'text-[#F23F43] hover:bg-[var(--hd-surface-hover)]'
                : 'text-[var(--hd-text-secondary)] hover:bg-[var(--hd-surface-hover)] hover:text-[var(--hd-text-primary)]'
            }`}
          >
            {voice.muted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>
          <button
            onClick={onToggleDeafen}
            title={voice.deafened ? 'Undeafen' : 'Deafen'}
            aria-label={voice.deafened ? 'Undeafen audio' : 'Deafen audio'}
            className={`w-8 h-8 rounded-md flex items-center justify-center transition-colors cursor-pointer ${
              voice.deafened
                ? 'text-[#F23F43] hover:bg-[var(--hd-surface-hover)]'
                : 'text-[var(--hd-text-secondary)] hover:bg-[var(--hd-surface-hover)] hover:text-[var(--hd-text-primary)]'
            }`}
          >
            {voice.deafened ? (
              <HeadphoneOff className="w-4 h-4" />
            ) : (
              <Headphones className="w-4 h-4" />
            )}
          </button>
          <button
            onClick={onOpenSettings}
            title="User Settings"
            aria-label="User Settings"
            className="w-8 h-8 rounded-md flex items-center justify-center text-[var(--hd-text-secondary)] hover:bg-[var(--hd-surface-hover)] hover:text-[var(--hd-text-primary)] transition-colors cursor-pointer"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>

        {/* Status Popover */}
        {statusMenuOpen && (
          <div
            className="absolute bottom-[60px] left-2 w-[224px] z-50 rounded-lg p-2 shadow-xl"
            style={{
              backgroundColor: 'var(--hd-elevated)',
              border: '1px solid var(--hd-border)',
            }}
          >
            <div className="px-2 pb-2 mb-1.5 flex items-center justify-between gap-2" style={{ borderBottom: '1px solid var(--hd-border)' }}>
              <div className="min-w-0">
                <div
                  className="text-xs font-semibold truncate"
                  style={{ color: 'var(--hd-text-primary)' }}
                >
                  {currentUser.displayName}
                </div>
                <div
                  className="text-[11px] truncate"
                  style={{ color: 'var(--hd-text-muted)' }}
                >
                  @{currentUser.username}
                </div>
              </div>
              {onOpenSelfProfile && (
                <button
                  type="button"
                  onClick={() => {
                    setStatusMenuOpen(false);
                    onOpenSelfProfile();
                  }}
                  className="px-2 py-1 rounded text-[11px] font-medium bg-[var(--hd-surface-active)] hover:bg-[#5c64f4] hover:text-white transition-colors cursor-pointer shrink-0"
                  style={{ color: 'var(--hd-text-primary)' }}
                >
                  Profile
                </button>
              )}
            </div>
            <div className="space-y-0.5">
              {(['online', 'idle', 'dnd', 'offline'] as UserStatus[]).map((st) => (
                <button
                  key={st}
                  onClick={() => {
                    onUpdateStatus(st);
                    setStatusMenuOpen(false);
                  }}
                  className={`w-full px-2 py-1.5 rounded-md flex items-center gap-2.5 text-xs transition-colors cursor-pointer ${
                    currentUser.status === st
                      ? 'bg-[var(--hd-surface-active)] font-medium'
                      : 'hover:bg-[var(--hd-surface-hover)]'
                  }`}
                  style={{ color: 'var(--hd-text-primary)' }}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: STATUS_COLORS[st] }}
                  />
                  <span>{STATUS_LABELS[st]}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
