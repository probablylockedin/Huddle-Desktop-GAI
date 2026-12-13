import React, { useEffect, useState } from 'react';
import {
  Accessibility,
  ArrowLeftRight,
  Bell,
  Bot,
  Check,
  CreditCard,
  Eye,
  FileText,
  HelpCircle,
  Info,
  KeyRound,
  Lock,
  Menu,
  Mic,
  Moon,
  Palette,
  PlaySquare,
  RotateCcw,
  Shield,
  ShieldAlert,
  Sliders,
  Sparkles,
  Sun,
  User as UserIcon,
  Wallet,
  Wrench,
  X,
} from 'lucide-react';
import { AppSettings, User, UserStatus } from '../types/huddle';
import { Avatar, STATUS_COLORS, STATUS_LABELS } from './Avatar';
import { HUDDLE_COPYRIGHT, HUDDLE_VERSION } from '../version';

export type SettingsPageId =
  // User Settings
  | 'my-account'
  | 'profile'
  | 'privacy-safety'
  | 'notifications'
  | 'appearance'
  | 'voice-video'
  | 'accessibility'
  | 'customization'
  // Premium
  | 'huddle-premium'
  | 'wallet'
  // Platform
  | 'feed-watch'
  | 'protect'
  | 'platform-services'
  | 'ai-automation'
  // Help & Support
  | 'get-support'
  // About
  | 'about-huddle'
  | 'legal';

interface NavItem {
  id: SettingsPageId;
  label: string;
  icon: React.FC<{ className?: string }>;
  badge?: string;
}

interface NavSection {
  title: string;
  items: NavItem[];
}

const NAV_SECTIONS: NavSection[] = [
  {
    title: 'User Settings',
    items: [
      { id: 'my-account', label: 'My Account', icon: KeyRound },
      { id: 'profile', label: 'Profile', icon: UserIcon },
      { id: 'privacy-safety', label: 'Privacy & Safety', icon: Shield },
      { id: 'notifications', label: 'Notifications', icon: Bell },
      { id: 'appearance', label: 'Appearance', icon: Palette },
      { id: 'voice-video', label: 'Voice & Video', icon: Mic },
      { id: 'accessibility', label: 'Accessibility', icon: Accessibility },
      { id: 'customization', label: 'Customization', icon: Sliders },
    ],
  },
  {
    title: 'Premium',
    items: [
      { id: 'huddle-premium', label: 'Huddle Premium', icon: Sparkles, badge: 'PRO' },
      { id: 'wallet', label: 'Wallet', icon: Wallet },
    ],
  },
  {
    title: 'Platform',
    items: [
      { id: 'feed-watch', label: 'Feed & Watch', icon: PlaySquare },
      { id: 'protect', label: 'Protect', icon: ShieldAlert },
      { id: 'platform-services', label: 'Platform Services', icon: Wrench },
      { id: 'ai-automation', label: 'AI & Automation', icon: Bot },
    ],
  },
  {
    title: 'Help & Support',
    items: [{ id: 'get-support', label: 'Get Support', icon: HelpCircle }],
  },
  {
    title: 'About',
    items: [
      { id: 'about-huddle', label: 'About Huddle', icon: Info },
      { id: 'legal', label: 'Legal', icon: FileText },
    ],
  },
];

const PREFS_STORAGE_KEY = 'huddle_settings_prefs_v1';

interface LocalPrefs {
  dmFromServers: boolean;
  messageRequests: boolean;
  explicitFilter: boolean;
  readReceipts: boolean;
  desktopNotifications: boolean;
  mentionBadge: boolean;
  notificationSounds: boolean;
  muteWhenIdle: boolean;
  noiseSuppression: boolean;
  echoCancellation: boolean;
  autoGain: boolean;
  hardwareAccel: boolean;
  inputVolume: number;
  outputVolume: number;
  reducedMotion: boolean;
  highContrast: boolean;
  fontScale: number;
  autoplayGifs: boolean;
  compactFolders: boolean;
  showTimestamps24h: boolean;
  animateEmojis: boolean;
  autoPlayFeed: boolean;
  hdStreaming: boolean;
  matureContentFilter: boolean;
  loginAlerts: boolean;
  linkWarnings: boolean;
  twoFactorEnabled: boolean;
  developerMode: boolean;
  richPresence: boolean;
  syncServerOrder: boolean;
  smartSummaries: boolean;
  autoModeration: boolean;
  threadSuggestions: boolean;
}

const DEFAULT_PREFS: LocalPrefs = {
  dmFromServers: true,
  messageRequests: true,
  explicitFilter: true,
  readReceipts: true,
  desktopNotifications: true,
  mentionBadge: true,
  notificationSounds: true,
  muteWhenIdle: false,
  noiseSuppression: true,
  echoCancellation: true,
  autoGain: true,
  hardwareAccel: true,
  inputVolume: 85,
  outputVolume: 90,
  reducedMotion: false,
  highContrast: false,
  fontScale: 100,
  autoplayGifs: true,
  compactFolders: false,
  showTimestamps24h: false,
  animateEmojis: true,
  autoPlayFeed: true,
  hdStreaming: true,
  matureContentFilter: true,
  loginAlerts: true,
  linkWarnings: true,
  twoFactorEnabled: false,
  developerMode: false,
  richPresence: true,
  syncServerOrder: true,
  smartSummaries: false,
  autoModeration: true,
  threadSuggestions: false,
};

