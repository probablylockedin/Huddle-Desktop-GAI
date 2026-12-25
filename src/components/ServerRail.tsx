import React, { useState } from 'react';
import { Plus, Compass, Newspaper, Play, MessageCircle, FolderOpen } from 'lucide-react';
import { Channel, RailItem, Server, ServerFolder } from '../types/huddle';

type DropMode = 'before' | 'after' | 'nest';

interface DropTargetState {
  key: string;
  mode: DropMode;
}

interface ServerRailProps {
  servers: Server[];
  serverFolders: ServerFolder[];
  railOrder: RailItem[];
  channels: Channel[];
  activeServerId: string | 'home';
  dmUnreadTotal: number;
  onSelectServer: (id: string | 'home') => void;
  onOpenCreateServer: () => void;
  onToggleFolder: (folderId: string) => void;
  onServerContextMenu?: (e: React.MouseEvent, server: Server) => void;
  onFolderContextMenu?: (e: React.MouseEvent, folder: ServerFolder) => void;
  onReorderItem?: (draggedKey: string, targetKey: string, position: 'before' | 'after') => void;
  onCreateFolder?: (draggedServerId: string, targetServerId: string) => void;
  onMoveServerIntoFolder?: (serverId: string, targetFolderId: string) => void;
  discoverActive?: boolean;
  onOpenDiscover?: () => void;
  feedActive?: boolean;
  onOpenFeed?: () => void;
  watchActive?: boolean;
  onOpenWatch?: () => void;
  onOpenServerInNewTab?: (id: string | 'home') => void;
  onOpenDiscoverInNewTab?: () => void;
  onOpenFeedInNewTab?: () => void;
  onOpenWatchInNewTab?: () => void;
}

const makeKey = (type: 'server' | 'folder', id: string) => `${type}:${id}`;

