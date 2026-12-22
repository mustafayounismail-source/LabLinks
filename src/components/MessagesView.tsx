import React, { useEffect, useRef, useState } from 'react';
import { collection, limit, onSnapshot, orderBy, query } from 'firebase/firestore';
import { MessageSquare, Send } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { clearConversationUnread, sendConversationMessage } from '../lib/firestoreActions';
import { useI18n } from '../lib/i18n';
import {
  formatRelativeTime,
  formatTimestamp,
  type ChatMessage,
  type Conversation,
  type UserProfile,
} from '../types/models';

interface MessagesViewProps {
  profile: UserProfile;
  conversations: Conversation[];
  activeConversationId: string | null;
  onSelectConversation: (id: string) => void;
  onBrowseLabs: () => void;
}

export function MessagesView({
  profile,
  conversations,
  activeConversationId,
  onSelectConversation,
  onBrowseLabs,
}: MessagesViewProps) {
  const { t } = useI18n();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const activeConv =
    conversations.find((c) => c.id === activeConversationId) || conversations[0] || null;

  useEffect(() => {
    if (!activeConv) {
      setMessages([]);
      return;
    }

    const isClinicViewer = profile.uid === activeConv.clinicUid;
    const unread = isClinicViewer ? activeConv.clinicUnread : activeConv.labUnread;
    if (unread > 0) {
      void clearConversationUnread({ conversationId: activeConv.id, isClinicViewer });
    }

    const path = `conversations/${activeConv.id}/messages`;
    const q = query(collection(db, path), orderBy('createdAt', 'asc'), limit(100));
    const unsub = onSnapshot(
      q,
      (snap) => {
        setMessages(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<ChatMessage, 'id'>),
          })),
        );
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, path);
      },
    );
    return unsub;
  }, [activeConv?.id, profile.uid]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConv || !draft.trim() || sending) return;
    setSending(true);
    try {
      await sendConversationMessage({
        conversationId: activeConv.id,
        clinicUid: activeConv.clinicUid,
        labOwnerUid: activeConv.labOwnerUid,
        labName: activeConv.labName,
        clinicName: activeConv.clinicName,
        sender: profile,
        body: draft,
        orderRef: activeConv.orderNumber,
        currentClinicUnread: activeConv.clinicUnread,
        currentLabUnread: activeConv.labUnread,
      });
      setDraft('');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
          {t.messages.title}
        </h1>
        <p className="text-sm text-slate-600 mt-1">{t.messages.subtitle}</p>
      </div>

      {conversations.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <MessageSquare className="w-8 h-8 text-slate-400 mx-auto mb-3" />
          <h3 className="font-display text-base font-semibold text-slate-900">
            {t.messages.emptyTitle}
          </h3>
          <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
            {t.messages.emptyBody}
          </p>
          {profile.role !== 'lab' && (
            <button
              type="button"
              onClick={onBrowseLabs}
              className="mt-5 px-4 py-2 text-sm font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-lg transition-colors cursor-pointer"
            >
              {t.messages.browseLabs}
            </button>
          )}
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[560px]">
          <aside className="lg:col-span-4 border-b lg:border-b-0 lg:border-e border-slate-200 overflow-y-auto clean-scroll max-h-[260px] lg:max-h-[620px]">
            <div className="divide-y divide-slate-200">
              {conversations.map((c) => {
                const isSelected = activeConv?.id === c.id;
                const isClinicViewer = profile.uid === c.clinicUid;
                const partnerName = isClinicViewer ? c.labName : c.clinicName;
                const unread = isClinicViewer ? c.clinicUnread : c.labUnread;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => onSelectConversation(c.id)}
                    className={`w-full text-start px-4 py-3.5 transition-colors cursor-pointer ${
                      isSelected ? 'bg-teal-50/70' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {partnerName}
                      </p>
                      <span className="font-mono text-[11px] text-slate-400 shrink-0 tabular-nums">
                        {formatRelativeTime(c.lastMessageAt)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-slate-500 mt-0.5">
                      <span className="truncate">{c.regionName}</span>
                      {c.orderNumber && (
                        <>
                          <span>·</span>
                          <span className="font-mono text-teal-700" dir="ltr">
                            {c.orderNumber}
                          </span>
                        </>
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-2 mt-1.5">
                      <p className="text-xs text-slate-600 truncate">
                        {c.lastMessage || t.messages.newThread}
                      </p>
                      {unread > 0 && (
                        <span className="font-mono text-[11px] font-semibold text-teal-700 shrink-0">
                          {unread} {t.common.new}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>

          <section className="lg:col-span-8 flex flex-col h-[500px] lg:h-[620px]">
            {activeConv ? (
              <>
                <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-4 shrink-0">
                  <div>
                    <p className="font-display text-sm font-semibold text-slate-900">
                      {profile.uid === activeConv.clinicUid
                        ? activeConv.labName
                        : activeConv.clinicName}
                    </p>
                    <p className="text-xs text-slate-500">
                      {activeConv.regionName}
                      {activeConv.orderNumber ? ` · ${activeConv.orderNumber}` : ''}
                    </p>
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto clean-scroll p-5 space-y-4 bg-slate-50/50">
                  {messages.length === 0 ? (
                    <p className="text-xs text-slate-500 text-center py-10">
                      {t.messages.startHint}
                    </p>
                  ) : (
                    messages.map((m, idx) => {
                      const mine = m.senderUid === profile.uid;
                      return (
                        <div
                          key={m.id || idx}
                          className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}
                        >
                          <div className="text-[11px] text-slate-500 mb-1 flex items-center gap-1.5">
                            <span className="font-medium text-slate-700">{m.senderName}</span>
                            <span>·</span>
                            <span className="font-mono tabular-nums">
                              {formatTimestamp(m.createdAt)}
                            </span>
                          </div>
                          <div
                            className={`max-w-[82%] rounded-xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap break-words ${
                              mine
                                ? 'bg-teal-600 text-white'
                                : 'bg-white border border-slate-200 text-slate-900'
                            }`}
                          >
                            {m.body}
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={bottomRef} />
                </div>

                <form
                  onSubmit={handleSend}
                  className="p-4 border-t border-slate-200 bg-white flex items-center gap-2.5 shrink-0"
                >
                  <input
                    type="text"
                    maxLength={2000}
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder={t.messages.composerPlaceholder}
                    className="flex-1 px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:border-teal-600 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={sending || !draft.trim()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-teal-600 hover:bg-teal-700 disabled:opacity-50 rounded-lg transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                  >
                    <Send className="w-4 h-4 rtl:rotate-180" />
                    {t.messages.sendBtn}
                  </button>
                </form>
              </>
            ) : null}
          </section>
        </div>
      )}
    </div>
  );
}
