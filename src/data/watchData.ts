import thumbDesign from '../assets/images/watch_thumb_design_1797140820998.jpg';
import thumbArcade from '../assets/images/watch_thumb_arcade_1797140821937.jpg';
import thumbLofi from '../assets/images/watch_thumb_lofi_1797140821386.jpg';
import thumbArt from '../assets/images/watch_thumb_art_1797140820923.jpg';
import thumbCode from '../assets/images/watch_thumb_code_1797140833208.jpg';
import thumbSynth from '../assets/images/watch_thumb_synth_1797140834066.jpg';

export type WatchCategory = 'All' | 'Gaming' | 'Design' | 'Music' | 'Coding' | 'Art';

export const WATCH_CATEGORIES: WatchCategory[] = [
  'All',
  'Gaming',
  'Design',
  'Music',
  'Coding',
  'Art',
];

export interface WatchComment {
  id: string;
  author: string;
  initials: string;
  color: string;
  text: string;
  time: string;
}

export interface WatchVideo {
  id: string;
  title: string;
  channel: string;
  channelInitials: string;
  channelColor: string;
  subscribers: string;
  views: string;
  uploadedAt: string;
  duration: string;
  durationSec: number;
  thumbnail: string;
  description: string;
  category: Exclude<WatchCategory, 'All'>;
  isShort?: boolean;
  isClip?: boolean;
  likes: number;
}

export interface LiveChatMessage {
  id: string;
  author: string;
  color: string;
  text: string;
  badge?: 'MOD' | 'SUB' | 'HOST' | 'VIP' | 'YOU';
  time: string;
}

export interface LiveStream {
  id: string;
  title: string;
  channel: string;
  channelInitials: string;
  channelColor: string;
  category: Exclude<WatchCategory, 'All'>;
  viewers: number;
  startedSecAgo: number;
  thumbnail: string;
  description: string;
  tags: string[];
  goalLabel: string;
  goalCurrent: number;
  goalTarget: number;
  likes: number;
  isUserStream?: boolean;
}

export const WATCH_THUMBNAILS = {
  design: thumbDesign,
  arcade: thumbArcade,
  lofi: thumbLofi,
  art: thumbArt,
  code: thumbCode,
  synth: thumbSynth,
};

