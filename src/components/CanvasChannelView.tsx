import React, { useEffect, useRef, useState } from 'react';
import {
  Calendar,
  Check,
  CheckSquare,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Eraser,
  LayoutGrid,
  Menu,
  Minus,
  Plus,
  StickyNote,
  Trash2,
  Users,
} from 'lucide-react';
import {
  CanvasAppDefinition,
  CanvasChannelState,
  Channel,
  User,
} from '../types/huddle';
import { Avatar } from './Avatar';

interface CanvasChannelViewProps {
  channel: Channel;
  app: CanvasAppDefinition;
  allApps: CanvasAppDefinition[];
  canvasState: CanvasChannelState;
  currentUser: User;
  users: Record<string, User>;
  showMemberList: boolean;
  onToggleMemberList: () => void;
  onOpenMobileNav: () => void;
  onUpdateState: (updater: (prev: CanvasChannelState) => CanvasChannelState) => void;
  onSwitchApp: (appId: string) => void;
}

export const CanvasChannelView: React.FC<CanvasChannelViewProps> = ({
  channel,
  app,
  allApps,
  canvasState,
  currentUser,
  users,
  showMemberList,
  onToggleMemberList,
  onOpenMobileNav,
  onUpdateState,
  onSwitchApp,
}) => {
  const [appSwitcherOpen, setAppSwitcherOpen] = useState(false);

  // Polls draft
  const [newPollQuestion, setNewPollQuestion] = useState('');
  const [newPollOpt1, setNewPollOpt1] = useState('');
  const [newPollOpt2, setNewPollOpt2] = useState('');
  const [addingPoll, setAddingPoll] = useState(false);

  // Kanban draft
  const [newCardTitle, setNewCardTitle] = useState('');
  const [newCardPriority, setNewCardPriority] = useState<'low' | 'medium' | 'high'>('medium');

  // Checklist draft
  const [newChecklistText, setNewChecklistText] = useState('');

  // Event draft
  const [addingEvent, setAddingEvent] = useState(false);
  const [evTitle, setEvTitle] = useState('');
  const [evWhen, setEvWhen] = useState('');
  const [evLocation, setEvLocation] = useState('');

  // Sticky notes & Whiteboard
  const [stickyDraft, setStickyDraft] = useState('');
  const [brushColor, setBrushColor] = useState('#6366F1');
  const [brushSize, setBrushSize] = useState(3);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);

  useEffect(() => {
    if (app.kind !== 'whiteboard') return;
    const el = canvasRef.current;
    if (!el) return;
    const ctx = el.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, el.width, el.height);
    if (canvasState.whiteboardDataUrl) {
      const img = new Image();
      img.onload = () => ctx.drawImage(img, 0, 0);
      img.src = canvasState.whiteboardDataUrl;
    }
  }, [app.kind, channel.id, canvasState.whiteboardDataUrl]);

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const el = canvasRef.current;
    if (!el) return { x: 0, y: 0 };
    const rect = el.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * el.width,
      y: ((e.clientY - rect.top) / rect.height) * el.height,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const el = canvasRef.current;
    const ctx = el?.getContext('2d');
    if (!el || !ctx) return;
    drawingRef.current = true;
    el.setPointerCapture(e.pointerId);
    const { x, y } = getCanvasPoint(e);
    ctx.strokeStyle = brushColor;
    ctx.lineWidth = brushSize;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    const { x, y } = getCanvasPoint(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const finishStroke = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    const url = canvasRef.current?.toDataURL('image/png');
    if (url) {
      onUpdateState((prev) => ({ ...prev, whiteboardDataUrl: url }));
    }
  };

  const votePollOption = (pollId: string, optionId: string) => {
    onUpdateState((prev) => ({
      ...prev,
      polls: prev.polls.map((poll) => {
        if (poll.id !== pollId) return poll;
        return {
          ...poll,
          options: poll.options.map((opt) => {
            const withoutMe = opt.voterIds.filter((id) => id !== currentUser.id);
            if (opt.id === optionId) {
              const already = opt.voterIds.includes(currentUser.id);
              return { ...opt, voterIds: already ? withoutMe : [...withoutMe, currentUser.id] };
            }
            return { ...opt, voterIds: withoutMe };
          }),
        };
      }),
    }));
  };

  const renderPollsBoard = () => (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display font-semibold text-base">Shared Server Polls</h2>
          <p className="text-xs" style={{ color: 'var(--hd-text-muted)' }}>
            Everyone in #{channel.name} votes on the same live board.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setAddingPoll((v) => !v)}
          className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#6366F1] hover:bg-[#4F46E5] text-white inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New Poll</span>
        </button>
      </div>

      {addingPoll && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newPollQuestion.trim() || !newPollOpt1.trim() || !newPollOpt2.trim()) return;
            onUpdateState((prev) => ({
              ...prev,
              polls: [
                {
                  id: `poll-${Date.now()}`,
                  question: newPollQuestion.trim(),
                  createdBy: currentUser.id,
                  options: [
                    { id: 'o-1', text: newPollOpt1.trim(), voterIds: [] },
                    { id: 'o-2', text: newPollOpt2.trim(), voterIds: [] },
                  ],
                },
                ...prev.polls,
              ],
            }));
            setNewPollQuestion('');
            setNewPollOpt1('');
            setNewPollOpt2('');
            setAddingPoll(false);
          }}
          className="rounded-xl p-4 space-y-2.5"
          style={{
            backgroundColor: 'var(--hd-elevated)',
            border: '1px solid #6366F1',
          }}
        >
          <input
            type="text"
            autoFocus
            value={newPollQuestion}
            onChange={(e) => setNewPollQuestion(e.target.value)}
            placeholder="Ask a question..."
            className="w-full px-3 py-2 rounded-lg text-sm bg-[var(--hd-canvas)] focus:outline-none focus:ring-1 focus:ring-[#6366F1]"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              type="text"
              value={newPollOpt1}
              onChange={(e) => setNewPollOpt1(e.target.value)}
              placeholder="Option 1"
              className="px-3 py-2 rounded-lg text-xs bg-[var(--hd-canvas)] focus:outline-none"
            />
            <input
              type="text"
              value={newPollOpt2}
              onChange={(e) => setNewPollOpt2(e.target.value)}
              placeholder="Option 2"
              className="px-3 py-2 rounded-lg text-xs bg-[var(--hd-canvas)] focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setAddingPoll(false)}
              className="px-3 py-1.5 rounded-lg text-xs hover:bg-[var(--hd-surface-hover)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-[#6366F1] text-white cursor-pointer"
            >
              Add Poll
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {canvasState.polls.map((poll) => {
          const totalVotes = poll.options.reduce((sum, o) => sum + o.voterIds.length, 0);
          return (
            <div
              key={poll.id}
              className="rounded-xl p-4 space-y-3"
              style={{
                backgroundColor: 'var(--hd-elevated)',
                border: '1px solid var(--hd-border)',
              }}
            >
              <div className="font-display font-semibold text-sm">{poll.question}</div>
              <div className="space-y-2">
                {poll.options.map((opt) => {
                  const pct =
                    totalVotes > 0
                      ? Math.round((opt.voterIds.length / totalVotes) * 100)
                      : 0;
                  const voted = opt.voterIds.includes(currentUser.id);
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => votePollOption(poll.id, opt.id)}
                      className={`w-full relative overflow-hidden rounded-lg px-3 py-2.5 text-left transition-colors cursor-pointer border ${
                        voted
                          ? 'border-[#6366F1]'
                          : 'border-[var(--hd-border)] hover:border-white/20'
                      }`}
                      style={{ backgroundColor: 'var(--hd-canvas)' }}
                    >
                      <div
                        className="absolute inset-y-0 left-0 bg-[#6366F1]/20 transition-all duration-200"
                        style={{ width: `${pct}%` }}
                      />
                      <div className="relative flex items-center justify-between gap-2 text-xs">
                        <span className="font-medium flex items-center gap-1.5">
                          {voted && <Check className="w-3.5 h-3.5 text-[#A5A8FF]" />}
                          {opt.text}
                        </span>
                        <span className="font-mono tabular-nums text-[11px]" style={{ color: 'var(--hd-text-muted)' }}>
                          {pct}% ({opt.voterIds.length})
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
              <div className="text-xs tabular-nums" style={{ color: 'var(--hd-text-muted)' }}>
                {totalVotes} {totalVotes === 1 ? 'vote' : 'votes'}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  const renderKanbanBoard = () => {
    const columns: { id: 'todo' | 'doing' | 'done'; title: string }[] = [
      { id: 'todo', title: 'To Do' },
      { id: 'doing', title: 'In Progress' },
      { id: 'done', title: 'Done' },
    ];
    return (
      <div className="space-y-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newCardTitle.trim()) return;
            onUpdateState((prev) => ({
              ...prev,
              kanbanCards: [
                ...prev.kanbanCards,
                {
                  id: `k-${Date.now()}`,
                  title: newCardTitle.trim(),
                  column: 'todo',
                  authorId: currentUser.id,
                  priority: newCardPriority,
                },
              ],
            }));
            setNewCardTitle('');
          }}
          className="flex flex-wrap items-center gap-2"
        >
          <input
            type="text"
            value={newCardTitle}
            onChange={(e) => setNewCardTitle(e.target.value)}
            placeholder="Add a shared task card..."
            className="flex-1 min-w-[200px] px-3 py-2 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-[#6366F1]"
            style={{
              backgroundColor: 'var(--hd-elevated)',
              border: '1px solid var(--hd-border)',
            }}
          />
          <select
            value={newCardPriority}
            onChange={(e) =>
              setNewCardPriority(e.target.value as 'low' | 'medium' | 'high')
            }
            className="px-3 py-2 rounded-lg text-xs cursor-pointer"
            style={{
              backgroundColor: 'var(--hd-elevated)',
              border: '1px solid var(--hd-border)',
            }}
          >
            <option value="low">Low priority</option>
            <option value="medium">Medium priority</option>
            <option value="high">High priority</option>
          </select>
          <button
            type="submit"
            disabled={!newCardTitle.trim()}
            className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#6366F1] hover:bg-[#4F46E5] text-white disabled:opacity-45 cursor-pointer"
          >
            Add Card
          </button>
        </form>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {columns.map((col) => {
            const cards = canvasState.kanbanCards.filter((c) => c.column === col.id);
            return (
              <div
                key={col.id}
                className="rounded-xl p-3 space-y-2.5 min-h-[260px]"
                style={{
                  backgroundColor: 'var(--hd-elevated)',
                  border: '1px solid var(--hd-border)',
                }}
              >
                <div className="flex items-center justify-between px-1">
                  <span className="font-display font-semibold text-xs uppercase tracking-wider">
                    {col.title}
                  </span>
                  <span className="text-xs font-mono tabular-nums" style={{ color: 'var(--hd-text-muted)' }}>
                    {cards.length}
                  </span>
                </div>
                <div className="space-y-2">
                  {cards.map((card) => (
                    <div
                      key={card.id}
                      className="rounded-lg p-3 space-y-2"
                      style={{
                        backgroundColor: 'var(--hd-canvas)',
                        border: '1px solid var(--hd-border)',
                      }}
                    >
                      <div className="text-xs font-medium leading-snug">
                        {card.title}
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="text-[11px] capitalize"
                          style={{
                            color:
                              card.priority === 'high'
                                ? '#F87171'
                                : card.priority === 'medium'
                                ? '#FBBF24'
                                : '#34D399',
                          }}
                        >
                          {card.priority}
                        </span>
                        <div className="flex items-center gap-1">
                          {col.id !== 'todo' && (
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateState((prev) => ({
                                  ...prev,
                                  kanbanCards: prev.kanbanCards.map((c) =>
                                    c.id === card.id
                                      ? {
                                          ...c,
                                          column: col.id === 'done' ? 'doing' : 'todo',
                                        }
                                      : c
                                  ),
                                }))
                              }
                              title="Move left"
                              className="p-1 rounded hover:bg-[var(--hd-surface-hover)] cursor-pointer"
                            >
                              <ChevronLeft className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {col.id !== 'done' && (
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateState((prev) => ({
                                  ...prev,
                                  kanbanCards: prev.kanbanCards.map((c) =>
                                    c.id === card.id
                                      ? {
                                          ...c,
                                          column: col.id === 'todo' ? 'doing' : 'done',
                                        }
                                      : c
                                  ),
                                }))
                              }
                              title="Move right"
                              className="p-1 rounded hover:bg-[var(--hd-surface-hover)] cursor-pointer"
                            >
                              <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateState((prev) => ({
                                ...prev,
                                kanbanCards: prev.kanbanCards.filter((c) => c.id !== card.id),
                              }))
                            }
                            title="Delete card"
                            className="p-1 rounded hover:text-[#F87171] cursor-pointer"
                            style={{ color: 'var(--hd-text-muted)' }}
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const renderWhiteboard = () => (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
      <div
        className="lg:col-span-8 rounded-xl overflow-hidden"
        style={{
          backgroundColor: 'var(--hd-elevated)',
          border: '1px solid var(--hd-border)',
        }}
      >
        <div
          className="px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2"
          style={{ borderBottom: '1px solid var(--hd-border)' }}
        >
          <div className="flex items-center gap-2">
            {['#6366F1', '#34D399', '#F59E0B', '#EC4899', '#F5F6FA'].map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={() => setBrushColor(hex)}
                aria-label={`Color ${hex}`}
                className={`w-5 h-5 rounded-full cursor-pointer ${
                  brushColor === hex ? 'ring-2 ring-white ring-offset-2 ring-offset-[#191a26]' : ''
                }`}
                style={{ backgroundColor: hex }}
              />
            ))}
            <span className="mx-1 text-xs" style={{ color: 'var(--hd-text-muted)' }}>
              Size
            </span>
            {[2, 4, 8].map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => setBrushSize(sz)}
                className={`px-2 py-0.5 rounded text-xs font-mono cursor-pointer ${
                  brushSize === sz ? 'bg-[#6366F1] text-white' : 'bg-[var(--hd-canvas)]'
                }`}
              >
                {sz}px
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              const el = canvasRef.current;
              const ctx = el?.getContext('2d');
              if (el && ctx) {
                ctx.clearRect(0, 0, el.width, el.height);
              }
              onUpdateState((prev) => ({ ...prev, whiteboardDataUrl: undefined }));
            }}
            className="px-2.5 py-1 rounded-md text-xs inline-flex items-center gap-1 hover:bg-[var(--hd-surface-hover)] cursor-pointer"
          >
            <Eraser className="w-3.5 h-3.5" />
            <span>Clear Board</span>
          </button>
        </div>

        <canvas
          ref={canvasRef}
          width={900}
          height={480}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishStroke}
          onPointerCancel={finishStroke}
          className="w-full h-[360px] sm:h-[420px] touch-none cursor-crosshair bg-[#0E0F16] block"
        />
      </div>

      {/* Sticky Notes */}
      <div
        className="lg:col-span-4 rounded-xl p-3.5 space-y-3"
        style={{
          backgroundColor: 'var(--hd-elevated)',
          border: '1px solid var(--hd-border)',
        }}
      >
        <div className="flex items-center gap-2 font-display font-semibold text-sm">
          <StickyNote className="w-4 h-4 text-[#FBBF24]" />
          <span>Sticky Notes</span>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!stickyDraft.trim()) return;
            const palette = ['#6366F1', '#34D399', '#F59E0B', '#EC4899'];
            const color = palette[canvasState.stickyNotes.length % palette.length];
            onUpdateState((prev) => ({
              ...prev,
              stickyNotes: [
                {
                  id: `sn-${Date.now()}`,
                  text: stickyDraft.trim(),
                  color,
                  authorId: currentUser.id,
                },
                ...prev.stickyNotes,
              ],
            }));
            setStickyDraft('');
          }}
          className="flex items-center gap-1.5"
        >
          <input
            type="text"
            value={stickyDraft}
            onChange={(e) => setStickyDraft(e.target.value)}
            placeholder="Pin a sticky note..."
            className="flex-1 px-2.5 py-1.5 rounded-lg text-xs bg-[var(--hd-canvas)] focus:outline-none"
          />
          <button
            type="submit"
            className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-[#6366F1] text-white cursor-pointer"
          >
            Pin
          </button>
        </form>

        <div className="space-y-2 max-h-[340px] overflow-y-auto hd-scroll">
          {canvasState.stickyNotes.map((note) => {
            const author =
              note.authorId === currentUser.id ? currentUser : users[note.authorId];
            return (
              <div
                key={note.id}
                className="rounded-lg p-3 text-xs space-y-1.5"
                style={{
                  backgroundColor: 'var(--hd-canvas)',
                  border: `1px solid ${note.color}55`,
                }}
              >
                <p className="leading-relaxed">{note.text}</p>
                <div className="flex items-center justify-between text-[11px]" style={{ color: 'var(--hd-text-muted)' }}>
                  <span>{author?.displayName || 'Member'}</span>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateState((prev) => ({
                        ...prev,
                        stickyNotes: prev.stickyNotes.filter((n) => n.id !== note.id),
                      }))
                    }
                    className="hover:text-[#F87171] cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );

  const renderEventsBoard = () => (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display font-semibold text-base">Server Event Planner</h2>
          <p className="text-xs" style={{ color: 'var(--hd-text-muted)' }}>
            Schedule community sessions and track RSVPs together.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setAddingEvent((v) => !v)}
          className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#6366F1] text-white inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Schedule Event</span>
        </button>
      </div>

      {addingEvent && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!evTitle.trim() || !evWhen.trim()) return;
            onUpdateState((prev) => ({
              ...prev,
              events: [
                {
                  id: `ev-${Date.now()}`,
                  title: evTitle.trim(),
                  when: evWhen.trim(),
                  location: evLocation.trim() || 'Main Lounge',
                  goingIds: [currentUser.id],
                  maybeIds: [],
                },
                ...prev.events,
              ],
            }));
            setEvTitle('');
            setEvWhen('');
            setEvLocation('');
            setAddingEvent(false);
          }}
          className="rounded-xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-2.5"
          style={{
            backgroundColor: 'var(--hd-elevated)',
            border: '1px solid #6366F1',
          }}
        >
          <input
            type="text"
            value={evTitle}
            onChange={(e) => setEvTitle(e.target.value)}
            placeholder="Event title"
            className="px-3 py-2 rounded-lg text-xs bg-[var(--hd-canvas)] focus:outline-none"
          />
          <input
            type="text"
            value={evWhen}
            onChange={(e) => setEvWhen(e.target.value)}
            placeholder="When (e.g. Sat 7:00 PM)"
            className="px-3 py-2 rounded-lg text-xs bg-[var(--hd-canvas)] focus:outline-none"
          />
          <div className="flex gap-2">
            <input
              type="text"
              value={evLocation}
              onChange={(e) => setEvLocation(e.target.value)}
              placeholder="Location / Room"
              className="flex-1 px-3 py-2 rounded-lg text-xs bg-[var(--hd-canvas)] focus:outline-none min-w-0"
            />
            <button
              type="submit"
              className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#6366F1] text-white cursor-pointer"
            >
              Add
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {canvasState.events.map((ev) => {
          const isGoing = ev.goingIds.includes(currentUser.id);
          const isMaybe = ev.maybeIds.includes(currentUser.id);
          return (
            <div
              key={ev.id}
              className="rounded-xl p-4 space-y-3"
              style={{
                backgroundColor: 'var(--hd-elevated)',
                border: '1px solid var(--hd-border)',
              }}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-display font-semibold text-sm">{ev.title}</div>
                  <div className="text-xs mt-1" style={{ color: 'var(--hd-text-muted)' }}>
                    {ev.when} · {ev.location}
                  </div>
                </div>
                <Calendar className="w-4 h-4 text-[#EC4899] shrink-0" />
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onUpdateState((prev) => ({
                      ...prev,
                      events: prev.events.map((x) => {
                        if (x.id !== ev.id) return x;
                        const going = x.goingIds.includes(currentUser.id)
                          ? x.goingIds.filter((i) => i !== currentUser.id)
                          : [...x.goingIds, currentUser.id];
                        return {
                          ...x,
                          goingIds: going,
                          maybeIds: x.maybeIds.filter((i) => i !== currentUser.id),
                        };
                      }),
                    }))
                  }
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    isGoing
                      ? 'bg-[#34D399] text-[#0E0F16]'
                      : 'bg-[var(--hd-canvas)] hover:bg-[var(--hd-surface-hover)]'
                  }`}
                >
                  Going ({ev.goingIds.length})
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateState((prev) => ({
                      ...prev,
                      events: prev.events.map((x) => {
                        if (x.id !== ev.id) return x;
                        const maybe = x.maybeIds.includes(currentUser.id)
                          ? x.maybeIds.filter((i) => i !== currentUser.id)
                          : [...x.maybeIds, currentUser.id];
                        return {
                          ...x,
                          maybeIds: maybe,
                          goingIds: x.goingIds.filter((i) => i !== currentUser.id),
                        };
                      }),
                    }))
                  }
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    isMaybe
                      ? 'bg-[#F59E0B] text-[#0E0F16]'
                      : 'bg-[var(--hd-canvas)] hover:bg-[var(--hd-surface-hover)]'
                  }`}
                >
                  Maybe ({ev.maybeIds.length})
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  const renderChecklist = () => {
    const completed = canvasState.checklist.filter((i) => i.done).length;
    const total = canvasState.checklist.length;
    const pct = total > 0 ? Math.round((completed / total) * 100) : 0;

    return (
      <div className="max-w-2xl space-y-4">
        <div
          className="rounded-xl p-4 space-y-2"
          style={{
            backgroundColor: 'var(--hd-elevated)',
            border: '1px solid var(--hd-border)',
          }}
        >
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold">Shared Progress</span>
            <span className="font-mono tabular-nums" style={{ color: 'var(--hd-text-muted)' }}>
              {completed}/{total} ({pct}%)
            </span>
          </div>
          <div className="h-2 rounded-full overflow-hidden bg-[var(--hd-canvas)]">
            <div
              className="h-full bg-[#34D399] transition-all duration-200"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newChecklistText.trim()) return;
            onUpdateState((prev) => ({
              ...prev,
              checklist: [
                ...prev.checklist,
                {
                  id: `cl-${Date.now()}`,
                  text: newChecklistText.trim(),
                  done: false,
                  addedBy: currentUser.id,
                },
              ],
            }));
            setNewChecklistText('');
          }}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            value={newChecklistText}
            onChange={(e) => setNewChecklistText(e.target.value)}
            placeholder="Add a checklist item..."
            className="flex-1 px-3 py-2 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-[#6366F1]"
            style={{
              backgroundColor: 'var(--hd-elevated)',
              border: '1px solid var(--hd-border)',
            }}
          />
          <button
            type="submit"
            disabled={!newChecklistText.trim()}
            className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#6366F1] text-white disabled:opacity-45 cursor-pointer"
          >
            Add Item
          </button>
        </form>

        <div
          className="rounded-xl overflow-hidden divide-y divide-[var(--hd-border)]"
          style={{
            backgroundColor: 'var(--hd-elevated)',
            border: '1px solid var(--hd-border)',
          }}
        >
          {canvasState.checklist.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-[var(--hd-surface-hover)]"
              style={{ borderColor: 'var(--hd-border)' }}
            >
              <button
                type="button"
                onClick={() =>
                  onUpdateState((prev) => ({
                    ...prev,
                    checklist: prev.checklist.map((c) =>
                      c.id === item.id ? { ...c, done: !c.done } : c
                    ),
                  }))
                }
                className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer"
              >
                <span
                  className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 ${
                    item.done
                      ? 'bg-[#34D399] border-[#34D399] text-[#0E0F16]'
                      : 'border-white/25'
                  }`}
                >
                  {item.done && <Check className="w-3 h-3 stroke-[3]" />}
                </span>
                <span
                  className={`text-sm truncate ${
                    item.done ? 'line-through opacity-60' : ''
                  }`}
                >
                  {item.text}
                </span>
              </button>
              <button
                type="button"
                onClick={() =>
                  onUpdateState((prev) => ({
                    ...prev,
                    checklist: prev.checklist.filter((c) => c.id !== item.id),
                  }))
                }
                className="p-1 rounded hover:text-[#F87171] cursor-pointer"
                style={{ color: 'var(--hd-text-muted)' }}
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const renderCustomApp = () => {
    const widgets = app.widgets || [];
    return (
      <div className="space-y-6">
        {widgets.map((w) => {
          if (w.kind === 'poll') {
            return <div key={w.id}>{renderPollsBoard()}</div>;
          }
          if (w.kind === 'checklist') {
            return (
              <div key={w.id} className="space-y-2">
                <h3 className="font-display font-semibold text-sm flex items-center gap-2">
                  <CheckSquare className="w-4 h-4 text-[#34D399]" />
                  {w.title}
                </h3>
                {renderChecklist()}
              </div>
            );
          }
          if (w.kind === 'counter') {
            const count = canvasState.customCounters[w.id] ?? 0;
            const target = w.targetCount || 10;
            const pct = Math.min(100, Math.round((count / target) * 100));
            return (
              <div
                key={w.id}
                className="rounded-xl p-4 max-w-md space-y-3"
                style={{
                  backgroundColor: 'var(--hd-elevated)',
                  border: '1px solid var(--hd-border)',
                }}
              >
                <div className="flex items-center justify-between">
                  <span className="font-display font-semibold text-sm">{w.title}</span>
                  <span className="font-mono text-sm font-bold tabular-nums">
                    {count} / {target}
                  </span>
                </div>
                <div className="h-2 rounded-full overflow-hidden bg-[var(--hd-canvas)]">
                  <div
                    className="h-full bg-[#6366F1] transition-all"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateState((prev) => ({
                        ...prev,
                        customCounters: {
                          ...prev.customCounters,
                          [w.id]: Math.max(0, (prev.customCounters[w.id] ?? 0) - 1),
                        },
                      }))
                    }
                    className="px-3 py-1.5 rounded-lg bg-[var(--hd-canvas)] hover:bg-[var(--hd-surface-hover)] cursor-pointer"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateState((prev) => ({
                        ...prev,
                        customCounters: {
                          ...prev.customCounters,
                          [w.id]: (prev.customCounters[w.id] ?? 0) + 1,
                        },
                      }))
                    }
                    className="px-3 py-1.5 rounded-lg bg-[#6366F1] hover:bg-[#4F46E5] text-white cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          }
          if (w.kind === 'notes') {
            const val = canvasState.customNotes[w.id] ?? w.body ?? '';
            return (
              <div
                key={w.id}
                className="rounded-xl p-4 space-y-2 max-w-2xl"
                style={{
                  backgroundColor: 'var(--hd-elevated)',
                  border: '1px solid var(--hd-border)',
                }}
              >
                <div className="font-display font-semibold text-sm">{w.title}</div>
                <textarea
                  rows={4}
                  value={val}
                  onChange={(e) => {
                    const next = e.target.value;
                    onUpdateState((prev) => ({
                      ...prev,
                      customNotes: { ...prev.customNotes, [w.id]: next },
                    }));
                  }}
                  className="w-full px-3 py-2 rounded-lg text-sm bg-[var(--hd-canvas)] focus:outline-none focus:ring-1 focus:ring-[#6366F1]"
                />
              </div>
            );
          }
          return null;
        })}
      </div>
    );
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
          <LayoutGrid
            className="w-4 h-4 shrink-0"
            style={{ color: app.accentColor }}
          />
          <h1 className="font-display font-semibold text-[15px] truncate">
            {channel.name}
          </h1>
          <span
            className="hidden sm:inline text-xs truncate"
            style={{ color: 'var(--hd-text-muted)' }}
          >
            · {app.name} ({app.authorType === 'huddle' ? 'Huddle App' : `by ${app.authorName}`})
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0 relative">
          <button
            type="button"
            onClick={() => setAppSwitcherOpen((v) => !v)}
            className="px-2.5 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 hover:bg-[var(--hd-surface-hover)] cursor-pointer"
            style={{
              backgroundColor: 'var(--hd-elevated)',
              border: '1px solid var(--hd-border)',
            }}
          >
            <span>Switch App</span>
            <ChevronDown className="w-3.5 h-3.5" />
          </button>

          {appSwitcherOpen && (
            <div
              className="absolute right-0 top-10 z-40 w-64 rounded-xl p-1.5 shadow-2xl"
              style={{
                backgroundColor: 'var(--hd-elevated)',
                border: '1px solid var(--hd-border)',
              }}
            >
              {allApps.map((candidate) => (
                <button
                  key={candidate.id}
                  type="button"
                  onClick={() => {
                    onSwitchApp(candidate.id);
                    setAppSwitcherOpen(false);
                  }}
                  className={`w-full px-2.5 py-2 rounded-lg text-left text-xs flex items-center justify-between gap-2 cursor-pointer ${
                    candidate.id === app.id
                      ? 'bg-[#6366F1]/20 text-[#A5A8FF] font-semibold'
                      : 'hover:bg-[var(--hd-surface-hover)]'
                  }`}
                >
                  <span className="truncate">
                    {candidate.name}{' '}
                    <span className="opacity-70 font-normal">
                      · {candidate.authorType === 'huddle' ? 'Huddle' : candidate.authorName}
                    </span>
                  </span>
                  {candidate.id === app.id && <Check className="w-3.5 h-3.5 shrink-0" />}
                </button>
              ))}
            </div>
          )}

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

      {/* Canvas Interactive Workspace */}
      <div className="flex-1 overflow-y-auto hd-scroll p-5 sm:p-7">
        <div className="max-w-5xl mx-auto">
          {app.kind === 'polls' && renderPollsBoard()}
          {app.kind === 'kanban' && renderKanbanBoard()}
          {app.kind === 'whiteboard' && renderWhiteboard()}
          {app.kind === 'events' && renderEventsBoard()}
          {app.kind === 'checklist' && renderChecklist()}
          {app.kind === 'custom' && renderCustomApp()}
        </div>
      </div>
    </div>
  );
};
