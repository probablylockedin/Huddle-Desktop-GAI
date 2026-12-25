import {
  CanvasAppDefinition,
  CanvasChannelState,
  ForumTemplateId,
} from '../types/huddle';

export interface ForumTemplateConfig {
  id: ForumTemplateId;
  label: string;
  subtitle: string;
  defaultTags: string[];
  guidelines: string;
}

export const FORUM_TEMPLATES: ForumTemplateConfig[] = [
  {
    id: 'blank',
    label: 'Blank Forum',
    subtitle: 'Start empty with the default forum tags',
    defaultTags: ['General', 'Question', 'Discussion'],
    guidelines: 'Start a focused thread for any topic. Keep the title clear and descriptive.',
  },
  {
    id: 'suggestions',
    label: 'Suggestions',
    subtitle: 'Status tags & guidelines for suggestions',
    defaultTags: ['Open', 'Under Review', 'Planned', 'Implemented'],
    guidelines:
      'Describe the problem you want solved and how your suggestion helps members. Upvote existing posts before making duplicates.',
  },
  {
    id: 'ideas',
    label: 'Ideas',
    subtitle: 'Brainstorm tags for early concepts',
    defaultTags: ['Concept', 'Brainstorm', 'Prototype', 'Wildcard'],
    guidelines:
      'Rough sketches, half-baked sparks, and experimental prompts welcome — build on each other’s threads.',
  },
  {
    id: 'feedback',
    label: 'Feedback',
    subtitle: 'Tags for praise and critiques',
    defaultTags: ['Praise', 'Critique', 'UX / UI', 'Workflow'],
    guidelines:
      'Share specific observations about what works well and what feels rough. Include context or examples when possible.',
  },
  {
    id: 'reports',
    label: 'Reports',
    subtitle: 'Tags & guidelines for reporting problems',
    defaultTags: ['Bug', 'Urgent', 'Needs Repro', 'Resolved'],
    guidelines:
      'Include clear steps to reproduce, what you expected to happen, and what actually occurred.',
  },
];

export const BUILTIN_CANVAS_APPS: CanvasAppDefinition[] = [
  {
    id: 'app-polls',
    name: 'Polls',
    description: 'Run live community polls with instant results and voter breakdowns.',
    authorType: 'huddle',
    authorName: 'Huddle',
    kind: 'polls',
    accentColor: '#6366F1',
  },
  {
    id: 'app-kanban',
    name: 'Kanban Board',
    description: 'Track tasks and milestones together across To Do, In Progress, and Done.',
    authorType: 'huddle',
    authorName: 'Huddle',
    kind: 'kanban',
    accentColor: '#34D399',
  },
  {
    id: 'app-whiteboard',
    name: 'Shared Whiteboard',
    description: 'Sketch diagrams together and pin sticky notes inside the room.',
    authorType: 'huddle',
    authorName: 'Huddle',
    kind: 'whiteboard',
    accentColor: '#F59E0B',
  },
  {
    id: 'app-events',
    name: 'Event Planner',
    description: 'Coordinate schedules, stream nights, and member RSVPs in one place.',
    authorType: 'huddle',
    authorName: 'Huddle',
    kind: 'events',
    accentColor: '#EC4899',
  },
  {
    id: 'app-checklist',
    name: 'Team Checklist',
    description: 'Shared launch checklist and progress bar everyone can check off.',
    authorType: 'huddle',
    authorName: 'Huddle',
    kind: 'checklist',
    accentColor: '#38BDF8',
  },
  {
    id: 'user-app-tournament',
    name: 'Matchday Bracket & Picks',
    description: 'Community tournament voting, match predictions, and prep checklist.',
    authorType: 'user',
    authorName: '@aria',
    kind: 'custom',
    accentColor: '#E879A9',
    widgets: [
      {
        id: 'w-pick',
        kind: 'poll',
        title: 'Finals Winner Prediction',
        question: 'Who takes tonight’s best-of-5?',
        options: ['Team Nova', 'Pixel Five', 'Overtime Split'],
      },
      {
        id: 'w-check',
        kind: 'checklist',
        title: 'Lobby Prep',
        items: ['Lock custom lobby code', 'Verify spectator slots', 'Post stream link in #general'],
      },
      {
        id: 'w-notes',
        kind: 'notes',
        title: 'Match Rules & Notes',
        body: 'Map bans alternate after game 1. Report final scores right here so brackets stay synced.',
      },
    ],
  },
  {
    id: 'user-app-sprint-hub',
    name: 'Creator Sprint Hub',
    description: 'Goal counter, ship checklist, and shared scratchpad built by @maya.',
    authorType: 'user',
    authorName: '@maya',
    kind: 'custom',
    accentColor: '#8B5CF6',
    widgets: [
      {
        id: 'w-counter',
        kind: 'counter',
        title: 'Shipped PRs This Week',
        targetCount: 15,
      },
      {
        id: 'w-ship-check',
        kind: 'checklist',
        title: 'Release Readiness',
        items: ['Dark & light contrast check', 'Mobile viewport QA', 'Update release notes'],
      },
      {
        id: 'w-scratch',
        kind: 'notes',
        title: 'Shared Scratchpad',
        body: 'Drop blockers, test links, or quick handoff notes here instead of scrolling chat.',
      },
    ],
  },
];