export const SEEDED_LIVE_STREAMS: LiveStream[] = [
  {
    id: 'live-1',
    title: 'Friday Night Tournament Bracket — Grand Finals (Drops On)',
    channel: 'Pixel Arcade',
    channelInitials: 'PA',
    channelColor: '#E879A9',
    category: 'Gaming',
    viewers: 4286,
    startedSecAgo: 5412,
    thumbnail: thumbArcade,
    description:
      'Live from the Pixel Arcade stage! Best-of-5 grand finals with community commentary, instant replays, and clip requests open in chat.',
    tags: ['Tournament', 'Speedrun', 'Drops'],
    goalLabel: 'Hype Goal',
    goalCurrent: 184,
    goalTarget: 200,
    likes: 1940,
  },
  {
    id: 'live-2',
    title: 'Late Night Vinyl & Lo-Fi Rhodes — Chill Coding & Study Radio',
    channel: 'Lo-Fi Lounge',
    channelInitials: 'LL',
    channelColor: '#34D399',
    category: 'Music',
    viewers: 2814,
    startedSecAgo: 11240,
    thumbnail: thumbLofi,
    description:
      '24/7 warm tape beats, rain ambiance, and live Rhodes improvisations. Drop your study goals in chat.',
    tags: ['Lo-Fi', 'Chill', '24/7'],
    goalLabel: 'New Subs',
    goalCurrent: 72,
    goalTarget: 100,
    likes: 3120,
  },
  {
    id: 'live-3',
    title: 'Building Huddle v2 Live — Motion Polish & Dark Mode Critique',
    channel: 'Huddle Design',
    channelInitials: 'HD',
    channelColor: '#6366F1',
    category: 'Design',
    viewers: 1492,
    startedSecAgo: 3180,
    thumbnail: thumbDesign,
    description:
      'Open studio session reviewing community UI submissions, refining spacing tokens, and shipping live tweaks to Watch.',
    tags: ['UI/UX', 'Q&A', 'Design'],
    goalLabel: 'Reviews Today',
    goalCurrent: 14,
    goalTarget: 20,
    likes: 865,
  },
  {
    id: 'live-4',
    title: 'Neon Portrait Commissions — Lighting Breakdown & Live Feedback',
    channel: 'Canvas Club',
    channelInitials: 'CC',
    channelColor: '#FFB86B',
    category: 'Art',
    viewers: 936,
    startedSecAgo: 4620,
    thumbnail: thumbArt,
    description:
      'Digital painting session focusing on cyan/magenta bounce light and atmospheric depth. Ask anything about brushes or color theory.',
    tags: ['Digital Art', 'Cyberpunk', 'Chill'],
    goalLabel: 'Sketches Done',
    goalCurrent: 3,
    goalTarget: 5,
    likes: 612,
  },
  {
    id: 'live-5',
    title: 'Shipping a Real-Time Audio Visualizer in TypeScript (No Libs)',
    channel: 'Huddle Builders',
    channelInitials: 'HB',
    channelColor: '#60A5FA',
    category: 'Coding',
    viewers: 1128,
    startedSecAgo: 2105,
    thumbnail: thumbCode,
    description:
      'From blank canvas to smooth Web Audio FFT bars. Clean TypeScript, live debugging, and open PR walkthrough.',
    tags: ['TypeScript', 'Web Audio', 'Live Code'],
    goalLabel: 'Stars Goal',
    goalCurrent: 890,
    goalTarget: 1000,
    likes: 744,
  },
  {
    id: 'live-6',
    title: 'Modular Synth Jam — Creating Blade Runner Pads From Scratch',
    channel: 'Vinyl & Synth',
    channelInitials: 'VS',
    channelColor: '#D97706',
    category: 'Music',
    viewers: 642,
    startedSecAgo: 6810,
    thumbnail: thumbSynth,
    description:
      'Patching live analog oscillators, tape delay loops, and slow resonant filters. Requests open for BPM and mood.',
    tags: ['Synth', 'Modular', 'Ambient'],
    goalLabel: 'Track Queue',
    goalCurrent: 6,
    goalTarget: 10,
    likes: 508,
  },
];

