import { useCallback, useEffect, useState } from 'react';
import {
  Attachment,
  CanvasAppDefinition,
  CanvasChannelState,
  ChannelType,
  FeedLiveAnnouncement,
  FeedPoll,
  FeedPost,
  FeedPostAttachment,
  FeedSharedMessage,
  FeedSharedVideo,
  ForumTemplateId,
  HuddleState,
  Message,
  RailItem,
  Server,
  ServerFolder,
  UserStatus,
} from '../types/huddle';
import { INITIAL_HUDDLE_STATE } from '../data/seedData';
import { BUILTIN_CANVAS_APPS, FORUM_TEMPLATES, createInitialCanvasState } from '../data/roomTemplates';
import { DiscoverServer } from '../data/discoverServers';

const STORAGE_KEY = 'huddle_desktop_state_v1';

function loadInitialState(): HuddleState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_HUDDLE_STATE;
    const parsed = JSON.parse(raw) as Partial<HuddleState>;
    const mergedServers = parsed.servers || INITIAL_HUDDLE_STATE.servers;
    const mergedFolders: ServerFolder[] = Array.isArray(parsed.serverFolders)
      ? parsed.serverFolders
      : INITIAL_HUDDLE_STATE.serverFolders;
    const validServerIds = new Set(mergedServers.map((s) => s.id));
    const folderedIds = new Set(
      mergedFolders.flatMap((f) => f.serverIds.filter((id) => validServerIds.has(id)))
    );
    const mergedOrder: RailItem[] =
      Array.isArray(parsed.railOrder) && parsed.railOrder.length > 0
        ? parsed.railOrder
        : [
            ...mergedServers
              .filter((s) => !folderedIds.has(s.id))
              .map((s): RailItem => ({ type: 'server', id: s.id })),
            ...mergedFolders.map((f): RailItem => ({ type: 'folder', id: f.id })),
          ];

    const mergedUsers: typeof INITIAL_HUDDLE_STATE.users = { ...INITIAL_HUDDLE_STATE.users };
    if (parsed.users) {
      for (const [id, u] of Object.entries(parsed.users)) {
        mergedUsers[id] = {
          ...(INITIAL_HUDDLE_STATE.users[id] || {}),
          ...u,
        };
      }
    }

    const mergedCurrentUser = {
      ...INITIAL_HUDDLE_STATE.currentUser,
      ...(parsed.currentUser || {}),
    };
    mergedUsers[mergedCurrentUser.id] = mergedCurrentUser;

    let mergedChannels = parsed.channels || INITIAL_HUDDLE_STATE.channels;
    const hasHuddleServer = mergedServers.some((s) => s.id === 'srv-huddle');
    if (hasHuddleServer) {
      const existingIds = new Set(mergedChannels.map((c) => c.id));
      const missingShowcase = INITIAL_HUDDLE_STATE.channels.filter(
        (c) =>
          (c.id === 'ch-forum-suggestions' ||
            c.id === 'ch-canvas-polls' ||
            c.id === 'ch-stage-townhall') &&
          !existingIds.has(c.id)
      );
      if (missingShowcase.length > 0) {
        mergedChannels = [...mergedChannels, ...missingShowcase];
      }
    }

    const mergedCanvasApps = (() => {
      const existingApps = Array.isArray(parsed.canvasApps) ? parsed.canvasApps : [];
      const seen = new Set(existingApps.map((a) => a.id));
      const missingBuiltins = BUILTIN_CANVAS_APPS.filter((a) => !seen.has(a.id));
      return [...missingBuiltins, ...existingApps];
    })();

    return {
      ...INITIAL_HUDDLE_STATE,
      ...parsed,
      currentUser: mergedCurrentUser,
      users: mergedUsers,
      servers: mergedServers,
      channels: mergedChannels,
      serverFolders: mergedFolders,
      railOrder: mergedOrder,
      friendIds: Array.isArray(parsed.friendIds)
        ? parsed.friendIds
        : INITIAL_HUDDLE_STATE.friendIds,
      userNotes: parsed.userNotes || INITIAL_HUDDLE_STATE.userNotes,
      feedPosts:
        Array.isArray(parsed.feedPosts) && parsed.feedPosts.length > 0
          ? parsed.feedPosts.map((p) => ({
              ...p,
              likedBy: Array.isArray(p.likedBy) ? p.likedBy : [],
              repostedBy: Array.isArray(p.repostedBy) ? p.repostedBy : [],
              bookmarkedBy: Array.isArray(p.bookmarkedBy) ? p.bookmarkedBy : [],
            }))
          : INITIAL_HUDDLE_STATE.feedPosts,
      feedFollowingIds: Array.isArray(parsed.feedFollowingIds)
        ? parsed.feedFollowingIds
        : INITIAL_HUDDLE_STATE.feedFollowingIds,
      feedNotifications: Array.isArray(parsed.feedNotifications)
        ? parsed.feedNotifications
        : INITIAL_HUDDLE_STATE.feedNotifications,
      forumPosts:
        Array.isArray(parsed.forumPosts) && parsed.forumPosts.length > 0
          ? parsed.forumPosts
          : INITIAL_HUDDLE_STATE.forumPosts,
      canvasApps: mergedCanvasApps,
      canvasStates: {
        ...INITIAL_HUDDLE_STATE.canvasStates,
        ...(parsed.canvasStates || {}),
      },
      stageStates: {
        ...INITIAL_HUDDLE_STATE.stageStates,
        ...(parsed.stageStates || {}),
      },
      settings: {
        ...INITIAL_HUDDLE_STATE.settings,
        ...(parsed.settings || {}),
      },
      voice: {
        ...INITIAL_HUDDLE_STATE.voice,
        ...(parsed.voice || {}),
      },
    };
  } catch {
    return INITIAL_HUDDLE_STATE;
  }
}

