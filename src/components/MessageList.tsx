import React, { useEffect, useRef, useState } from 'react';
import {
  CornerUpLeft,
  FileText,
  Hash,
  Megaphone,
  Pencil,
  Pin,
  SmilePlus,
  Trash2,
} from 'lucide-react';
import { Message, User } from '../types/huddle';
import { EMOJI_PALETTE, QUICK_EMOJIS } from '../data/seedData';
import { Avatar } from './Avatar';

interface MessageListProps {
  targetName: string;
  targetType: 'text' | 'announcement' | 'dm';
  targetTopic?: string;
  targetUser?: User;
  messages: Message[];
  users: Record<string, User>;
  currentUserId: string;
  density: 'cozy' | 'compact';
  searchQuery: string;
  onReply: (message: Message) => void;
  onEdit: (messageId: string, content: string) => void;
  onDelete: (messageId: string) => void;
  onTogglePin: (messageId: string) => void;
  onToggleReaction: (messageId: string, emoji: string) => void;
  onSelectUser: (user: User) => void;
  onMessageContextMenu?: (e: React.MouseEvent, message: Message, startEdit: () => void) => void;
  tabKey?: string;
  initialScrollTop?: number;
  onScrollChange?: (scrollTop: number) => void;
}

function formatDayLabel(iso: string): string {
  const date = new Date(iso);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);

  if (date.toDateString() === today.toDateString()) return 'Today';
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return date.toLocaleDateString(undefined, {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  });
}

