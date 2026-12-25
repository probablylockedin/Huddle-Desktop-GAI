import React, { useRef, useState } from 'react';
import { FileText, Plus, SendHorizontal, Smile, X } from 'lucide-react';
import { Attachment, Message, User } from '../types/huddle';
import { EMOJI_PALETTE } from '../data/seedData';

interface MessageComposerProps {
  placeholder: string;
  replyTo: Message | null;
  replyAuthor?: User;
  initialText?: string;
  onTextChange?: (text: string) => void;
  onCancelReply: () => void;
  onSend: (content: string, attachments?: Attachment[]) => void;
}

const SLASH_COMMANDS = [
  { cmd: '/shrug', desc: 'Append ¯\\_(ツ)_/¯' },
  { cmd: '/tableflip', desc: 'Flip a table' },
  { cmd: '/unflip', desc: 'Put the table back' },
  { cmd: '/me', desc: 'Italicize an action' },
];

export const MessageComposer: React.FC<MessageComposerProps> = ({
  placeholder,
  replyTo,
  replyAuthor,
  initialText = '',
  onTextChange,
  onCancelReply,
  onSend,
}) => {
  const [text, setText] = useState(initialText);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const showSlashMenu = text.startsWith('/') && !text.includes(' ');

  const updateText = (next: string) => {
    setText(next);
    onTextChange?.(next);
  };

  const handleSubmit = () => {
    if (!text.trim() && attachments.length === 0) return;
    onSend(text, attachments.length > 0 ? attachments : undefined);
    updateText('');
    setAttachments([]);
    setEmojiOpen(false);
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const handleFilesSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    files.forEach((file) => {
      const url = URL.createObjectURL(file);
      setAttachments((prev) => [
        ...prev,
        {
          id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: file.name,
          url,
          type: file.type.startsWith('image/') ? 'image' : 'file',
          size: file.size,
        },
      ]);
    });
    e.target.value = '';
  };

  return (
    <div className="px-4 pb-4 pt-1 shrink-0 relative">
      {/* Slash command helper */}
      {showSlashMenu && (
        <div
          className="absolute left-4 right-4 bottom-full mb-2 rounded-lg p-1.5 shadow-xl z-20"
          style={{
            backgroundColor: 'var(--hd-elevated)',
            border: '1px solid var(--hd-border)',
          }}
        >
          {SLASH_COMMANDS.filter((s) => s.cmd.startsWith(text.toLowerCase())).map((s) => (
            <button
              key={s.cmd}
              onClick={() => {
                updateText(s.cmd === '/me' ? '/me ' : s.cmd);
                textareaRef.current?.focus();
              }}
              className="w-full px-3 py-2 rounded-md flex items-center justify-between text-xs hover:bg-[var(--hd-surface-active)] transition-colors cursor-pointer"
            >
              <span className="font-mono font-semibold text-[#A5A8FF]">{s.cmd}</span>
              <span style={{ color: 'var(--hd-text-muted)' }}>{s.desc}</span>
            </button>
          ))}
        </div>
      )}

      {/* Reply banner */}
      {replyTo && replyAuthor && (
        <div
          className="flex items-center justify-between px-3 py-1.5 rounded-t-lg text-xs"
          style={{
            backgroundColor: 'var(--hd-elevated)',
            borderBottom: '1px solid var(--hd-border)',
            color: 'var(--hd-text-secondary)',
          }}
        >
          <span className="truncate">
            Replying to{' '}
            <strong style={{ color: 'var(--hd-text-primary)' }}>
              {replyAuthor.displayName}
            </strong>
          </span>
          <button
            onClick={onCancelReply}
            aria-label="Cancel reply"
            className="p-0.5 rounded hover:bg-[var(--hd-surface-active)] cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Pending Attachments */}
      {attachments.length > 0 && (
        <div
          className={`flex flex-wrap gap-2 px-3 py-2 ${replyTo ? '' : 'rounded-t-lg'}`}
          style={{
            backgroundColor: 'var(--hd-elevated)',
            borderBottom: '1px solid var(--hd-border)',
          }}
        >
          {attachments.map((att) => (
            <div
              key={att.id}
              className="relative flex items-center gap-2 px-2 py-1.5 rounded-md text-xs"
              style={{
                backgroundColor: 'var(--hd-rail)',
                color: 'var(--hd-text-primary)',
              }}
            >
              {att.type === 'image' ? (
                <img
                  src={att.url}
                  alt={att.name}
                  className="w-10 h-10 rounded object-cover"
                />
              ) : (
                <FileText className="w-4 h-4 text-[#6366F1]" />
              )}
              <span className="max-w-[140px] truncate">{att.name}</span>
              <button
                onClick={() =>
                  setAttachments((prev) => prev.filter((a) => a.id !== att.id))
                }
                aria-label="Remove attachment"
                className="p-0.5 rounded hover:bg-[var(--hd-surface-active)] cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Composer Input Bar */}
      <div
        className={`flex items-end gap-2 px-3 py-2.5 ${
          replyTo || attachments.length > 0 ? 'rounded-b-lg' : 'rounded-lg'
        }`}
        style={{ backgroundColor: 'var(--hd-composer)' }}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          className="hidden"
          onChange={handleFilesSelected}
        />
        <button
          onClick={() => fileInputRef.current?.click()}
          title="Attach a file"
          aria-label="Attach a file"
          className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 mb-0.5 transition-colors cursor-pointer bg-[var(--hd-text-muted)]/20 hover:bg-[var(--hd-text-muted)]/35"
          style={{ color: 'var(--hd-text-primary)' }}
        >
          <Plus className="w-4 h-4" />
        </button>

        <textarea
          ref={textareaRef}
          rows={1}
          value={text}
          onChange={(e) => {
            updateText(e.target.value);
            e.target.style.height = 'auto';
            e.target.style.height = `${Math.min(e.target.scrollHeight, 140)}px`;
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              handleSubmit();
            }
          }}
          placeholder={placeholder}
          className="flex-1 bg-transparent text-[14px] leading-relaxed resize-none focus:outline-none py-0.5 max-h-[140px]"
          style={{ color: 'var(--hd-text-primary)' }}
        />

        <div className="flex items-center gap-1 shrink-0 relative">
          <button
            onClick={() => setEmojiOpen((v) => !v)}
            title="Emoji"
            aria-label="Open emoji picker"
            className="w-7 h-7 rounded-md flex items-center justify-center hover:bg-[var(--hd-surface-active)] transition-colors cursor-pointer"
            style={{ color: 'var(--hd-text-secondary)' }}
          >
            <Smile className="w-5 h-5" />
          </button>

          {emojiOpen && (
            <div
              className="absolute right-0 bottom-10 z-30 w-64 p-2.5 rounded-lg shadow-xl grid grid-cols-8 gap-1"
              style={{
                backgroundColor: 'var(--hd-elevated)',
                border: '1px solid var(--hd-border)',
              }}
            >
              {EMOJI_PALETTE.map((em) => (
                <button
                  key={em}
                  onClick={() => {
                    updateText(text + em);
                    setEmojiOpen(false);
                    textareaRef.current?.focus();
                  }}
                  className="w-7 h-7 rounded hover:bg-[var(--hd-surface-active)] flex items-center justify-center text-base cursor-pointer"
                >
                  {em}
                </button>
              ))}
            </div>
          )}

          {(text.trim() || attachments.length > 0) && (
            <button
              onClick={handleSubmit}
              title="Send message"
              aria-label="Send message"
              className="w-7 h-7 rounded-md flex items-center justify-center bg-[#6366F1] hover:bg-[#4F46E5] text-white transition-colors cursor-pointer"
            >
              <SendHorizontal className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
