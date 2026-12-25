import React, { useState } from 'react';
import {
  Bell,
  Check,
  Compass,
  LayoutGrid,
  Menu,
  MessageSquare,
  Phone,
  Search,
  Shield,
  UserPlus,
  Users,
  Video,
  X,
} from 'lucide-react';
import { User } from '../types/huddle';
import { Avatar, STATUS_LABELS } from './Avatar';

interface FriendsViewProps {
  users: Record<string, User>;
  currentUserId: string;
  friendIds: string[];
  friendRequests: { id: string; userId: string; direction: 'incoming' | 'outgoing' }[];
  onMessageUser: (userId: string) => void;
  onAcceptRequest: (requestId: string) => void;
  onSendRequest: (username: string) => { ok: boolean; message: string };
  onSelectUser?: (user: User) => void;
  onFriendContextMenu?: (e: React.MouseEvent, user: User) => void;
  onOpenMobileNav?: () => void;
}

type HeaderSection = 'discovery' | 'security' | 'notifications' | 'platforms' | 'add';
type FriendsTab = 'online' | 'all' | 'pending' | 'blocked';

export const FriendsView: React.FC<FriendsViewProps> = ({
  users,
  currentUserId,
  friendIds,
  friendRequests,
  onMessageUser,
  onAcceptRequest,
  onSendRequest,
  onSelectUser,
  onFriendContextMenu,
  onOpenMobileNav,
}) => {
  const [activeSection, setActiveSection] = useState<HeaderSection | null>(null);
  const [tab, setTab] = useState<FriendsTab>('online');
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [handleInput, setHandleInput] = useState('');
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  const others = Object.values(users).filter(
    (u) => u.id !== currentUserId && friendIds.includes(u.id)
  );
  const filtered = others.filter((u) => {
    const matchesTab = tab === 'online' ? u.status !== 'offline' : true;
    const matchesQuery =
      !query.trim() ||
      u.displayName.toLowerCase().includes(query.toLowerCase()) ||
      u.username.toLowerCase().includes(query.toLowerCase());
    return matchesTab && matchesQuery;
  });

  const navItems: {
    id: Exclude<HeaderSection, 'add'>;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'discovery', label: 'Discovery', icon: Compass },
    { id: 'security', label: 'Security', icon: Shield },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'platforms', label: 'Platforms', icon: LayoutGrid },
  ];

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = onSendRequest(handleInput);
    setFeedback(res);
    if (res.ok) setHandleInput('');
  };

  return (
    <div className="flex-1 flex flex-col h-full min-w-0">
      {/* Top Header */}
      <header
        className="h-12 px-4 flex items-center justify-between gap-2.5 shrink-0"
        style={{ borderBottom: '1px solid var(--hd-border)' }}
      >
        <div
          className="flex items-center gap-2.5 font-display font-semibold text-[15px] min-w-0 shrink-0"
          style={{ color: 'var(--hd-text-primary)' }}
        >
          {onOpenMobileNav && (
            <button
              type="button"
              onClick={onOpenMobileNav}
              className="md:hidden p-1 rounded hover:bg-[var(--hd-surface-hover)] shrink-0 cursor-pointer"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
          )}
          <Users className="w-4 h-4 shrink-0" style={{ color: 'var(--hd-text-muted)' }} />
          <span className={searchOpen ? 'hidden sm:inline' : ''}>Friends</span>
        </div>

        <div className="flex items-center gap-1.5 ml-auto min-w-0">
          {searchOpen && (
            <div
              className="flex items-center gap-1.5 px-2.5 h-8 rounded-md w-36 sm:w-44 min-w-0"
              style={{ backgroundColor: 'var(--hd-rail)' }}
            >
              <input
                type="text"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    setQuery('');
                    setSearchOpen(false);
                  }
                }}
                placeholder="Search friends"
                className="flex-1 bg-transparent text-xs focus:outline-none min-w-0"
                style={{ color: 'var(--hd-text-primary)' }}
              />
              <button
                type="button"
                aria-label="Close search"
                onClick={() => {
                  setQuery('');
                  setSearchOpen(false);
                }}
                className="cursor-pointer shrink-0 hover:text-[var(--hd-text-primary)]"
                style={{ color: 'var(--hd-text-muted)' }}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <button
            type="button"
            title="Search friends"
            aria-label="Search friends"
            onClick={() => {
              if (searchOpen) {
                setQuery('');
                setSearchOpen(false);
              } else {
                setSearchOpen(true);
              }
            }}
            className={`w-8 h-8 rounded-md flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
              searchOpen
                ? 'bg-[var(--hd-surface-active)] text-[var(--hd-text-primary)]'
                : 'text-[var(--hd-text-secondary)] hover:bg-[var(--hd-surface-hover)] hover:text-[var(--hd-text-primary)]'
            }`}
          >
            <Search className="w-4 h-4 shrink-0" />
          </button>

          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                title={item.label}
                aria-label={item.label}
                onClick={() => setActiveSection((cur) => (cur === item.id ? null : item.id))}
                className={`hidden sm:flex w-8 h-8 rounded-md items-center justify-center transition-colors cursor-pointer shrink-0 ${
                  active
                    ? 'bg-[var(--hd-surface-active)] text-[var(--hd-text-primary)]'
                    : 'text-[var(--hd-text-secondary)] hover:bg-[var(--hd-surface-hover)] hover:text-[var(--hd-text-primary)]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
              </button>
            );
          })}

          <div
            className="hidden sm:block w-[1px] h-5 mx-1 shrink-0"
            style={{ backgroundColor: 'var(--hd-border)' }}
          />

          <button
            type="button"
            onClick={() => {
              setActiveSection((cur) => (cur === 'add' ? null : 'add'));
              setFeedback(null);
            }}
            className={`px-2.5 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeSection === 'add'
                ? 'bg-[#6366F1]/20 text-[#A5A8FF]'
                : 'text-white hover:opacity-90'
            }`}
            style={
              activeSection === 'add'
                ? undefined
                : { background: 'linear-gradient(135deg, #6366F1, #7C5CFF)' }
            }
          >
            Add Friend
          </button>
        </div>
      </header>

      {/* Body */}
      <div className="flex-1 overflow-y-auto hd-scroll px-4 sm:px-6 py-4 w-full">
        {/* Full-Width Rounded Segmented Filter Bar */}
        <div
          className="flex w-full items-center gap-1 p-1 rounded-xl mb-5"
          style={{
            backgroundColor: 'var(--hd-rail)',
            border: '1px solid var(--hd-border)',
          }}
        >
          {(
            [
              { id: 'online', label: 'Online' },
              { id: 'all', label: 'All' },
              {
                id: 'pending',
                label: `Pending${friendRequests.length ? ` (${friendRequests.length})` : ''}`,
              },
              { id: 'blocked', label: 'Blocked' },
            ] as const
          ).map((item) => {
            const active = activeSection !== 'add' && tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveSection(null);
                  setTab(item.id);
                }}
                className={`flex-1 px-2 sm:px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--hd-canvas)] text-[var(--hd-text-primary)] shadow-sm'
                    : 'text-[var(--hd-text-muted)] hover:text-[var(--hd-text-primary)]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {activeSection === 'add' ? (
          <div>
            <h2
              className="font-display font-semibold text-base mb-1"
              style={{ color: 'var(--hd-text-primary)' }}
            >
              Add a Friend
            </h2>
            <p className="text-xs mb-4" style={{ color: 'var(--hd-text-muted)' }}>
              Send a request using their Huddle handle. Try <code className="font-mono">@elenaross</code> or <code className="font-mono">@noahkim</code>.
            </p>
            <form
              onSubmit={handleAddSubmit}
              className="flex items-center gap-2 p-2 rounded-lg"
              style={{
                backgroundColor: 'var(--hd-composer)',
                border: '1px solid var(--hd-border)',
              }}
            >
              <UserPlus className="w-4 h-4 ml-1 shrink-0" style={{ color: 'var(--hd-text-muted)' }} />
              <input
                type="text"
                value={handleInput}
                onChange={(e) => setHandleInput(e.target.value)}
                placeholder="Enter a username (e.g. @elenaross)"
                className="flex-1 bg-transparent text-sm focus:outline-none"
                style={{ color: 'var(--hd-text-primary)' }}
              />
              <button
                type="submit"
                className="px-4 py-1.5 rounded-md text-xs font-semibold bg-[#6366F1] hover:bg-[#4F46E5] text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Send Request
              </button>
            </form>
            {feedback && (
              <p
                className={`mt-2.5 text-xs ${
                  feedback.ok ? 'text-[#34D399]' : 'text-[#F87171]'
                }`}
              >
                {feedback.message}
              </p>
            )}
          </div>
        ) : tab === 'pending' ? (
          <div>
            <div
              className="text-xs font-semibold mb-2 tabular-nums"
              style={{ color: 'var(--hd-text-muted)' }}
            >
              Pending — {friendRequests.length}
            </div>
            {friendRequests.length === 0 ? (
              <p className="text-sm py-8" style={{ color: 'var(--hd-text-muted)' }}>
                No pending friend requests right now.
              </p>
            ) : (
              friendRequests.map((req) => {
                const u = users[req.userId];
                if (!u) return null;
                return (
                  <div
                    key={req.id}
                    className="flex items-center justify-between py-2.5 px-2 rounded-lg hover:bg-[var(--hd-surface-hover)] transition-colors"
                    style={{ borderTop: '1px solid var(--hd-border)' }}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar user={u} size="md" showStatus statusBorderColor="var(--hd-canvas)" />
                      <div className="min-w-0">
                        <div
                          className="text-sm font-semibold truncate"
                          style={{ color: 'var(--hd-text-primary)' }}
                        >
                          {u.displayName}
                        </div>
                        <div className="text-xs" style={{ color: 'var(--hd-text-muted)' }}>
                          {req.direction === 'incoming' ? 'Incoming request' : 'Outgoing request'} · @{u.username}
                        </div>
                      </div>
                    </div>
                    {req.direction === 'incoming' && (
                      <button
                        onClick={() => onAcceptRequest(req.id)}
                        title="Accept"
                        className="w-8 h-8 rounded-full flex items-center justify-center bg-[var(--hd-elevated)] hover:bg-[#34D399] hover:text-[#0E0F16] transition-colors cursor-pointer"
                        style={{ color: 'var(--hd-text-secondary)' }}
                      >
                        <Check className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>
        ) : tab === 'blocked' ? (
          <div>
            <div
              className="text-xs font-semibold mb-2 tabular-nums"
              style={{ color: 'var(--hd-text-muted)' }}
            >
              Blocked — 0
            </div>
            <p className="text-sm py-8" style={{ color: 'var(--hd-text-muted)' }}>
              You haven&apos;t blocked anyone.
            </p>
          </div>
        ) : (
          <div>
            <div
              className="text-xs font-semibold mb-2 tabular-nums"
              style={{ color: 'var(--hd-text-muted)' }}
            >
              {tab === 'online' ? 'Online' : 'All Friends'} — {filtered.length}
            </div>
            <div>
              {filtered.map((u) => (
                <div
                  key={u.id}
                  onContextMenu={(e) => onFriendContextMenu?.(e, u)}
                  className="flex items-center justify-between py-2.5 px-2 rounded-lg hover:bg-[var(--hd-surface-hover)] transition-colors"
                  style={{ borderTop: '1px solid var(--hd-border)' }}
                >
                  <button
                    type="button"
                    onClick={() => onSelectUser?.(u)}
                    className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer"
                  >
                    <Avatar user={u} size="md" showStatus statusBorderColor="var(--hd-canvas)" />
                    <div className="min-w-0">
                      <div
                        className="text-sm font-semibold truncate hover:underline"
                        style={{ color: 'var(--hd-text-primary)' }}
                      >
                        {u.displayName}
                      </div>
                      <div className="text-xs truncate" style={{ color: 'var(--hd-text-muted)' }}>
                        {u.customStatus || STATUS_LABELS[u.status]}
                      </div>
                    </div>
                  </button>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => onMessageUser(u.id)}
                      title={`Message ${u.displayName}`}
                      aria-label={`Message ${u.displayName}`}
                      className="w-9 h-9 rounded-full flex items-center justify-center bg-[var(--hd-elevated)] hover:bg-[#6366F1] hover:text-white transition-colors cursor-pointer shrink-0"
                      style={{ color: 'var(--hd-text-secondary)' }}
                    >
                      <MessageSquare className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      title={`Call ${u.displayName}`}
                      aria-label={`Call ${u.displayName}`}
                      className="w-9 h-9 rounded-full flex items-center justify-center bg-[var(--hd-elevated)] hover:bg-[#34D399] hover:text-[#0E0F16] transition-colors cursor-pointer shrink-0"
                      style={{ color: 'var(--hd-text-secondary)' }}
                    >
                      <Phone className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      title={`Video call ${u.displayName}`}
                      aria-label={`Video call ${u.displayName}`}
                      className="w-9 h-9 rounded-full flex items-center justify-center bg-[var(--hd-elevated)] hover:bg-[#34D399] hover:text-[#0E0F16] transition-colors cursor-pointer shrink-0"
                      style={{ color: 'var(--hd-text-secondary)' }}
                    >
                      <Video className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
              {filtered.length === 0 && (
                <p className="text-sm py-8" style={{ color: 'var(--hd-text-muted)' }}>
                  No matching friends found.
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
