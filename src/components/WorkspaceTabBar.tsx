import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  Compass,
  Hash,
  LayoutGrid,
  Megaphone,
  MessagesSquare,
  Mic,
  Newspaper,
  Pin,
  PinOff,
  Play,
  Plus,
  Users,
  Volume2,
  X,
} from 'lucide-react';
import {
  Channel,
  DirectMessageThread,
  Server,
  User,
  WorkspaceTab,
} from '../types/huddle';
import { SEEDED_LIVE_STREAMS, SEEDED_VIDEOS } from '../data/watchData';

interface WorkspaceTabBarProps {
  tabs: WorkspaceTab[];
  activeTabId: string;
  servers: Server[];
  channels: Channel[];
  dmThreads: DirectMessageThread[];
  users: Record<string, User>;
  currentUserId: string;
  onSelectTab: (tabId: string) => void;
  onCloseTab: (tabId: string) => void;
  onNewTab: () => void;
  onDuplicateTab: (tabId: string) => void;
  onTogglePinTab: (tabId: string) => void;
  onCloseOtherTabs: (tabId: string) => void;
  onReorderTabs: (draggedTabId: string, targetTabId: string) => void;
}

export const WorkspaceTabBar: React.FC<WorkspaceTabBarProps> = ({
  tabs,
  activeTabId,
  servers,
  channels,
  dmThreads,
  users,
  currentUserId,
  onSelectTab,
  onCloseTab,
  onNewTab,
  onDuplicateTab,
  onTogglePinTab,
  onCloseOtherTabs,
  onReorderTabs,
}) => {
  const [draggedTabId, setDraggedTabId] = useState<string | null>(null);
  const [dragOverTabId, setDragOverTabId] = useState<string | null>(null);
  const [contextMenu, setContextMenu] = useState<{
    tabId: string;
    x: number;
    y: number;
  } | null>(null);
  const [allTabsOpen, setAllTabsOpen] = useState(false);

  const tabStripRef = useRef<HTMLDivElement>(null);
  const activeTabBtnRef = useRef<HTMLDivElement | null>(null);
  const contextMenuRef = useRef<HTMLDivElement>(null);
  const allTabsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    activeTabBtnRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'nearest',
      inline: 'nearest',
    });
  }, [activeTabId]);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (contextMenuRef.current && !contextMenuRef.current.contains(e.target as Node)) {
        setContextMenu(null);
      }
      if (allTabsRef.current && !allTabsRef.current.contains(e.target as Node)) {
        setAllTabsOpen(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);

  const serverMap = new Map(servers.map((s) => [s.id, s]));
  const channelMap = new Map(channels.map((c) => [c.id, c]));
  const dmMap = new Map(dmThreads.map((d) => [d.id, d]));

  const describeTab = (tab: WorkspaceTab) => {
    const t = tab.target;
    if (t.kind === 'channel') {
      const ch = channelMap.get(t.channelId);
      const srv = serverMap.get(t.serverId);
      const title = ch
        ? ch.type === 'voice' || ch.type === 'stage'
          ? ch.name
          : `#${ch.name}`
        : 'Channel';
      const subtitle = srv?.name;
      const unread = ch?.unreadCount || 0;
      return {
        title,
        subtitle,
        unread,
        tooltip: subtitle ? `${title} · ${subtitle}` : title,
        server: srv,
        channel: ch,
      };
    }
    if (t.kind === 'dm') {
      const thread = dmMap.get(t.dmId);
      const otherId = thread?.participantIds.find((id) => id !== currentUserId);
      const other = otherId ? users[otherId] : undefined;
      const title = other ? other.displayName : 'Direct Message';
      return {
        title,
        subtitle: other ? `@${other.username}` : undefined,
        unread: thread?.unreadCount || 0,
        tooltip: other ? `${other.displayName} (@${other.username})` : title,
        dmUser: other,
      };
    }
    if (t.kind === 'friends') {
      return { title: 'Friends', subtitle: 'Home', unread: 0, tooltip: 'Friends' };
    }
    if (t.kind === 'feed') {
      const sub = tab.feedState?.activeThreadPostId
        ? 'Thread'
        : tab.feedState?.navTab === 'explore'
        ? 'Explore'
        : tab.feedState?.navTab === 'notifications'
        ? 'Alerts'
        : tab.feedState?.navTab === 'bookmarks'
        ? 'Bookmarks'
        : tab.feedState?.navTab === 'profile'
        ? 'Profile'
        : undefined;
      return {
        title: sub ? `Feed · ${sub}` : 'Global Feed',
        subtitle: 'Global Feed',
        unread: 0,
        tooltip: sub ? `Global Feed — ${sub}` : 'Global Feed',
      };
    }
    if (t.kind === 'watch') {
      let detail: string | undefined;
      if (tab.watchState?.activeStreamId) {
        detail = SEEDED_LIVE_STREAMS.find((s) => s.id === tab.watchState?.activeStreamId)?.title;
      } else if (tab.watchState?.playingVideoId) {
        detail = SEEDED_VIDEOS.find((v) => v.id === tab.watchState?.playingVideoId)?.title;
      } else if (tab.watchState?.activeTab && tab.watchState.activeTab !== 'home') {
        detail =
          tab.watchState.activeTab.charAt(0).toUpperCase() +
          tab.watchState.activeTab.slice(1);
      }
      return {
        title: detail ? `Watch · ${detail}` : 'Watch',
        subtitle: 'Watch',
        unread: 0,
        tooltip: detail ? `Watch — ${detail}` : 'Watch',
      };
    }
    if (t.kind === 'discover') {
      const sub = tab.discoverState?.mode === 'bots' ? 'Bots' : 'Servers';
      return {
        title: `Discover · ${sub}`,
        subtitle: 'Discover',
        unread: 0,
        tooltip: `Discover ${sub}`,
      };
    }
    return {
      title: 'New Tab',
      subtitle: 'Quick Jump',
      unread: 0,
      tooltip: 'New Tab',
    };
  };

  const renderTabIcon = (
    tab: WorkspaceTab,
    meta: ReturnType<typeof describeTab>
  ) => {
    const t = tab.target;
    if (t.kind === 'channel') {
      if (meta.channel?.type === 'voice') {
        return <Volume2 className="w-3.5 h-3.5 shrink-0 text-[#34D399]" />;
      }
      if (meta.server) {
        return (
          <span
            className="w-4 h-4 rounded-[4px] overflow-hidden flex items-center justify-center text-[8px] font-bold text-white shrink-0"
            style={{ backgroundColor: meta.server.accentColor }}
          >
            {meta.server.iconUrl ? (
              <img
                src={meta.server.iconUrl}
                alt=""
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            ) : (
              meta.server.initials.slice(0, 2)
            )}
          </span>
        );
      }
      return meta.channel?.type === 'announcement' ? (
        <Megaphone className="w-3.5 h-3.5 shrink-0 text-[#A5A8FF]" />
      ) : meta.channel?.type === 'forum' ? (
        <MessagesSquare className="w-3.5 h-3.5 shrink-0 text-[#A5A8FF]" />
      ) : meta.channel?.type === 'canvas' ? (
        <LayoutGrid className="w-3.5 h-3.5 shrink-0 text-[#A5A8FF]" />
      ) : meta.channel?.type === 'stage' ? (
        <Mic className="w-3.5 h-3.5 shrink-0 text-[#A5A8FF]" />
      ) : (
        <Hash className="w-3.5 h-3.5 shrink-0 text-[#A5A8FF]" />
      );
    }
    if (t.kind === 'dm') {
      const u = meta.dmUser;
      if (u) {
        return (
          <span
            className="w-4 h-4 rounded-full overflow-hidden flex items-center justify-center text-[8px] font-bold text-white shrink-0"
            style={{ backgroundColor: u.avatarColor }}
          >
            {u.avatarUrl ? (
              <img
                src={u.avatarUrl}
                alt=""
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            ) : (
              u.initials.slice(0, 1)
            )}
          </span>
        );
      }
      return <Users className="w-3.5 h-3.5 shrink-0 text-[#A5A8FF]" />;
    }
    if (t.kind === 'friends') {
      return <Users className="w-3.5 h-3.5 shrink-0 text-[#34D399]" />;
    }
    if (t.kind === 'feed') {
      return (
        <span
          className="w-4 h-4 rounded-[4px] flex items-center justify-center text-white shrink-0"
          style={{ background: 'linear-gradient(135deg, #6366F1, #7C5CFF)' }}
        >
          <Newspaper className="w-2.5 h-2.5" />
        </span>
      );
    }
    if (t.kind === 'watch') {
      return (
        <span
          className="w-4 h-4 rounded-[4px] flex items-center justify-center text-white shrink-0"
          style={{ background: 'linear-gradient(135deg, #EC4899, #6366F1)' }}
        >
          <Play className="w-2.5 h-2.5 fill-white ml-0.5" />
        </span>
      );
    }
    if (t.kind === 'discover') {
      return <Compass className="w-3.5 h-3.5 shrink-0 text-[#A5A8FF]" />;
    }
    return <LayoutGrid className="w-3.5 h-3.5 shrink-0 text-[#8E91A8]" />;
  };

  const contextTab = contextMenu ? tabs.find((t) => t.id === contextMenu.tabId) || null : null;

  return (
    <div
      role="tablist"
      aria-label="Workspace tabs"
      className="h-[38px] shrink-0 w-full flex items-end px-2 gap-1.5 select-none relative z-40"
      style={{
        backgroundColor: 'var(--hd-rail)',
        borderBottom: '1px solid var(--hd-border)',
      }}
    >
      {/* Left Huddle wordmark dot */}
      <div className="hidden sm:flex items-center gap-1.5 px-2 h-full shrink-0">
        <span
          className="w-2.5 h-2.5 rounded-full shrink-0"
          style={{ background: 'linear-gradient(135deg, #6366F1, #A855F7)' }}
        />
        <span
          className="font-display font-bold text-[11px] tracking-tight"
          style={{ color: 'var(--hd-text-muted)' }}
        >
          Huddle
        </span>
      </div>

      {/* Scrollable Tabs + New Tab Button */}
      <div
        ref={tabStripRef}
        className="flex-1 min-w-0 flex items-end gap-1 overflow-x-auto hd-scroll-hidden pt-1"
      >
        {tabs.map((tab) => {
          const isActive = tab.id === activeTabId;
          const meta = describeTab(tab);
          const isDragOver = dragOverTabId === tab.id && draggedTabId !== tab.id;

          return (
            <div
              key={tab.id}
              ref={isActive ? activeTabBtnRef : undefined}
              role="tab"
              aria-selected={isActive}
              title={meta.tooltip}
              draggable
              onDragStart={(e) => {
                setDraggedTabId(tab.id);
                e.dataTransfer.effectAllowed = 'move';
                e.dataTransfer.setData('text/plain', tab.id);
              }}
              onDragOver={(e) => {
                e.preventDefault();
                if (draggedTabId && draggedTabId !== tab.id) {
                  setDragOverTabId(tab.id);
                }
              }}
              onDragLeave={() => {
                if (dragOverTabId === tab.id) setDragOverTabId(null);
              }}
              onDrop={(e) => {
                e.preventDefault();
                const src = draggedTabId || e.dataTransfer.getData('text/plain');
                if (src && src !== tab.id) {
                  onReorderTabs(src, tab.id);
                }
                setDraggedTabId(null);
                setDragOverTabId(null);
              }}
              onDragEnd={() => {
                setDraggedTabId(null);
                setDragOverTabId(null);
              }}
              onClick={() => onSelectTab(tab.id)}
              onAuxClick={(e) => {
                if (e.button === 1) {
                  e.preventDefault();
                  onCloseTab(tab.id);
                }
              }}
              onContextMenu={(e) => {
                e.preventDefault();
                setContextMenu({
                  tabId: tab.id,
                  x: Math.min(e.clientX, window.innerWidth - 190),
                  y: Math.min(e.clientY + 6, window.innerHeight - 170),
                });
              }}
              className={`group relative flex items-center gap-1.5 h-[33px] px-2.5 rounded-t-[10px] text-xs transition-colors cursor-pointer shrink-0 ${
                tab.pinned ? 'min-w-[88px] max-w-[132px]' : 'min-w-[116px] max-w-[196px]'
              } ${
                isActive
                  ? 'font-semibold z-10'
                  : 'font-medium hover:bg-[var(--hd-surface-hover)]/70'
              } ${isDragOver ? 'ring-1 ring-[#6366F1]' : ''}`}
              style={{
                backgroundColor: isActive ? 'var(--hd-canvas)' : 'var(--hd-sidebar)',
                color: isActive ? 'var(--hd-text-primary)' : 'var(--hd-text-secondary)',
                borderTop: isActive
                  ? '2px solid #6366F1'
                  : '1px solid rgba(255,255,255,0.04)',
                borderLeft: '1px solid var(--hd-border)',
                borderRight: '1px solid var(--hd-border)',
                marginBottom: isActive ? '-1px' : '0px',
                paddingBottom: isActive ? '1px' : '0px',
              }}
            >
              {renderTabIcon(tab, meta)}

              <span className="flex-1 min-w-0 truncate leading-none">{meta.title}</span>

              {/* Unread dot for inactive channel/DM tabs */}
              {!isActive && meta.unread > 0 && (
                <span className="w-1.5 h-1.5 rounded-full bg-[#F87171] shrink-0" />
              )}

              {tab.pinned ? (
                <Pin className="w-3 h-3 shrink-0 text-[#A5A8FF]" />
              ) : (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onCloseTab(tab.id);
                  }}
                  aria-label={`Close ${meta.title} tab`}
                  title="Close tab"
                  className={`w-4 h-4 rounded flex items-center justify-center shrink-0 transition-opacity cursor-pointer hover:bg-white/10 ${
                    isActive
                      ? 'opacity-70 hover:opacity-100'
                      : 'opacity-0 group-hover:opacity-75 hover:!opacity-100'
                  }`}
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          );
        })}

        {/* New Tab "+" Button right after tabs */}
        <button
          type="button"
          onClick={onNewTab}
          title="Open new tab"
          aria-label="Open new tab"
          className="w-7 h-7 mb-[3px] ml-0.5 rounded-lg flex items-center justify-center shrink-0 transition-colors cursor-pointer hover:bg-[var(--hd-surface-hover)]"
          style={{ color: 'var(--hd-text-secondary)' }}
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>

      {/* Right: All Tabs Switcher */}
      <div className="relative shrink-0 mb-[3px]" ref={allTabsRef}>
        <button
          type="button"
          onClick={() => setAllTabsOpen((v) => !v)}
          title="Switch open tab"
          aria-label="Open tabs list"
          className="h-7 px-2 rounded-lg flex items-center gap-1 text-[11px] font-semibold transition-colors cursor-pointer hover:bg-[var(--hd-surface-hover)] tabular-nums"
          style={{ color: 'var(--hd-text-secondary)' }}
        >
          <span>{tabs.length}</span>
          <ChevronDown className="w-3.5 h-3.5" />
        </button>

        {allTabsOpen && (
          <div
            className="absolute right-0 top-9 w-64 rounded-xl p-1.5 shadow-2xl z-50 max-h-80 overflow-y-auto hd-scroll"
            style={{
              backgroundColor: 'var(--hd-elevated)',
              border: '1px solid var(--hd-border)',
            }}
          >
            <div
              className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider"
              style={{ color: 'var(--hd-text-muted)' }}
            >
              Open Tabs ({tabs.length})
            </div>
            <div className="space-y-0.5 mt-1">
              {tabs.map((tab) => {
                const isActive = tab.id === activeTabId;
                const meta = describeTab(tab);
                return (
                  <div
                    key={tab.id}
                    className={`flex items-center gap-2 px-2 py-1.5 rounded-lg cursor-pointer transition-colors ${
                      isActive
                        ? 'bg-[#6366F1]/20 text-white'
                        : 'hover:bg-[var(--hd-surface-hover)]'
                    }`}
                    onClick={() => {
                      onSelectTab(tab.id);
                      setAllTabsOpen(false);
                    }}
                  >
                    {renderTabIcon(tab, meta)}
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-medium truncate">{meta.title}</div>
                      {meta.subtitle && (
                        <div
                          className="text-[10px] truncate"
                          style={{ color: 'var(--hd-text-muted)' }}
                        >
                          {meta.subtitle}
                        </div>
                      )}
                    </div>
                    {!tab.pinned && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onCloseTab(tab.id);
                        }}
                        aria-label={`Close ${meta.title}`}
                        className="p-1 rounded hover:bg-white/10 text-[#8E91A8] hover:text-white cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Tab Right-Click Context Menu */}
      {contextMenu && contextTab && (
        <div
          ref={contextMenuRef}
          className="fixed w-44 rounded-xl p-1.5 shadow-2xl z-[80]"
          style={{
            left: contextMenu.x,
            top: contextMenu.y,
            backgroundColor: 'var(--hd-elevated)',
            border: '1px solid var(--hd-border)',
          }}
        >
          <button
            type="button"
            onClick={() => {
              onDuplicateTab(contextTab.id);
              setContextMenu(null);
            }}
            className="w-full px-2.5 py-1.5 rounded-lg text-left text-xs hover:bg-[var(--hd-surface-hover)] transition-colors cursor-pointer"
          >
            Duplicate Tab
          </button>
          <button
            type="button"
            onClick={() => {
              onTogglePinTab(contextTab.id);
              setContextMenu(null);
            }}
            className="w-full px-2.5 py-1.5 rounded-lg text-left text-xs flex items-center justify-between hover:bg-[var(--hd-surface-hover)] transition-colors cursor-pointer"
          >
            <span>{contextTab.pinned ? 'Unpin Tab' : 'Pin Tab'}</span>
            {contextTab.pinned ? (
              <PinOff className="w-3.5 h-3.5 text-[#8E91A8]" />
            ) : (
              <Pin className="w-3.5 h-3.5 text-[#8E91A8]" />
            )}
          </button>
          <div className="my-1 h-[1px]" style={{ backgroundColor: 'var(--hd-border)' }} />
          <button
            type="button"
            disabled={tabs.length <= 1}
            onClick={() => {
              onCloseOtherTabs(contextTab.id);
              setContextMenu(null);
            }}
            className="w-full px-2.5 py-1.5 rounded-lg text-left text-xs hover:bg-[var(--hd-surface-hover)] disabled:opacity-40 transition-colors cursor-pointer"
          >
            Close Other Tabs
          </button>
          <button
            type="button"
            onClick={() => {
              onCloseTab(contextTab.id);
              setContextMenu(null);
            }}
            className="w-full px-2.5 py-1.5 rounded-lg text-left text-xs text-[#F87171] hover:bg-[#F23F43]/15 transition-colors cursor-pointer"
          >
            Close Tab
          </button>
        </div>
      )}
    </div>
  );
};