export function createInitialCanvasState(
  app: CanvasAppDefinition | undefined,
  currentUserId: string,
  channelName = 'this room'
): CanvasChannelState {
  const base: CanvasChannelState = {
    polls: [],
    kanbanCards: [],
    stickyNotes: [],
    events: [],
    checklist: [],
    customNotes: {},
    customCounters: {},
    customLinks: {},
  };

  if (!app || app.kind === 'polls') {
    base.polls = [
      {
        id: `poll-${Date.now()}`,
        question: `What should we focus on next in ${channelName}?`,
        createdBy: currentUserId,
        options: [
          { id: 'opt-1', text: 'Ship interactive Canvas rooms', voterIds: [currentUserId] },
          { id: 'opt-2', text: 'Polish mobile & keyboard UX', voterIds: [] },
          { id: 'opt-3', text: 'Run a weekend community event', voterIds: [] },
        ],
      },
    ];
    return base;
  }

  if (app.kind === 'kanban') {
    base.kanbanCards = [
      {
        id: 'k-1',
        title: 'Draft community guidelines & room layout',
        column: 'todo',
        authorId: currentUserId,
        priority: 'medium',
      },
      {
        id: 'k-2',
        title: 'Review shared design tokens',
        column: 'doing',
        authorId: currentUserId,
        priority: 'high',
      },
      {
        id: 'k-3',
        title: 'Kick off shared Canvas workspace',
        column: 'done',
        authorId: currentUserId,
        priority: 'low',
      },
    ];
    return base;
  }

  if (app.kind === 'whiteboard') {
    base.stickyNotes = [
      {
        id: 'sn-1',
        text: 'Draw anywhere on the canvas or add sticky notes to brainstorm together.',
        color: '#6366F1',
        authorId: currentUserId,
      },
    ];
    return base;
  }

  if (app.kind === 'events') {
    base.events = [
      {
        id: 'ev-1',
        title: 'Community Demo & Q&A',
        when: 'Friday · 6:00 PM PST',
        location: 'Main Stage',
        goingIds: [currentUserId],
        maybeIds: [],
      },
    ];
    return base;
  }

  if (app.kind === 'checklist') {
    base.checklist = [
      { id: 'cl-1', text: 'Confirm channel goals with the team', done: true, addedBy: currentUserId },
      { id: 'cl-2', text: 'Review open forum suggestions', done: false, addedBy: currentUserId },
      { id: 'cl-3', text: 'Publish final summary in #announcements', done: false, addedBy: currentUserId },
    ];
    return base;
  }

  // Custom user-created app widgets
  if (app.widgets) {
    for (const w of app.widgets) {
      if (w.kind === 'poll') {
        base.polls.push({
          id: `poll-${w.id}`,
          question: w.question || w.title,
          createdBy: currentUserId,
          options: (w.options && w.options.length > 0 ? w.options : ['Option A', 'Option B']).map(
            (text, idx) => ({
              id: `${w.id}-opt-${idx}`,
              text,
              voterIds: idx === 0 ? [currentUserId] : [],
            })
          ),
        });
      } else if (w.kind === 'checklist') {
        for (const [idx, itemText] of (w.items || ['First task']).entries()) {
          base.checklist.push({
            id: `${w.id}-item-${idx}`,
            text: itemText,
            done: false,
            addedBy: currentUserId,
          });
        }
      } else if (w.kind === 'notes') {
        base.customNotes[w.id] = w.body || '';
      } else if (w.kind === 'counter') {
        base.customCounters[w.id] = 0;
      } else if (w.kind === 'links') {
        base.customLinks[w.id] = [];
      }
    }
  }

  return base;
}