function loadPrefs(): LocalPrefs {
  try {
    const raw = localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return DEFAULT_PREFS;
    return { ...DEFAULT_PREFS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_PREFS;
  }
}

interface ToggleRowProps {
  title: string;
  description: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}

const ToggleRow: React.FC<ToggleRowProps> = ({ title, description, checked, onChange }) => (
  <div
    className="flex items-center justify-between gap-4 py-3.5"
    style={{ borderBottom: '1px solid var(--hd-border)' }}
  >
    <div className="min-w-0">
      <div className="text-sm font-medium" style={{ color: 'var(--hd-text-primary)' }}>
        {title}
      </div>
      <div className="text-xs mt-0.5 leading-relaxed" style={{ color: 'var(--hd-text-muted)' }}>
        {description}
      </div>
    </div>
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative w-10 h-5 rounded-full transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6366F1] ${
        checked ? 'bg-[#6366F1]' : 'bg-[#323449]'
      }`}
    >
      <span
        className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform shadow-sm ${
          checked ? 'left-[22px]' : 'left-0.5'
        }`}
      />
    </button>
  </div>
);

interface SectionCardProps {
  title?: string;
  children: React.ReactNode;
}

const SectionCard: React.FC<SectionCardProps> = ({ title, children }) => (
  <div
    className="rounded-xl p-5 space-y-3"
    style={{
      backgroundColor: 'var(--hd-elevated)',
      border: '1px solid var(--hd-border)',
    }}
  >
    {title && (
      <h3
        className="text-xs font-semibold uppercase tracking-wider"
        style={{ color: 'var(--hd-text-muted)' }}
      >
        {title}
      </h3>
    )}
    {children}
  </div>
);