function renderFormattedText(content: string) {
  // Simple, safe React inline formatter: **bold**, *italic*, `code`
  const parts = content.split(/(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={idx}
          className="font-mono text-[12.5px] px-1.5 py-0.5 rounded"
          style={{
            backgroundColor: 'var(--hd-rail)',
            color: 'var(--hd-text-primary)',
          }}
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold" style={{ color: 'var(--hd-text-primary)' }}>
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return <em key={idx}>{part.slice(1, -1)}</em>;
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export const MessageList: React.FC<MessageListProps> = ({
  targetName,
  targetType,
  targetTopic,
  targetUser,
  messages,
  users,
  currentUserId,
  density,
  searchQuery,
  onReply,
  onEdit,
  onDelete,
  onTogglePin,
  onToggleReaction,
  onSelectUser,
  onMessageContextMenu,
  tabKey,
  initialScrollTop,
  onScrollChange,
}) => {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const prevLengthRef = useRef(messages.length);
  const prevTabRef = useRef<string | undefined>(tabKey);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState('');
  const [pickerForId, setPickerForId] = useState<string | null>(null);

  const visibleMessages = searchQuery.trim()
    ? messages.filter((m) => {
        const author = users[m.authorId];
        const q = searchQuery.toLowerCase();
        return (
          m.content.toLowerCase().includes(q) ||
          author?.displayName.toLowerCase().includes(q)
        );
      })
    : messages;

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const isTabSwitch = prevTabRef.current !== tabKey;
    prevTabRef.current = tabKey;

    if (isTabSwitch || initialScrollTop !== undefined) {
      if (isTabSwitch && initialScrollTop !== undefined) {
        window.requestAnimationFrame(() => {
          if (scrollContainerRef.current) {
            scrollContainerRef.current.scrollTop = initialScrollTop;
          }
        });
        prevLengthRef.current = messages.length;
        return;
      }
    }

    if (!searchQuery.trim() && (messages.length > prevLengthRef.current || initialScrollTop === undefined)) {
      bottomRef.current?.scrollIntoView({ behavior: isTabSwitch ? 'auto' : 'smooth' });
    }
    prevLengthRef.current = messages.length;
  }, [messages.length, targetName, searchQuery, tabKey, initialScrollTop]);

  useEffect(() => {
    if (initialScrollTop === undefined) return;
    const raf = window.requestAnimationFrame(() => {
      if (scrollContainerRef.current) {
        scrollContainerRef.current.scrollTop = initialScrollTop;
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, [tabKey]);

  const startEdit = (msg: Message) => {
    setEditingId(msg.id);
    setEditDraft(msg.content);
  };

  const commitEdit = (msgId: string) => {
    if (editDraft.trim()) onEdit(msgId, editDraft);
    setEditingId(null);
    setEditDraft('');
  };

  const msgMap = new Map(messages.map((m) => [m.id, m]));

  return (
    <div
      ref={scrollContainerRef}
      onScroll={(e) => onScrollChange?.(e.currentTarget.scrollTop)}
      className="flex-1 overflow-y-auto hd-scroll px-4 pt-6 pb-4"
    >
      {/* Welcome Banner at top of channel / DM */}
      {!searchQuery.trim() && (
        <div
          className="mb-6 pb-5"
          style={{ borderBottom: '1px solid var(--hd-border)' }}
        >
          {targetType === 'dm' && targetUser ? (
            <div className="space-y-2.5">
              <Avatar user={targetUser} size="xl" />
              <h2
                className="font-display text-2xl font-bold tracking-tight"
                style={{ color: 'var(--hd-text-primary)' }}
              >
                {targetUser.displayName}
              </h2>
              <p className="text-sm max-w-xl" style={{ color: 'var(--hd-text-secondary)' }}>
                This is the beginning of your direct message history with{' '}
                <strong style={{ color: 'var(--hd-text-primary)' }}>
                  @{targetUser.username}
                </strong>
                .
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              <div
                className="w-14 h-14 rounded-2xl flex items-center justify-center mb-3"
                style={{
                  backgroundColor: 'var(--hd-elevated)',
                  color: 'var(--hd-text-primary)',
                }}
              >
                {targetType === 'announcement' ? (
                  <Megaphone className="w-7 h-7" />
                ) : (
                  <Hash className="w-7 h-7" />
                )}
              </div>
              <h2
                className="font-display text-2xl font-bold tracking-tight"
                style={{ color: 'var(--hd-text-primary)' }}
              >
                Welcome to #{targetName}
              </h2>
              <p className="text-sm max-w-xl" style={{ color: 'var(--hd-text-secondary)' }}>
                {targetTopic || `This is the start of the #${targetName} channel.`}
              </p>
            </div>
          )}
        </div>
      )}

      {searchQuery.trim() && (
        <div className="mb-4 text-xs" style={{ color: 'var(--hd-text-muted)' }}>
          Showing <span className="tabular-nums font-semibold">{visibleMessages.length}</span>{' '}
          {visibleMessages.length === 1 ? 'result' : 'results'} for &ldquo;{searchQuery}&rdquo;
        </div>
      )}

      {/* Message Feed */}
      <div className="space-y-0.5">
        {visibleMessages.map((msg, idx) => {
          const author = users[msg.authorId];
          if (!author) return null;

          const prev = visibleMessages[idx - 1];
          const currDay = new Date(msg.timestamp).toDateString();
          const prevDay = prev ? new Date(prev.timestamp).toDateString() : null;
          const showDateDivider = currDay !== prevDay;

          const timeDiff = prev
            ? new Date(msg.timestamp).getTime() - new Date(prev.timestamp).getTime()
            : Infinity;
          const isGrouped =
            !showDateDivider &&
            !msg.replyToId &&
            prev?.authorId === msg.authorId &&
            timeDiff < 5 * 60_000;

          const replyTarget = msg.replyToId ? msgMap.get(msg.replyToId) : undefined;
          const replyAuthor = replyTarget ? users[replyTarget.authorId] : undefined;
          const isOwn = msg.authorId === currentUserId;

          return (
            <React.Fragment key={msg.id}>
              {showDateDivider && (
                <div className="relative flex items-center my-5 select-none">
                  <div
                    className="flex-1 h-[1px]"
                    style={{ backgroundColor: 'var(--hd-border)' }}
                  />
                  <span
                    className="px-3 text-[11px] font-semibold"
                    style={{ color: 'var(--hd-text-muted)' }}
                  >
                    {formatDayLabel(msg.timestamp)}
                  </span>
                  <div
                    className="flex-1 h-[1px]"
                    style={{ backgroundColor: 'var(--hd-border)' }}
                  />
                </div>
              )}

              <div
                onContextMenu={(e) => onMessageContextMenu?.(e, msg, () => startEdit(msg))}
                className={`group relative rounded-md px-2 -mx-2 transition-colors hover:bg-[var(--hd-surface-hover)]/60 ${
                  isGrouped || density === 'compact' ? 'py-0.5' : 'pt-2.5 pb-1 mt-1'
                }`}
              >
                {/* Hover Action Bar */}
                {editingId !== msg.id && (
                  <div
                    className="absolute right-2 -top-3.5 z-20 hidden group-hover:flex items-center rounded-md p-0.5 shadow-md"
                    style={{
                      backgroundColor: 'var(--hd-elevated)',
                      border: '1px solid var(--hd-border)',
                    }}
                  >
                    {QUICK_EMOJIS.slice(0, 3).map((em) => (
                      <button
                        key={em}
                        onClick={() => onToggleReaction(msg.id, em)}
                        title={`React with ${em}`}
                        className="w-7 h-7 rounded hover:bg-[var(--hd-surface-active)] flex items-center justify-center text-sm transition-colors cursor-pointer"
                      >
                        {em}
                      </button>
                    ))}
                    <div className="relative">
                      <button
                        onClick={() =>
                          setPickerForId((cur) => (cur === msg.id ? null : msg.id))
                        }
                        title="Add reaction"
                        className="w-7 h-7 rounded hover:bg-[var(--hd-surface-active)] flex items-center justify-center transition-colors cursor-pointer"
                        style={{ color: 'var(--hd-text-secondary)' }}
                      >
                        <SmilePlus className="w-4 h-4" />
                      </button>
                      {pickerForId === msg.id && (
                        <div
                          className="absolute right-0 top-8 z-30 w-56 p-2 rounded-lg shadow-xl grid grid-cols-8 gap-1"
                          style={{
                            backgroundColor: 'var(--hd-elevated)',
                            border: '1px solid var(--hd-border)',
                          }}
                        >
                          {EMOJI_PALETTE.map((em) => (
                            <button
                              key={em}
                              onClick={() => {
                                onToggleReaction(msg.id, em);
                                setPickerForId(null);
                              }}
                              className="w-6 h-6 rounded hover:bg-[var(--hd-surface-active)] flex items-center justify-center text-sm cursor-pointer"
                            >
                              {em}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                    <button
                      onClick={() => onReply(msg)}
                      title="Reply"
                      className="w-7 h-7 rounded hover:bg-[var(--hd-surface-active)] flex items-center justify-center transition-colors cursor-pointer"
                      style={{ color: 'var(--hd-text-secondary)' }}
                    >
                      <CornerUpLeft className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => onTogglePin(msg.id)}
                      title={msg.pinned ? 'Unpin message' : 'Pin message'}
                      className={`w-7 h-7 rounded hover:bg-[var(--hd-surface-active)] flex items-center justify-center transition-colors cursor-pointer ${
                        msg.pinned ? 'text-[#6366F1]' : 'text-[var(--hd-text-secondary)]'
                      }`}
                    >
                      <Pin className="w-3.5 h-3.5" />
                    </button>
                    {isOwn && (
                      <>
                        <button
                          onClick={() => startEdit(msg)}
                          title="Edit"
                          className="w-7 h-7 rounded hover:bg-[var(--hd-surface-active)] flex items-center justify-center transition-colors cursor-pointer"
                          style={{ color: 'var(--hd-text-secondary)' }}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => onDelete(msg.id)}
                          title="Delete"
                          className="w-7 h-7 rounded hover:bg-[#F23F43] hover:text-white flex items-center justify-center transition-colors cursor-pointer text-[var(--hd-text-secondary)]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                )}

                {/* Reply Reference */}
                {replyTarget && replyAuthor && (
                  <div
                    className="flex items-center gap-2 pl-[52px] mb-1 text-xs"
                    style={{ color: 'var(--hd-text-muted)' }}
                  >
                    <CornerUpLeft className="w-3 h-3 shrink-0" />
                    <span className="font-semibold" style={{ color: 'var(--hd-text-secondary)' }}>
                      {replyAuthor.displayName}
                    </span>
                    <span className="truncate max-w-md">{replyTarget.content}</span>
                  </div>
                )}

                <div className="flex items-start gap-3">
                  {/* Left gutter: Avatar or Compact Timestamp */}
                  {density === 'compact' ? (
                    <span
                      className="w-12 shrink-0 text-[10px] font-mono tabular-nums pt-0.5 select-none"
                      style={{ color: 'var(--hd-text-muted)' }}
                    >
                      {formatTime(msg.timestamp)}
                    </span>
                  ) : isGrouped ? (
                    <span
                      className="w-10 shrink-0 text-[10px] font-mono tabular-nums text-right pr-1 pt-0.5 opacity-0 group-hover:opacity-100 select-none"
                      style={{ color: 'var(--hd-text-muted)' }}
                    >
                      {formatTime(msg.timestamp).replace(/\s?(AM|PM)/, '')}
                    </span>
                  ) : (
                    <button
                      onClick={() => onSelectUser(author)}
                      className="shrink-0 cursor-pointer hover:opacity-90 transition-opacity mt-0.5"
                    >
                      <Avatar user={author} size="lg" />
                    </button>
                  )}

                  {/* Message Body */}
                  <div className="flex-1 min-w-0">
                    {(density === 'compact' || !isGrouped) && (
                      <div className="flex items-baseline gap-2 mb-0.5">
                        <button
                          onClick={() => onSelectUser(author)}
                          className="text-[14px] font-semibold hover:underline cursor-pointer"
                          style={{ color: 'var(--hd-text-primary)' }}
                        >
                          {author.displayName}
                        </button>
                        {density !== 'compact' && (
                          <span
                            className="text-[11px] font-mono tabular-nums"
                            style={{ color: 'var(--hd-text-muted)' }}
                          >
                            {formatTime(msg.timestamp)}
                          </span>
                        )}
                        {msg.pinned && (
                          <span className="text-[11px] text-[#A5A8FF] font-medium">Pinned</span>
                        )}
                      </div>
                    )}

                    {editingId === msg.id ? (
                      <div className="space-y-1.5 mt-1">
                        <textarea
                          value={editDraft}
                          onChange={(e) => setEditDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && !e.shiftKey) {
                              e.preventDefault();
                              commitEdit(msg.id);
                            } else if (e.key === 'Escape') {
                              setEditingId(null);
                            }
                          }}
                          autoFocus
                          rows={2}
                          className="w-full rounded-md px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-[#6366F1]"
                          style={{
                            backgroundColor: 'var(--hd-composer)',
                            color: 'var(--hd-text-primary)',
                          }}
                        />
                        <div className="flex items-center gap-2 text-[11px]" style={{ color: 'var(--hd-text-muted)' }}>
                          <span>Enter to save</span>
                          <span>·</span>
                          <button
                            onClick={() => setEditingId(null)}
                            className="hover:underline text-[#A5A8FF] cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div
                        className="text-[14.5px] leading-[1.52] whitespace-pre-wrap break-words"
                        style={{ color: 'var(--hd-text-secondary)' }}
                      >
                        {renderFormattedText(msg.content)}
                        {msg.edited && (
                          <span
                            className="ml-1.5 text-[10px]"
                            style={{ color: 'var(--hd-text-muted)' }}
                          >
                            (edited)
                          </span>
                        )}
                      </div>
                    )}

                    {/* Attachments */}
                    {msg.attachments && msg.attachments.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-2">
                        {msg.attachments.map((att) =>
                          att.type === 'image' ? (
                            <img
                              key={att.id}
                              src={att.url}
                              alt={att.name}
                              className="max-h-64 rounded-lg object-cover border"
                              style={{ borderColor: 'var(--hd-border)' }}
                            />
                          ) : (
                            <a
                              key={att.id}
                              href={att.url}
                              download={att.name}
                              className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs hover:bg-[var(--hd-surface-active)] transition-colors"
                              style={{
                                backgroundColor: 'var(--hd-elevated)',
                                border: '1px solid var(--hd-border)',
                                color: 'var(--hd-text-primary)',
                              }}
                            >
                              <FileText className="w-4 h-4 text-[#6366F1] shrink-0" />
                              <span className="truncate max-w-[200px]">{att.name}</span>
                            </a>
                          )
                        )}
                      </div>
                    )}

                    {/* Reactions */}
                    {msg.reactions.length > 0 && (
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        {msg.reactions.map((r) => {
                          const mine = r.userIds.includes(currentUserId);
                          return (
                            <button
                              key={r.emoji}
                              onClick={() => onToggleReaction(msg.id, r.emoji)}
                              className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                                mine
                                  ? 'bg-[#6366F1]/20 text-[#A5A8FF] ring-1 ring-[#6366F1]/50'
                                  : 'bg-[var(--hd-elevated)] text-[var(--hd-text-secondary)] hover:bg-[var(--hd-surface-active)]'
                              }`}
                            >
                              <span>{r.emoji}</span>
                              <span className="tabular-nums text-[11px]">{r.userIds.length}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </React.Fragment>
          );
        })}
      </div>
      <div ref={bottomRef} />
    </div>
  );
};
