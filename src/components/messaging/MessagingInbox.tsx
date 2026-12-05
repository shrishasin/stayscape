"use client";

import { useState, useMemo, useEffect } from "react";
import { Search, Send, MessageSquare } from "lucide-react";
import { useStayScapeStore } from "@/store/useStayScapeStore";
import { useCurrentUser } from "@/hooks/useAuth";
import { SafeImage } from "@/components/common/SafeImage";
import { formatTimeAgo } from "@/utils/format";

export function MessagingInbox() {
  const { user } = useCurrentUser();
  const conversations = useStayScapeStore((s) => s.conversations);
  const messages = useStayScapeStore((s) => s.messages);
  const users = useStayScapeStore((s) => s.users);
  const properties = useStayScapeStore((s) => s.properties);
  const sendMessage = useStayScapeStore((s) => s.sendMessage);
  const markConversationRead = useStayScapeStore((s) => s.markConversationRead);

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedConvId, setSelectedConvId] = useState<string | null>(null);
  const [draftText, setDraftText] = useState("");

  const userConvs = useMemo(() => {
    if (!user) return [];
    return conversations
      .filter((c) => c.participantIds.includes(user.id))
      .sort(
        (a, b) =>
          new Date(b.lastMessageAt).getTime() -
          new Date(a.lastMessageAt).getTime()
      );
  }, [conversations, user]);

  const filteredConvs = useMemo(() => {
    if (!user) return [];
    return userConvs.filter((c) => {
      const otherId = c.participantIds.find((id) => id !== user.id);
      const other = users.find((u) => u.id === otherId);
      const prop = properties.find((p) => p.id === c.propertyId);
      const hay = `${other?.name || ""} ${prop?.title || ""}`.toLowerCase();
      return hay.includes(searchTerm.trim().toLowerCase());
    });
  }, [userConvs, users, properties, user, searchTerm]);

  const activeConv =
    filteredConvs.find((c) => c.id === selectedConvId) ||
    filteredConvs[0] ||
    null;

  useEffect(() => {
    if (activeConv && user) {
      void markConversationRead(activeConv.id);
    }
  }, [activeConv, user, markConversationRead]);

  if (!user) return null;

  const activeMessages = activeConv
    ? messages.filter((m) => m.conversationId === activeConv.id)
    : [];

  const activeOtherUser = activeConv
    ? users.find(
        (u) => u.id === activeConv.participantIds.find((id) => id !== user.id)
      )
    : null;
  const activeProp = activeConv?.propertyId
    ? properties.find((p) => p.id === activeConv.propertyId)
    : null;

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftText.trim() || !activeOtherUser) return;
    const convId = await sendMessage(
      activeOtherUser.id,
      draftText,
      activeConv?.propertyId
    );
    if (convId) setSelectedConvId(convId);
    setDraftText("");
  };

  return (
    <div className="grid h-[580px] grid-cols-1 overflow-hidden rounded-2xl border border-[#E8E6E1] bg-white md:grid-cols-12">
      {/* Left Conversation List */}
      <div className="flex flex-col border-b border-[#E8E6E1] md:col-span-4 md:border-b-0 md:border-r">
        <div className="border-b border-[#E8E6E1] p-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#777777]" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search conversations..."
              className="w-full rounded-xl border border-[#E8E6E1] bg-[#FAF9F6] py-2 pl-9 pr-3 text-xs focus:border-[#174C3C] focus:outline-none"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-[#E8E6E1]">
          {filteredConvs.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#777777]">
              No conversations yet.
            </div>
          ) : (
            filteredConvs.map((conv) => {
              const otherId = conv.participantIds.find((id) => id !== user.id);
              const other = users.find((u) => u.id === otherId);
              const prop = properties.find((p) => p.id === conv.propertyId);
              const convMsgs = messages.filter(
                (m) => m.conversationId === conv.id
              );
              const lastMsg = convMsgs[convMsgs.length - 1];
              const unread = convMsgs.filter(
                (m) => m.receiverId === user.id && !m.read
              ).length;
              const isSelected = activeConv?.id === conv.id;

              return (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => setSelectedConvId(conv.id)}
                  className={`flex w-full items-start gap-3 p-3.5 text-left transition ${
                    isSelected ? "bg-[#174C3C]/8" : "hover:bg-[#FAF9F6]"
                  }`}
                >
                  <SafeImage
                    src={other?.avatar || ""}
                    alt={other?.name || "User"}
                    className="h-10 w-10 shrink-0 rounded-full object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <p className="truncate text-sm font-semibold text-[#252525]">
                        {other?.name || "StayScape Member"}
                      </p>
                      {unread > 0 && (
                        <span className="flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-[#E99B5B] px-1 text-[10px] font-bold text-white">
                          {unread}
                        </span>
                      )}
                    </div>
                    {prop && (
                      <p className="truncate text-[11px] font-medium text-[#174C3C]">
                        {prop.title}
                      </p>
                    )}
                    <p className="mt-0.5 truncate text-xs text-[#777777]">
                      {lastMsg?.text || "Start chatting..."}
                    </p>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Right Chat Window */}
      <div className="flex flex-col md:col-span-8 min-h-0">
        {activeConv && activeOtherUser ? (
          <>
            <div className="flex items-center justify-between border-b border-[#E8E6E1] px-5 py-3.5">
              <div className="flex items-center gap-3">
                <SafeImage
                  src={activeOtherUser.avatar}
                  alt={activeOtherUser.name}
                  className="h-9 w-9 rounded-full object-cover"
                />
                <div>
                  <p className="text-sm font-semibold text-[#252525]">
                    {activeOtherUser.name}
                  </p>
                  <p className="text-xs text-[#777777]">
                    {activeProp ? activeProp.title : activeOtherUser.role}
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-[#FAF9F6] px-2.5 py-1 text-[11px] text-[#777777]">
                Local simulation
              </span>
            </div>

            <div className="flex-1 overflow-y-auto space-y-3 bg-[#FAF9F6]/60 p-5">
              {activeMessages.map((m) => {
                const isMine = m.senderId === user.id;
                return (
                  <div
                    key={m.id}
                    className={`flex flex-col ${
                      isMine ? "items-end" : "items-start"
                    }`}
                  >
                    <div
                      className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm shadow-2xs ${
                        isMine
                          ? "bg-[#174C3C] text-white rounded-br-xs"
                          : "bg-white border border-[#E8E6E1] text-[#252525] rounded-bl-xs"
                      }`}
                    >
                      {m.text}
                    </div>
                    <span className="mt-1 text-[10px] text-[#777777]">
                      {formatTimeAgo(m.createdAt)}
                    </span>
                  </div>
                );
              })}
            </div>

            <form
              onSubmit={handleSend}
              className="flex items-center gap-2 border-t border-[#E8E6E1] bg-white p-3.5"
            >
              <input
                type="text"
                value={draftText}
                onChange={(e) => setDraftText(e.target.value)}
                placeholder={`Message ${activeOtherUser.name}...`}
                className="flex-1 rounded-xl border border-[#E8E6E1] bg-[#FAF9F6] px-4 py-2.5 text-sm focus:border-[#174C3C] focus:outline-none"
              />
              <button
                type="submit"
                disabled={!draftText.trim()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#174C3C] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#113a2e] disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
                Send
              </button>
            </form>
          </>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
            <MessageSquare className="h-10 w-10 text-[#A8BBA0] mb-3" />
            <p className="text-sm font-semibold text-[#252525]">
              Select a conversation
            </p>
            <p className="mt-1 text-xs text-[#777777]">
              Message hosts from any property page to start a new thread.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
