import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronRight,
  Compass,
  Copy,
  Download,
  Gamepad2,
  Hash,
  Link2,
  Megaphone,
  MessageSquare,
  Mic,
  Moon,
  Pin,
  PlusCircle,
  RotateCcw,
  Shield,
  Sun,
  Volume2,
  X,
} from 'lucide-react';
import {
  AppSettings,
  ChannelType,
  Message,
  Server,
  ServerFolder,
  User,
  UserStatus,
} from '../types/huddle';
import { Avatar, STATUS_COLORS, STATUS_LABELS } from './Avatar';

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

/* ---------- Create Channel Modal ---------- */
export const CreateChannelModal: React.FC<{
  server: Server;
  defaultCategoryId?: string;
  onClose: () => void;
  onCreate: (categoryId: string, name: string, type: ChannelType, topic?: string) => void;
}> = ({ server, defaultCategoryId, onClose, onCreate }) => {
  const [name, setName] = useState('');
  const [type, setType] = useState<ChannelType>('text');
  const [categoryId, setCategoryId] = useState(
    defaultCategoryId || server.categories[0]?.id || ''
  );
  const [topic, setTopic] = useState('');

  return (
    <BaseModal title="Create Channel" onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim() || !categoryId) return;
          onCreate(categoryId, name, type, topic);
          onClose();
        }}
        className="space-y-4"
      >
        <div className="space-y-2">
          <label
            className="block text-xs font-semibold"
            style={{ color: 'var(--hd-text-secondary)' }}
          >
            Channel Type
          </label>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: 'text', label: 'Text', icon: Hash },
                { id: 'announcement', label: 'Updates', icon: Megaphone },
                { id: 'voice', label: 'Voice', icon: Volume2 },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const active = type === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setType(item.id)}
                  className={`py-2.5 px-2 rounded-lg flex flex-col items-center gap-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#6366F1]/20 text-[#A5A8FF] ring-1 ring-[#6366F1]'
                      : 'bg-[var(--hd-elevated)] text-[var(--hd-text-secondary)] hover:bg-[var(--hd-surface-hover)]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label
            className="block text-xs font-semibold mb-1.5"
            style={{ color: 'var(--hd-text-secondary)' }}
          >
            Category
          </label>
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="w-full px-3 py-2 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#6366F1]"
            style={{
              backgroundColor: 'var(--hd-composer)',
              color: 'var(--hd-text-primary)',
            }}
          >
            {server.categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            className="block text-xs font-semibold mb-1.5"
            style={{ color: 'var(--hd-text-secondary)' }}
          >
            Channel Name
          </label>
          <input
            type="text"
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={type === 'voice' ? 'e.g. Coffee Room' : 'e.g. release-notes'}
            className="w-full px-3 py-2 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#6366F1]"
            style={{
              backgroundColor: 'var(--hd-composer)',
              color: 'var(--hd-text-primary)',
            }}
          />
        </div>

        {type !== 'voice' && (
          <div>
            <label
              className="block text-xs font-semibold mb-1.5"
              style={{ color: 'var(--hd-text-secondary)' }}
            >
              Topic (optional)
            </label>
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="What is this channel for?"
              className="w-full px-3 py-2 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#6366F1]"
              style={{
                backgroundColor: 'var(--hd-composer)',
                color: 'var(--hd-text-primary)',
              }}
            />
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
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
            Create Channel
          </button>
        </div>
      </form>
    </BaseModal>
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
export const UserProfileModal: React.FC<{
  user: User;
  isSelf: boolean;
  onClose: () => void;
  onMessage: (userId: string) => void;
}> = ({ user, isSelf, onClose, onMessage }) => (
  <div
    className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-[2px]"
    onMouseDown={(e) => {
      if (e.target === e.currentTarget) onClose();
    }}
  >
    <div
      role="dialog"
      aria-modal="true"
      className="w-full max-w-[340px] rounded-2xl overflow-hidden shadow-2xl relative animate-in fade-in zoom-in-95 duration-150"
      style={{
        backgroundColor: '#111214',
        border: '1px solid rgba(255,255,255,0.06)',
        boxShadow: '0 16px 32px rgba(0,0,0,0.7)',
      }}
    >
      {/* Banner */}
      <div
        className="h-28 w-full relative"
        style={{
          background: 'linear-gradient(135deg, #4F46E5 0%, #7C5CFF 50%, #E879A9 100%)',
        }}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close profile"
          className="absolute top-2.5 right-2.5 z-20 w-7 h-7 rounded-full bg-black/50 hover:bg-black/75 text-white flex items-center justify-center cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Body Container */}
      <div className="px-4 pb-4 pt-0 relative bg-[#111214]">
        {/* Avatar overlapping banner */}
        <div className="flex items-end justify-between -mt-10 mb-3">
          <div className="relative p-1 rounded-full bg-[#111214] shadow-2xl">
            <Avatar
              user={user}
              size="md"
              showStatus
              statusBorderColor="#111214"
            />
          </div>
          <div className="flex items-center gap-1.5">
            {!isSelf && (
              <button
                type="button"
                onClick={() => {
                  onMessage(user.id);
                  onClose();
                }}
                className="h-8 px-4 rounded-md bg-[#5865F2] hover:bg-[#4752C4] text-white text-xs font-semibold shadow cursor-pointer"
              >
                Message
              </button>
            )}
          </div>
        </div>

        {/* User Card Container */}
        <div
          className="rounded-xl p-3.5 space-y-3.5 text-xs"
          style={{
            backgroundColor: '#1E1F22',
            border: '1px solid rgba(255,255,255,0.04)',
          }}
        >
          {/* Display Name & Handle */}
          <div>
            <h2 className="font-display font-bold text-base text-white leading-tight">
              {user.displayName}
            </h2>
            <div className="text-[11px] text-[#949BA4] font-medium mt-0.5">
              @{user.username}
            </div>
          </div>

          {/* Custom Status / Activity Bubble */}
          <div
            className="px-3 py-2 rounded-xl flex items-center gap-2.5"
            style={{
              backgroundColor: '#2B2D31',
              border: '1px solid rgba(255,255,255,0.04)',
            }}
          >
            <span className="text-sm">🎮</span>
            <div className="min-w-0">
              <div className="text-[11px] font-semibold text-white truncate">Playing Pixel Arcade</div>
              <div className="text-[10px] text-[#949BA4] truncate">Stage 4 Speedrun</div>
            </div>
          </div>

          <div className="h-[1px] bg-white/[0.06]" />

          {/* About Me */}
          <div className="space-y-1">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#949BA4]">
              About Me
            </div>
            <p className="text-[11px] text-[#DBDEE1] leading-relaxed">
              {user.bio || user.customStatus || 'Huddle community member and creator.'}
            </p>
          </div>

          {/* Roles Section */}
          <div className="space-y-1.5">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#949BA4]">
              Roles
            </div>
            <div className="flex flex-wrap gap-1.5">
              <span className="px-2 py-0.5 rounded-md bg-[#2B2D31] text-[11px] font-medium text-[#DBDEE1] flex items-center gap-1.5 border border-white/5">
                <span className="w-2 h-2 rounded-full bg-[#5865F2]" />
                Community Member
              </span>
              <span className="px-2 py-0.5 rounded-md bg-[#2B2D31] text-[11px] font-medium text-[#DBDEE1] flex items-center gap-1.5 border border-white/5">
                <span className="w-2 h-2 rounded-full bg-[#34D399]" />
                Online
              </span>
            </div>
          </div>

          <div className="h-[1px] bg-white/[0.06]" />

          {/* Member Since */}
          <div className="space-y-1">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#949BA4]">
              Huddle Member Since
            </div>
            <div className="text-[11px] text-[#DBDEE1] font-medium">
              Jan 15, 2025
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
);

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
