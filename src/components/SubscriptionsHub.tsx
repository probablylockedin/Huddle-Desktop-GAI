import React from 'react';
import {
  Bell,
  Check,
  Radio,
  Users,
} from 'lucide-react';
import { LiveStream, WatchVideo } from '../data/watchData';

interface SubscriptionsHubProps {
  creators: { name: string; initials: string; color: string }[];
  subscribedChannels: string[];
  liveStreams: LiveStream[];
  allVideos: WatchVideo[];
  selectedChannel: string | null;
  onSelectChannel: (channel: string | null) => void;
  onToggleSubscribe: (channel: string) => void;
  onOpenStream: (stream: LiveStream) => void;
  onOpenVideo: (video: WatchVideo) => void;
  renderVideoTile: (video: WatchVideo) => React.ReactNode;
}

export const SubscriptionsHub: React.FC<SubscriptionsHubProps> = ({
  creators,
  subscribedChannels,
  liveStreams,
  allVideos,
  selectedChannel,
  onSelectChannel,
  onToggleSubscribe,
  onOpenStream,
  onOpenVideo,
  renderVideoTile,
}) => {
  const subCreators = creators.filter((c) => subscribedChannels.includes(c.name));
  const activeCreator = selectedChannel ? subCreators.find((c) => c.name === selectedChannel) : null;

  const subLive = liveStreams.filter((s) => {
    if (selectedChannel && s.channel !== selectedChannel) return false;
    return subscribedChannels.includes(s.channel);
  });

  const subVideos = allVideos.filter((v) => {
    if (selectedChannel && v.channel !== selectedChannel) return false;
    return subscribedChannels.includes(v.channel);
  });

  return (
    <div className="space-y-8">
      {/* Creators Horizontal Shelf */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 font-display font-bold text-base">
            <Users className="w-4 h-4 text-[#A5A8FF]" />
            <span>Subscribed Channels ({subCreators.length})</span>
          </div>
          {selectedChannel && (
            <button
              type="button"
              onClick={() => onSelectChannel(null)}
              className="text-xs font-semibold text-[#A5A8FF] hover:text-white cursor-pointer"
            >
              Show all subscriptions
            </button>
          )}
        </div>

        {subCreators.length === 0 ? (
          <div
            className="rounded-2xl p-6 text-center space-y-2"
            style={{
              backgroundColor: '#20212F',
              border: '1px solid rgba(255,255,255,0.07)',
            }}
          >
            <p className="text-sm font-semibold text-[#F5F6FA]">You haven't subscribed to any channels yet.</p>
            <p className="text-xs text-[#8E91A8]">Click Subscribe on any video or live stream to follow creators here.</p>
          </div>
        ) : (
          <div className="flex items-center gap-4 overflow-x-auto hd-scroll pb-2">
            <button
              type="button"
              onClick={() => onSelectChannel(null)}
              className={`flex flex-col items-center gap-2 p-3 rounded-2xl w-28 shrink-0 transition-all cursor-pointer border ${
                selectedChannel === null
                  ? 'bg-[#20212F] border-[#6366F1] shadow-lg'
                  : 'bg-[#14151F] border-white/[0.06] hover:bg-[#20212F]/70'
              }`}
            >
              <div className="w-12 h-12 rounded-full bg-[#6366F1] text-white flex items-center justify-center font-bold text-sm">
                All
              </div>
              <span className="text-xs font-semibold text-white truncate w-full text-center">
                Feed
              </span>
            </button>

            {subCreators.map((creator) => {
              const isSelected = selectedChannel === creator.name;
              const isLive = liveStreams.some((s) => s.channel === creator.name);
              return (
                <button
                  key={creator.name}
                  type="button"
                  onClick={() => onSelectChannel(creator.name)}
                  className={`relative flex flex-col items-center gap-2 p-3 rounded-2xl w-28 shrink-0 transition-all cursor-pointer border ${
                    isSelected
                      ? 'bg-[#20212F] border-[#6366F1] shadow-lg'
                      : 'bg-[#14151F] border-white/[0.06] hover:bg-[#20212F]/70'
                  }`}
                >
                  <div className="relative">
                    <div
                      className={`w-12 h-12 rounded-full flex items-center justify-center text-sm font-bold text-white ${
                        isLive ? 'ring-2 ring-[#E11D48] ring-offset-2 ring-offset-[#14151F]' : ''
                      }`}
                      style={{ backgroundColor: creator.color }}
                    >
                      {creator.initials}
                    </div>
                    {isLive && (
                      <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 px-1.5 py-0 rounded bg-[#E11D48] text-white text-[9px] font-bold uppercase tracking-wider">
                        Live
                      </span>
                    )}
                  </div>
                  <span className="text-xs font-semibold text-white truncate w-full text-center">
                    {creator.name}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Selected Creator Header Banner (if a single channel is picked) */}
      {activeCreator && (
        <div
          className="rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          style={{
            backgroundColor: '#20212F',
            border: '1px solid rgba(255,255,255,0.08)',
          }}
        >
          <div className="flex items-center gap-4">
            <div
              className="w-14 h-14 rounded-2xl flex items-center justify-center text-lg font-bold text-white shadow-xl"
              style={{ backgroundColor: activeCreator.color }}
            >
              {activeCreator.initials}
            </div>
            <div>
              <h2 className="font-display font-bold text-xl text-white">{activeCreator.name}</h2>
              <p className="text-xs text-[#8E91A8] mt-0.5">
                {subVideos.length} videos • {subLive.length > 0 ? 'Live Now' : 'Offline'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onToggleSubscribe(activeCreator.name)}
              className="h-10 px-4 rounded-xl bg-[#2A2B3C] hover:bg-[#34364A] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Bell className="w-4 h-4 text-[#A5A8FF]" />
              <span>Subscribed</span>
            </button>
          </div>
        </div>
      )}

      {/* Live From Subscriptions */}
      {subLive.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center gap-2 font-display font-bold text-base">
            <Radio className="w-4 h-4 text-[#E11D48]" />
            <span>Live Now From Subscriptions ({subLive.length})</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-6">
            {subLive.map((stream) => (
              <div
                key={stream.id}
                role="button"
                tabIndex={0}
                onClick={() => onOpenStream(stream)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') onOpenStream(stream);
                }}
                className="group flex flex-col gap-2.5 text-left cursor-pointer focus-visible:outline-none"
              >
                <div className="relative aspect-video w-full rounded-xl overflow-hidden bg-[#14151F]">
                  <img
                    src={stream.thumbnail}
                    alt={stream.title}
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                  />
                  <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1.5 px-1.5 py-0.5 rounded bg-[#E11D48] text-white text-[10px] font-bold uppercase tracking-wider">
                    <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                    Live
                  </span>
                  <span className="absolute bottom-2.5 left-2.5 px-1.5 py-0.5 rounded bg-black/80 text-white text-[11px] font-semibold tabular-nums">
                    {stream.viewers.toLocaleString()} viewers
                  </span>
                </div>
                <div className="flex items-start gap-3 px-0.5">
                  <div
                    className="w-9 h-9 rounded-full shrink-0 flex items-center justify-center text-xs font-bold text-white mt-0.5 ring-2 ring-[#E11D48]"
                    style={{ backgroundColor: stream.channelColor }}
                  >
                    {stream.channelInitials}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-[14px] font-semibold text-[#F5F6FA] leading-snug line-clamp-1 group-hover:text-[#A5A8FF]">
                      {stream.title}
                    </h3>
                    <div className="text-xs text-[#8E91A8] mt-0.5 truncate">{stream.channel}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Videos From Subscriptions */}
      <section className="space-y-4 pt-2 border-t border-white/[0.07]">
        <div className="font-display font-bold text-base pt-2">
          Latest Videos {selectedChannel ? `from ${selectedChannel}` : ''}
        </div>
        {subVideos.length === 0 ? (
          <p className="text-xs text-[#8E91A8] py-4">No recent videos from your subscriptions.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-7">
            {subVideos.map((v) => renderVideoTile(v))}
          </div>
        )}
      </section>
    </div>
  );
};