interface SettingsPageProps {
  user: User;
  settings: AppSettings;
  initialSection?: SettingsPageId;
  onClose: () => void;
  onUpdateUser: (
    patch: Partial<{ displayName: string; customStatus: string; status: UserStatus; bio: string }>
  ) => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onResetDemo: () => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  user,
  settings,
  initialSection = 'my-account',
  onClose,
  onUpdateUser,
  onUpdateSettings,
  onResetDemo,
}) => {
  const [activePage, setActivePage] = useState<SettingsPageId>(initialSection);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [prefs, setPrefs] = useState<LocalPrefs>(loadPrefs);

  // Profile form state
  const [displayName, setDisplayName] = useState(user.displayName);
  const [customStatus, setCustomStatus] = useState(user.customStatus || '');
  const [bio, setBio] = useState(user.bio || '');
  const [savedNotice, setSavedNotice] = useState(false);

  // Support form state
  const [supportSubject, setSupportSubject] = useState('');
  const [supportMessage, setSupportMessage] = useState('');
  const [supportSent, setSupportSent] = useState(false);

  useEffect(() => {
    setPrefs((prev) => prev);
  }, []);

  const updatePref = <K extends keyof LocalPrefs>(key: K, value: LocalPrefs[K]) => {
    setPrefs((prev) => {
      const next = { ...prev, [key]: value };
      try {
        localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore quota errors
      }
      return next;
    });
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateUser({ displayName, customStatus, bio });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1800);
  };

  const selectPage = (id: SettingsPageId) => {
    setActivePage(id);
    setMobileMenuOpen(false);
  };

  const activePageLabel =
    NAV_SECTIONS.flatMap((s) => s.items).find((item) => item.id === activePage)?.label ||
    'Settings';

  const renderSidebarContent = () => (
    <div className="h-full flex flex-col">
      <div className="flex-1 overflow-y-auto hd-scroll px-3 py-5 space-y-5">
        {/* Profile bar above User Settings */}
        <div
          className="w-full flex items-center gap-2 p-2.5 rounded-xl transition-colors"
          style={{
            backgroundColor: 'var(--hd-elevated)',
            border: '1px solid var(--hd-border)',
          }}
        >
          <button
            type="button"
            onClick={() => selectPage('profile')}
            className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6366F1]"
          >
            <Avatar
              user={user}
              size="md"
              showStatus
              statusBorderColor="var(--hd-elevated)"
            />
            <div className="min-w-0 flex-1">
              <div
                className="text-sm font-semibold truncate leading-tight"
                style={{ color: 'var(--hd-text-primary)' }}
              >
                {user.displayName}
              </div>
              <div
                className="text-xs truncate mt-0.5"
                style={{ color: 'var(--hd-text-muted)' }}
              >
                @{user.username}
              </div>
            </div>
          </button>
          <button
            type="button"
            title="Switch Account"
            aria-label="Switch Account"
            onClick={() => selectPage('my-account')}
            className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-colors cursor-pointer text-[var(--hd-text-secondary)] hover:text-[var(--hd-text-primary)] hover:bg-[var(--hd-surface-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6366F1]"
            style={{
              backgroundColor: 'var(--hd-sidebar)',
              border: '1px solid var(--hd-border)',
            }}
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {NAV_SECTIONS.map((section, idx) => (
          <div key={section.title} className="space-y-1">
            {idx > 0 && (
              <div
                className="h-[1px] mx-2 mb-4"
                style={{ backgroundColor: 'var(--hd-border)' }}
              />
            )}
            <div
              className="px-2.5 pb-1 text-[11px] font-bold uppercase tracking-wider"
              style={{ color: 'var(--hd-text-muted)' }}
            >
              {section.title}
            </div>
            {section.items.map((item) => {
              const Icon = item.icon;
              const active = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectPage(item.id)}
                  className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-[13px] font-medium transition-colors cursor-pointer ${
                    active
                      ? 'text-[var(--hd-text-primary)] bg-[#6366F1]/20'
                      : 'text-[var(--hd-text-secondary)] hover:text-[var(--hd-text-primary)] hover:bg-[var(--hd-surface-hover)]'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        active ? 'text-[#A5A8FF]' : 'text-[var(--hd-text-muted)]'
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.badge && (
                    <span
                      className="text-[9px] font-bold px-1.5 py-0.5 rounded text-white shrink-0"
                      style={{ background: 'linear-gradient(135deg, #6366F1, #7C5CFF)' }}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ))}

        {/* Version & Copyright Footer */}
        <div
          className="pt-4 mt-4 px-2.5 space-y-0.5"
          style={{ borderTop: '1px solid var(--hd-border)' }}
        >
          <div className="text-[11px] font-semibold" style={{ color: 'var(--hd-text-muted)' }}>
            Huddle v {HUDDLE_VERSION}
          </div>
          <div className="text-[10px]" style={{ color: 'var(--hd-text-faint, #63667E)' }}>
            {HUDDLE_COPYRIGHT}
          </div>
        </div>
      </div>
    </div>
  );

  const renderPageHeader = (title: string, subtitle?: string) => (
    <div className="mb-6">
      <h1
        className="font-display font-bold text-xl tracking-tight"
        style={{ color: 'var(--hd-text-primary)' }}
      >
        {title}
      </h1>
      {subtitle && (
        <p className="text-xs mt-1 leading-relaxed" style={{ color: 'var(--hd-text-muted)' }}>
          {subtitle}
        </p>
      )}
    </div>
  );

  const renderContent = () => {
    switch (activePage) {
      case 'my-account':
        return (
          <div className="space-y-5">
            {renderPageHeader('My Account', 'Manage your login credentials and account details.')}
            <div
              className="rounded-xl overflow-hidden"
              style={{
                backgroundColor: 'var(--hd-elevated)',
                border: '1px solid var(--hd-border)',
              }}
            >
              <div
                className="h-20 w-full"
                style={{ background: 'linear-gradient(135deg, #4F46E5, #7C5CFF)' }}
              />
              <div className="px-5 pb-5">
                <div className="flex items-end justify-between gap-4 -mt-8 mb-4">
                  <Avatar
                    user={user}
                    size="xl"
                    showStatus
                    statusBorderColor="var(--hd-elevated)"
                  />
                  <button
                    type="button"
                    onClick={() => setActivePage('profile')}
                    className="px-3.5 py-1.5 rounded-md text-xs font-semibold bg-[#6366F1] hover:bg-[#4F46E5] text-white cursor-pointer"
                  >
                    Edit User Profile
                  </button>
                </div>
                <div className="font-display font-bold text-lg">{user.displayName}</div>
                <div className="text-xs mb-4" style={{ color: 'var(--hd-text-muted)' }}>
                  @{user.username}
                </div>

                <div
                  className="rounded-lg p-4 space-y-3"
                  style={{ backgroundColor: 'var(--hd-sidebar)' }}
                >
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <div
                        className="text-[11px] font-semibold uppercase tracking-wide"
                        style={{ color: 'var(--hd-text-muted)' }}
                      >
                        Display Name
                      </div>
                      <div className="text-sm mt-0.5">{user.displayName}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActivePage('profile')}
                      className="px-3 py-1 rounded text-xs font-medium bg-[var(--hd-surface-hover)] hover:opacity-90 cursor-pointer"
                    >
                      Edit
                    </button>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <div
                        className="text-[11px] font-semibold uppercase tracking-wide"
                        style={{ color: 'var(--hd-text-muted)' }}
                      >
                        Username
                      </div>
                      <div className="text-sm mt-0.5">@{user.username}</div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <div
                        className="text-[11px] font-semibold uppercase tracking-wide"
                        style={{ color: 'var(--hd-text-muted)' }}
                      >
                        Status
                      </div>
                      <div className="flex items-center gap-1.5 text-sm mt-0.5">
                        <span
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: STATUS_COLORS[user.status] }}
                        />
                        <span>{STATUS_LABELS[user.status]}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <SectionCard title="Password & Authentication">
              <div className="flex items-center justify-between gap-4 py-1">
                <div>
                  <div className="text-sm font-medium">Two-Factor Authentication</div>
                  <div className="text-xs mt-0.5" style={{ color: 'var(--hd-text-muted)' }}>
                    Protect your account with an extra verification step on sign-in.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => updatePref('twoFactorEnabled', !prefs.twoFactorEnabled)}
                  className={`px-3.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                    prefs.twoFactorEnabled
                      ? 'bg-[#34D399]/15 text-[#34D399]'
                      : 'bg-[#6366F1] hover:bg-[#4F46E5] text-white'
                  }`}
                >
                  {prefs.twoFactorEnabled ? 'Enabled' : 'Enable 2FA'}
                </button>
              </div>
            </SectionCard>

            <SectionCard title="Data & Reset">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-medium">Reset Sample Data</div>
                  <div className="text-xs mt-0.5" style={{ color: 'var(--hd-text-muted)' }}>
                    Restore default servers, folders, messages, and friends stored in your browser.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onResetDemo();
                    onClose();
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-semibold bg-[#F87171]/15 text-[#F87171] hover:bg-[#F87171]/25 cursor-pointer shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
              </div>
            </SectionCard>
          </div>
        );

      case 'profile':
        return (
          <div className="space-y-5">
            {renderPageHeader('Profile', 'Customize how you appear across servers and direct messages.')}
            <form onSubmit={handleSaveProfile} className="space-y-5">
              <SectionCard title="Identity">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      className="block text-xs font-semibold mb-1.5"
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
                      className="block text-xs font-semibold mb-1.5"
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
                    className="block text-xs font-semibold mb-1.5"
                    style={{ color: 'var(--hd-text-secondary)' }}
                  >
                    About Me
                  </label>
                  <textarea
                    rows={3}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    className="w-full px-3 py-2 rounded-md text-sm resize-none focus:outline-none focus:ring-2 focus:ring-[#6366F1]"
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
                    Presence
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {(['online', 'idle', 'dnd', 'offline'] as UserStatus[]).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => onUpdateUser({ status: st })}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-2 cursor-pointer transition-colors ${
                          user.status === st
                            ? 'bg-[#6366F1]/20 text-[var(--hd-text-primary)] ring-1 ring-[#6366F1]'
                            : 'bg-[var(--hd-composer)] text-[var(--hd-text-secondary)] hover:bg-[var(--hd-surface-hover)]'
                        }`}
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: STATUS_COLORS[st] }}
                        />
                        <span>{STATUS_LABELS[st]}</span>
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex items-center justify-end gap-3 pt-2">
                  {savedNotice && (
                    <span className="inline-flex items-center gap-1 text-xs text-[#34D399]">
                      <Check className="w-3.5 h-3.5" />
                      Changes saved
                    </span>
                  )}
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-md text-xs font-semibold bg-[#6366F1] hover:bg-[#4F46E5] text-white cursor-pointer"
                  >
                    Save Changes
                  </button>
                </div>
              </SectionCard>
            </form>
          </div>
        );

      case 'privacy-safety':
        return (
          <div className="space-y-5">
            {renderPageHeader('Privacy & Safety', 'Control who can reach you and how messages are filtered.')}
            <SectionCard title="Direct Messages & Safety">
              <ToggleRow
                title="Allow Direct Messages from server members"
                description="When disabled, people who share a server must send a friend request first."
                checked={prefs.dmFromServers}
                onChange={(v) => updatePref('dmFromServers', v)}
              />
              <ToggleRow
                title="Enable Message Requests"
                description="Filter messages from people you don't know into a separate inbox."
                checked={prefs.messageRequests}
                onChange={(v) => updatePref('messageRequests', v)}
              />
              <ToggleRow
                title="Safe Media Filter"
                description="Automatically scan and blur potentially sensitive image attachments."
                checked={prefs.explicitFilter}
                onChange={(v) => updatePref('explicitFilter', v)}
              />
              <ToggleRow
                title="Read Receipts"
                description="Let friends see when you have opened direct messages."
                checked={prefs.readReceipts}
                onChange={(v) => updatePref('readReceipts', v)}
              />
            </SectionCard>
          </div>
        );

      case 'notifications':
        return (
          <div className="space-y-5">
            {renderPageHeader('Notifications', 'Choose when and how Huddle alerts you.')}
            <SectionCard title="Alerts">
              <ToggleRow
                title="Desktop Notifications"
                description="Show system banners for new direct messages and mentions."
                checked={prefs.desktopNotifications}
                onChange={(v) => updatePref('desktopNotifications', v)}
              />
              <ToggleRow
                title="Unread Badge Counter"
                description="Display unread message counts on server icons and folders."
                checked={prefs.mentionBadge}
                onChange={(v) => updatePref('mentionBadge', v)}
              />
              <ToggleRow
                title="Notification Sounds"
                description="Play a soft chime when messages or calls arrive."
                checked={settings.soundEnabled}
                onChange={(v) => onUpdateSettings({ soundEnabled: v })}
              />
              <ToggleRow
                title="Mute sounds while Idle"
                description="Pause audio alerts automatically when your status is set to Idle."
                checked={prefs.muteWhenIdle}
                onChange={(v) => updatePref('muteWhenIdle', v)}
              />
            </SectionCard>
          </div>
        );

      case 'appearance':
        return (
          <div className="space-y-5">
            {renderPageHeader('Appearance', 'Adjust theme and message density across Huddle.')}
            <SectionCard title="Theme">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(
                  [
                    {
                      id: 'dark',
                      label: 'Midnight Indigo (Dark)',
                      desc: 'Deep indigo-violet surfaces with crisp contrast.',
                      icon: Moon,
                    },
                    {
                      id: 'light',
                      label: 'Daylight (Light)',
                      desc: 'Clean bright canvas for daylight reading.',
                      icon: Sun,
                    },
                  ] as const
                ).map((t) => {
                  const Icon = t.icon;
                  const active = settings.theme === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => onUpdateSettings({ theme: t.id })}
                      className={`p-4 rounded-xl text-left transition-all cursor-pointer ${
                        active
                          ? 'ring-2 ring-[#6366F1] bg-[#6366F1]/12'
                          : 'hover:bg-[var(--hd-surface-hover)]'
                      }`}
                      style={{
                        backgroundColor: active ? undefined : 'var(--hd-sidebar)',
                        border: '1px solid var(--hd-border)',
                      }}
                    >
                      <div className="flex items-center gap-2 font-semibold text-sm">
                        <Icon className="w-4 h-4 text-[#A5A8FF]" />
                        <span>{t.label}</span>
                      </div>
                      <p className="text-xs mt-1" style={{ color: 'var(--hd-text-muted)' }}>
                        {t.desc}
                      </p>
                    </button>
                  );
                })}
              </div>
            </SectionCard>

            <SectionCard title="Message Display">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-medium">Density</div>
                  <div className="text-xs mt-0.5" style={{ color: 'var(--hd-text-muted)' }}>
                    Cozy displays avatars and generous spacing; Compact fits more lines.
                  </div>
                </div>
                <div
                  className="flex items-center p-1 rounded-lg shrink-0"
                  style={{ backgroundColor: 'var(--hd-sidebar)' }}
                >
                  {(['cozy', 'compact'] as const).map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => onUpdateSettings({ density: d })}
                      className={`px-3 py-1 rounded-md text-xs font-medium capitalize cursor-pointer ${
                        settings.density === d
                          ? 'bg-[#6366F1] text-white'
                          : 'text-[var(--hd-text-muted)]'
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>
              <ToggleRow
                title="Show Member List by default"
                description="Keep the member sidebar open when browsing servers."
                checked={settings.showMemberList}
                onChange={(v) => onUpdateSettings({ showMemberList: v })}
              />
            </SectionCard>
          </div>
        );

      case 'voice-video':
        return (
          <div className="space-y-5">
            {renderPageHeader('Voice & Video', 'Tune microphone levels, noise suppression, and video playback.')}
            <SectionCard title="Audio Levels">
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="font-medium">Input Volume</span>
                    <span className="tabular-nums" style={{ color: 'var(--hd-text-muted)' }}>
                      {prefs.inputVolume}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={prefs.inputVolume}
                    onChange={(e) => updatePref('inputVolume', Number(e.target.value))}
                    className="w-full accent-[#6366F1] cursor-pointer"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="font-medium">Output Volume</span>
                    <span className="tabular-nums" style={{ color: 'var(--hd-text-muted)' }}>
                      {prefs.outputVolume}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={prefs.outputVolume}
                    onChange={(e) => updatePref('outputVolume', Number(e.target.value))}
                    className="w-full accent-[#6366F1] cursor-pointer"
                  />
                </div>
              </div>
            </SectionCard>

            <SectionCard title="Voice Processing">
              <ToggleRow
                title="Noise Suppression"
                description="Filter out background keyboard clicks and room noise."
                checked={prefs.noiseSuppression}
                onChange={(v) => updatePref('noiseSuppression', v)}
              />
              <ToggleRow
                title="Echo Cancellation"
                description="Prevent audio feedback when using open speakers."
                checked={prefs.echoCancellation}
                onChange={(v) => updatePref('echoCancellation', v)}
              />
              <ToggleRow
                title="Automatic Gain Control"
                description="Keep your voice level balanced during calls."
                checked={prefs.autoGain}
                onChange={(v) => updatePref('autoGain', v)}
              />
              <ToggleRow
                title="Hardware Acceleration"
                description="Use your GPU for smoother video calls and screen sharing."
                checked={prefs.hardwareAccel}
                onChange={(v) => updatePref('hardwareAccel', v)}
              />
            </SectionCard>
          </div>
        );

      case 'accessibility':
        return (
          <div className="space-y-5">
            {renderPageHeader('Accessibility', 'Make Huddle easier to read and navigate.')}
            <SectionCard title="Reading & Motion">
              <div className="pb-3" style={{ borderBottom: '1px solid var(--hd-border)' }}>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="font-medium text-sm">Chat Font Scaling</span>
                  <span className="tabular-nums" style={{ color: 'var(--hd-text-muted)' }}>
                    {prefs.fontScale}%
                  </span>
                </div>
                <input
                  type="range"
                  min={85}
                  max={130}
                  step={5}
                  value={prefs.fontScale}
                  onChange={(e) => updatePref('fontScale', Number(e.target.value))}
                  className="w-full accent-[#6366F1] cursor-pointer"
                />
              </div>
              <ToggleRow
                title="Reduced Motion"
                description="Minimize hover transitions and UI animations."
                checked={prefs.reducedMotion}
                onChange={(v) => updatePref('reducedMotion', v)}
              />
              <ToggleRow
                title="High Contrast Borders"
                description="Strengthen divider lines and focus rings for better clarity."
                checked={prefs.highContrast}
                onChange={(v) => updatePref('highContrast', v)}
              />
              <ToggleRow
                title="Automatically play GIFs"
                description="Disable to keep animated images paused until hovered."
                checked={prefs.autoplayGifs}
                onChange={(v) => updatePref('autoplayGifs', v)}
              />
            </SectionCard>
          </div>
        );

      case 'customization':
        return (
          <div className="space-y-5">
            {renderPageHeader('Customization', 'Fine-tune your rail, folders, and chat formatting.')}
            <SectionCard title="Workspace Preferences">
              <ToggleRow
                title="Use 24-hour timestamps"
                description="Display message times as 14:30 instead of 2:30 PM."
                checked={prefs.showTimestamps24h}
                onChange={(v) => updatePref('showTimestamps24h', v)}
              />
              <ToggleRow
                title="Animate reaction emojis"
                description="Play subtle bounce animations when adding or toggling reactions."
                checked={prefs.animateEmojis}
                onChange={(v) => updatePref('animateEmojis', v)}
              />
              <ToggleRow
                title="Compact server folders"
                description="Use tighter spacing between servers inside expanded folders."
                checked={prefs.compactFolders}
                onChange={(v) => updatePref('compactFolders', v)}
              />
            </SectionCard>
          </div>
        );

      case 'huddle-premium':
        return (
          <div className="space-y-5">
            {renderPageHeader('Huddle Premium', 'Unlock higher upload limits, HD streaming, and custom server themes.')}
            <div
              className="rounded-2xl p-6 text-white relative overflow-hidden"
              style={{ background: 'linear-gradient(135deg, #4F46E5, #7C5CFF 60%, #E879A9)' }}
            >
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider opacity-90">
                <Sparkles className="w-4 h-4" />
                <span>Huddle Pro</span>
              </div>
              <h2 className="font-display font-bold text-2xl mt-2">
                Level up your servers & streams
              </h2>
              <p className="text-sm mt-1.5 opacity-90 max-w-lg leading-relaxed">
                Get 500 MB file uploads, 4K 60fps screen sharing, animated profile banners, and custom folder themes across all devices.
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <span className="font-display font-bold text-xl">$7.99 / mo</span>
                <button
                  type="button"
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-white text-[#4F46E5] hover:bg-white/90 cursor-pointer"
                >
                  Upgrade to Pro
                </button>
              </div>
            </div>

            <SectionCard title="Included Perks">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {[
                  '4K 60fps voice & screen sharing',
                  '500 MB attachment upload limit',
                  'Custom folder colors & icons',
                  'Animated profile banners',
                  'Unlimited pinned messages per channel',
                  'Priority support response',
                ].map((perk) => (
                  <div key={perk} className="flex items-center gap-2" style={{ color: 'var(--hd-text-secondary)' }}>
                    <Check className="w-4 h-4 text-[#34D399] shrink-0" />
                    <span>{perk}</span>
                  </div>
                ))}
              </div>
            </SectionCard>
          </div>
        );

      case 'wallet':
        return (
          <div className="space-y-5">
            {renderPageHeader('Wallet', 'Manage your Huddle balance, saved payment methods, and receipts.')}
            <SectionCard title="Current Balance">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <div className="font-display font-bold text-3xl tabular-nums">$0.00</div>
                  <div className="text-xs mt-1" style={{ color: 'var(--hd-text-muted)' }}>
                    No active subscriptions or pending charges.
                  </div>
                </div>
                <button
                  type="button"
                  className="px-4 py-2 rounded-md text-xs font-semibold bg-[#6366F1] hover:bg-[#4F46E5] text-white cursor-pointer"
                >
                  Add Funds
                </button>
              </div>
            </SectionCard>

            <SectionCard title="Payment Methods">
              <div className="flex items-center gap-3 py-2 text-xs" style={{ color: 'var(--hd-text-muted)' }}>
                <CreditCard className="w-5 h-5 opacity-70" />
                <span>No payment methods saved yet.</span>
              </div>
            </SectionCard>
          </div>
        );

      case 'feed-watch':
        return (
          <div className="space-y-5">
            {renderPageHeader('Feed & Watch', 'Configure video playback and community feed preferences.')}
            <SectionCard title="Playback">
              <ToggleRow
                title="Autoplay videos in Global Feed"
                description="Automatically start muted clips as you scroll through the feed."
                checked={prefs.autoPlayFeed}
                onChange={(v) => updatePref('autoPlayFeed', v)}
              />
              <ToggleRow
                title="Prefer HD streaming in Watch"
                description="Use the highest available video quality on fast connections."
                checked={prefs.hdStreaming}
                onChange={(v) => updatePref('hdStreaming', v)}
              />
              <ToggleRow
                title="Hide sensitive content previews"
                description="Require a click before displaying age-restricted clips."
                checked={prefs.matureContentFilter}
                onChange={(v) => updatePref('matureContentFilter', v)}
              />
            </SectionCard>
          </div>
        );

      case 'protect':
        return (
          <div className="space-y-5">
            {renderPageHeader('Protect', 'Security shields, phishing protection, and active session alerts.')}
            <SectionCard title="Account Protection">
              <ToggleRow
                title="New sign-in alerts"
                description="Get notified whenever your account signs in from an unfamiliar browser."
                checked={prefs.loginAlerts}
                onChange={(v) => updatePref('loginAlerts', v)}
              />
              <ToggleRow
                title="Suspicious link warnings"
                description="Show a confirmation banner before opening unverified external URLs."
                checked={prefs.linkWarnings}
                onChange={(v) => updatePref('linkWarnings', v)}
              />
              <div className="pt-2 flex items-center gap-2 text-xs text-[#34D399]">
                <Lock className="w-4 h-4" />
                <span>Your workspace data is stored locally in this browser.</span>
              </div>
            </SectionCard>
          </div>
        );

      case 'platform-services':
        return (
          <div className="space-y-5">
            {renderPageHeader('Platform Services', 'Manage integrations, sync options, and developer tools.')}
            <SectionCard title="Services">
              <ToggleRow
                title="Rich Presence"
                description="Display your current workspace activity on your profile card."
                checked={prefs.richPresence}
                onChange={(v) => updatePref('richPresence', v)}
              />
              <ToggleRow
                title="Sync server & folder layout"
                description="Keep your custom server rail ordering consistent across sessions."
                checked={prefs.syncServerOrder}
                onChange={(v) => updatePref('syncServerOrder', v)}
              />
              <ToggleRow
                title="Developer Mode"
                description="Show extra copy-ID options in right-click context menus."
                checked={prefs.developerMode}
                onChange={(v) => updatePref('developerMode', v)}
              />
            </SectionCard>
          </div>
        );

      case 'ai-automation':
        return (
          <div className="space-y-5">
            {renderPageHeader('AI & Automation', 'Configure optional automated moderation and organization rules.')}
            <SectionCard title="Automation Rules">
              <ToggleRow
                title="Automated spam protection"
                description="Automatically flag rapid duplicate links and mention floods in servers."
                checked={prefs.autoModeration}
                onChange={(v) => updatePref('autoModeration', v)}
              />
              <ToggleRow
                title="Channel digest summaries"
                description="Generate optional catch-up highlights when returning to busy channels."
                checked={prefs.smartSummaries}
                onChange={(v) => updatePref('smartSummaries', v)}
              />
              <ToggleRow
                title="Smart thread suggestions"
                description="Prompt members to move long side conversations into threads."
                checked={prefs.threadSuggestions}
                onChange={(v) => updatePref('threadSuggestions', v)}
              />
            </SectionCard>
          </div>
        );

      case 'get-support':
        return (
          <div className="space-y-5">
            {renderPageHeader('Get Support', 'Need a hand? Send a message to the Huddle team.')}
            <SectionCard title="Submit a Request">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!supportSubject.trim() || !supportMessage.trim()) return;
                  setSupportSent(true);
                  setSupportSubject('');
                  setSupportMessage('');
                }}
                className="space-y-3"
              >
                <div>
                  <label
                    className="block text-xs font-semibold mb-1.5"
                    style={{ color: 'var(--hd-text-secondary)' }}
                  >
                    Subject
                  </label>
                  <input
                    type="text"
                    value={supportSubject}
                    onChange={(e) => {
                      setSupportSubject(e.target.value);
                      setSupportSent(false);
                    }}
                    placeholder="Briefly describe the issue"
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
                    Details
                  </label>
                  <textarea
                    rows={4}
                    value={supportMessage}
                    onChange={(e) => {
                      setSupportMessage(e.target.value);
                      setSupportSent(false);
                    }}
                    placeholder="Tell us what happened and how we can help..."
                    className="w-full px-3 py-2 rounded-md text-sm resize-none focus:outline-none focus:ring-2 focus:ring-[#6366F1]"
                    style={{
                      backgroundColor: 'var(--hd-composer)',
                      color: 'var(--hd-text-primary)',
                    }}
                  />
                </div>
                <div className="flex items-center justify-between pt-1">
                  {supportSent ? (
                    <span className="inline-flex items-center gap-1.5 text-xs text-[#34D399]">
                      <Check className="w-3.5 h-3.5" />
                      Ticket recorded locally (demo mode).
                    </span>
                  ) : (
                    <span className="text-[11px]" style={{ color: 'var(--hd-text-muted)' }}>
                      Version {HUDDLE_VERSION}
                    </span>
                  )}
                  <button
                    type="submit"
                    disabled={!supportSubject.trim() || !supportMessage.trim()}
                    className="px-4 py-2 rounded-md text-xs font-semibold bg-[#6366F1] hover:bg-[#4F46E5] text-white disabled:opacity-50 cursor-pointer"
                  >
                    Send Request
                  </button>
                </div>
              </form>
            </SectionCard>
          </div>
        );

      case 'about-huddle':
        return (
          <div className="space-y-5">
            {renderPageHeader('About Huddle', 'A fast, calm place for teams and friends to talk.')}
            <SectionCard title="Release Information">
              <div className="space-y-2.5 text-sm">
                <div className="flex justify-between">
                  <span style={{ color: 'var(--hd-text-muted)' }}>Application</span>
                  <span className="font-semibold">Huddle</span>
                </div>
                <div className="flex justify-between">
                  <span style={{ color: 'var(--hd-text-muted)' }}>Version</span>
                  <span className="font-mono text-xs px-2 py-0.5 rounded bg-[#6366F1]/15 text-[#A5A8FF]">
                    Huddle v {HUDDLE_VERSION}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span style={{ color: 'var(--hd-text-muted)' }}>Domain</span>
                  <span className="font-medium">huddleapp.com</span>
                </div>
                <div className="flex justify-between">
                  <span style={{ color: 'var(--hd-text-muted)' }}>Copyright</span>
                  <span style={{ color: 'var(--hd-text-secondary)' }}>{HUDDLE_COPYRIGHT}</span>
                </div>
              </div>
            </SectionCard>
          </div>
        );

      case 'legal':
        return (
          <div className="space-y-5">
            {renderPageHeader('Legal', 'Terms of Service, Privacy Policy, and open-source notices.')}
            <SectionCard title="Documents">
              {[
                {
                  title: 'Terms of Service',
                  desc: 'Guidelines for using Huddle servers, direct messages, and voice rooms.',
                },
                {
                  title: 'Privacy Policy',
                  desc: 'How Huddle stores workspace preferences and protects your information.',
                },
                {
                  title: 'Community Guidelines',
                  desc: 'Standards that keep Huddle communities welcoming and respectful.',
                },
                {
                  title: 'Open Source Acknowledgements',
                  desc: 'Credits for React, Tailwind CSS, and Lucide icons used in the client.',
                },
              ].map((doc) => (
                <div
                  key={doc.title}
                  className="py-3 flex items-center justify-between gap-4 last:border-b-0"
                  style={{ borderBottom: '1px solid var(--hd-border)' }}
                >
                  <div>
                    <div className="text-sm font-medium">{doc.title}</div>
                    <div className="text-xs mt-0.5" style={{ color: 'var(--hd-text-muted)' }}>
                      {doc.desc}
                    </div>
                  </div>
                  <Eye className="w-4 h-4 shrink-0" style={{ color: 'var(--hd-text-muted)' }} />
                </div>
              ))}
            </SectionCard>
            <div className="text-xs" style={{ color: 'var(--hd-text-muted)' }}>
              {HUDDLE_COPYRIGHT}
            </div>
          </div>
        );
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex overflow-hidden"
      style={{
        backgroundColor: 'var(--hd-canvas)',
        color: 'var(--hd-text-primary)',
      }}
    >
      {/* Desktop Left Sidebar */}
      <aside
        className="hidden md:flex w-[260px] shrink-0 h-full flex-col"
        style={{
          backgroundColor: 'var(--hd-sidebar)',
          borderRight: '1px solid var(--hd-border)',
        }}
      >
        {renderSidebarContent()}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 flex md:hidden bg-black/60"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setMobileMenuOpen(false);
          }}
        >
          <aside
            className="w-[260px] h-full flex flex-col"
            style={{
              backgroundColor: 'var(--hd-sidebar)',
              borderRight: '1px solid var(--hd-border)',
            }}
          >
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Content Canvas */}
      <main className="flex-1 h-full flex flex-col min-w-0">
        {/* Top bar: left-aligned breadcrumb + desktop ESC/X close on the right */}
        <div
          className="h-14 px-4 md:px-8 flex items-center justify-between gap-4 shrink-0"
          style={{ borderBottom: '1px solid var(--hd-border)' }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open settings menu"
              className="md:hidden p-1.5 rounded-md hover:bg-[var(--hd-surface-hover)] cursor-pointer shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span
              className="hidden sm:inline text-xs font-medium"
              style={{ color: 'var(--hd-text-muted)' }}
            >
              Settings
            </span>
            <span
              className="hidden sm:inline text-xs"
              style={{ color: 'var(--hd-text-muted)', opacity: 0.5 }}
            >
              /
            </span>
            <span
              className="text-xs font-semibold truncate"
              style={{ color: 'var(--hd-text-primary)' }}
            >
              {activePageLabel}
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-[var(--hd-surface-hover)] transition-colors cursor-pointer shrink-0"
            style={{ color: 'var(--hd-text-secondary)' }}
          >
            <span
              className="hidden sm:inline text-[10px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded"
              style={{
                backgroundColor: 'var(--hd-elevated)',
                color: 'var(--hd-text-muted)',
                border: '1px solid var(--hd-border)',
              }}
            >
              ESC
            </span>
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable page body */}
        <div className="flex-1 overflow-y-auto hd-scroll px-4 sm:px-8 md:px-12 py-8">
          <div className="max-w-3xl mx-auto pb-12">{renderContent()}</div>
        </div>
      </main>
    </div>
  );
};