export const ServerRail: React.FC<ServerRailProps> = ({
  servers,
  serverFolders,
  railOrder,
  channels,
  activeServerId,
  dmUnreadTotal,
  onSelectServer,
  onOpenCreateServer,
  onToggleFolder,
  onServerContextMenu,
  onFolderContextMenu,
  onReorderItem,
  onCreateFolder,
  onMoveServerIntoFolder,
  discoverActive,
  onOpenDiscover,
  feedActive,
  onOpenFeed,
  watchActive,
  onOpenWatch,
  onOpenServerInNewTab,
  onOpenDiscoverInNewTab,
  onOpenFeedInNewTab,
  onOpenWatchInNewTab,
}) => {
  const [failedIcons, setFailedIcons] = useState<Record<string, boolean>>({});
  const [draggedKey, setDraggedKey] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<DropTargetState | null>(null);

  const isOverlayViewActive = Boolean(discoverActive || feedActive || watchActive);
  const isHomeActive = activeServerId === 'home' && !isOverlayViewActive;

  const serverMap = new Map(servers.map((s) => [s.id, s]));
  const folderMap = new Map(serverFolders.map((f) => [f.id, f]));

  const getServerUnread = (serverId: string) =>
    channels
      .filter((c) => c.serverId === serverId)
      .reduce((sum, c) => sum + (c.unreadCount || 0), 0);

  // Build ordered render list, ensuring no orphaned server is ever hidden
  const orderedItems: RailItem[] = [];
  const seenServers = new Set<string>();
  const seenFolders = new Set<string>();

  for (const item of railOrder) {
    if (item.type === 'server') {
      if (serverMap.has(item.id) && !seenServers.has(item.id)) {
        orderedItems.push(item);
        seenServers.add(item.id);
      }
    } else if (item.type === 'folder') {
      const fld = folderMap.get(item.id);
      if (fld && !seenFolders.has(item.id)) {
        orderedItems.push(item);
        seenFolders.add(item.id);
        for (const sid of fld.serverIds) {
          seenServers.add(sid);
        }
      }
    }
  }
  for (const s of servers) {
    if (!seenServers.has(s.id)) {
      orderedItems.push({ type: 'server', id: s.id });
    }
  }

  const handleDragStart = (e: React.DragEvent, key: string) => {
    setDraggedKey(key);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', key);
  };

  const handleDragEnd = () => {
    setDraggedKey(null);
    setDropTarget(null);
  };

  const computeDropMode = (
    e: React.DragEvent,
    sourceKey: string,
    targetType: 'server' | 'folder',
    allowNest: boolean
  ): DropMode => {
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = rect.height > 0 ? (e.clientY - rect.top) / rect.height : 0.5;
    const isDraggingServer = sourceKey.startsWith('server:');

    if (allowNest && isDraggingServer && ratio > 0.25 && ratio < 0.75) {
      return 'nest';
    }
    if (targetType === 'folder' && isDraggingServer && ratio > 0.25 && ratio < 0.75) {
      return 'nest';
    }
    return ratio < 0.5 ? 'before' : 'after';
  };

  const handleItemDragOver = (
    e: React.DragEvent,
    targetKey: string,
    targetType: 'server' | 'folder',
    allowNest: boolean
  ) => {
    const sourceKey = draggedKey || e.dataTransfer.getData('text/plain');
    if (!sourceKey || sourceKey === targetKey) {
      if (dropTarget?.key === targetKey) setDropTarget(null);
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = 'move';
    const mode = computeDropMode(e, sourceKey, targetType, allowNest);
    if (!dropTarget || dropTarget.key !== targetKey || dropTarget.mode !== mode) {
      setDropTarget({ key: targetKey, mode });
    }
  };

  const handleItemDrop = (
    e: React.DragEvent,
    targetKey: string,
    targetType: 'server' | 'folder',
    targetId: string,
    allowNest: boolean
  ) => {
    e.preventDefault();
    e.stopPropagation();
    const sourceKey = draggedKey || e.dataTransfer.getData('text/plain');
    if (!sourceKey || sourceKey === targetKey) {
      handleDragEnd();
      return;
    }

    const mode = computeDropMode(e, sourceKey, targetType, allowNest);
    const [srcType, ...srcRest] = sourceKey.split(':');
    const srcId = srcRest.join(':');

    if (mode === 'nest' && srcType === 'server') {
      if (targetType === 'server') {
        onCreateFolder?.(srcId, targetId);
      } else if (targetType === 'folder') {
        onMoveServerIntoFolder?.(srcId, targetId);
      }
    } else {
      const pos: 'before' | 'after' = mode === 'before' ? 'before' : 'after';
      onReorderItem?.(sourceKey, targetKey, pos);
    }

    handleDragEnd();
  };

  const renderServerButton = (server: Server, inFolder: boolean) => {
    const active = activeServerId === server.id;
    const unreadCount = getServerUnread(server.id);
    const showImg = server.iconUrl && !failedIcons[server.id];
    const itemKey = makeKey('server', server.id);
    const isDragging = draggedKey === itemKey;
    const isTarget = dropTarget?.key === itemKey;
    const showBefore = isTarget && dropTarget?.mode === 'before';
    const showAfter = isTarget && dropTarget?.mode === 'after';
    const showNest = isTarget && dropTarget?.mode === 'nest';

    return (
      <div
        key={server.id}
        className={`relative group flex items-center justify-center w-full shrink-0 transition-opacity ${
          isDragging ? 'opacity-40' : 'opacity-100'
        }`}
        draggable
        onDragStart={(e) => handleDragStart(e, itemKey)}
        onDragEnd={handleDragEnd}
        onDragOver={(e) => handleItemDragOver(e, itemKey, 'server', !inFolder)}
        onDragLeave={() => {
          if (dropTarget?.key === itemKey) setDropTarget(null);
        }}
        onDrop={(e) => handleItemDrop(e, itemKey, 'server', server.id, !inFolder)}
      >
        {showBefore && (
          <span className="pointer-events-none absolute -top-1 left-3 right-3 h-[3px] rounded-full bg-[#6366F1] shadow-[0_0_8px_#6366F1] z-20" />
        )}
        {showAfter && (
          <span className="pointer-events-none absolute -bottom-1 left-3 right-3 h-[3px] rounded-full bg-[#6366F1] shadow-[0_0_8px_#6366F1] z-20" />
        )}

        {!inFolder && (
          <span
            className={`absolute left-0 w-1 rounded-r-full transition-all duration-150 ${
              active
                ? 'h-9 bg-[var(--hd-text-primary)] opacity-100'
                : unreadCount > 0
                ? 'h-2 bg-[var(--hd-text-primary)] opacity-100 group-hover:h-5'
                : 'h-4 bg-[var(--hd-text-primary)] opacity-0 group-hover:opacity-100'
            }`}
          />
        )}

        <button
          onClick={(e) => {
            if ((e.metaKey || e.ctrlKey) && onOpenServerInNewTab) {
              e.preventDefault();
              onOpenServerInNewTab(server.id);
              return;
            }
            onSelectServer(server.id);
          }}
          onAuxClick={(e) => {
            if (e.button === 1 && onOpenServerInNewTab) {
              e.preventDefault();
              onOpenServerInNewTab(server.id);
            }
          }}
          onContextMenu={(e) => onServerContextMenu?.(e, server)}
          title={server.name}
          aria-label={server.name}
          className={`relative ${
            inFolder ? 'w-10 h-10 text-xs' : 'w-12 h-12 text-sm'
          } overflow-hidden flex items-center justify-center font-display font-semibold transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6366F1] ${
            active
              ? inFolder
                ? 'rounded-xl text-white ring-2 ring-[var(--hd-text-primary)]'
                : 'rounded-2xl text-white'
              : inFolder
              ? 'rounded-[18px] hover:rounded-xl text-white'
              : 'rounded-[24px] hover:rounded-2xl text-white'
          } ${showNest ? 'ring-2 ring-[#6366F1] ring-offset-2 ring-offset-[var(--hd-rail)] scale-105' : ''}`}
          style={{ backgroundColor: showImg ? '#1e2230' : server.accentColor }}
        >
          {showImg ? (
            <img
              src={server.iconUrl}
              alt={server.name}
              referrerPolicy="no-referrer"
              onError={() =>
                setFailedIcons((prev) => ({ ...prev, [server.id]: true }))
              }
              className="w-full h-full object-cover pointer-events-none"
            />
          ) : (
            <span className="pointer-events-none">{server.initials}</span>
          )}
        </button>

        {unreadCount > 0 && (
          <span
            className={`pointer-events-none absolute -bottom-0.5 ${
              inFolder ? 'right-0.5' : 'right-2.5'
            } min-w-[18px] h-[18px] px-1 rounded-full bg-[#F87171] text-white text-[10px] font-bold flex items-center justify-center tabular-nums`}
            style={{ border: '2px solid var(--hd-rail)' }}
          >
            {unreadCount}
          </span>
        )}
      </div>
    );
  };

  const renderFolder = (folder: ServerFolder) => {
    const folderServers = folder.serverIds
      .map((id) => serverMap.get(id))
      .filter((s): s is Server => Boolean(s));
    if (folderServers.length === 0) return null;

    const itemKey = makeKey('folder', folder.id);
    const isDragging = draggedKey === itemKey;
    const isTarget = dropTarget?.key === itemKey;
    const showBefore = isTarget && dropTarget?.mode === 'before';
    const showAfter = isTarget && dropTarget?.mode === 'after';
    const showNest = isTarget && dropTarget?.mode === 'nest';

    const hasActiveServer = folderServers.some((s) => s.id === activeServerId);
    const folderUnread = folderServers.reduce((sum, s) => sum + getServerUnread(s.id), 0);

    if (folder.expanded) {
      return (
        <div
          key={folder.id}
          className={`relative flex flex-col items-center w-full shrink-0 transition-opacity ${
            isDragging ? 'opacity-40' : 'opacity-100'
          }`}
          onDragOver={(e) => handleItemDragOver(e, itemKey, 'folder', true)}
          onDragLeave={() => {
            if (dropTarget?.key === itemKey) setDropTarget(null);
          }}
          onDrop={(e) => handleItemDrop(e, itemKey, 'folder', folder.id, true)}
        >
          {showBefore && (
            <span className="pointer-events-none absolute -top-1 left-3 right-3 h-[3px] rounded-full bg-[#6366F1] shadow-[0_0_8px_#6366F1] z-20" />
          )}
          {showAfter && (
            <span className="pointer-events-none absolute -bottom-1 left-3 right-3 h-[3px] rounded-full bg-[#6366F1] shadow-[0_0_8px_#6366F1] z-20" />
          )}

          {/* Expanded folder tray */}
          <div
            className={`w-[54px] rounded-2xl py-1.5 px-1 flex flex-col items-center gap-1.5 transition-all duration-150 ${
              showNest ? 'ring-2 ring-[#6366F1] shadow-[0_0_12px_rgba(99,102,241,0.35)]' : ''
            }`}
            style={{
              backgroundColor: `${folder.color}1c`,
              border: `1px solid ${folder.color}45`,
            }}
          >
            {/* Folder header button to collapse */}
            <button
              type="button"
              draggable
              onDragStart={(e) => {
                e.stopPropagation();
                handleDragStart(e, itemKey);
              }}
              onDragEnd={handleDragEnd}
              onClick={() => onToggleFolder(folder.id)}
              onContextMenu={(e) => onFolderContextMenu?.(e, folder)}
              title={`${folder.name} — Click to collapse`}
              aria-label={`${folder.name} folder`}
              className="w-10 h-9 rounded-xl flex items-center justify-center transition-colors cursor-pointer hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6366F1]"
            >
              <FolderOpen className="w-[18px] h-[18px]" style={{ color: folder.color }} />
            </button>

            <div
              className="w-7 h-[1px] opacity-50"
              style={{ backgroundColor: folder.color }}
            />

            {folderServers.map((s) => renderServerButton(s, true))}
          </div>
        </div>
      );
    }

    // Collapsed folder — authentic desktop folder silhouette
    return (
      <div
        key={folder.id}
        className={`relative group flex items-center justify-center w-full shrink-0 transition-opacity ${
          isDragging ? 'opacity-40' : 'opacity-100'
        }`}
        draggable
        onDragStart={(e) => handleDragStart(e, itemKey)}
        onDragEnd={handleDragEnd}
        onDragOver={(e) => handleItemDragOver(e, itemKey, 'folder', true)}
        onDragLeave={() => {
          if (dropTarget?.key === itemKey) setDropTarget(null);
        }}
        onDrop={(e) => handleItemDrop(e, itemKey, 'folder', folder.id, true)}
      >
        {showBefore && (
          <span className="pointer-events-none absolute -top-1 left-3 right-3 h-[3px] rounded-full bg-[#6366F1] shadow-[0_0_8px_#6366F1] z-20" />
        )}
        {showAfter && (
          <span className="pointer-events-none absolute -bottom-1 left-3 right-3 h-[3px] rounded-full bg-[#6366F1] shadow-[0_0_8px_#6366F1] z-20" />
        )}

        <span
          className={`absolute left-0 w-1 rounded-r-full transition-all duration-150 ${
            hasActiveServer
              ? 'h-9 bg-[var(--hd-text-primary)] opacity-100'
              : folderUnread > 0
              ? 'h-2 bg-[var(--hd-text-primary)] opacity-100 group-hover:h-5'
              : 'h-4 bg-[var(--hd-text-primary)] opacity-0 group-hover:opacity-100'
          }`}
        />

        <button
          type="button"
          onClick={() => onToggleFolder(folder.id)}
          onContextMenu={(e) => onFolderContextMenu?.(e, folder)}
          title={`${folder.name} (${folderServers.length}) — Click to expand`}
          aria-label={`${folder.name} folder`}
          className={`relative w-12 flex flex-col items-start transition-transform duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6366F1] rounded-xl ${
            showNest ? 'scale-105 ring-2 ring-[#6366F1] ring-offset-2 ring-offset-[var(--hd-rail)]' : 'group-hover:scale-[1.03]'
          }`}
        >
          {/* Folder top-left tab */}
          <span
            className="w-[21px] h-[7px] rounded-t-[5px] -mb-[1px] z-10 pointer-events-none"
            style={{
              backgroundColor: `${folder.color}40`,
              borderTop: `1px solid ${folder.color}88`,
              borderLeft: `1px solid ${folder.color}88`,
              borderRight: `1px solid ${folder.color}88`,
            }}
          />
          {/* Folder main body with 2x2 mini server preview grid */}
          <span
            className="w-12 h-[38px] rounded-b-[11px] rounded-tr-[11px] p-[5px] grid grid-cols-2 grid-rows-2 gap-[3px] pointer-events-none"
            style={{
              backgroundColor: `${folder.color}2b`,
              border: `1px solid ${folder.color}78`,
              boxShadow: `inset 0 1px 0 rgba(255,255,255,0.12)`,
            }}
          >
            {folderServers.slice(0, 4).map((s) => {
              const showImg = s.iconUrl && !failedIcons[s.id];
              return (
                <span
                  key={s.id}
                  className="w-full h-full rounded-[4px] overflow-hidden flex items-center justify-center text-[7px] font-bold text-white leading-none"
                  style={{ backgroundColor: showImg ? '#1e2230' : s.accentColor }}
                >
                  {showImg ? (
                    <img
                      src={s.iconUrl}
                      alt=""
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedIcons((prev) => ({ ...prev, [s.id]: true }))
                      }
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    s.initials.slice(0, 2)
                  )}
                </span>
              );
            })}
          </span>
        </button>

        {folderUnread > 0 && (
          <span
            className="pointer-events-none absolute -bottom-0.5 right-2.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#F87171] text-white text-[10px] font-bold flex items-center justify-center tabular-nums"
            style={{ border: '2px solid var(--hd-rail)' }}
          >
            {folderUnread}
          </span>
        )}
      </div>
    );
  };

  return (
    <nav
      aria-label="Servers"
      className="w-[72px] shrink-0 h-full flex flex-col items-center select-none overflow-hidden"
      style={{
        backgroundColor: 'var(--hd-rail)',
        borderRight: '1px solid var(--hd-border)',
      }}
    >
      {/* Scrollable top/middle area: Home + Servers/Folders + Add Server */}
      <div className="flex-1 w-full overflow-y-auto hd-scroll-hidden flex flex-col items-center py-3 gap-2">
        {/* Home / Huddle brand button */}
        <div className="relative group flex items-center justify-center w-full shrink-0">
          <span
            className={`absolute left-0 w-1 rounded-r-full transition-all duration-150 ${
              isHomeActive
                ? 'h-9 bg-[var(--hd-text-primary)] opacity-100'
                : 'h-4 bg-[var(--hd-text-primary)] opacity-0 group-hover:opacity-100'
            }`}
          />
          <button
            onClick={(e) => {
              if ((e.metaKey || e.ctrlKey) && onOpenServerInNewTab) {
                e.preventDefault();
                onOpenServerInNewTab('home');
                return;
              }
              onSelectServer('home');
            }}
            onAuxClick={(e) => {
              if (e.button === 1 && onOpenServerInNewTab) {
                e.preventDefault();
                onOpenServerInNewTab('home');
              }
            }}
            title="Direct Messages — huddleapp.com"
            aria-label="Direct Messages"
            className={`relative w-12 h-12 flex items-center justify-center transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6366F1] ${
              isHomeActive
                ? 'rounded-2xl text-white'
                : 'rounded-[24px] hover:rounded-2xl bg-[var(--hd-elevated)] text-[var(--hd-text-primary)] hover:bg-[#6366F1] hover:text-white'
            }`}
            style={
              isHomeActive
                ? { background: 'linear-gradient(135deg, #6366F1, #7C5CFF)' }
                : undefined
            }
          >
            <MessageCircle className="w-6 h-6" strokeWidth={2} />
            {dmUnreadTotal > 0 && (
              <span
                className="absolute -bottom-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#F87171] text-white text-[10px] font-bold flex items-center justify-center tabular-nums"
                style={{ border: '2px solid var(--hd-rail)' }}
              >
                {dmUnreadTotal}
              </span>
            )}
          </button>
        </div>

        {/* Hairline divider */}
        <div
          className="w-8 h-[1px] my-1 shrink-0"
          style={{ backgroundColor: 'var(--hd-border)' }}
        />

        {/* Server & Folder List */}
        <div className="flex flex-col items-center gap-2 w-full">
          {orderedItems.map((item) => {
            if (item.type === 'folder') {
              const folder = folderMap.get(item.id);
              return folder ? renderFolder(folder) : null;
            }
            const server = serverMap.get(item.id);
            return server ? renderServerButton(server, false) : null;
          })}
        </div>

        {/* Add Server */}
        <div className="flex flex-col items-center gap-2 w-full mt-1 shrink-0">
          <button
            onClick={onOpenCreateServer}
            title="Add a Server"
            aria-label="Add a Server"
            className="w-12 h-12 rounded-[24px] hover:rounded-2xl flex items-center justify-center transition-all duration-150 cursor-pointer text-[#A5A8FF] hover:text-white hover:bg-[#6366F1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6366F1]"
            style={{ backgroundColor: 'var(--hd-elevated)' }}
          >
            <Plus className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Pinned bottom buttons grouped inside a subtle rounded pill container */}
      <div className="w-full shrink-0 flex flex-col items-center pb-3 pt-2">
        <div
          className="flex flex-col items-center gap-1 p-1 rounded-2xl"
          style={{
            backgroundColor: 'var(--hd-elevated)',
            border: '1px solid var(--hd-border)',
          }}
        >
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
            title="Discovery"
            aria-label="Discovery"
            className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6366F1] ${
              discoverActive
                ? 'bg-[#6366F1] text-white'
                : 'text-[var(--hd-text-secondary)] hover:text-[var(--hd-text-primary)] hover:bg-[var(--hd-surface-hover)]'
            }`}
          >
            <Compass className="w-[18px] h-[18px]" strokeWidth={1.75} />
          </button>
          <button
            type="button"
            onClick={(e) => {
              if ((e.metaKey || e.ctrlKey) && onOpenFeedInNewTab) {
                e.preventDefault();
                onOpenFeedInNewTab();
                return;
              }
              onOpenFeed?.();
            }}
            onAuxClick={(e) => {
              if (e.button === 1 && onOpenFeedInNewTab) {
                e.preventDefault();
                onOpenFeedInNewTab();
              }
            }}
            title="Global Feed"
            aria-label="Global Feed"
            className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6366F1] ${
              feedActive
                ? 'bg-[#6366F1] text-white'
                : 'text-[var(--hd-text-secondary)] hover:text-[var(--hd-text-primary)] hover:bg-[var(--hd-surface-hover)]'
            }`}
          >
            <Newspaper className="w-[18px] h-[18px]" strokeWidth={1.75} />
          </button>
          <button
            type="button"
            onClick={(e) => {
              if ((e.metaKey || e.ctrlKey) && onOpenWatchInNewTab) {
                e.preventDefault();
                onOpenWatchInNewTab();
                return;
              }
              onOpenWatch?.();
            }}
            onAuxClick={(e) => {
              if (e.button === 1 && onOpenWatchInNewTab) {
                e.preventDefault();
                onOpenWatchInNewTab();
              }
            }}
            title="Watch"
            aria-label="Watch"
            className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6366F1] ${
              watchActive
                ? 'bg-[#6366F1] text-white'
                : 'text-[var(--hd-text-secondary)] hover:text-[var(--hd-text-primary)] hover:bg-[var(--hd-surface-hover)]'
            }`}
          >
            <Play className="w-[18px] h-[18px]" strokeWidth={1.75} />
          </button>
        </div>
      </div>
    </nav>
  );
};
