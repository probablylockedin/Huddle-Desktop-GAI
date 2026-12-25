import React, { useState } from 'react';
import {
  Hand,
  Menu,
  Mic,
  MicOff,
  Radio,
  Users,
} from 'lucide-react';
import { Channel, StageChannelState, User } from '../types/huddle';
import { Avatar } from './Avatar';

interface StageChannelViewProps {
  channel: Channel;
  stageState: StageChannelState;
  users: Record<string, User>;
  currentUser: User;
  onOpenMobileNav: () => void;
  onSelectUser: (user: User) => void;
  onToggleRaiseHand: () => void;
  onToggleSpeaker: (userId?: string) => void;
  onUpdateTopic: (topic: string) => void;
}

export const StageChannelView: React.FC<StageChannelViewProps> = ({
  channel,
  stageState,
  users,
  currentUser,
  onOpenMobileNav,
  onSelectUser,
  onToggleRaiseHand,
  onToggleSpeaker,
  onUpdateTopic,
}) => {
  const [editingTopic, setEditingTopic] = useState(false);
  const [topicDraft, setTopicDraft] = useState(
    stageState.liveTopic || channel.topic || channel.name
  );

  const isSpeaker = stageState.speakerIds.includes(currentUser.id);
  const handRaised = stageState.raisedHandIds.includes(currentUser.id);

  const resolveUser = (id: string): User | undefined =>
    id === currentUser.id ? currentUser : users[id];

  const speakers = stageState.speakerIds
    .map(resolveUser)
    .filter((u): u is User => Boolean(u));
  const raisedHands = stageState.raisedHandIds
    .map(resolveUser)
    .filter((u): u is User => Boolean(u));
  const audience = stageState.audienceIds
    .filter(
      (id) =>
        !stageState.speakerIds.includes(id) &&
        !stageState.raisedHandIds.includes(id)
    )
    .map(resolveUser)
    .filter((u): u is User => Boolean(u));

  return (
    <div className="flex-1 flex flex-col h-full min-w-0">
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
          <Mic className="w-4 h-4 shrink-0 text-[#A5A8FF]" />
          <h1 className="font-display font-semibold text-[15px] truncate">
            {channel.name}
          </h1>
          <span className="inline-flex items-center gap-1 text-xs text-[#34D399] font-medium shrink-0">
            <Radio className="w-3.5 h-3.5" />
            <span>Stage Live</span>
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!isSpeaker && (
            <button
              type="button"
              onClick={onToggleRaiseHand}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                handRaised
                  ? 'bg-[#F59E0B] text-[#0E0F16]'
                  : 'bg-[var(--hd-elevated)] hover:bg-[var(--hd-surface-hover)]'
              }`}
            >
              <Hand className="w-3.5 h-3.5" />
              <span>{handRaised ? 'Lower Hand' : 'Raise Hand'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onToggleSpeaker()}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
              isSpeaker
                ? 'bg-[#242535] hover:bg-[#2f3044]'
                : 'bg-[#6366F1] hover:bg-[#4F46E5] text-white'
            }`}
          >
            {isSpeaker ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
            <span>{isSpeaker ? 'Move to Audience' : 'Join Stage'}</span>
          </button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto hd-scroll p-5 sm:p-8">
        <div className="max-w-4xl mx-auto space-y-8">
          {/* Live Topic Banner */}
          <div
            className="rounded-xl p-5 flex flex-wrap items-center justify-between gap-4"
            style={{
              backgroundColor: 'var(--hd-elevated)',
              border: '1px solid var(--hd-border)',
            }}
          >
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-[#A5A8FF] mb-1">
                Now on Stage
              </div>
              {editingTopic ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    onUpdateTopic(topicDraft.trim() || channel.name);
                    setEditingTopic(false);
                  }}
                  className="flex items-center gap-2"
                >
                  <input
                    type="text"
                    autoFocus
                    value={topicDraft}
                    onChange={(e) => setTopicDraft(e.target.value)}
                    className="flex-1 px-3 py-1.5 rounded-lg text-sm bg-[var(--hd-canvas)] focus:outline-none focus:ring-1 focus:ring-[#6366F1]"
                  />
                  <button
                    type="submit"
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#6366F1] text-white cursor-pointer"
                  >
                    Save
                  </button>
                </form>
              ) : (
                <div className="font-display font-bold text-lg truncate">
                  {stageState.liveTopic || channel.topic || channel.name}
                </div>
              )}
            </div>
            {!editingTopic && (
              <button
                type="button"
                onClick={() => setEditingTopic(true)}
                className="px-3 py-1.5 rounded-lg text-xs font-medium bg-[var(--hd-canvas)] hover:bg-[var(--hd-surface-hover)] cursor-pointer"
              >
                Edit Topic
              </button>
            )}
          </div>

          {/* Speakers */}
          <section className="space-y-3">
            <div className="text-xs font-semibold tabular-nums" style={{ color: 'var(--hd-text-muted)' }}>
              Speakers — {speakers.length}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {speakers.map((sp) => (
                <div
                  key={sp.id}
                  onClick={() => onSelectUser(sp)}
                  className="rounded-xl p-4 flex items-center gap-3 cursor-pointer hover:bg-[var(--hd-surface-hover)] transition-colors"
                  style={{
                    backgroundColor: 'var(--hd-elevated)',
                    border: '1px solid rgba(99, 102, 241, 0.45)',
                  }}
                >
                  <div className="rounded-full p-0.5 ring-2 ring-[#34D399]">
                    <Avatar user={sp} size="md" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-display font-semibold text-sm truncate">
                      {sp.displayName}
                    </div>
                    <div className="text-xs text-[#34D399]">Speaking</div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Raised Hands */}
          {raisedHands.length > 0 && (
            <section className="space-y-3">
              <div className="text-xs font-semibold tabular-nums" style={{ color: 'var(--hd-text-muted)' }}>
                Requests to Speak — {raisedHands.length}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {raisedHands.map((u) => (
                  <div
                    key={u.id}
                    className="rounded-xl px-4 py-3 flex items-center justify-between gap-3"
                    style={{
                      backgroundColor: 'var(--hd-elevated)',
                      border: '1px solid var(--hd-border)',
                    }}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Avatar user={u} size="sm" />
                      <span className="text-xs font-semibold truncate">{u.displayName}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggleSpeaker(u.id)}
                      className="px-2.5 py-1 rounded-md text-xs font-semibold bg-[#6366F1] text-white cursor-pointer"
                    >
                      Invite to Stage
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Audience */}
          <section className="space-y-3">
            <div className="flex items-center gap-1.5 text-xs font-semibold tabular-nums" style={{ color: 'var(--hd-text-muted)' }}>
              <Users className="w-3.5 h-3.5" />
              <span>Audience — {audience.length}</span>
            </div>
            <div className="flex flex-wrap gap-2.5">
              {audience.map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => onSelectUser(u)}
                  className="px-3 py-2 rounded-xl flex items-center gap-2 hover:bg-[var(--hd-surface-hover)] cursor-pointer"
                  style={{
                    backgroundColor: 'var(--hd-elevated)',
                    border: '1px solid var(--hd-border)',
                  }}
                >
                  <Avatar user={u} size="xs" />
                  <span className="text-xs font-medium">{u.displayName}</span>
                </button>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
