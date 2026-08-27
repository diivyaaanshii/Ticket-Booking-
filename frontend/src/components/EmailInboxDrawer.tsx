import React, { useState } from 'react';
import {
  X,
  Mail,
  Trash2,
  Clock,
  Sparkles,
  Ticket,
  AlertTriangle,
  RotateCcw,
  CheckCircle,
  ExternalLink,
  ChevronRight
} from 'lucide-react';
import { EmailNotification } from '../types.js';
import { api } from '../lib/api.js';

interface EmailInboxDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  emails: EmailNotification[];
  onRefreshEmails: () => void;
  onClaimFromEmail?: (claimToken: string) => void;
}

export const EmailInboxDrawer: React.FC<EmailInboxDrawerProps> = ({
  isOpen,
  onClose,
  emails,
  onRefreshEmails,
  onClaimFromEmail
}) => {
  const [selectedEmail, setSelectedEmail] = useState<EmailNotification | null>(null);

  if (!isOpen) return null;

  const handleClearAll = async () => {
    if (window.confirm('Clear all emails from notification history?')) {
      await api.clearEmails();
      setSelectedEmail(null);
      onRefreshEmails();
    }
  };

  const handleSelect = async (email: EmailNotification) => {
    setSelectedEmail(email);
    if (!email.read) {
      await api.markEmailRead(email.id);
      onRefreshEmails();
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex justify-end">
      <div className="w-full max-w-xl bg-[#0F0F11] border-l border-white/10 h-full flex flex-col shadow-2xl text-[#D1D1D1] animate-in slide-in-from-right duration-200">
        {/* Drawer Header */}
        <div className="p-4 sm:p-5 border-b border-white/10 bg-[#141416] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-[#C5A059]/20 border border-[#C5A059]/30 text-[#C5A059]">
              <Mail className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-serif font-bold text-white text-base">Simulated Email Delivery Inbox</h3>
              <p className="text-xs text-zinc-400">Live feed of all customer QR tickets & waitlist alerts</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {emails.length > 0 && (
              <button
                onClick={handleClearAll}
                title="Clear Inbox"
                className="p-2 rounded-lg bg-[#0A0A0B] hover:bg-white/10 text-zinc-400 hover:text-rose-400 border border-white/10 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
            <button
              onClick={onClose}
              className="p-2 rounded-lg bg-[#0A0A0B] hover:bg-white/10 text-zinc-400 hover:text-white border border-white/10 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {selectedEmail ? (
            /* Selected Email Reader View */
            <div className="space-y-4 animate-in fade-in">
              <button
                onClick={() => setSelectedEmail(null)}
                className="text-xs font-semibold text-[#C5A059] hover:text-[#D4B36D] flex items-center gap-1"
              >
                ← Back to all messages
              </button>

              <div className="bg-[#0A0A0B] p-4 rounded-xl border border-white/10 space-y-2">
                <div className="flex items-center justify-between text-xs text-zinc-400">
                  <span>To: <strong className="text-white">{selectedEmail.recipientName}</strong> &lt;{selectedEmail.recipientEmail}&gt;</span>
                  <span className="font-mono">{new Date(selectedEmail.sentAt).toLocaleTimeString()}</span>
                </div>
                <h4 className="font-serif text-base font-bold text-white leading-snug">{selectedEmail.subject}</h4>
              </div>

              {/* Email Body Card */}
              <div className="bg-[#0A0A0B] text-zinc-200 p-6 rounded-2xl border border-white/10 shadow-md space-y-4">
                <div
                  className="prose prose-invert max-w-none text-sm text-zinc-300 [&_a]:text-[#C5A059] [&_strong]:text-white"
                  dangerouslySetInnerHTML={{ __html: selectedEmail.contentHtml }}
                />

                {selectedEmail.claimToken && onClaimFromEmail && (
                  <div className="mt-4 pt-4 border-t border-white/10 text-center">
                    <button
                      onClick={() => {
                        onClaimFromEmail(selectedEmail.claimToken!);
                        onClose();
                      }}
                      className="px-6 py-3 rounded-lg bg-[#C5A059] hover:bg-[#D4B36D] text-[#0A0A0B] font-bold text-sm shadow-md transition-colors inline-flex items-center gap-2"
                    >
                      <Sparkles className="w-4 h-4" />
                      Claim Ticket from this Email
                    </button>
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* List of Emails */
            emails.length === 0 ? (
              <div className="py-20 text-center text-zinc-500">
                <Mail className="w-10 h-10 mx-auto mb-2 opacity-30 text-[#C5A059]" />
                <p className="text-sm font-medium">Inbox is empty</p>
                <p className="text-xs text-zinc-600 mt-1">Book tickets or join a waitlist to receive notifications here.</p>
              </div>
            ) : (
              emails.map(email => {
                let badgeColor = 'bg-[#141416] text-zinc-300 border-white/10';
                let Icon = Mail;

                if (email.type === 'booking_confirmation') {
                  badgeColor = 'bg-[#C5A059]/20 text-[#C5A059] border-[#C5A059]/40';
                  Icon = Ticket;
                } else if (email.type === 'waitlist_offer') {
                  badgeColor = 'bg-[#C5A059]/25 text-[#C5A059] border-[#C5A059]/50';
                  Icon = Sparkles;
                } else if (email.type === 'hold_expired') {
                  badgeColor = 'bg-amber-950/60 text-amber-300 border-amber-800/60';
                  Icon = Clock;
                } else if (email.type === 'cancellation_confirmed') {
                  badgeColor = 'bg-rose-950/60 text-rose-300 border-rose-800/60';
                  Icon = RotateCcw;
                }

                return (
                  <div
                    key={email.id}
                    onClick={() => handleSelect(email)}
                    className={`p-4 rounded-xl border transition-all cursor-pointer hover:border-[#C5A059]/50 ${
                      email.read
                        ? 'bg-[#0A0A0B] border-white/10 text-zinc-400'
                        : 'bg-[#141416] border-[#C5A059]/40 text-zinc-200 shadow-md'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-1.5">
                      <div className="flex items-center gap-2">
                        <span className={`p-1.5 rounded-lg border text-xs ${badgeColor}`}>
                          <Icon className="w-3.5 h-3.5" />
                        </span>
                        <span className="text-xs font-bold text-white">
                          {email.recipientName}
                        </span>
                      </div>
                      <span className="text-[10px] text-zinc-500 font-mono">
                        {new Date(email.sentAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>

                    <h5 className="font-serif text-sm font-semibold text-white line-clamp-1 mb-1">
                      {email.subject}
                    </h5>

                    <div className="flex items-center justify-between text-[11px] text-zinc-400">
                      <span>{email.recipientEmail}</span>
                      <ChevronRight className="w-3.5 h-3.5 text-zinc-500" />
                    </div>
                  </div>
                );
              })
            )
          )}
        </div>
      </div>
    </div>
  );
};