export const SEEDED_VIDEOS: WatchVideo[] = [
  {
    id: 'vid-1',
    title: 'How We Rebuilt Our Entire Design System in 48 Hours',
    channel: 'Huddle Design',
    channelInitials: 'HD',
    channelColor: '#6366F1',
    subscribers: '84.2K subscribers',
    views: '42.8K views',
    uploadedAt: '2 days ago',
    duration: '12:41',
    durationSec: 761,
    thumbnail: thumbDesign,
    category: 'Design',
    description:
      'A behind-the-scenes walkthrough of our midnight indigo palette, typography tokens, spacing rhythm, and component polish across desktop and mobile.\n\nChapters:\n00:00 Why we redesigned\n02:15 Surface elevation tokens\n06:40 Component consistency\n10:20 Final review',
    likes: 3420,
  },
  {
    id: 'vid-2',
    title: 'World Record Speedrun — Pixel Arcade Any% (Live Reaction)',
    channel: 'Pixel Arcade',
    channelInitials: 'PA',
    channelColor: '#E879A9',
    subscribers: '142K subscribers',
    views: '118K views',
    uploadedAt: '5 hours ago',
    duration: '18:09',
    durationSec: 1089,
    thumbnail: thumbArcade,
    category: 'Gaming',
    description:
      'Captured live in #clips during our Friday night tournament bracket. Frame-perfect skips on stage 4 and an unbelievable final boss split!',
    likes: 9810,
  },
  {
    id: 'vid-3',
    title: 'Late Night Lo-Fi Tape Session — Rain & Rhodes (1 Hour Mix)',
    channel: 'Lo-Fi Lounge',
    channelInitials: 'LL',
    channelColor: '#34D399',
    subscribers: '310K subscribers',
    views: '264K views',
    uploadedAt: '1 week ago',
    duration: '1:02:14',
    durationSec: 3734,
    thumbnail: thumbLofi,
    category: 'Music',
    description:
      'Chill beats mixed live from our weekly listening room. Perfect background audio for coding, studying, or winding down after a long day.',
    likes: 21400,
  },
  {
    id: 'vid-4',
    title: '5 Keyboard Shortcuts That Save Hours Every Week in Huddle',
    channel: 'Huddle Builders',
    channelInitials: 'HB',
    channelColor: '#60A5FA',
    subscribers: '51.6K subscribers',
    views: '19.4K views',
    uploadedAt: '3 days ago',
    duration: '6:22',
    durationSec: 382,
    thumbnail: thumbCode,
    category: 'Coding',
    description:
      'Quick workflow tips for navigating servers, folders, pinned messages, and voice rooms without lifting your hands off the keyboard.',
    likes: 1850,
  },
  {
    id: 'vid-5',
    title: 'Drawing Cyberpunk Portraits Live — Full Critique Session',
    channel: 'Canvas Club',
    channelInitials: 'CC',
    channelColor: '#FFB86B',
    subscribers: '93.8K subscribers',
    views: '31.2K views',
    uploadedAt: '4 days ago',
    duration: '24:55',
    durationSec: 1495,
    thumbnail: thumbArt,
    category: 'Art',
    description:
      'Full replay from our Sunday draw-along covering neon bounce lighting, rim glow, composition, and color harmony.',
    likes: 2790,
  },
  {
    id: 'vid-6',
    title: 'Analog Synth Jam — Modular Patch Breakdown & Live Recording',
    channel: 'Vinyl & Synth',
    channelInitials: 'VS',
    channelColor: '#D97706',
    subscribers: '67.4K subscribers',
    views: '14.6K views',
    uploadedAt: '6 days ago',
    duration: '9:18',
    durationSec: 558,
    thumbnail: thumbSynth,
    category: 'Music',
    description:
      'Walking through every patch cable, filter envelope, and modulation route in this gritty late-night bassline.',
    likes: 1410,
  },
  // Shorts
  {
    id: 'short-1',
    title: 'Clutch 1v3 Ending with 2 HP',
    channel: 'Pixel Arcade',
    channelInitials: 'PA',
    channelColor: '#E879A9',
    subscribers: '142K subscribers',
    views: '84K views',
    uploadedAt: '6 hours ago',
    duration: '0:28',
    durationSec: 28,
    thumbnail: thumbArcade,
    category: 'Gaming',
    description: 'Still cannot believe that last flick landed.',
    isShort: true,
    likes: 6500,
  },
  {
    id: 'short-2',
    title: 'Rainy Window Lo-Fi Chords in 30 Seconds',
    channel: 'Lo-Fi Lounge',
    channelInitials: 'LL',
    channelColor: '#34D399',
    subscribers: '310K subscribers',
    views: '132K views',
    uploadedAt: '1 day ago',
    duration: '0:34',
    durationSec: 34,
    thumbnail: thumbLofi,
    category: 'Music',
    description: 'Add a little tape wobble and vinyl crackle.',
    isShort: true,
    likes: 12300,
  },
  {
    id: 'short-3',
    title: 'Speed Sketching a Neon Street Scene',
    channel: 'Canvas Club',
    channelInitials: 'CC',
    channelColor: '#FFB86B',
    subscribers: '93.8K subscribers',
    views: '49K views',
    uploadedAt: '2 days ago',
    duration: '0:42',
    durationSec: 42,
    thumbnail: thumbArt,
    category: 'Art',
    description: 'Warm neon lighting timelapse from #daily-sketch.',
    isShort: true,
    likes: 4120,
  },
  {
    id: 'short-4',
    title: 'One-Line CSS Trick for Dark Glass Cards',
    channel: 'Huddle Builders',
    channelInitials: 'HB',
    channelColor: '#60A5FA',
    subscribers: '51.6K subscribers',
    views: '67K views',
    uploadedAt: '3 days ago',
    duration: '0:19',
    durationSec: 19,
    thumbnail: thumbCode,
    category: 'Coding',
    description: 'Clean subtle hairline borders that pop on dark surfaces.',
    isShort: true,
    likes: 5340,
  },
  {
    id: 'short-5',
    title: 'Thick Modular Bass Patch in 25s',
    channel: 'Vinyl & Synth',
    channelInitials: 'VS',
    channelColor: '#D97706',
    subscribers: '67.4K subscribers',
    views: '38K views',
    uploadedAt: '4 days ago',
    duration: '0:25',
    durationSec: 25,
    thumbnail: thumbSynth,
    category: 'Music',
    description: 'Slowly opening the low-pass filter hits every time.',
    isShort: true,
    likes: 3180,
  },
];

