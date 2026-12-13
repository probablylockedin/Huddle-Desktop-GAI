import React from 'react';
import {
  Headphones,
  HeadphoneOff,
  Mic,
  MicOff,
  MonitorUp,
  PhoneOff,
  Video,
  VideoOff,
  Volume2,
} from 'lucide-react';
import { Channel, User, VoiceState } from '../types/huddle';
import { Avatar } from './Avatar';

interface VoiceStageProps {
  channel: Channel;
  users: Record<string, User>;
  currentUser: User;
  voice: VoiceState;
  onToggleMute: () => void;
  onToggleDeafen: () => void;
  onToggleCamera: () => void;
  onToggleScreenShare: () => void;
  onLeaveVoice: () => void;
}

export const VoiceStage: React.FC<VoiceStageProps> = ({
  channel,
  users,
  currentUser,
  voice,
  onToggleMute,
  onToggleDeafen,
  onToggleCamera,
  onToggleScreenShare,
  onLeaveVoice,
}) => {
  const participants = (channel.voiceUserIds || [])
    .map((id) => users[id])
    .filter(Boolean);

  return (
    <div
      className="flex-1 h-full flex flex-col justify-between p-6 overflow-y-auto hd-scroll"
      style={{ backgroundColor: '#14151F' }}
    >
      {/* Top channel summary */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-[#34D399]/15 text-[#34D399] flex items-center justify-center shrink-0">
            <Volume2 className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h2 className="font-display font-semibold text-base text-[#F5F6FA] truncate">
              {channel.name}
            </h2>
            <p className="text-xs text-[#8E91A8] truncate tabular-nums">
              {participants.length} {participants.length === 1 ? 'person' : 'people'} in voice
              {channel.topic ? ` · ${channel.topic}` : ''}
            </p>
          </div>
        </div>
      </div>

      {/* Participant Tile Grid */}
      <div className="flex-1 flex items-center justify-center py-6">
        {participants.length === 0 ? (
          <div className="text-center max-w-sm">
            <p className="text-sm font-medium text-[#F5F6FA] mb-1">No one else is here yet</p>
            <p className="text-xs text-[#8E91A8]">
              Stay connected and others in the server will see you in the sidebar.
            </p>
          </div>
        ) : (
          <div className="w-full max-w-4xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {participants.map((member) => {
              const isSelf = member.id === currentUser.id;
              const isSpeaking =
                voice.speakingUserIds.includes(member.id) && !(isSelf && voice.muted);
              const isMuted = isSelf && voice.muted;
              const isSharing = isSelf && voice.screenSharing;

              return (
                <div
                  key={member.id}
                  className={`relative aspect-video rounded-xl flex flex-col items-center justify-center gap-3 transition-all duration-200 ${
                    isSpeaking ? 'ring-2 ring-[#34D399]' : 'ring-1 ring-white/[0.07]'
                  }`}
                  style={{ backgroundColor: '#20212F' }}
                >
                  {isSharing && (
                    <div className="absolute top-3 left-3 text-[11px] font-medium text-[#A5A8FF] flex items-center gap-1.5">
                      <MonitorUp className="w-3.5 h-3.5" />
                      <span>Sharing screen</span>
                    </div>
                  )}

                  <div
                    className={`rounded-full p-1 transition-all ${
                      isSpeaking ? 'bg-[#34D399]/25' : ''
                    }`}
                  >
                    <Avatar user={member} size="xl" />
                  </div>

                  <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[#F5F6FA] bg-black/50 backdrop-blur-sm px-2 py-1 rounded-md truncate">
                      {member.displayName}
                      {isSelf ? ' (You)' : ''}
                    </span>
                    {isMuted && (
                      <span className="w-6 h-6 rounded-md bg-[#F87171]/90 text-white flex items-center justify-center shrink-0">
                        <MicOff className="w-3.5 h-3.5" />
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Floating Bottom Controls */}
      <div className="flex items-center justify-center">
        <div
          className="inline-flex items-center gap-2 p-2 rounded-2xl shadow-2xl"
          style={{
            backgroundColor: '#20212F',
            border: '1px solid rgba(255,255,255,0.07)',
          }}
        >
          <button
            onClick={onToggleMute}
            title={voice.muted ? 'Unmute' : 'Mute'}
            className={`w-11 h-11 rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
              voice.muted
                ? 'bg-[#F5F6FA] text-[#0E0F16]'
                : 'bg-[#2A2B3C] text-[#F5F6FA] hover:bg-[#35374B]'
            }`}
          >
            {voice.muted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
          </button>
          <button
            onClick={onToggleDeafen}
            title={voice.deafened ? 'Undeafen' : 'Deafen'}
            className={`w-11 h-11 rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
              voice.deafened
                ? 'bg-[#F5F6FA] text-[#0E0F16]'
                : 'bg-[#2A2B3C] text-[#F5F6FA] hover:bg-[#35374B]'
            }`}
          >
            {voice.deafened ? (
              <HeadphoneOff className="w-5 h-5" />
            ) : (
              <Headphones className="w-5 h-5" />
            )}
          </button>
          <button
            onClick={onToggleCamera}
            title={voice.cameraOn ? 'Turn off camera' : 'Turn on camera'}
            className={`w-11 h-11 rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
              voice.cameraOn
                ? 'bg-[#34D399] text-[#0E0F16]'
                : 'bg-[#2A2B3C] text-[#F5F6FA] hover:bg-[#35374B]'
            }`}
          >
            {voice.cameraOn ? <Video className="w-5 h-5" /> : <VideoOff className="w-5 h-5" />}
          </button>
          <button
            onClick={onToggleScreenShare}
            title={voice.screenSharing ? 'Stop sharing' : 'Share screen'}
            className={`w-11 h-11 rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
              voice.screenSharing
                ? 'bg-[#6366F1] text-white'
                : 'bg-[#2A2B3C] text-[#F5F6FA] hover:bg-[#35374B]'
            }`}
          >
            <MonitorUp className="w-5 h-5" />
          </button>
          <div className="w-[1px] h-6 bg-white/10 mx-1" />
          <button
            onClick={onLeaveVoice}
            title="Disconnect"
            className="h-11 px-4 rounded-xl bg-[#F87171] hover:bg-[#EF6A6A] text-white flex items-center gap-2 text-xs font-semibold transition-colors cursor-pointer"
          >
            <PhoneOff className="w-4 h-4" />
            <span>Leave</span>
          </button>
        </div>
      </div>
    </div>
  );
};
