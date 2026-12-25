import React, { useMemo, useState } from 'react';
import {
  ArrowBigUp,
  CheckCircle2,
  Menu,
  MessageSquare,
  MessagesSquare,
  Pin,
  Plus,
  Search,
  Send,
  Tag,
  Users,
  X,
} from 'lucide-react';
import { Channel, ForumPost, User } from '../types/huddle';
import { Avatar } from './Avatar';
import { FORUM_TEMPLATES } from '../data/roomTemplates';

interface ForumChannelViewProps {
  channel: Channel;
  posts: ForumPost[];
  users: Record<string, User>;
  currentUser: User;
  showMemberList: boolean;
  onToggleMemberList: () => void;
  onOpenMobileNav: () => void;
  onSelectUser: (user: User) => void;
  onCreatePost: (title: string, content: string, tags: string[]) => void;
  onReplyPost: (postId: string, content: string) => void;
  onToggleUpvote: (postId: string) => void;
  onToggleSolved: (postId: string) => void;
  onTogglePinned: (postId: string) => void;
  onAddTag: (tag: string) => void;
}

function formatRelative(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  if (Number.isNaN(diff) || diff < 0) return 'now';
  const mins = Math.floor(diff / 60_000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export const ForumChannelView: React.FC<ForumChannelViewProps> = ({
  channel,
  posts,
  users,
  currentUser,
  showMemberList,
  onToggleMemberList,
  onOpenMobileNav,
  onSelectUser,
  onCreatePost,
  onReplyPost,
  onToggleUpvote,
  onToggleSolved,
  onTogglePinned,
  onAddTag,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTag, setActiveTag] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<'recent' | 'top'>('recent');
  const [selectedPostId, setSelectedPostId] = useState<string | null>(null);
  const [composing, setComposing] = useState(false);

  // Composer state
  const [newTitle, setNewTitle] = useState('');
  const [newBody, setNewBody] = useState('');
  const [newTags, setNewTags] = useState<string[]>([]);
  const [replyDraft, setReplyDraft] = useState('');

  // Tag creator
  const [addingTag, setAddingTag] = useState(false);
  const [tagDraft, setTagDraft] = useState('');

  const availableTags = useMemo(() => {
    if (channel.forumTags && channel.forumTags.length > 0) return channel.forumTags;
    const tpl = FORUM_TEMPLATES.find((t) => t.id === channel.forumTemplate);
    return tpl?.defaultTags || ['General', 'Question', 'Discussion'];
  }, [channel.forumTags, channel.forumTemplate]);

  const templateInfo = useMemo(
    () => FORUM_TEMPLATES.find((t) => t.id === (channel.forumTemplate || 'blank')),
    [channel.forumTemplate]
  );

  const channelPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return posts
      .filter((p) => p.channelId === channel.id)
      .filter((p) => !activeTag || p.tags.includes(activeTag))
      .filter(
        (p) =>
          !q ||
          p.title.toLowerCase().includes(q) ||
          p.content.toLowerCase().includes(q)
      )
      .sort((a, b) => {
        if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
        if (sortBy === 'top') {
          return b.upvoterIds.length - a.upvoterIds.length;
        }
        return new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime();
      });
  }, [posts, channel.id, activeTag, searchQuery, sortBy]);

  const selectedPost = useMemo(
    () => channelPosts.find((p) => p.id === selectedPostId) || posts.find((p) => p.id === selectedPostId && p.channelId === channel.id) || null,
    [channelPosts, posts, selectedPostId, channel.id]
  );

  const handleSubmitNewPost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newBody.trim()) return;
    const chosenTags = newTags.length > 0 ? newTags : availableTags.slice(0, 1);
    onCreatePost(newTitle, newBody, chosenTags);
    setNewTitle('');
    setNewBody('');
    setNewTags([]);
    setComposing(false);
  };

  const handleSendReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPost || !replyDraft.trim()) return;
    onReplyPost(selectedPost.id, replyDraft);
    setReplyDraft('');
  };

  return (
    <div className="flex-1 flex flex-col h-full min-w-0">
      {/* Header */}
      <header
        className="h-12 px-4 flex items-center justify-between gap-3 shrink-0"
        style={{ borderBottom: '1px solid var(--hd-border)' }}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileNav}
            className="md:hidden p-1 rounded hover:bg-[var(--hd-surface-hover)] shrink-0 cursor-pointer"
            aria-label="Open navigation"
          >
            <Menu className="w-5 h-5" />
          </button>
          <MessagesSquare
            className="w-4 h-4 shrink-0"
            style={{ color: 'var(--hd-text-muted)' }}
          />
          <h1 className="font-display font-semibold text-[15px] truncate">
            {channel.name}
          </h1>
          <span
            className="hidden sm:inline text-xs truncate"
            style={{ color: 'var(--hd-text-muted)' }}
          >
            · {templateInfo?.label || 'Forum'}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div
            className="hidden sm:flex items-center gap-1.5 px-2.5 h-8 rounded-md w-44"
            style={{ backgroundColor: 'var(--hd-rail)' }}
          >
            <Search className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--hd-text-muted)' }} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search posts..."
              className="flex-1 bg-transparent text-xs focus:outline-none min-w-0"
              style={{ color: 'var(--hd-text-primary)' }}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="cursor-pointer"
                style={{ color: 'var(--hd-text-muted)' }}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setComposing(true)}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#6366F1] hover:bg-[#4F46E5] text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Post</span>
          </button>

          <button
            type="button"
            onClick={onToggleMemberList}
            title={showMemberList ? 'Hide Member List' : 'Show Member List'}
            className={`hidden lg:flex p-1.5 rounded-md transition-colors cursor-pointer ${
              showMemberList
                ? 'text-[var(--hd-text-primary)] bg-[var(--hd-surface-hover)]'
                : 'text-[var(--hd-text-secondary)] hover:bg-[var(--hd-surface-hover)]'
            }`}
          >
            <Users className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Split: Forum Feed + Thread Drawer */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* Left Feed Pane */}
        <div className="flex-1 overflow-y-auto hd-scroll p-4 sm:p-6 space-y-4 min-w-0">
          {/* Guidelines Callout (if present) */}
          {(channel.forumGuidelines || templateInfo?.guidelines) && (
            <div
              className="rounded-xl px-4 py-3 text-xs leading-relaxed"
              style={{
                backgroundColor: 'var(--hd-elevated)',
                border: '1px solid var(--hd-border)',
                color: 'var(--hd-text-secondary)',
              }}
            >
              <span className="font-semibold text-[var(--hd-text-primary)]">
                Forum Guidelines:{' '}
              </span>
              {channel.forumGuidelines || templateInfo?.guidelines}
            </div>
          )}

          {/* New Post Composer */}
          {composing && (
            <form
              onSubmit={handleSubmitNewPost}
              className="rounded-xl p-4 space-y-3"
              style={{
                backgroundColor: 'var(--hd-elevated)',
                border: '1px solid #6366F1',
              }}
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display font-semibold text-sm">
                  Start a New Thread
                </h2>
                <button
                  type="button"
                  onClick={() => setComposing(false)}
                  className="p-1 rounded hover:bg-[var(--hd-surface-hover)] cursor-pointer"
                  style={{ color: 'var(--hd-text-muted)' }}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <input
                type="text"
                autoFocus
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Post title..."
                className="w-full px-3 py-2 rounded-lg text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#6366F1]"
                style={{
                  backgroundColor: 'var(--hd-canvas)',
                  color: 'var(--hd-text-primary)',
                  border: '1px solid var(--hd-border)',
                }}
              />

              <textarea
                rows={3}
                value={newBody}
                onChange={(e) => setNewBody(e.target.value)}
                placeholder="Write the opening message for this thread..."
                className="w-full px-3 py-2 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#6366F1] resize-none"
                style={{
                  backgroundColor: 'var(--hd-canvas)',
                  color: 'var(--hd-text-primary)',
                  border: '1px solid var(--hd-border)',
                }}
              />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs mr-1" style={{ color: 'var(--hd-text-muted)' }}>
                    Tags:
                  </span>
                  {availableTags.map((tag) => {
                    const picked = newTags.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() =>
                          setNewTags((prev) =>
                            prev.includes(tag)
                              ? prev.filter((t) => t !== tag)
                              : [...prev, tag]
                          )
                        }
                        className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                          picked
                            ? 'bg-[#6366F1] text-white'
                            : 'bg-[var(--hd-canvas)] text-[var(--hd-text-secondary)] hover:bg-[var(--hd-surface-hover)]'
                        }`}
                      >
                        {tag}
                      </button>
                    );
                  })}
                </div>

                <button
                  type="submit"
                  disabled={!newTitle.trim() || !newBody.trim()}
                  className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-[#6366F1] hover:bg-[#4F46E5] text-white disabled:opacity-45 cursor-pointer"
                >
                  Publish Thread
                </button>
              </div>
            </form>
          )}

          {/* Tag Filter + Sort Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setActiveTag(null)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                  activeTag === null
                    ? 'bg-[#6366F1] text-white'
                    : 'bg-[var(--hd-elevated)] text-[var(--hd-text-secondary)] hover:bg-[var(--hd-surface-hover)]'
                }`}
              >
                All Posts
              </button>
              {availableTags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setActiveTag((cur) => (cur === tag ? null : tag))}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                    activeTag === tag
                      ? 'bg-[#6366F1] text-white'
                      : 'bg-[var(--hd-elevated)] text-[var(--hd-text-secondary)] hover:bg-[var(--hd-surface-hover)]'
                  }`}
                >
                  {tag}
                </button>
              ))}
              {addingTag ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (tagDraft.trim()) {
                      onAddTag(tagDraft.trim());
                      setTagDraft('');
                    }
                    setAddingTag(false);
                  }}
                  className="inline-flex items-center gap-1"
                >
                  <input
                    type="text"
                    autoFocus
                    value={tagDraft}
                    onChange={(e) => setTagDraft(e.target.value)}
                    onBlur={() => setAddingTag(false)}
                    placeholder="New tag"
                    className="w-24 px-2 py-1 rounded-md text-xs bg-[var(--hd-elevated)] focus:outline-none focus:ring-1 focus:ring-[#6366F1]"
                  />
                </form>
              ) : (
                <button
                  type="button"
                  onClick={() => setAddingTag(true)}
                  className="px-2 py-1 rounded-md text-xs inline-flex items-center gap-1 hover:bg-[var(--hd-surface-hover)] cursor-pointer"
                  style={{ color: 'var(--hd-text-muted)' }}
                >
                  <Tag className="w-3 h-3" />
                  <span>Add Tag</span>
                </button>
              )}
            </div>

            <div
              className="flex items-center gap-1 p-0.5 rounded-lg text-xs"
              style={{
                backgroundColor: 'var(--hd-elevated)',
                border: '1px solid var(--hd-border)',
              }}
            >
              <button
                type="button"
                onClick={() => setSortBy('recent')}
                className={`px-2.5 py-1 rounded-md font-medium cursor-pointer ${
                  sortBy === 'recent'
                    ? 'bg-[var(--hd-canvas)] text-[var(--hd-text-primary)]'
                    : 'text-[var(--hd-text-muted)]'
                }`}
              >
                Recent
              </button>
              <button
                type="button"
                onClick={() => setSortBy('top')}
                className={`px-2.5 py-1 rounded-md font-medium cursor-pointer ${
                  sortBy === 'top'
                    ? 'bg-[var(--hd-canvas)] text-[var(--hd-text-primary)]'
                    : 'text-[var(--hd-text-muted)]'
                }`}
              >
                Top
              </button>
            </div>
          </div>

          {/* Forum Posts List */}
          {channelPosts.length === 0 ? (
            <div
              className="rounded-xl p-10 text-center space-y-3"
              style={{
                backgroundColor: 'var(--hd-elevated)',
                border: '1px solid var(--hd-border)',
              }}
            >
              <p className="font-display font-semibold text-sm">
                No forum threads yet
              </p>
              <p className="text-xs" style={{ color: 'var(--hd-text-muted)' }}>
                Start the first discussion thread in #{channel.name}.
              </p>
              <button
                type="button"
                onClick={() => setComposing(true)}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#6366F1] hover:bg-[#4F46E5] text-white cursor-pointer"
              >
                Create First Post
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {channelPosts.map((post) => {
                const author =
                  post.authorId === currentUser.id ? currentUser : users[post.authorId];
                const upvoted = post.upvoterIds.includes(currentUser.id);
                const isSelected = selectedPost?.id === post.id;

                return (
                  <div
                    key={post.id}
                    onClick={() => setSelectedPostId(post.id)}
                    className={`rounded-xl p-4 transition-colors cursor-pointer flex items-start gap-3.5 border ${
                      isSelected
                        ? 'border-[#6366F1] bg-[#6366F1]/10'
                        : 'hover:bg-[var(--hd-surface-hover)]'
                    }`}
                    style={
                      isSelected
                        ? undefined
                        : {
                            backgroundColor: 'var(--hd-elevated)',
                            borderColor: 'var(--hd-border)',
                          }
                    }
                  >
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleUpvote(post.id);
                      }}
                      className={`px-2 py-1.5 rounded-lg flex flex-col items-center gap-0.5 shrink-0 transition-colors cursor-pointer ${
                        upvoted
                          ? 'bg-[#6366F1] text-white'
                          : 'bg-[var(--hd-canvas)] text-[var(--hd-text-secondary)] hover:text-[var(--hd-text-primary)]'
                      }`}
                    >
                      <ArrowBigUp className={`w-4 h-4 ${upvoted ? 'fill-current' : ''}`} />
                      <span className="text-[11px] font-semibold tabular-nums">
                        {post.upvoterIds.length}
                      </span>
                    </button>

                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        {post.pinned && (
                          <span className="text-[11px] font-semibold text-[#A5A8FF] inline-flex items-center gap-1">
                            <Pin className="w-3 h-3" />
                            Pinned
                          </span>
                        )}
                        {post.solved && (
                          <span className="text-[11px] font-semibold text-[#34D399] inline-flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" />
                            Resolved
                          </span>
                        )}
                        <h3 className="font-display font-semibold text-[15px] leading-snug">
                          {post.title}
                        </h3>
                      </div>

                      <p
                        className="text-xs line-clamp-2 leading-relaxed"
                        style={{ color: 'var(--hd-text-secondary)' }}
                      >
                        {post.content}
                      </p>

                      <div
                        className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs pt-0.5"
                        style={{ color: 'var(--hd-text-muted)' }}
                      >
                        {author && (
                          <span className="inline-flex items-center gap-1.5">
                            <Avatar user={author} size="xs" />
                            <span className="font-medium text-[var(--hd-text-secondary)]">
                              {author.displayName}
                            </span>
                          </span>
                        )}
                        <span>·</span>
                        <span className="tabular-nums">{formatRelative(post.timestamp)}</span>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <MessageSquare className="w-3.5 h-3.5" />
                          {post.replies.length}
                        </span>
                        {post.tags.length > 0 && (
                          <>
                            <span>·</span>
                            <span>{post.tags.join(' · ')}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Thread Detail Panel */}
        {selectedPost && (
          <div
            className="w-full sm:w-[400px] xl:w-[440px] shrink-0 flex flex-col h-full border-l"
            style={{
              backgroundColor: 'var(--hd-sidebar)',
              borderColor: 'var(--hd-border)',
            }}
          >
            <div
              className="px-4 py-3 flex items-center justify-between gap-2 shrink-0"
              style={{ borderBottom: '1px solid var(--hd-border)' }}
            >
              <span className="font-display font-semibold text-sm truncate">
                Thread
              </span>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => onToggleSolved(selectedPost.id)}
                  className={`px-2 py-1 rounded text-xs font-medium cursor-pointer ${
                    selectedPost.solved
                      ? 'bg-[#34D399]/20 text-[#34D399]'
                      : 'hover:bg-[var(--hd-surface-hover)] text-[var(--hd-text-muted)]'
                  }`}
                >
                  {selectedPost.solved ? 'Resolved' : 'Mark Resolved'}
                </button>
                <button
                  type="button"
                  onClick={() => onTogglePinned(selectedPost.id)}
                  title={selectedPost.pinned ? 'Unpin' : 'Pin'}
                  className={`p-1.5 rounded hover:bg-[var(--hd-surface-hover)] cursor-pointer ${
                    selectedPost.pinned ? 'text-[#A5A8FF]' : 'text-[var(--hd-text-muted)]'
                  }`}
                >
                  <Pin className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedPostId(null)}
                  aria-label="Close thread"
                  className="p-1.5 rounded hover:bg-[var(--hd-surface-hover)] cursor-pointer"
                  style={{ color: 'var(--hd-text-muted)' }}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto hd-scroll p-4 space-y-4">
              {/* Opening Post */}
              <div
                className="pb-4 space-y-2.5"
                style={{ borderBottom: '1px solid var(--hd-border)' }}
              >
                <h3 className="font-display font-bold text-base leading-snug">
                  {selectedPost.title}
                </h3>
                {(() => {
                  const author =
                    selectedPost.authorId === currentUser.id
                      ? currentUser
                      : users[selectedPost.authorId];
                  return (
                    author && (
                      <button
                        type="button"
                        onClick={() => onSelectUser(author)}
                        className="flex items-center gap-2 text-xs hover:underline cursor-pointer"
                      >
                        <Avatar user={author} size="xs" />
                        <span className="font-semibold">{author.displayName}</span>
                        <span style={{ color: 'var(--hd-text-muted)' }}>
                          · {formatRelative(selectedPost.timestamp)}
                        </span>
                      </button>
                    )
                  );
                })()}
                <p
                  className="text-sm leading-relaxed whitespace-pre-wrap"
                  style={{ color: 'var(--hd-text-secondary)' }}
                >
                  {selectedPost.content}
                </p>
                {selectedPost.tags.length > 0 && (
                  <div className="text-xs" style={{ color: 'var(--hd-text-muted)' }}>
                    Tags: {selectedPost.tags.join(' · ')}
                  </div>
                )}
              </div>

              {/* Replies */}
              <div className="space-y-3">
                <div
                  className="text-xs font-semibold tabular-nums"
                  style={{ color: 'var(--hd-text-muted)' }}
                >
                  {selectedPost.replies.length}{' '}
                  {selectedPost.replies.length === 1 ? 'Reply' : 'Replies'}
                </div>

                {selectedPost.replies.map((rep) => {
                  const author =
                    rep.authorId === currentUser.id ? currentUser : users[rep.authorId];
                  return (
                    <div key={rep.id} className="flex items-start gap-2.5">
                      {author && <Avatar user={author} size="xs" />}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 text-xs">
                          <span className="font-semibold">
                            {author?.displayName || 'Member'}
                          </span>
                          <span style={{ color: 'var(--hd-text-muted)' }}>
                            · {formatRelative(rep.timestamp)}
                          </span>
                        </div>
                        <p
                          className="text-[13px] mt-0.5 leading-snug"
                          style={{ color: 'var(--hd-text-secondary)' }}
                        >
                          {rep.content}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <form
              onSubmit={handleSendReply}
              className="p-3 shrink-0 flex items-center gap-2"
              style={{ borderTop: '1px solid var(--hd-border)' }}
            >
              <input
                type="text"
                value={replyDraft}
                onChange={(e) => setReplyDraft(e.target.value)}
                placeholder="Reply in thread..."
                className="flex-1 px-3 py-2 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-[#6366F1]"
                style={{
                  backgroundColor: 'var(--hd-composer)',
                  color: 'var(--hd-text-primary)',
                }}
              />
              <button
                type="submit"
                disabled={!replyDraft.trim()}
                aria-label="Send reply"
                className="p-2 rounded-lg bg-[#6366F1] hover:bg-[#4F46E5] text-white disabled:opacity-45 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};
