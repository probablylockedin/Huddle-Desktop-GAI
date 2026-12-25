import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronRight,
  Cloud,
  Compass,
  Copy,
  Download,
  Gamepad2,
  Hash,
  LayoutGrid,
  Lightbulb,
  Link2,
  Lock,
  Megaphone,
  MessageCircle,
  MessageSquare,
  MessagesSquare,
  Mic,
  Moon,
  Pin,
  Plus,
  PlusCircle,
  RotateCcw,
  Shield,
  ShieldAlert,
  Sun,
  Volume2,
  X,
} from 'lucide-react';
import {
  AppSettings,
  CanvasAppDefinition,
  CanvasAppWidget,
  ChannelType,
  ForumTemplateId,
  Message,
  Server,
  ServerFolder,
  User,
  UserStatus,
} from '../types/huddle';
import { Avatar, STATUS_COLORS, STATUS_LABELS } from './Avatar';
import { FORUM_TEMPLATES } from '../data/roomTemplates';

interface BaseModalProps {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  widthClass?: string;
}

const BaseModal: React.FC<BaseModalProps> = ({
  title,
  onClose,
  children,
  widthClass = 'max-w-md',
}) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className={`w-full ${widthClass} rounded-xl shadow-2xl overflow-hidden`}
        style={{
          backgroundColor: 'var(--hd-canvas)',
          border: '1px solid var(--hd-border)',
        }}
      >
        <div
          className="px-5 py-4 flex items-center justify-between"
          style={{ borderBottom: '1px solid var(--hd-border)' }}
        >
          <h3
            className="font-display font-semibold text-base"
            style={{ color: 'var(--hd-text-primary)' }}
          >
            {title}
          </h3>
          <button
            onClick={onClose}
            aria-label="Close modal"
            className="p-1 rounded-md hover:bg-[var(--hd-surface-hover)] transition-colors cursor-pointer"
            style={{ color: 'var(--hd-text-muted)' }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
};

/* ---------- Add / Create / Join / Import Server Modal ---------- */
const SERVER_COLORS = ['#6366F1', '#7C5CFF', '#F5A524', '#34D399', '#E879A9', '#60A5FA'];

type AddServerStep = 'choose' | 'create' | 'join' | 'import';