export const INITIAL_COMMENTS: Record<string, WatchComment[]> = {
  'vid-1': [
    {
      id: 'c-1',
      author: 'Maya Patel',
      initials: 'MP',
      color: '#34D399',
      text: 'The midnight indigo contrast upgrade looks SO much cleaner than standard flat gray.',
      time: '1 day ago',
    },
    {
      id: 'c-2',
      author: 'Jonas Berg',
      initials: 'JB',
      color: '#F5A524',
      text: 'That breakdown at 06:40 on spacing rhythm was super helpful.',
      time: '18 hours ago',
    },
  ],
  'vid-2': [
    {
      id: 'c-3',
      author: 'Sofia Mendes',
      initials: 'SM',
      color: '#E879A9',
      text: 'Watching this live in voice chat was absolute chaos, well deserved WR!',
      time: '3 hours ago',
    },
  ],
};

export const INITIAL_LIVE_CHAT: Record<string, LiveChatMessage[]> = {
  'live-1': [
    { id: 'lc-1', author: 'kai_fps', color: '#E879A9', text: 'THAT PARRY WAS INSANE', badge: 'SUB', time: 'now' },
    { id: 'lc-2', author: 'milo_mod', color: '#34D399', text: 'Bracket updated! Next match starts right after this set.', badge: 'MOD', time: 'now' },
    { id: 'lc-3', author: 'nova99', color: '#A5A8FF', text: 'clip that immediately pls', time: 'now' },
    { id: 'lc-4', author: 'tessa', color: '#F5A524', text: 'GGs both players, this finals series is unreal', badge: 'VIP', time: 'now' },
  ],
  'live-2': [
    { id: 'lc-5', author: 'rainyday', color: '#34D399', text: 'Finishing my final essay with this on in the background', badge: 'SUB', time: 'now' },
    { id: 'lc-6', author: 'dev_theo', color: '#60A5FA', text: 'Those Rhodes chords hit so soft tonight', time: 'now' },
    { id: 'lc-7', author: 'suki', color: '#E879A9', text: 'Good luck to everyone studying late!', time: 'now' },
  ],
  'live-3': [
    { id: 'lc-8', author: 'lin_ux', color: '#A5A8FF', text: 'Love how the live chat fits the exact Huddle palette', badge: 'SUB', time: 'now' },
    { id: 'lc-9', author: 'marcus', color: '#F5A524', text: 'Can we see the mobile breakpoint next?', time: 'now' },
    { id: 'lc-10', author: 'huddle_mod', color: '#34D399', text: 'Drop design links in #critique-queue', badge: 'MOD', time: 'now' },
  ],
};

export const SIMULATED_CHAT_POOL: {
  author: string;
  color: string;
  text: string;
  badge?: 'MOD' | 'SUB' | 'VIP';
}[] = [
  { author: 'aria_v', color: '#A5A8FF', text: 'W stream tonight honestly', badge: 'SUB' },
  { author: 'dexter', color: '#34D399', text: 'Just jumped in from the server — what did I miss?' },
  { author: 'kiko', color: '#E879A9', text: 'Wait that transition was SO clean', badge: 'VIP' },
  { author: 'samir', color: '#60A5FA', text: 'Audio levels sound crisp on my end' },
  { author: 'jules', color: '#F5A524', text: 'Someone clip that moment!!', badge: 'SUB' },
  { author: 'ren_dev', color: '#A5A8FF', text: 'Love having Watch and Live right inside Huddle' },
  { author: 'chloe', color: '#34D399', text: 'hype hype hype' },
  { author: 'owen', color: '#F87171', text: 'Best community stream all week' },
  { author: 'nina_art', color: '#FFB86B', text: 'The lighting on that shot is wild', badge: 'SUB' },
  { author: 'toby', color: '#60A5FA', text: 'Sub goal is almost there!!' },
];

export function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  if (h > 0) {
    return `${h}:${m < 10 ? '0' : ''}${m}:${r < 10 ? '0' : ''}${r}`;
  }
  return `${m}:${r < 10 ? '0' : ''}${r}`;
}

export function formatCount(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1000) return `${(n / 1000).toFixed(1).replace(/\.0$/, '')}K`;
  return n.toLocaleString();
}
