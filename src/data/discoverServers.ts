export type DiscoverCategory =
  | 'All'
  | 'Gaming'
  | 'Music'
  | 'Art'
  | 'Community'
  | 'Study'
  | 'Tech'
  | 'Food';

export const DISCOVER_CATEGORIES: DiscoverCategory[] = [
  'All',
  'Gaming',
  'Music',
  'Art',
  'Community',
  'Study',
  'Tech',
  'Food',
];

export interface DiscoverServer {
  id: string;
  name: string;
  initials: string;
  category: Exclude<DiscoverCategory, 'All'>;
  gradient: string;
  accentColor: string;
  guildTag: string;
  surgeLevel: number;
  tagline: string;
  description: string;
  onlineCount: number;
  memberCount: number;
  tags: string[];
  textChannels: string[];
  voiceChannels: string[];
  featuredOrder?: number;
}

export const DISCOVER_SERVERS: DiscoverServer[] = [
  {
    id: 'disc-pixel-arcade',
    name: 'Pixel Arcade',
    initials: 'PA',
    category: 'Gaming',
    gradient: 'linear-gradient(135deg, #6366F1, #E879A9)',
    accentColor: '#6366F1',
    guildTag: 'PXAR',
    surgeLevel: 3,
    tagline: '#clips • #lfg — post your best runs',
    description:
      'Retro gaming hangout for arcade classics, speedruns, and high-score rivalries with weekly community brackets.',
    onlineCount: 3214,
    memberCount: 48210,
    tags: ['gaming', 'retro', 'arcade', 'speedrun', 'clips', 'lfg'],
    textChannels: ['general', 'clips', 'lfg', 'leaderboards'],
    voiceChannels: ['Arcade Floor', 'Co-op Booth'],
    featuredOrder: 1,
  },
  {
    id: 'disc-lofi-lounge',
    name: 'Lo-Fi Lounge',
    initials: 'LL',
    category: 'Music',
    gradient: 'linear-gradient(135deg, #7C5CFF, #34D399)',
    accentColor: '#7C5CFF',
    guildTag: 'LOFI',
    surgeLevel: 3,
    tagline: '#drops • #collabs — share late-night beats',
    description:
      'Chill beats, study sessions, and late-night listening parties hosted by producers and beatmakers worldwide.',
    onlineCount: 2876,
    memberCount: 35540,
    tags: ['music', 'lofi', 'beats', 'chill', 'study', 'producers'],
    textChannels: ['general', 'drops', 'collabs', 'playlists'],
    voiceChannels: ['Listening Room', 'Tape Session'],
    featuredOrder: 2,
  },
  {
    id: 'disc-apex-squads',
    name: 'Apex Squads',
    initials: 'AS',
    category: 'Gaming',
    gradient: 'linear-gradient(135deg, #F87171, #F5A524)',
    accentColor: '#F87171',
    guildTag: 'APEX',
    surgeLevel: 2,
    tagline: '#ranked • #vod-review — daily trio queues',
    description:
      'Competitive FPS squads looking for reliable teammates, ranked climbs, and friendly VOD review sessions.',
    onlineCount: 1942,
    memberCount: 29400,
    tags: ['gaming', 'fps', 'ranked', 'squads', 'esports'],
    textChannels: ['general', 'ranked', 'vod-review', 'patch-notes'],
    voiceChannels: ['Lobby 1', 'Scrim Room'],
  },
  {
    id: 'disc-deep-focus',
    name: 'Deep Focus',
    initials: 'DF',
    category: 'Study',
    gradient: 'linear-gradient(135deg, #34D399, #60A5FA)',
    accentColor: '#34D399',
    guildTag: 'FOCS',
    surgeLevel: 2,
    tagline: '#pomodoro • #notes — quiet accountability rooms',
    description:
      'Silent coworking and Pomodoro study sprints for students, writers, and remote builders staying on track.',
    onlineCount: 1510,
    memberCount: 27300,
    tags: ['study', 'focus', 'pomodoro', 'coworking', 'notes'],
    textChannels: ['general', 'pomodoro', 'notes', 'goals'],
    voiceChannels: ['Quiet Library', '50/10 Sprint'],
  },
  {
    id: 'disc-canvas-club',
    name: 'Canvas Club',
    initials: 'CC',
    category: 'Art',
    gradient: 'linear-gradient(135deg, #E879A9, #FFB86B)',
    accentColor: '#E879A9',
    guildTag: 'CNVS',
    surgeLevel: 2,
    tagline: '#critiques • #daily-sketch — illustrators & 3D',
    description:
      'A welcoming studio space for digital illustrators, concept artists, and 3D modelers sharing daily progress.',
    onlineCount: 1320,
    memberCount: 22890,
    tags: ['art', 'illustration', 'drawing', '3d', 'sketch', 'design'],
    textChannels: ['general', 'critiques', 'daily-sketch', 'resources'],
    voiceChannels: ['Draw Along', 'Portfolio Review'],
  },
  {
    id: 'disc-huddle-builders',
    name: 'Huddle Builders',
    initials: 'HB',
    category: 'Tech',
    gradient: 'linear-gradient(135deg, #4F46E5, #60A5FA)',
    accentColor: '#4F46E5',
    guildTag: 'BLDR',
    surgeLevel: 3,
    tagline: '#shipped • #code-help — makers & indie devs',
    description:
      'Indie developers, designers, and makers shipping side projects, swapping feedback, and debugging together.',
    onlineCount: 1265,
    memberCount: 19740,
    tags: ['tech', 'coding', 'dev', 'design', 'startups', 'makers'],
    textChannels: ['general', 'shipped', 'code-help', 'feedback'],
    voiceChannels: ['Pair Coding', 'Demo Stage'],
  },
  {
    id: 'disc-cozy-quest',
    name: 'Cozy Quest',
    initials: 'CQ',
    category: 'Gaming',
    gradient: 'linear-gradient(135deg, #F5A524, #34D399)',
    accentColor: '#F5A524',
    guildTag: 'COZY',
    surgeLevel: 2,
    tagline: '#indie-picks • #screenshots — chill RPG nights',
    description:
      'Slow-paced indie games, farming sims, RPG lore discussions, and relaxing weekend co-op adventures.',
    onlineCount: 1180,
    memberCount: 18650,
    tags: ['gaming', 'indie', 'cozy', 'rpg', 'screenshots'],
    textChannels: ['general', 'indie-picks', 'screenshots', 'co-op'],
    voiceChannels: ['Campfire', 'Switch Night'],
  },
  {
    id: 'disc-common-table',
    name: 'Common Table',
    initials: 'CT',
    category: 'Community',
    gradient: 'linear-gradient(135deg, #60A5FA, #A5A8FF)',
    accentColor: '#60A5FA',
    guildTag: 'TBLS',
    surgeLevel: 2,
    tagline: '#general • #weekend-plans — friendly global hangout',
    description:
      'A laid-back global community for everyday conversation, book swaps, photography, and weekend hangouts.',
    onlineCount: 1090,
    memberCount: 24150,
    tags: ['community', 'hangout', 'chat', 'friends', 'books'],
    textChannels: ['general', 'weekend-plans', 'photos', 'books'],
    voiceChannels: ['Tea Room', 'Movie Night'],
  },
  {
    id: 'disc-vinyl-synth',
    name: 'Vinyl & Synth',
    initials: 'VS',
    category: 'Music',
    gradient: 'linear-gradient(135deg, #D97706, #7C5CFF)',
    accentColor: '#D97706',
    guildTag: 'SYNT',
    surgeLevel: 2,
    tagline: '#gear-talk • #mixes — analog synth & crate digs',
    description:
      'Collectors and electronic musicians trading record finds, patch notes, and homemade synth jams.',
    onlineCount: 845,
    memberCount: 14220,
    tags: ['music', 'synth', 'vinyl', 'electronic', 'audio', 'gear'],
    textChannels: ['general', 'gear-talk', 'mixes', 'crate-digs'],
    voiceChannels: ['Patch Bay', 'Listening Deck'],
  },
  {
    id: 'disc-pixel-ink',
    name: 'Pixel & Ink',
    initials: 'PI',
    category: 'Art',
    gradient: 'linear-gradient(135deg, #7C5CFF, #E879A9)',
    accentColor: '#7C5CFF',
    guildTag: 'INKD',
    surgeLevel: 1,
    tagline: '#sprites • #commissions — pixel art & zines',
    description:
      'Dedicated corner for sprite artists, indie game animators, comic inkers, and self-published zine creators.',
    onlineCount: 760,
    memberCount: 12480,
    tags: ['art', 'pixel', 'sprites', 'animation', 'comics', 'ink'],
    textChannels: ['general', 'sprites', 'commissions', 'palettes'],
    voiceChannels: ['Pixel Jam', 'Feedback Call'],
  },
];