export function useHuddleState() {
  const [state, setState] = useState<HuddleState>(loadInitialState);

  // Persist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors in private browsing
    }
  }, [state]);

  // Sync Tailwind dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (state.settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.settings.theme]);

  // Subtle simulated speaking ring when connected to voice
  useEffect(() => {
    if (!state.voice.connectedChannelId) return;
    const channel = state.channels.find((c) => c.id === state.voice.connectedChannelId);
    if (!channel) return;
    const others = (channel.voiceUserIds || []).filter((id) => id !== state.currentUser.id);
    if (others.length === 0 && state.voice.muted) return;

    const timer = window.setInterval(() => {
      setState((prev) => {
        const pool = others.length > 0 ? others : [];
        const active: string[] = [];
        if (pool.length > 0 && Math.random() > 0.35) {
          active.push(pool[Math.floor(Math.random() * pool.length)]);
        }
        if (!prev.voice.muted && Math.random() > 0.7) {
          active.push(prev.currentUser.id);
        }
        return {
          ...prev,
          voice: { ...prev.voice, speakingUserIds: active },
        };
      });
    }, 2400);

    return () => window.clearInterval(timer);
  }, [state.voice.connectedChannelId, state.voice.muted, state.channels, state.currentUser.id]);

  const selectServer = useCallback((serverId: string | 'home') => {
    setState((prev) => {
      if (serverId === 'home') {
        return {
          ...prev,
          activeServerId: 'home',
          activeChannelId: null,
        };
      }
      const serverChannels = prev.channels.filter((c) => c.serverId === serverId);
      const firstText =
        serverChannels.find((c) => c.type === 'text') || serverChannels[0] || null;
      return {
        ...prev,
        activeServerId: serverId,
        activeChannelId: firstText ? firstText.id : null,
        channels: firstText
          ? prev.channels.map((c) => (c.id === firstText.id ? { ...c, unreadCount: 0 } : c))
          : prev.channels,
      };
    });
  }, []);

  const selectChannel = useCallback((channelId: string) => {
    setState((prev) => {
      const target = prev.channels.find((c) => c.id === channelId);
      if (!target) return prev;

      if (target.type === 'voice') {
        const alreadyIn = prev.voice.connectedChannelId === channelId;
        const nextChannels = prev.channels.map((c) => {
          const users = new Set(c.voiceUserIds || []);
          if (c.id === channelId) {
            users.add(prev.currentUser.id);
          } else {
            users.delete(prev.currentUser.id);
          }
          return { ...c, voiceUserIds: Array.from(users) };
        });
        return {
          ...prev,
          activeServerId: target.serverId,
          activeChannelId: channelId,
          channels: nextChannels,
          voice: {
            ...prev.voice,
            connectedChannelId: channelId,
            connectedServerId: target.serverId,
            speakingUserIds: alreadyIn ? prev.voice.speakingUserIds : [prev.currentUser.id],
          },
        };
      }

      return {
        ...prev,
        activeServerId: target.serverId,
        activeChannelId: channelId,
        channels: prev.channels.map((c) => (c.id === channelId ? { ...c, unreadCount: 0 } : c)),
      };
    });
  }, []);

  const selectDm = useCallback((dmId: string) => {
    setState((prev) => ({
      ...prev,
      activeServerId: 'home',
      activeHomeView: 'dm',
      activeDmId: dmId,
      dmThreads: prev.dmThreads.map((t) => (t.id === dmId ? { ...t, unreadCount: 0 } : t)),
    }));
  }, []);

  const openOrCreateDm = useCallback((targetUserId: string) => {
    setState((prev) => {
      const existing = prev.dmThreads.find((t) => t.participantIds.includes(targetUserId));
      if (existing) {
        return {
          ...prev,
          activeServerId: 'home',
          activeHomeView: 'dm',
          activeDmId: existing.id,
          dmThreads: prev.dmThreads.map((t) =>
            t.id === existing.id ? { ...t, unreadCount: 0 } : t
          ),
        };
      }
      const id = `dm-${targetUserId}-${Date.now()}`;
      return {
        ...prev,
        activeServerId: 'home',
        activeHomeView: 'dm',
        activeDmId: id,
        dmThreads: [
          { id, participantIds: [prev.currentUser.id, targetUserId], lastActivity: new Date().toISOString() },
          ...prev.dmThreads,
        ],
        messages: { ...prev.messages, [id]: [] },
      };
    });
  }, []);

  const setHomeView = useCallback((view: 'friends' | 'dm') => {
    setState((prev) => ({ ...prev, activeServerId: 'home', activeHomeView: view }));
  }, []);

  const sendMessage = useCallback(
    (targetId: string, content: string, replyToId?: string, attachments?: Attachment[]) => {
      const trimmed = content.trim();
      if (!trimmed && (!attachments || attachments.length === 0)) return;

      // Built-in lightweight slash commands
      let finalContent = trimmed;
      if (trimmed === '/shrug') finalContent = '¯\\_(ツ)_/¯';
      else if (trimmed === '/tableflip') finalContent = '(╯°□°）╯︵ ┻━┻';
      else if (trimmed === '/unflip') finalContent = '┬─┬ノ( º _ ºノ)';
      else if (trimmed.startsWith('/me ')) finalContent = `*${trimmed.slice(4)}*`;

      const newMsg: Message = {
        id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        targetId,
        authorId: state.currentUser.id,
        content: finalContent,
        timestamp: new Date().toISOString(),
        replyToId,
        reactions: [],
        attachments,
      };

      setState((prev) => ({
        ...prev,
        messages: {
          ...prev.messages,
          [targetId]: [...(prev.messages[targetId] || []), newMsg],
        },
        dmThreads: prev.dmThreads.map((t) =>
          t.id === targetId ? { ...t, lastActivity: newMsg.timestamp } : t
        ),
      }));
    },
    [state.currentUser.id]
  );

  const editMessage = useCallback((targetId: string, messageId: string, content: string) => {
    const trimmed = content.trim();
    if (!trimmed) return;
    setState((prev) => ({
      ...prev,
      messages: {
        ...prev.messages,
        [targetId]: (prev.messages[targetId] || []).map((m) =>
          m.id === messageId ? { ...m, content: trimmed, edited: true } : m
        ),
      },
    }));
  }, []);

  const deleteMessage = useCallback((targetId: string, messageId: string) => {
    setState((prev) => ({
      ...prev,
      messages: {
        ...prev.messages,
        [targetId]: (prev.messages[targetId] || []).filter((m) => m.id !== messageId),
      },
    }));
  }, []);

  const togglePinMessage = useCallback((targetId: string, messageId: string) => {
    setState((prev) => ({
      ...prev,
      messages: {
        ...prev.messages,
        [targetId]: (prev.messages[targetId] || []).map((m) =>
          m.id === messageId ? { ...m, pinned: !m.pinned } : m
        ),
      },
    }));
  }, []);

  const toggleReaction = useCallback((targetId: string, messageId: string, emoji: string) => {
    setState((prev) => {
      const uid = prev.currentUser.id;
      return {
        ...prev,
        messages: {
          ...prev.messages,
          [targetId]: (prev.messages[targetId] || []).map((m) => {
            if (m.id !== messageId) return m;
            const existing = m.reactions.find((r) => r.emoji === emoji);
            if (!existing) {
              return { ...m, reactions: [...m.reactions, { emoji, userIds: [uid] }] };
            }
            const hasReacted = existing.userIds.includes(uid);
            const nextUserIds = hasReacted
              ? existing.userIds.filter((id) => id !== uid)
              : [...existing.userIds, uid];
            const nextReactions =
              nextUserIds.length === 0
                ? m.reactions.filter((r) => r.emoji !== emoji)
                : m.reactions.map((r) =>
                    r.emoji === emoji ? { ...r, userIds: nextUserIds } : r
                  );
            return { ...m, reactions: nextReactions };
          }),
        },
      };
    });
  }, []);

  const createServer = useCallback((name: string, accentColor: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const id = `srv-${Date.now()}`;
    const catTextId = `cat-text-${Date.now()}`;
    const catVoiceId = `cat-voice-${Date.now()}`;
    const generalId = `ch-gen-${Date.now()}`;
    const loungeId = `ch-voice-${Date.now()}`;
    const initials = trimmed
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() || '')
      .join('');

    const newServer: Server = {
      id,
      name: trimmed,
      initials: initials || 'HD',
      accentColor,
      inviteCode: trimmed.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 18) || 'huddle',
      categories: [
        { id: catTextId, name: 'Text Channels' },
        { id: catVoiceId, name: 'Voice Channels' },
      ],
      roles: [
        { id: 'role-founder', name: 'Owner', color: '#818CF8', order: 0 },
        { id: 'role-member', name: 'Members', color: '#9CA3AF', order: 1 },
      ],
      memberIds: [state.currentUser.id],
    };

    setState((prev) => ({
      ...prev,
      servers: [...prev.servers, newServer],
      railOrder: [...prev.railOrder, { type: 'server', id }],
      channels: [
        ...prev.channels,
        {
          id: generalId,
          serverId: id,
          categoryId: catTextId,
          name: 'general',
          type: 'text',
          topic: `Welcome to ${trimmed}`,
        },
        {
          id: loungeId,
          serverId: id,
          categoryId: catVoiceId,
          name: 'Lounge',
          type: 'voice',
          voiceUserIds: [],
        },
      ],
      messages: {
        ...prev.messages,
        [generalId]: [
          {
            id: `msg-welcome-${Date.now()}`,
            targetId: generalId,
            authorId: prev.currentUser.id,
            content: `Created **${trimmed}** on Huddle. Invite others anytime from the server menu.`,
            timestamp: new Date().toISOString(),
            reactions: [],
          },
        ],
      },
      activeServerId: id,
      activeChannelId: generalId,
    }));
  }, [state.currentUser.id]);

  const joinDiscoverServer = useCallback(
    (ds: DiscoverServer): string => {
      const existing = state.servers.find(
        (s) => s.id === ds.id || s.name.toLowerCase() === ds.name.toLowerCase()
      );
      if (existing) return existing.id;

      const id = ds.id;
      const catTextId = `${id}-cat-text`;
      const catVoiceId = `${id}-cat-voice`;
      const newChannels = [
        ...ds.textChannels.map((chName, idx) => ({
          id: `${id}-ch-${idx}-${chName}`,
          serverId: id,
          categoryId: catTextId,
          name: chName,
          type: 'text' as const,
          topic: idx === 0 ? ds.description : ds.tagline,
        })),
        ...ds.voiceChannels.map((vcName, idx) => ({
          id: `${id}-vc-${idx}`,
          serverId: id,
          categoryId: catVoiceId,
          name: vcName,
          type: 'voice' as const,
          voiceUserIds: [],
        })),
      ];
      const firstTextId = newChannels[0]?.id;

      const newServer: Server = {
        id,
        name: ds.name,
        initials: ds.initials,
        accentColor: ds.accentColor,
        inviteCode: ds.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 18),
        categories: [
          { id: catTextId, name: 'Text Channels' },
          { id: catVoiceId, name: 'Voice Channels' },
        ],
        roles: [
          { id: 'role-founder', name: 'Owner', color: '#818CF8', order: 0 },
          { id: 'role-member', name: 'Members', color: '#9CA3AF', order: 1 },
        ],
        memberIds: [state.currentUser.id],
      };

      setState((prev) => {
        if (prev.servers.some((s) => s.id === id)) return prev;
        return {
          ...prev,
          servers: [...prev.servers, newServer],
          railOrder: [...prev.railOrder, { type: 'server', id }],
          channels: [...prev.channels, ...newChannels],
          messages: firstTextId
            ? {
                ...prev.messages,
                [firstTextId]: [
                  {
                    id: `msg-welcome-${Date.now()}`,
                    targetId: firstTextId,
                    authorId: prev.currentUser.id,
                    content: `Welcome to **${ds.name}**! ${ds.description}`,
                    timestamp: new Date().toISOString(),
                    reactions: [],
                  },
                ],
              }
            : prev.messages,
        };
      });

      return id;
    },
    [state.servers, state.currentUser.id]
  );

  const leaveServer = useCallback((serverId: string) => {
    setState((prev) => {
      const remaining = prev.servers.filter((s) => s.id !== serverId);
      const nextFolders = prev.serverFolders
        .map((f) => ({ ...f, serverIds: f.serverIds.filter((id) => id !== serverId) }))
        .filter((f) => f.serverIds.length > 0);
      const nextFolderIds = new Set(nextFolders.map((f) => f.id));
      const nextOrder = prev.railOrder.filter((item) =>
        item.type === 'server' ? item.id !== serverId : nextFolderIds.has(item.id)
      );
      const nextServerId = remaining[0]?.id || 'home';
      const nextChannel =
        nextServerId === 'home'
          ? null
          : prev.channels.find((c) => c.serverId === nextServerId && c.type === 'text')?.id || null;
      return {
        ...prev,
        servers: remaining,
        serverFolders: nextFolders,
        railOrder: nextOrder,
        channels: prev.channels.filter((c) => c.serverId !== serverId),
        activeServerId: prev.activeServerId === serverId ? nextServerId : prev.activeServerId,
        activeChannelId: prev.activeServerId === serverId ? nextChannel : prev.activeChannelId,
      };
    });
  }, []);

  const createChannel = useCallback(
    (
      serverId: string,
      categoryId: string,
      name: string,
      type: ChannelType,
      topic?: string,
      options?: {
        isPrivate?: boolean;
        forumTemplate?: ForumTemplateId;
        canvasAppId?: string;
      }
    ) => {
      const slug = name
        .trim()
        .toLowerCase()
        .replace(/\s+/g, '-')
        .replace(/[^a-z0-9-_]/g, '');
      const trimmed = name.trim();
      if (!trimmed && !slug) return;
      const finalName = type === 'voice' || type === 'stage' ? trimmed : slug || trimmed;
      const id = `ch-${Date.now()}`;

      setState((prev) => {
        const template =
          type === 'forum'
            ? FORUM_TEMPLATES.find((t) => t.id === (options?.forumTemplate || 'blank')) ||
              FORUM_TEMPLATES[0]
            : undefined;
        const selectedApp =
          type === 'canvas'
            ? prev.canvasApps.find((a) => a.id === (options?.canvasAppId || 'app-polls')) ||
              prev.canvasApps[0]
            : undefined;

        const nextCanvasStates =
          type === 'canvas'
            ? {
                ...prev.canvasStates,
                [id]: createInitialCanvasState(selectedApp, prev.currentUser.id, finalName),
              }
            : prev.canvasStates;

        const nextStageStates =
          type === 'stage'
            ? {
                ...prev.stageStates,
                [id]: {
                  speakerIds: [prev.currentUser.id],
                  raisedHandIds: [],
                  audienceIds: ['user-alex', 'user-maya'],
                  liveTopic: topic?.trim() || finalName,
                },
              }
            : prev.stageStates;

        const needsChatStore = type === 'text' || type === 'announcement';

        return {
          ...prev,
          channels: [
            ...prev.channels,
            {
              id,
              serverId,
              categoryId,
              name: finalName,
              type,
              topic: topic?.trim() || template?.subtitle || undefined,
              isPrivate: Boolean(options?.isPrivate),
              forumTemplate: template?.id,
              forumTags: template?.defaultTags,
              forumGuidelines: template?.guidelines,
              canvasAppId: selectedApp?.id,
              voiceUserIds: type === 'voice' ? [] : undefined,
            },
          ],
          messages: needsChatStore ? { ...prev.messages, [id]: [] } : prev.messages,
          canvasStates: nextCanvasStates,
          stageStates: nextStageStates,
          activeChannelId: type === 'voice' ? prev.activeChannelId : id,
        };
      });
    },
    []
  );

  const toggleCategoryCollapse = useCallback((serverId: string, categoryId: string) => {
    setState((prev) => ({
      ...prev,
      servers: prev.servers.map((s) =>
        s.id === serverId
          ? {
              ...s,
              categories: s.categories.map((cat) =>
                cat.id === categoryId ? { ...cat, collapsed: !cat.collapsed } : cat
              ),
            }
          : s
      ),
    }));
  }, []);

  const leaveVoice = useCallback(() => {
    setState((prev) => ({
      ...prev,
      channels: prev.channels.map((c) => ({
        ...c,
        voiceUserIds: (c.voiceUserIds || []).filter((id) => id !== prev.currentUser.id),
      })),
      voice: {
        ...prev.voice,
        connectedChannelId: null,
        connectedServerId: null,
        cameraOn: false,
        screenSharing: false,
        speakingUserIds: [],
      },
    }));
  }, []);

  const toggleMute = useCallback(() => {
    setState((prev) => ({
      ...prev,
      voice: { ...prev.voice, muted: !prev.voice.muted },
    }));
  }, []);

  const toggleDeafen = useCallback(() => {
    setState((prev) => {
      const nextDeafened = !prev.voice.deafened;
      return {
        ...prev,
        voice: {
          ...prev.voice,
          deafened: nextDeafened,
          muted: nextDeafened ? true : prev.voice.muted,
        },
      };
    });
  }, []);

  const toggleCamera = useCallback(() => {
    setState((prev) => ({
      ...prev,
      voice: { ...prev.voice, cameraOn: !prev.voice.cameraOn },
    }));
  }, []);

  const toggleScreenShare = useCallback(() => {
    setState((prev) => ({
      ...prev,
      voice: { ...prev.voice, screenSharing: !prev.voice.screenSharing },
    }));
  }, []);

  const updateCurrentUser = useCallback(
    (patch: Partial<{ displayName: string; customStatus: string; status: UserStatus; bio: string }>) => {
      setState((prev) => {
        const updated = { ...prev.currentUser, ...patch };
        const initials = updated.displayName
          .trim()
          .split(/\s+/)
          .slice(0, 2)
          .map((w) => w[0]?.toUpperCase() || '')
          .join('');
        updated.initials = initials || prev.currentUser.initials;
        return {
          ...prev,
          currentUser: updated,
          users: {
            ...prev.users,
            [prev.currentUser.id]: updated,
          },
        };
      });
    },
    []
  );

  const updateSettings = useCallback((patch: Partial<HuddleState['settings']>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  }, []);

  const acceptFriendRequest = useCallback((requestId: string) => {
    setState((prev) => {
      const req = prev.friendRequests.find((r) => r.id === requestId);
      const nextFriendIds =
        req && !prev.friendIds.includes(req.userId)
          ? [...prev.friendIds, req.userId]
          : prev.friendIds;
      return {
        ...prev,
        friendIds: nextFriendIds,
        friendRequests: prev.friendRequests.filter((r) => r.id !== requestId),
      };
    });
  }, []);

  const sendFriendRequest = useCallback((username: string) => {
    const clean = username.trim().toLowerCase().replace(/^@/, '');
    if (!clean) return { ok: false, message: 'Enter a username to send a request.' };
    const found = Object.values(state.users).find(
      (u) => u.username.toLowerCase() === clean && u.id !== state.currentUser.id
    );
    if (!found) {
      return { ok: false, message: `No user found with handle "@${clean}". Try @elenaross or @noahkim.` };
    }
    if (state.friendIds.includes(found.id)) {
      return { ok: false, message: `You are already friends with @${found.username}.` };
    }
    setState((prev) => {
      if (prev.friendRequests.some((r) => r.userId === found.id) || prev.friendIds.includes(found.id)) {
        return prev;
      }
      return {
        ...prev,
        friendRequests: [
          ...prev.friendRequests,
          { id: `req-${Date.now()}`, userId: found.id, direction: 'outgoing' },
        ],
      };
    });
    return { ok: true, message: `Friend request sent to @${found.username}.` };
  }, [state.users, state.currentUser.id, state.friendIds]);

  const removeFriend = useCallback((userId: string) => {
    setState((prev) => ({
      ...prev,
      friendIds: prev.friendIds.filter((id) => id !== userId),
      friendRequests: prev.friendRequests.filter((r) => r.userId !== userId),
    }));
  }, []);

  const markServerRead = useCallback((serverId: string) => {
    setState((prev) => ({
      ...prev,
      channels: prev.channels.map((c) =>
        c.serverId === serverId ? { ...c, unreadCount: 0 } : c
      ),
    }));
  }, []);

  const markChannelRead = useCallback((channelId: string) => {
    setState((prev) => ({
      ...prev,
      channels: prev.channels.map((c) =>
        c.id === channelId ? { ...c, unreadCount: 0 } : c
      ),
    }));
  }, []);

  const markDmRead = useCallback((dmId: string) => {
    setState((prev) => ({
      ...prev,
      dmThreads: prev.dmThreads.map((t) =>
        t.id === dmId ? { ...t, unreadCount: 0 } : t
      ),
    }));
  }, []);

  const closeDm = useCallback((dmId: string) => {
    setState((prev) => {
      const remaining = prev.dmThreads.filter((t) => t.id !== dmId);
      const wasActive = prev.activeDmId === dmId;
      return {
        ...prev,
        dmThreads: remaining,
        activeDmId: wasActive ? null : prev.activeDmId,
        activeHomeView: wasActive ? 'friends' : prev.activeHomeView,
      };
    });
  }, []);

  const toggleFolderExpanded = useCallback((folderId: string) => {
    setState((prev) => ({
      ...prev,
      serverFolders: prev.serverFolders.map((f) =>
        f.id === folderId ? { ...f, expanded: !f.expanded } : f
      ),
    }));
  }, []);

  const renameFolder = useCallback((folderId: string, name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setState((prev) => ({
      ...prev,
      serverFolders: prev.serverFolders.map((f) =>
        f.id === folderId ? { ...f, name: trimmed } : f
      ),
    }));
  }, []);

  const setFolderColor = useCallback((folderId: string, color: string) => {
    setState((prev) => ({
      ...prev,
      serverFolders: prev.serverFolders.map((f) =>
        f.id === folderId ? { ...f, color } : f
      ),
    }));
  }, []);

  const markFolderRead = useCallback((folderId: string) => {
    setState((prev) => {
      const folder = prev.serverFolders.find((f) => f.id === folderId);
      if (!folder) return prev;
      const ids = new Set(folder.serverIds);
      return {
        ...prev,
        channels: prev.channels.map((c) =>
          ids.has(c.serverId) ? { ...c, unreadCount: 0 } : c
        ),
      };
    });
  }, []);

  const ungroupFolder = useCallback((folderId: string) => {
    setState((prev) => {
      const folder = prev.serverFolders.find((f) => f.id === folderId);
      if (!folder) return prev;
      const nextOrder: RailItem[] = [];
      for (const item of prev.railOrder) {
        if (item.type === 'folder' && item.id === folderId) {
          for (const sid of folder.serverIds) {
            nextOrder.push({ type: 'server', id: sid });
          }
        } else {
          nextOrder.push(item);
        }
      }
      return {
        ...prev,
        serverFolders: prev.serverFolders.filter((f) => f.id !== folderId),
        railOrder: nextOrder,
      };
    });
  }, []);

  const createFolderFromServers = useCallback((draggedServerId: string, targetServerId: string) => {
    if (draggedServerId === targetServerId) return;
    setState((prev) => {
      const folderId = `fld-${Date.now()}`;
      const newFolder: ServerFolder = {
        id: folderId,
        name: 'New Folder',
        color: '#6366F1',
        serverIds: [targetServerId, draggedServerId],
        expanded: true,
      };
      // Remove draggedServerId from any existing folder
      let nextFolders = prev.serverFolders
        .map((f) => ({
          ...f,
          serverIds: f.serverIds.filter((id) => id !== draggedServerId && id !== targetServerId),
        }))
        .filter((f) => f.serverIds.length > 0);
      nextFolders = [...nextFolders, newFolder];

      const validFolderIds = new Set(nextFolders.map((f) => f.id));
      const nextOrder: RailItem[] = [];
      let inserted = false;
      for (const item of prev.railOrder) {
        if (item.type === 'server' && item.id === targetServerId) {
          nextOrder.push({ type: 'folder', id: folderId });
          inserted = true;
        } else if (item.type === 'server' && item.id === draggedServerId) {
          continue;
        } else if (item.type === 'folder' && !validFolderIds.has(item.id)) {
          continue;
        } else {
          nextOrder.push(item);
        }
      }
      if (!inserted) {
        nextOrder.push({ type: 'folder', id: folderId });
      }
      return {
        ...prev,
        serverFolders: nextFolders,
        railOrder: nextOrder,
      };
    });
  }, []);

  const moveServerIntoFolder = useCallback((serverId: string, targetFolderId: string) => {
    setState((prev) => {
      const nextFolders = prev.serverFolders
        .map((f) => {
          if (f.id === targetFolderId) {
            if (f.serverIds.includes(serverId)) return f;
            return { ...f, serverIds: [...f.serverIds, serverId], expanded: true };
          }
          return { ...f, serverIds: f.serverIds.filter((id) => id !== serverId) };
        })
        .filter((f) => f.serverIds.length > 0);

      const validFolderIds = new Set(nextFolders.map((f) => f.id));
      const nextOrder = prev.railOrder.filter((item) => {
        if (item.type === 'server' && item.id === serverId) return false;
        if (item.type === 'folder' && !validFolderIds.has(item.id)) return false;
        return true;
      });
      return {
        ...prev,
        serverFolders: nextFolders,
        railOrder: nextOrder,
      };
    });
  }, []);

  const removeServerFromFolder = useCallback((serverId: string) => {
    setState((prev) => {
      const sourceFolder = prev.serverFolders.find((f) => f.serverIds.includes(serverId));
      if (!sourceFolder) return prev;
      const nextFolders = prev.serverFolders
        .map((f) =>
          f.id === sourceFolder.id
            ? { ...f, serverIds: f.serverIds.filter((id) => id !== serverId) }
            : f
        )
        .filter((f) => f.serverIds.length > 0);
      const sourceStillExists = nextFolders.some((f) => f.id === sourceFolder.id);
      const nextOrder: RailItem[] = [];
      let inserted = false;
      for (const item of prev.railOrder) {
        if (item.type === 'folder' && item.id === sourceFolder.id) {
          if (sourceStillExists) nextOrder.push(item);
          nextOrder.push({ type: 'server', id: serverId });
          inserted = true;
        } else {
          nextOrder.push(item);
        }
      }
      if (!inserted) nextOrder.push({ type: 'server', id: serverId });
      return {
        ...prev,
        serverFolders: nextFolders,
        railOrder: nextOrder,
      };
    });
  }, []);

  const reorderRailItem = useCallback(
    (draggedKey: string, targetKey: string, position: 'before' | 'after') => {
      if (draggedKey === targetKey) return;
      const parseKey = (key: string): RailItem => {
        const [type, ...rest] = key.split(':');
        return { type: type === 'folder' ? 'folder' : 'server', id: rest.join(':') };
      };
      const dragged = parseKey(draggedKey);
      const target = parseKey(targetKey);

      setState((prev) => {
        let nextFolders = prev.serverFolders;
        // If dragging a server out of a folder to top-level
        if (dragged.type === 'server') {
          const inFolder = prev.serverFolders.some((f) => f.serverIds.includes(dragged.id));
          if (inFolder) {
            nextFolders = prev.serverFolders
              .map((f) => ({
                ...f,
                serverIds: f.serverIds.filter((id) => id !== dragged.id),
              }))
              .filter((f) => f.serverIds.length > 0);
          }
        }

        const validFolderIds = new Set(nextFolders.map((f) => f.id));
        const baseOrder = prev.railOrder.filter((item) => {
          if (item.type === dragged.type && item.id === dragged.id) return false;
          if (item.type === 'folder' && !validFolderIds.has(item.id)) return false;
          return true;
        });

        const targetIdx = baseOrder.findIndex(
          (item) => item.type === target.type && item.id === target.id
        );
        if (targetIdx === -1) {
          return {
            ...prev,
            serverFolders: nextFolders,
            railOrder: [...baseOrder, dragged],
          };
        }
        const insertAt = position === 'before' ? targetIdx : targetIdx + 1;
        const nextOrder = [
          ...baseOrder.slice(0, insertAt),
          dragged,
          ...baseOrder.slice(insertAt),
        ];
        return {
          ...prev,
          serverFolders: nextFolders,
          railOrder: nextOrder,
        };
      });
    },
    []
  );

  const updateUserNote = useCallback((userId: string, note: string) => {
    setState((prev) => ({
      ...prev,
      userNotes: {
        ...prev.userNotes,
        [userId]: note,
      },
    }));
  }, []);

  const createFeedPost = useCallback(
    (input: {
      content: string;
      replyToPostId?: string;
      quotePostId?: string;
      poll?: FeedPoll;
      sharedMessage?: FeedSharedMessage;
      sharedVideo?: FeedSharedVideo;
      liveAnnouncement?: FeedLiveAnnouncement;
      images?: FeedPostAttachment[];
    }) => {
      const trimmed = input.content.trim();
      if (
        !trimmed &&
        !input.poll &&
        !input.sharedMessage &&
        !input.sharedVideo &&
        !input.liveAnnouncement &&
        !input.quotePostId &&
        (!input.images || input.images.length === 0)
      ) {
        return;
      }

      setState((prev) => {
        const newPost: FeedPost = {
          id: `fp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          authorId: prev.currentUser.id,
          content: trimmed,
          timestamp: new Date().toISOString(),
          likedBy: [],
          repostedBy: [],
          bookmarkedBy: [],
          replyToPostId: input.replyToPostId,
          quotePostId: input.quotePostId,
          poll: input.poll,
          sharedMessage: input.sharedMessage,
          sharedVideo: input.sharedVideo,
          liveAnnouncement: input.liveAnnouncement,
          images: input.images,
        };
        return {
          ...prev,
          feedPosts: [newPost, ...prev.feedPosts],
        };
      });
    },
    []
  );

  const deleteFeedPost = useCallback((postId: string) => {
    setState((prev) => ({
      ...prev,
      feedPosts: prev.feedPosts.filter((p) => p.id !== postId && p.replyToPostId !== postId),
    }));
  }, []);

  const toggleFeedLike = useCallback((postId: string) => {
    setState((prev) => {
      const uid = prev.currentUser.id;
      return {
        ...prev,
        feedPosts: prev.feedPosts.map((p) => {
          if (p.id !== postId) return p;
          const liked = p.likedBy.includes(uid);
          return {
            ...p,
            likedBy: liked ? p.likedBy.filter((id) => id !== uid) : [...p.likedBy, uid],
          };
        }),
      };
    });
  }, []);

  const toggleFeedRepost = useCallback((postId: string) => {
    setState((prev) => {
      const uid = prev.currentUser.id;
      return {
        ...prev,
        feedPosts: prev.feedPosts.map((p) => {
          if (p.id !== postId) return p;
          const reposted = p.repostedBy.includes(uid);
          return {
            ...p,
            repostedBy: reposted ? p.repostedBy.filter((id) => id !== uid) : [...p.repostedBy, uid],
          };
        }),
      };
    });
  }, []);

  const toggleFeedBookmark = useCallback((postId: string) => {
    setState((prev) => {
      const uid = prev.currentUser.id;
      return {
        ...prev,
        feedPosts: prev.feedPosts.map((p) => {
          if (p.id !== postId) return p;
          const bookmarked = p.bookmarkedBy.includes(uid);
          return {
            ...p,
            bookmarkedBy: bookmarked
              ? p.bookmarkedBy.filter((id) => id !== uid)
              : [...p.bookmarkedBy, uid],
          };
        }),
      };
    });
  }, []);

  const voteFeedPoll = useCallback((postId: string, optionId: string) => {
    setState((prev) => {
      const uid = prev.currentUser.id;
      return {
        ...prev,
        feedPosts: prev.feedPosts.map((p) => {
          if (p.id !== postId || !p.poll) return p;
          return {
            ...p,
            poll: {
              ...p.poll,
              options: p.poll.options.map((opt) => {
                const withoutUser = opt.voterIds.filter((id) => id !== uid);
                return opt.id === optionId
                  ? { ...opt, voterIds: [...withoutUser, uid] }
                  : { ...opt, voterIds: withoutUser };
              }),
            },
          };
        }),
      };
    });
  }, []);

  const toggleFeedFollow = useCallback((userId: string) => {
    setState((prev) => {
      if (userId === prev.currentUser.id) return prev;
      const exists = prev.feedFollowingIds.includes(userId);
      return {
        ...prev,
        feedFollowingIds: exists
          ? prev.feedFollowingIds.filter((id) => id !== userId)
          : [...prev.feedFollowingIds, userId],
      };
    });
  }, []);

  const markFeedNotificationsRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      feedNotifications: prev.feedNotifications.map((n) => ({ ...n, read: true })),
    }));
  }, []);

  /* ---------- Forum Actions ---------- */
  const createForumPost = useCallback(
    (channelId: string, title: string, content: string, tags: string[]) => {
      const cleanTitle = title.trim();
      const cleanBody = content.trim();
      if (!cleanTitle || !cleanBody) return;
      setState((prev) => ({
        ...prev,
        forumPosts: [
          {
            id: `forum-p-${Date.now()}`,
            channelId,
            authorId: prev.currentUser.id,
            title: cleanTitle,
            content: cleanBody,
            tags,
            timestamp: new Date().toISOString(),
            upvoterIds: [prev.currentUser.id],
            replies: [],
          },
          ...prev.forumPosts,
        ],
      }));
    },
    []
  );

  const replyForumPost = useCallback((postId: string, content: string) => {
    const clean = content.trim();
    if (!clean) return;
    setState((prev) => ({
      ...prev,
      forumPosts: prev.forumPosts.map((p) =>
        p.id === postId
          ? {
              ...p,
              replies: [
                ...p.replies,
                {
                  id: `fr-${Date.now()}`,
                  authorId: prev.currentUser.id,
                  content: clean,
                  timestamp: new Date().toISOString(),
                },
              ],
            }
          : p
      ),
    }));
  }, []);

  const toggleForumUpvote = useCallback((postId: string) => {
    setState((prev) => {
      const uid = prev.currentUser.id;
      return {
        ...prev,
        forumPosts: prev.forumPosts.map((p) => {
          if (p.id !== postId) return p;
          const has = p.upvoterIds.includes(uid);
          return {
            ...p,
            upvoterIds: has ? p.upvoterIds.filter((id) => id !== uid) : [...p.upvoterIds, uid],
          };
        }),
      };
    });
  }, []);

  const toggleForumSolved = useCallback((postId: string) => {
    setState((prev) => ({
      ...prev,
      forumPosts: prev.forumPosts.map((p) =>
        p.id === postId ? { ...p, solved: !p.solved } : p
      ),
    }));
  }, []);

  const toggleForumPinned = useCallback((postId: string) => {
    setState((prev) => ({
      ...prev,
      forumPosts: prev.forumPosts.map((p) =>
        p.id === postId ? { ...p, pinned: !p.pinned } : p
      ),
    }));
  }, []);

  const addForumTag = useCallback((channelId: string, tag: string) => {
    const clean = tag.trim();
    if (!clean) return;
    setState((prev) => ({
      ...prev,
      channels: prev.channels.map((c) => {
        if (c.id !== channelId) return c;
        const existing = c.forumTags || [];
        if (existing.some((t) => t.toLowerCase() === clean.toLowerCase())) return c;
        return { ...c, forumTags: [...existing, clean] };
      }),
    }));
  }, []);

  /* ---------- Canvas Actions ---------- */
  const createCustomCanvasApp = useCallback(
    (app: Omit<CanvasAppDefinition, 'id' | 'authorType' | 'authorName'>) => {
      const id = `user-app-${Date.now()}`;
      setState((prev) => ({
        ...prev,
        canvasApps: [
          ...prev.canvasApps,
          {
            ...app,
            id,
            authorType: 'user',
            authorName: `@${prev.currentUser.username}`,
          },
        ],
      }));
      return id;
    },
    []
  );

  const updateCanvasState = useCallback(
    (channelId: string, updater: (prev: CanvasChannelState) => CanvasChannelState) => {
      setState((prev) => {
        const ch = prev.channels.find((c) => c.id === channelId);
        const app = prev.canvasApps.find((a) => a.id === ch?.canvasAppId);
        const current =
          prev.canvasStates[channelId] ||
          createInitialCanvasState(app, prev.currentUser.id, ch?.name);
        return {
          ...prev,
          canvasStates: {
            ...prev.canvasStates,
            [channelId]: updater(current),
          },
        };
      });
    },
    []
  );

  const switchChannelCanvasApp = useCallback((channelId: string, canvasAppId: string) => {
    setState((prev) => {
      const ch = prev.channels.find((c) => c.id === channelId);
      const app = prev.canvasApps.find((a) => a.id === canvasAppId);
      return {
        ...prev,
        channels: prev.channels.map((c) =>
          c.id === channelId ? { ...c, canvasAppId } : c
        ),
        canvasStates: {
          ...prev.canvasStates,
          [channelId]: createInitialCanvasState(app, prev.currentUser.id, ch?.name),
        },
      };
    });
  }, []);

  /* ---------- Stage Actions ---------- */
  const toggleStageRaiseHand = useCallback((channelId: string) => {
    setState((prev) => {
      const uid = prev.currentUser.id;
      const cur = prev.stageStates[channelId] || {
        speakerIds: ['user-alex'],
        raisedHandIds: [],
        audienceIds: [uid],
      };
      const raised = cur.raisedHandIds.includes(uid);
      return {
        ...prev,
        stageStates: {
          ...prev.stageStates,
          [channelId]: {
            ...cur,
            raisedHandIds: raised
              ? cur.raisedHandIds.filter((id) => id !== uid)
              : [...cur.raisedHandIds, uid],
          },
        },
      };
    });
  }, []);

  const toggleStageSpeaker = useCallback((channelId: string, userId?: string) => {
    setState((prev) => {
      const uid = userId || prev.currentUser.id;
      const cur = prev.stageStates[channelId] || {
        speakerIds: ['user-alex'],
        raisedHandIds: [],
        audienceIds: [],
      };
      const isSpeaker = cur.speakerIds.includes(uid);
      return {
        ...prev,
        stageStates: {
          ...prev.stageStates,
          [channelId]: {
            ...cur,
            speakerIds: isSpeaker
              ? cur.speakerIds.filter((id) => id !== uid)
              : [...cur.speakerIds, uid],
            raisedHandIds: cur.raisedHandIds.filter((id) => id !== uid),
            audienceIds: isSpeaker
              ? Array.from(new Set([...cur.audienceIds, uid]))
              : cur.audienceIds.filter((id) => id !== uid),
          },
        },
      };
    });
  }, []);

  const updateStageTopic = useCallback((channelId: string, liveTopic: string) => {
    setState((prev) => {
      const cur = prev.stageStates[channelId] || {
        speakerIds: [prev.currentUser.id],
        raisedHandIds: [],
        audienceIds: [],
      };
      return {
        ...prev,
        stageStates: {
          ...prev.stageStates,
          [channelId]: { ...cur, liveTopic },
        },
      };
    });
  }, []);

  const resetDemoData = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setState(INITIAL_HUDDLE_STATE);
  }, []);

  return {
    state,
    selectServer,
    selectChannel,
    selectDm,
    openOrCreateDm,
    setHomeView,
    sendMessage,
    editMessage,
    deleteMessage,
    togglePinMessage,
    toggleReaction,
    createServer,
    leaveServer,
    createChannel,
    toggleCategoryCollapse,
    leaveVoice,
    toggleMute,
    toggleDeafen,
    toggleCamera,
    toggleScreenShare,
    updateCurrentUser,
    updateSettings,
    acceptFriendRequest,
    sendFriendRequest,
    removeFriend,
    markServerRead,
    markChannelRead,
    markDmRead,
    closeDm,
    toggleFolderExpanded,
    renameFolder,
    setFolderColor,
    markFolderRead,
    ungroupFolder,
    createFolderFromServers,
    moveServerIntoFolder,
    removeServerFromFolder,
    reorderRailItem,
    joinDiscoverServer,
    updateUserNote,
    createFeedPost,
    deleteFeedPost,
    toggleFeedLike,
    toggleFeedRepost,
    toggleFeedBookmark,
    voteFeedPoll,
    toggleFeedFollow,
    markFeedNotificationsRead,
    createForumPost,
    replyForumPost,
    toggleForumUpvote,
    toggleForumSolved,
    toggleForumPinned,
    addForumTag,
    createCustomCanvasApp,
    updateCanvasState,
    switchChannelCanvasApp,
    toggleStageRaiseHand,
    toggleStageSpeaker,
    updateStageTopic,
    resetDemoData,
  };
}