export const CreateServerModal: React.FC<{
  onClose: () => void;
  onCreate: (name: string, color: string) => void;
  onJoin?: (inviteInput: string) => { ok: boolean; message?: string };
  onImportDiscord?: (serverName: string, templateText: string) => void;
  onOpenDiscover?: () => void;
}> = ({ onClose, onCreate, onJoin, onImportDiscord, onOpenDiscover }) => {
  const [step, setStep] = useState<AddServerStep>('choose');
  const [name, setName] = useState('');
  const [color, setColor] = useState(SERVER_COLORS[0]);
  const [invite, setInvite] = useState('');
  const [inviteError, setInviteError] = useState('');
  const [discordName, setDiscordName] = useState('');
  const [discordSource, setDiscordSource] = useState('');
  const [importFileName, setImportFileName] = useState('');

  const modalTitle =
    step === 'choose'
      ? 'Add a Server'
      : step === 'create'
      ? 'Create a Server'
      : step === 'join'
      ? 'Join a Server'
      : 'Import from Discord';

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      setDiscordSource(text);
      try {
        const parsed = JSON.parse(text);
        if (parsed && typeof parsed.name === 'string' && !discordName.trim()) {
          setDiscordName(parsed.name);
        }
      } catch {
        // non-JSON file, let user enter name manually
      }
    };
    reader.readAsText(file);
  };

  return (
    <BaseModal title={modalTitle} onClose={onClose}>
      {step === 'choose' && (
        <div className="space-y-3">
          <p className="text-xs leading-relaxed mb-4" style={{ color: 'var(--hd-text-muted)' }}>
            Start a fresh Huddle space, join an existing community, or bring your Discord server over.
          </p>

          <button
            type="button"
            onClick={() => setStep('create')}
            className="w-full flex items-center gap-3.5 p-3.5 rounded-xl text-left transition-colors cursor-pointer hover:bg-[var(--hd-surface-hover)]"
            style={{
              backgroundColor: 'var(--hd-elevated)',
              border: '1px solid var(--hd-border)',
            }}
          >
            <span
              className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 text-white"
              style={{ background: 'linear-gradient(135deg, #6366F1, #7C5CFF)' }}
            >
              <PlusCircle className="w-5 h-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span
                className="block text-sm font-semibold"
                style={{ color: 'var(--hd-text-primary)' }}
              >
                Create a Server
              </span>
              <span
                className="block text-xs mt-0.5"
                style={{ color: 'var(--hd-text-muted)' }}
              >
                Build a new space with channels and voice rooms
              </span>
            </span>
            <ChevronRight className="w-4 h-4 shrink-0" style={{ color: 'var(--hd-text-muted)' }} />
          </button>

          <button
            type="button"
            onClick={() => setStep('join')}
            className="w-full flex items-center gap-3.5 p-3.5 rounded-xl text-left transition-colors cursor-pointer hover:bg-[var(--hd-surface-hover)]"
            style={{
              backgroundColor: 'var(--hd-elevated)',
              border: '1px solid var(--hd-border)',
            }}
          >
            <span className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 bg-[#34D399]/18 text-[#34D399]">
              <Link2 className="w-5 h-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span
                className="block text-sm font-semibold"
                style={{ color: 'var(--hd-text-primary)' }}
              >
                Join a Server
              </span>
              <span
                className="block text-xs mt-0.5"
                style={{ color: 'var(--hd-text-muted)' }}
              >
                Enter an invite link or code to hop right in
              </span>
            </span>
            <ChevronRight className="w-4 h-4 shrink-0" style={{ color: 'var(--hd-text-muted)' }} />
          </button>

          <button
            type="button"
            onClick={() => setStep('import')}
            className="w-full flex items-center gap-3.5 p-3.5 rounded-xl text-left transition-colors cursor-pointer hover:bg-[var(--hd-surface-hover)]"
            style={{
              backgroundColor: 'var(--hd-elevated)',
              border: '1px solid var(--hd-border)',
            }}
          >
            <span className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 bg-[#7C5CFF]/20 text-[#A5A8FF]">
              <Download className="w-5 h-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span
                className="block text-sm font-semibold"
                style={{ color: 'var(--hd-text-primary)' }}
              >
                Import a Server
              </span>
              <span
                className="block text-xs mt-0.5"
                style={{ color: 'var(--hd-text-muted)' }}
              >
                Import channels & layout from Discord
              </span>
            </span>
            <ChevronRight className="w-4 h-4 shrink-0" style={{ color: 'var(--hd-text-muted)' }} />
          </button>

          {onOpenDiscover && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenDiscover();
              }}
              className="w-full flex items-center justify-center gap-2 py-2.5 mt-1 rounded-xl text-xs font-semibold text-[#A5A8FF] hover:text-white hover:bg-[#6366F1]/18 transition-colors cursor-pointer"
            >
              <Compass className="w-4 h-4" />
              <span>Browse servers in Discovery</span>
            </button>
          )}
        </div>
      )}

      {step === 'create' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim()) return;
            onCreate(name, color);
            onClose();
          }}
          className="space-y-4"
        >
          <p className="text-xs leading-relaxed" style={{ color: 'var(--hd-text-muted)' }}>
            Give your new Huddle space a name and accent color. You can always edit channels and invite others afterward.
          </p>
          <div>
            <label
              className="block text-xs font-semibold mb-1.5"
              style={{ color: 'var(--hd-text-secondary)' }}
            >
              Server Name
            </label>
            <input
              type="text"
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Launch Crew"
              className="w-full px-3 py-2 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#6366F1]"
              style={{
                backgroundColor: 'var(--hd-composer)',
                color: 'var(--hd-text-primary)',
              }}
            />
          </div>
          <div>
            <label
              className="block text-xs font-semibold mb-2"
              style={{ color: 'var(--hd-text-secondary)' }}
            >
              Badge Color
            </label>
            <div className="flex items-center gap-2.5">
              {SERVER_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className={`w-8 h-8 rounded-full transition-transform cursor-pointer ${
                    color === c ? 'scale-110 ring-2 ring-offset-2 ring-[#6366F1]' : 'opacity-80 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: c }}
                  aria-label={`Select color ${c}`}
                />
              ))}
            </div>
          </div>
          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={() => setStep('choose')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-medium hover:bg-[var(--hd-surface-hover)] cursor-pointer"
              style={{ color: 'var(--hd-text-secondary)' }}
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back</span>
            </button>
            <button
              type="submit"
              disabled={!name.trim()}
              className="px-4 py-2 rounded-md text-xs font-semibold bg-[#6366F1] hover:bg-[#4F46E5] text-white disabled:opacity-50 cursor-pointer"
            >
              Create Server
            </button>
          </div>
        </form>
      )}

      {step === 'join' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const cleaned = invite.trim();
            if (!cleaned) {
              setInviteError('Enter an invite link or code.');
              return;
            }
            if (onJoin) {
              const res = onJoin(cleaned);
              if (!res.ok) {
                setInviteError(res.message || 'Could not join that server.');
                return;
              }
            }
            onClose();
          }}
          className="space-y-4"
        >
          <p className="text-xs leading-relaxed" style={{ color: 'var(--hd-text-muted)' }}>
            Enter an invite link like <span className="font-mono text-[#A5A8FF]">huddleapp.com/invite/studio</span> or a short invite code to join.
          </p>
          <div>
            <label
              className="block text-xs font-semibold mb-1.5"
              style={{ color: 'var(--hd-text-secondary)' }}
            >
              Invite Link or Code
            </label>
            <input
              type="text"
              autoFocus
              value={invite}
              onChange={(e) => {
                setInvite(e.target.value);
                setInviteError('');
              }}
              placeholder="huddleapp.com/invite/your-server"
              className="w-full px-3 py-2 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#6366F1]"
              style={{
                backgroundColor: 'var(--hd-composer)',
                color: 'var(--hd-text-primary)',
              }}
            />
            {inviteError && (
              <p className="text-xs text-[#F87171] mt-1.5">{inviteError}</p>
            )}
          </div>
          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={() => setStep('choose')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-medium hover:bg-[var(--hd-surface-hover)] cursor-pointer"
              style={{ color: 'var(--hd-text-secondary)' }}
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back</span>
            </button>
            <button
              type="submit"
              disabled={!invite.trim()}
              className="px-4 py-2 rounded-md text-xs font-semibold bg-[#6366F1] hover:bg-[#4F46E5] text-white disabled:opacity-50 cursor-pointer"
            >
              Join Server
            </button>
          </div>
        </form>
      )}

      {step === 'import' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!discordName.trim()) return;
            onImportDiscord?.(discordName.trim(), discordSource);
            onClose();
          }}
          className="space-y-4"
        >
          <p className="text-xs leading-relaxed" style={{ color: 'var(--hd-text-muted)' }}>
            Bring over a Discord server by entering its name, pasting a template link, or uploading an exported JSON file.
          </p>
          <div>
            <label
              className="block text-xs font-semibold mb-1.5"
              style={{ color: 'var(--hd-text-secondary)' }}
            >
              Server Name
            </label>
            <input
              type="text"
              autoFocus
              value={discordName}
              onChange={(e) => setDiscordName(e.target.value)}
              placeholder="e.g. Night Owl Gaming"
              className="w-full px-3 py-2 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#6366F1]"
              style={{
                backgroundColor: 'var(--hd-composer)',
                color: 'var(--hd-text-primary)',
              }}
            />
          </div>
          <div>
            <label
              className="block text-xs font-semibold mb-1.5"
              style={{ color: 'var(--hd-text-secondary)' }}
            >
              Discord Template Link or Export (optional)
            </label>
            <input
              type="text"
              value={importFileName ? `Selected file: ${importFileName}` : discordSource}
              onChange={(e) => {
                setImportFileName('');
                setDiscordSource(e.target.value);
              }}
              placeholder="https://discord.new/..."
              className="w-full px-3 py-2 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#6366F1]"
              style={{
                backgroundColor: 'var(--hd-composer)',
                color: 'var(--hd-text-primary)',
              }}
            />
            <label
              className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer hover:bg-[var(--hd-surface-hover)]"
              style={{
                backgroundColor: 'var(--hd-elevated)',
                border: '1px solid var(--hd-border)',
                color: 'var(--hd-text-secondary)',
              }}
            >
              <Download className="w-3.5 h-3.5" />
              <span>Upload JSON Export</span>
              <input
                type="file"
                accept=".json,application/json"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
          </div>
          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={() => setStep('choose')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-medium hover:bg-[var(--hd-surface-hover)] cursor-pointer"
              style={{ color: 'var(--hd-text-secondary)' }}
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back</span>
            </button>
            <button
              type="submit"
              disabled={!discordName.trim()}
              className="px-4 py-2 rounded-md text-xs font-semibold bg-[#6366F1] hover:bg-[#4F46E5] text-white disabled:opacity-50 cursor-pointer"
            >
              Import Server
            </button>
          </div>
        </form>
      )}
    </BaseModal>
  );
};

/* ---------- Create Room Modal ---------- */
const ROOM_TYPE_OPTIONS: {
  id: ChannelType;
  label: string;
  subtitle: string;
  helper: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    id: 'text',
    label: 'Text',
    subtitle: 'Messages, images & clips',
    helper: 'Send messages, images and clips in real time.',
    icon: Hash,
  },
  {
    id: 'voice',
    label: 'Voice',
    subtitle: 'Hang out with voice',
    helper: 'Jump into low-latency voice, video and screen sharing.',
    icon: Volume2,
  },
  {
    id: 'forum',
    label: 'Forum',
    subtitle: 'Posts in threads',
    helper: 'Posts open as threads — members reply inside each post.',
    icon: MessagesSquare,
  },
  {
    id: 'announcement',
    label: 'Announcement',
    subtitle: 'Broadcast updates',
    helper: 'Broadcast updates and release notes across your server.',
    icon: Megaphone,
  },
  {
    id: 'stage',
    label: 'Stage',
    subtitle: 'Live events & speakers',
    helper: 'Host moderated talks, Q&As and live community events.',
    icon: Mic,
  },
  {
    id: 'canvas',
    label: 'Canvas',
    subtitle: 'An app inside a channel',
    helper: 'A live app inside a channel — no chat, just the app.',
    icon: LayoutGrid,
  },
];

const FORUM_TEMPLATE_ICONS: Record<
  ForumTemplateId,
  React.ComponentType<{ className?: string }>
> = {
  blank: MessagesSquare,
  suggestions: Lightbulb,
  ideas: Cloud,
  feedback: MessageCircle,
  reports: ShieldAlert,
};

export const CreateChannelModal: React.FC<{
  server: Server;
  defaultCategoryId?: string;
  canvasApps: CanvasAppDefinition[];
  onCreateCustomCanvasApp?: (
    app: Omit<CanvasAppDefinition, 'id' | 'authorType' | 'authorName'>
  ) => string;
  onClose: () => void;
  onCreate: (
    categoryId: string,
    name: string,
    type: ChannelType,
    topic?: string,
    options?: {
      isPrivate?: boolean;
      forumTemplate?: ForumTemplateId;
      canvasAppId?: string;
    }
  ) => void;
}> = ({
  server,
  defaultCategoryId,
  canvasApps,
  onCreateCustomCanvasApp,
  onClose,
  onCreate,
}) => {
  const [name, setName] = useState('');
  const [type, setType] = useState<ChannelType>('text');
  const [forumTemplate, setForumTemplate] = useState<ForumTemplateId>('blank');
  const [canvasAppId, setCanvasAppId] = useState<string>(
    canvasApps[0]?.id || 'app-polls'
  );
  const [canvasPickerOpen, setCanvasPickerOpen] = useState(false);
  const [buildingApp, setBuildingApp] = useState(false);

  // Inline custom user-created Canvas App builder state
  const [customAppName, setCustomAppName] = useState('');
  const [customAppDesc, setCustomAppDesc] = useState('');
  const [customAppColor, setCustomAppColor] = useState('#6366F1');
  const [includePoll, setIncludePoll] = useState(true);
  const [pollQuestion, setPollQuestion] = useState('What should we prioritize?');
  const [includeChecklist, setIncludeChecklist] = useState(true);
  const [includeNotes, setIncludeNotes] = useState(true);
  const [includeCounter, setIncludeCounter] = useState(false);

  const [categoryId, setCategoryId] = useState(
    defaultCategoryId || server.categories[0]?.id || ''
  );
  const [isPrivate, setIsPrivate] = useState(false);

  const activeTypeInfo =
    ROOM_TYPE_OPTIONS.find((r) => r.id === type) || ROOM_TYPE_OPTIONS[0];
  const selectedCanvasApp =
    canvasApps.find((a) => a.id === canvasAppId) || canvasApps[0];
  const huddleApps = canvasApps.filter((a) => a.authorType === 'huddle');
  const userApps = canvasApps.filter((a) => a.authorType === 'user');

  const handleSaveCustomApp = () => {
    if (!customAppName.trim() || !onCreateCustomCanvasApp) return;
    const widgets: CanvasAppWidget[] = [];
    if (includePoll) {
      widgets.push({
        id: `w-poll-${Date.now()}`,
        kind: 'poll',
        title: 'Live Poll',
        question: pollQuestion.trim() || 'Cast your vote',
        options: ['Option A', 'Option B', 'Option C'],
      });
    }
    if (includeChecklist) {
      widgets.push({
        id: `w-check-${Date.now()}`,
        kind: 'checklist',
        title: 'Shared Checklist',
        items: ['Kickoff item', 'Assign owner', 'Mark complete'],
      });
    }
    if (includeCounter) {
      widgets.push({
        id: `w-cnt-${Date.now()}`,
        kind: 'counter',
        title: 'Shared Counter',
        targetCount: 10,
      });
    }
    if (includeNotes) {
      widgets.push({
        id: `w-notes-${Date.now()}`,
        kind: 'notes',
        title: 'Shared Notes',
        body: 'Everyone in this room can edit and read these notes together.',
      });
    }
    if (widgets.length === 0) {
      widgets.push({
        id: `w-notes-${Date.now()}`,
        kind: 'notes',
        title: 'Shared Notes',
        body: 'Shared workspace notes.',
      });
    }
    const newId = onCreateCustomCanvasApp({
      name: customAppName.trim(),
      description:
        customAppDesc.trim() || 'User-created interactive Canvas app.',
      kind: 'custom',
      accentColor: customAppColor,
      widgets,
    });
    setCanvasAppId(newId);
    setBuildingApp(false);
    setCanvasPickerOpen(false);
    setCustomAppName('');
    setCustomAppDesc('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Create Room"
        className="w-full max-w-[460px] rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
        style={{
          backgroundColor: '#161722',
          border: '1px solid rgba(255,255,255,0.08)',
        }}
      >
        {/* Header */}
        <div className="px-5 pt-5 pb-3 flex items-start justify-between gap-3 shrink-0">
          <div>
            <h3 className="font-display font-bold text-[18px] text-[#F5F6FA] leading-tight">
              {buildingApp ? 'Create Custom Canvas App' : 'Create Room'}
            </h3>
            <p className="text-xs mt-1 text-[#8E91A8]">
              {buildingApp
                ? 'Build an interactive app that can live inside any Canvas room'
                : `Add a new room to ${server.name}`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg hover:bg-white/10 transition-colors cursor-pointer text-[#8E91A8] hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {buildingApp ? (
          <div className="px-5 pb-5 overflow-y-auto hd-scroll space-y-4">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-[0.06em] text-[#8E91A8] mb-1.5">
                App Name
              </label>
              <input
                type="text"
                autoFocus
                value={customAppName}
                onChange={(e) => setCustomAppName(e.target.value)}
                placeholder="e.g. Raid Roster & Loot Poll"
                className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-[#0E0F16] text-[#F5F6FA] placeholder-[#63667E] border border-white/[0.07] focus:outline-none focus:ring-2 focus:ring-[#6366F1]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-[0.06em] text-[#8E91A8] mb-1.5">
                Description
              </label>
              <input
                type="text"
                value={customAppDesc}
                onChange={(e) => setCustomAppDesc(e.target.value)}
                placeholder="What can members do inside this Canvas?"
                className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-[#0E0F16] text-[#F5F6FA] placeholder-[#63667E] border border-white/[0.07] focus:outline-none focus:ring-2 focus:ring-[#6366F1]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-[0.06em] text-[#8E91A8] mb-1.5">
                Included App Modules
              </label>
              <div className="space-y-2">
                {[
                  {
                    label: 'Live Poll',
                    desc: 'Shared voting card',
                    checked: includePoll,
                    toggle: () => setIncludePoll((v) => !v),
                  },
                  {
                    label: 'Shared Checklist',
                    desc: 'Interactive tasks everyone can tick',
                    checked: includeChecklist,
                    toggle: () => setIncludeChecklist((v) => !v),
                  },
                  {
                    label: 'Shared Notes',
                    desc: 'Persistent collaborative scratchpad',
                    checked: includeNotes,
                    toggle: () => setIncludeNotes((v) => !v),
                  },
                  {
                    label: 'Goal Counter',
                    desc: 'Incrementable shared team counter',
                    checked: includeCounter,
                    toggle: () => setIncludeCounter((v) => !v),
                  },
                ].map((mod) => (
                  <button
                    key={mod.label}
                    type="button"
                    onClick={mod.toggle}
                    className={`w-full px-3 py-2.5 rounded-xl flex items-center justify-between text-left border transition-colors cursor-pointer ${
                      mod.checked
                        ? 'bg-[#6366F1]/12 border-[#6366F1]'
                        : 'bg-[#1D1E2C] border-white/[0.06] hover:bg-[#232538]'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-semibold text-[#F5F6FA]">
                        {mod.label}
                      </div>
                      <div className="text-[11px] text-[#8E91A8]">{mod.desc}</div>
                    </div>
                    <span
                      className={`w-5 h-5 rounded-full flex items-center justify-center ${
                        mod.checked
                          ? 'bg-[#6366F1] text-white'
                          : 'bg-white/[0.08] text-transparent'
                      }`}
                    >
                      <Check className="w-3 h-3" />
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {includePoll && (
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-[0.06em] text-[#8E91A8] mb-1.5">
                  Starter Poll Question
                </label>
                <input
                  type="text"
                  value={pollQuestion}
                  onChange={(e) => setPollQuestion(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl text-xs bg-[#0E0F16] text-[#F5F6FA] border border-white/[0.07] focus:outline-none focus:ring-2 focus:ring-[#6366F1]"
                />
              </div>
            )}

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-[0.06em] text-[#8E91A8] mb-1.5">
                Accent Color
              </label>
              <div className="flex items-center gap-2">
                {['#6366F1', '#EC4899', '#34D399', '#F59E0B', '#38BDF8', '#8B5CF6'].map(
                  (hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setCustomAppColor(hex)}
                      aria-label={`Select color ${hex}`}
                      className={`w-7 h-7 rounded-full cursor-pointer transition-transform ${
                        customAppColor === hex
                          ? 'ring-2 ring-white ring-offset-2 ring-offset-[#161722] scale-105'
                          : 'opacity-80 hover:opacity-100'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  )
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setBuildingApp(false)}
                className="py-2.5 px-4 rounded-xl text-sm font-semibold bg-[#242535] hover:bg-[#2d2f42] text-[#F5F6FA] transition-colors cursor-pointer"
              >
                Back
              </button>
              <button
                type="button"
                disabled={!customAppName.trim()}
                onClick={handleSaveCustomApp}
                className="py-2.5 px-4 rounded-xl text-sm font-semibold bg-[#6366F1] hover:bg-[#5558E6] text-white disabled:opacity-45 transition-colors cursor-pointer"
              >
                Save & Select App
              </button>
            </div>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!name.trim() || !categoryId) return;
              onCreate(categoryId, name, type, undefined, {
                isPrivate,
                forumTemplate: type === 'forum' ? forumTemplate : undefined,
                canvasAppId: type === 'canvas' ? canvasAppId : undefined,
              });
              onClose();
            }}
            className="px-5 pb-5 overflow-y-auto hd-scroll space-y-4"
          >
            {/* ROOM TYPE */}
            <div className="space-y-2">
              <label className="block text-[11px] font-bold uppercase tracking-[0.06em] text-[#8E91A8]">
                Room Type
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                {ROOM_TYPE_OPTIONS.map((item) => {
                  const Icon = item.icon;
                  const active = type === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setType(item.id);
                        setCanvasPickerOpen(false);
                      }}
                      className={`relative p-3 rounded-xl flex items-center gap-2.5 text-left transition-colors cursor-pointer border ${
                        active
                          ? 'bg-[#6366F1]/14 border-[#6366F1]'
                          : 'bg-[#1D1E2C] border-white/[0.06] hover:bg-[#242638]'
                      }`}
                    >
                      <span
                        className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                          active
                            ? 'bg-white/10 text-[#F5F6FA]'
                            : 'bg-white/[0.06] text-[#C6C8D8]'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </span>
                      <div className="min-w-0 flex-1 pr-3">
                        <div className="text-[13.5px] font-semibold text-[#F5F6FA] leading-tight truncate">
                          {item.label}
                        </div>
                        <div className="text-[11px] text-[#8E91A8] leading-tight mt-0.5 truncate">
                          {item.subtitle}
                        </div>
                      </div>
                      {active && (
                        <span className="absolute top-2 right-2 w-[18px] h-[18px] rounded-full bg-[#6366F1] text-white flex items-center justify-center">
                          <Check className="w-3 h-3 stroke-[2.75]" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-[#8E91A8] pt-0.5">{activeTypeInfo.helper}</p>
            </div>

            {/* FORUM TEMPLATE (shown when Forum is active) */}
            {type === 'forum' && (
              <div className="space-y-2">
                <label className="block text-[11px] font-bold uppercase tracking-[0.06em] text-[#8E91A8]">
                  Forum Template
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  {FORUM_TEMPLATES.map((tpl) => {
                    const Icon = FORUM_TEMPLATE_ICONS[tpl.id];
                    const active = forumTemplate === tpl.id;
                    const isFullRow = tpl.id === 'reports';
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => setForumTemplate(tpl.id)}
                        className={`relative p-3 rounded-xl flex items-start gap-2.5 text-left transition-colors cursor-pointer border ${
                          isFullRow ? 'col-span-2' : ''
                        } ${
                          active
                            ? 'bg-[#6366F1]/14 border-[#6366F1]'
                            : 'bg-[#1D1E2C] border-white/[0.06] hover:bg-[#242638]'
                        }`}
                      >
                        <span
                          className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                            tpl.id === 'reports'
                              ? 'bg-[#EF4444]/15 text-[#F87171]'
                              : tpl.id === 'suggestions'
                              ? 'bg-[#F59E0B]/15 text-[#FBBF24]'
                              : 'bg-white/[0.06] text-[#C6C8D8]'
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                        </span>
                        <div className="min-w-0 flex-1 pr-4">
                          <div className="text-[13.5px] font-semibold text-[#F5F6FA] leading-tight">
                            {tpl.label}
                          </div>
                          <div className="text-[11px] text-[#8E91A8] leading-snug mt-0.5">
                            {tpl.subtitle}
                          </div>
                        </div>
                        {active && (
                          <span className="absolute top-2 right-2 w-[18px] h-[18px] rounded-full bg-[#6366F1] text-white flex items-center justify-center">
                            <Check className="w-3 h-3 stroke-[2.75]" />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* CANVAS APP PICKER (shown when Canvas is active) */}
            {type === 'canvas' && (
              <div className="space-y-2 relative">
                <label className="block text-[11px] font-bold uppercase tracking-[0.06em] text-[#8E91A8]">
                  Canvas App
                </label>
                <button
                  type="button"
                  onClick={() => setCanvasPickerOpen((v) => !v)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#0E0F16] border border-white/[0.08] flex items-center justify-between gap-2 text-left cursor-pointer hover:border-white/[0.16] transition-colors"
                >
                  <div className="min-w-0 flex items-center gap-2.5">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{
                        backgroundColor: selectedCanvasApp?.accentColor || '#6366F1',
                      }}
                    />
                    <span className="text-sm font-medium text-[#F5F6FA] truncate">
                      {selectedCanvasApp?.name || 'Polls'}
                    </span>
                    {selectedCanvasApp && (
                      <span className="text-[11px] text-[#8E91A8] truncate">
                        ·{' '}
                        {selectedCanvasApp.authorType === 'huddle'
                          ? 'Huddle App'
                          : `by ${selectedCanvasApp.authorName}`}
                      </span>
                    )}
                  </div>
                  <ChevronDown
                    className={`w-4 h-4 text-[#8E91A8] shrink-0 transition-transform ${
                      canvasPickerOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {canvasPickerOpen && (
                  <div
                    className="rounded-xl p-1.5 space-y-2 max-h-60 overflow-y-auto hd-scroll shadow-xl"
                    style={{
                      backgroundColor: '#11121B',
                      border: '1px solid rgba(255,255,255,0.1)',
                    }}
                  >
                    <div>
                      <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.06em] text-[#8E91A8]">
                        Huddle Apps
                      </div>
                      {huddleApps.map((app) => {
                        const chosen = app.id === canvasAppId;
                        return (
                          <button
                            key={app.id}
                            type="button"
                            onClick={() => {
                              setCanvasAppId(app.id);
                              setCanvasPickerOpen(false);
                            }}
                            className={`w-full px-2.5 py-2 rounded-lg flex items-center justify-between gap-2 text-left cursor-pointer transition-colors ${
                              chosen
                                ? 'bg-[#6366F1]/20 text-white'
                                : 'hover:bg-white/[0.06] text-[#C6C8D8]'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-semibold truncate">
                                {app.name}
                              </div>
                              <div className="text-[11px] text-[#8E91A8] truncate">
                                {app.description}
                              </div>
                            </div>
                            {chosen && (
                              <Check className="w-3.5 h-3.5 text-[#A5A8FF] shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {userApps.length > 0 && (
                      <div
                        className="pt-1.5"
                        style={{ borderTop: '1px solid rgba(255,255,255,0.07)' }}
                      >
                        <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.06em] text-[#8E91A8]">
                          Community &amp; User-Created Apps
                        </div>
                        {userApps.map((app) => {
                          const chosen = app.id === canvasAppId;
                          return (
                            <button
                              key={app.id}
                              type="button"
                              onClick={() => {
                                setCanvasAppId(app.id);
                                setCanvasPickerOpen(false);
                              }}
                              className={`w-full px-2.5 py-2 rounded-lg flex items-center justify-between gap-2 text-left cursor-pointer transition-colors ${
                                chosen
                                  ? 'bg-[#6366F1]/20 text-white'
                                  : 'hover:bg-white/[0.06] text-[#C6C8D8]'
                              }`}
                            >
                              <div className="min-w-0">
                                <div className="text-xs font-semibold truncate">
                                  {app.name}{' '}
                                  <span className="font-normal text-[#8E91A8]">
                                    · {app.authorName}
                                  </span>
                                </div>
                                <div className="text-[11px] text-[#8E91A8] truncate">
                                  {app.description}
                                </div>
                              </div>
                              {chosen && (
                                <Check className="w-3.5 h-3.5 text-[#A5A8FF] shrink-0" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {onCreateCustomCanvasApp && (
                      <div
                        className="pt-1.5"
                        style={{ borderTop: '1px solid rgba(255,255,255,0.07)' }}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setCanvasPickerOpen(false);
                            setBuildingApp(true);
                          }}
                          className="w-full px-2.5 py-2 rounded-lg flex items-center gap-2 text-xs font-semibold text-[#A5A8FF] hover:bg-[#6366F1]/15 transition-colors cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Create Custom Canvas App</span>
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* CATEGORY */}
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-[0.06em] text-[#8E91A8] mb-1.5">
                Category
              </label>
              <div className="relative">
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="w-full appearance-none px-3.5 py-2.5 pr-9 rounded-xl text-sm bg-[#0E0F16] text-[#F5F6FA] border border-white/[0.08] focus:outline-none focus:ring-2 focus:ring-[#6366F1] cursor-pointer"
                >
                  {server.categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-4 h-4 text-[#8E91A8] pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
              </div>
            </div>

            {/* ROOM NAME */}
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-[0.06em] text-[#8E91A8] mb-1.5">
                Room Name
              </label>
              <input
                type="text"
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="new-room"
                className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-[#0E0F16] text-[#F5F6FA] placeholder-[#63667E] border border-white/[0.08] focus:outline-none focus:ring-2 focus:ring-[#6366F1]"
              />
            </div>

            {/* PRIVATE ROOM TOGGLE */}
            <div className="flex items-center justify-between gap-3 pt-0.5">
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-8 h-8 rounded-full bg-white/[0.06] flex items-center justify-center shrink-0 text-[#C6C8D8]">
                  <Lock className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <div className="text-[13.5px] font-semibold text-[#F5F6FA] leading-tight">
                    Private Room
                  </div>
                  <div className="text-[11.5px] text-[#8E91A8] leading-tight mt-0.5">
                    Only invited members can see this room
                  </div>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={isPrivate}
                aria-label="Private Room"
                onClick={() => setIsPrivate((v) => !v)}
                className={`w-11 h-6 rounded-full p-0.5 transition-colors cursor-pointer shrink-0 flex items-center ${
                  isPrivate ? 'bg-[#6366F1]' : 'bg-white/15'
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${
                    isPrivate ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* FOOTER ACTIONS */}
            <div className="grid grid-cols-2 gap-2.5 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="py-2.5 px-4 rounded-xl text-sm font-semibold bg-[#242535] hover:bg-[#2d2f42] text-[#F5F6FA] transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!name.trim()}
                className="py-2.5 px-4 rounded-xl text-sm font-semibold bg-[#6366F1] hover:bg-[#5558E6] text-white disabled:opacity-45 transition-colors cursor-pointer"
              >
                Create Room
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

/* ---------- Invite Friends Modal ---------- */
export const InviteModal: React.FC<{
  server: Server;
  onClose: () => void;
}> = ({ server, onClose }) => {
  const [copied, setCopied] = useState(false);
  const url = `https://huddleapp.com/invite/${server.inviteCode}`;

  const handleCopy = () => {
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <BaseModal title={`Invite to ${server.name}`} onClose={onClose}>
      <div className="space-y-3">
        <p className="text-xs" style={{ color: 'var(--hd-text-muted)' }}>
          Share this invite link so friends can join your Huddle server directly.
        </p>
        <div
          className="flex items-center gap-2 p-2 rounded-lg"
          style={{
            backgroundColor: 'var(--hd-composer)',
            border: '1px solid var(--hd-border)',
          }}
        >
          <input
            type="text"
            readOnly
            value={url}
            className="flex-1 bg-transparent font-mono text-xs focus:outline-none"
            style={{ color: 'var(--hd-text-primary)' }}
          />
          <button
            onClick={handleCopy}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              copied
                ? 'bg-[#34D399] text-[#0E0F16]'
                : 'bg-[#6366F1] hover:bg-[#4F46E5] text-white'
            }`}
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>
      </div>
    </BaseModal>
  );
};

/* ---------- User Settings Modal ---------- */
export const UserSettingsModal: React.FC<{
  user: User;
  settings: AppSettings;
  onClose: () => void;
  onUpdateUser: (patch: Partial<{ displayName: string; customStatus: string; status: UserStatus; bio: string }>) => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onResetDemo: () => void;
}> = ({ user, settings, onClose, onUpdateUser, onUpdateSettings, onResetDemo }) => {
  const [displayName, setDisplayName] = useState(user.displayName);
  const [customStatus, setCustomStatus] = useState(user.customStatus || '');
  const [bio, setBio] = useState(user.bio || '');
  const [saved, setSaved] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateUser({ displayName, customStatus, bio });
    setSaved(true);
    window.setTimeout(() => setSaved(false), 1600);
  };

  return (
    <BaseModal title="User Settings" onClose={onClose} widthClass="max-w-lg">
      <div className="space-y-6">
        <form onSubmit={handleSave} className="space-y-3.5">
          <div className="flex items-center gap-3 pb-2">
            <Avatar user={user} size="xl" showStatus statusBorderColor="var(--hd-canvas)" />
            <div className="min-w-0">
              <div
                className="font-display font-semibold text-base truncate"
                style={{ color: 'var(--hd-text-primary)' }}
              >
                {user.displayName}
              </div>
              <div className="text-xs" style={{ color: 'var(--hd-text-muted)' }}>
                @{user.username} · huddleapp.com
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                className="block text-xs font-semibold mb-1"
                style={{ color: 'var(--hd-text-secondary)' }}
              >
                Display Name
              </label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full px-3 py-2 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#6366F1]"
                style={{
                  backgroundColor: 'var(--hd-composer)',
                  color: 'var(--hd-text-primary)',
                }}
              />
            </div>
            <div>
              <label
                className="block text-xs font-semibold mb-1"
                style={{ color: 'var(--hd-text-secondary)' }}
              >
                Custom Status
              </label>
              <input
                type="text"
                value={customStatus}
                onChange={(e) => setCustomStatus(e.target.value)}
                placeholder="What are you working on?"
                className="w-full px-3 py-2 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#6366F1]"
                style={{
                  backgroundColor: 'var(--hd-composer)',
                  color: 'var(--hd-text-primary)',
                }}
              />
            </div>
          </div>

          <div>
            <label
              className="block text-xs font-semibold mb-1"
              style={{ color: 'var(--hd-text-secondary)' }}
            >
              About Me
            </label>
            <textarea
              rows={2}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full px-3 py-2 rounded-md text-sm resize-none focus:outline-none focus:ring-2 focus:ring-[#6366F1]"
              style={{
                backgroundColor: 'var(--hd-composer)',
                color: 'var(--hd-text-primary)',
              }}
            />
          </div>

          <div className="flex items-center justify-end gap-2">
            {saved && <span className="text-xs text-[#34D399]">Profile saved</span>}
            <button
              type="submit"
              className="px-4 py-1.5 rounded-md text-xs font-semibold bg-[#6366F1] hover:bg-[#4F46E5] text-white cursor-pointer"
            >
              Save Profile
            </button>
          </div>
        </form>

        <div className="pt-4 space-y-4" style={{ borderTop: '1px solid var(--hd-border)' }}>
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-xs font-semibold" style={{ color: 'var(--hd-text-primary)' }}>
                Appearance
              </div>
              <div className="text-[11px]" style={{ color: 'var(--hd-text-muted)' }}>
                Switch between dark graphite and light theme
              </div>
            </div>
            <div
              className="flex items-center p-1 rounded-lg"
              style={{ backgroundColor: 'var(--hd-elevated)' }}
            >
              <button
                onClick={() => onUpdateSettings({ theme: 'dark' })}
                className={`px-3 py-1 rounded-md text-xs font-medium flex items-center gap-1.5 cursor-pointer ${
                  settings.theme === 'dark'
                    ? 'bg-[var(--hd-canvas)] text-[var(--hd-text-primary)] shadow-sm'
                    : 'text-[var(--hd-text-muted)]'
                }`}
              >
                <Moon className="w-3.5 h-3.5" />
                <span>Dark</span>
              </button>
              <button
                onClick={() => onUpdateSettings({ theme: 'light' })}
                className={`px-3 py-1 rounded-md text-xs font-medium flex items-center gap-1.5 cursor-pointer ${
                  settings.theme === 'light'
                    ? 'bg-[var(--hd-canvas)] text-[var(--hd-text-primary)] shadow-sm'
                    : 'text-[var(--hd-text-muted)]'
                }`}
              >
                <Sun className="w-3.5 h-3.5" />
                <span>Light</span>
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-xs font-semibold" style={{ color: 'var(--hd-text-primary)' }}>
                Message Density
              </div>
              <div className="text-[11px]" style={{ color: 'var(--hd-text-muted)' }}>
                Choose Cozy avatars or Compact single-line logs
              </div>
            </div>
            <div
              className="flex items-center p-1 rounded-lg"
              style={{ backgroundColor: 'var(--hd-elevated)' }}
            >
              {(['cozy', 'compact'] as const).map((d) => (
                <button
                  key={d}
                  onClick={() => onUpdateSettings({ density: d })}
                  className={`px-3 py-1 rounded-md text-xs font-medium capitalize cursor-pointer ${
                    settings.density === d
                      ? 'bg-[var(--hd-canvas)] text-[var(--hd-text-primary)] shadow-sm'
                      : 'text-[var(--hd-text-muted)]'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <span className="text-[11px]" style={{ color: 'var(--hd-text-muted)' }}>
              Changes save locally in your browser.
            </span>
            <button
              onClick={() => {
                onResetDemo();
                onClose();
              }}
              className="inline-flex items-center gap-1.5 text-xs text-[#F23F43] hover:underline cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset sample data</span>
            </button>
          </div>
        </div>
      </div>
    </BaseModal>
  );
};

/* ---------- Pinned Messages Modal ---------- */
export const PinnedMessagesModal: React.FC<{
  targetName: string;
  messages: Message[];
  users: Record<string, User>;
  onClose: () => void;
  onUnpin: (id: string) => void;
}> = ({ targetName, messages, users, onClose, onUnpin }) => {
  const pinned = messages.filter((m) => m.pinned);
  return (
    <BaseModal title={`Pinned Messages in #${targetName}`} onClose={onClose}>
      {pinned.length === 0 ? (
        <div className="py-8 text-center space-y-2">
          <Pin className="w-6 h-6 mx-auto opacity-40" style={{ color: 'var(--hd-text-muted)' }} />
          <p className="text-xs" style={{ color: 'var(--hd-text-muted)' }}>
            No pinned messages yet. Hover any message and click the pin icon.
          </p>
        </div>
      ) : (
        <div className="space-y-3 max-h-[60vh] overflow-y-auto hd-scroll">
          {pinned.map((m) => {
            const author = users[m.authorId];
            if (!author) return null;
            return (
              <div
                key={m.id}
                className="p-3 rounded-lg space-y-1.5"
                style={{
                  backgroundColor: 'var(--hd-elevated)',
                  border: '1px solid var(--hd-border)',
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Avatar user={author} size="xs" />
                    <span
                      className="text-xs font-semibold truncate"
                      style={{ color: 'var(--hd-text-primary)' }}
                    >
                      {author.displayName}
                    </span>
                  </div>
                  <button
                    onClick={() => onUnpin(m.id)}
                    className="text-[11px] hover:underline cursor-pointer"
                    style={{ color: 'var(--hd-text-muted)' }}
                  >
                    Unpin
                  </button>
                </div>
                <p
                  className="text-xs leading-relaxed whitespace-pre-wrap"
                  style={{ color: 'var(--hd-text-secondary)' }}
                >
                  {m.content}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </BaseModal>
  );
};

/* ---------- User Profile Modal ---------- */
export { UserProfileModal } from './UserProfileModal';

/* ---------- Rename Folder Modal ---------- */
export const RenameFolderModal: React.FC<{
  folder: ServerFolder;
  onClose: () => void;
  onRename: (name: string) => void;
}> = ({ folder, onClose, onRename }) => {
  const [name, setName] = useState(folder.name);

  return (
    <BaseModal title="Rename Folder" onClose={onClose} widthClass="max-w-sm">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim()) return;
          onRename(name);
          onClose();
        }}
        className="space-y-4"
      >
        <div>
          <label
            className="block text-xs font-semibold mb-1.5"
            style={{ color: 'var(--hd-text-secondary)' }}
          >
            Folder Name
          </label>
          <input
            type="text"
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Workspaces"
            className="w-full px-3 py-2 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#6366F1]"
            style={{
              backgroundColor: 'var(--hd-composer)',
              color: 'var(--hd-text-primary)',
            }}
          />
        </div>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-md text-xs font-medium hover:bg-[var(--hd-surface-hover)] cursor-pointer"
            style={{ color: 'var(--hd-text-secondary)' }}
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!name.trim()}
            className="px-4 py-2 rounded-md text-xs font-semibold bg-[#6366F1] hover:bg-[#4F46E5] text-white disabled:opacity-50 cursor-pointer"
          >
            Save
          </button>
        </div>
      </form>
    </BaseModal>
  );
};
