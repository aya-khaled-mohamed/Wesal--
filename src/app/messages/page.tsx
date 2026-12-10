"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Ban,
  CalendarClock,
  Check,
  Flag,
  MessageSquare,
  Paperclip,
  Send,
  ShieldCheck,
  X,
} from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { formatDateLocalized } from "@/lib/i18n";

interface ContactReqItem {
  id: string;
  status: string;
  message: string;
  proposedMeetingTime: string | null;
  createdAt: string;
  story: { id: string; trackingCode: string; title: string; area: { nameAr: string; nameEn: string } };
  journalist: { id: string; fullName: string; journalistProfile?: { mediaOrganization: string } };
  citizen: { id: string; fullName: string };
}

interface ConvItem {
  id: string;
  status: string;
  blockedById: string | null;
  updatedAt: string;
  unreadCount: number;
  story: { id: string; trackingCode: string; title: string; status: string };
  citizen: { id: string; fullName: string };
  journalist: { id: string; fullName: string; journalistProfile?: { mediaOrganization: string } };
  lastMessage: { content: string; createdAt: string } | null;
}

interface MsgItem {
  id: string;
  content: string;
  messageType: string;
  appointmentAt: string | null;
  appointmentLocation: string | null;
  createdAt: string;
  sender: { id: string; fullName: string; role: string };
  attachment: { id: string; originalName: string; mimeType: string } | null;
}

export default function MessagesPage() {
  const { locale, user, authLoading, refreshAuth, notify } = useApp();

  const [requests, setRequests] = useState<ContactReqItem[]>([]);
  const [conversations, setConversations] = useState<ConvItem[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [messages, setMessages] = useState<MsgItem[]>([]);
  const [activeConvStatus, setActiveConvStatus] = useState<string>("ACTIVE");

  // Compose state
  const [text, setText] = useState("");
  const [showAppt, setShowAppt] = useState(false);
  const [apptTime, setApptTime] = useState("");
  const [apptLocation, setApptLocation] = useState("");
  const [uploadingFile, setUploadingFile] = useState(false);
  const [sending, setSending] = useState(false);

  const loadInbox = useCallback(async () => {
    const [reqRes, convRes] = await Promise.all([
      fetch("/api/contact-requests"),
      fetch("/api/conversations"),
    ]);
    if (reqRes.ok) {
      const d = await reqRes.json();
      setRequests(d.requests ?? []);
    }
    if (convRes.ok) {
      const d = await convRes.json();
      const list: ConvItem[] = d.conversations ?? [];
      setConversations(list);
      setActiveConvId((prev) => prev || list[0]?.id || null);
    }
  }, []);

  const loadMessages = useCallback(async (convId: string) => {
    const res = await fetch(`/api/conversations/${convId}/messages`);
    if (res.ok) {
      const data = await res.json();
      setMessages(data.messages ?? []);
      setActiveConvStatus(data.conversation?.status ?? "ACTIVE");
      refreshAuth();
    }
  }, [refreshAuth]);

  useEffect(() => {
    if (user) loadInbox();
  }, [user, loadInbox]);

  useEffect(() => {
    if (activeConvId) loadMessages(activeConvId);
  }, [activeConvId, loadMessages]);

  const handleRequestAction = async (id: string, status: "ACCEPTED" | "DECLINED" | "CANCELLED") => {
    const res = await fetch(`/api/contact-requests/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    const data = await res.json();
    if (!res.ok) {
      notify(locale === "ar" ? data.errorAr || data.error : data.error, "error");
      return;
    }
    notify(
      status === "ACCEPTED"
        ? locale === "ar"
          ? "تم قبول طلب التواصل وفتح المحادثة الآمنة!"
          : "Request accepted and secure chat opened!"
        : locale === "ar"
          ? "تم تحديث حالة الطلب"
          : "Request updated",
      "success"
    );
    await loadInbox();
    if (data.conversation?.id) setActiveConvId(data.conversation.id);
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConvId || !text.trim()) return;
    setSending(true);
    try {
      const res = await fetch(`/api/conversations/${activeConvId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: text,
          messageType: showAppt ? "APPOINTMENT" : "TEXT",
          appointmentAt: showAppt && apptTime ? apptTime : null,
          appointmentLocation: showAppt && apptLocation ? apptLocation : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(locale === "ar" ? data.errorAr || data.error : data.error, "error");
        return;
      }
      setText("");
      setShowAppt(false);
      setApptTime("");
      setApptLocation("");
      await loadMessages(activeConvId);
      await loadInbox();
    } finally {
      setSending(false);
    }
  };

  const handleSendAttachment = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeConvId) return;
    setUploadingFile(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("purpose", "message");
      const upRes = await fetch("/api/uploads", { method: "POST", body: fd });
      const upData = await upRes.json();
      if (!upRes.ok) {
        notify(locale === "ar" ? upData.errorAr || upData.error : upData.error, "error");
        return;
      }
      await fetch(`/api/conversations/${activeConvId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: locale === "ar" ? `مرفق ملف: ${file.name}` : `Attached file: ${file.name}`,
          messageType: "FILE",
          attachmentId: upData.attachment.id,
        }),
      });
      await loadMessages(activeConvId);
      notify(locale === "ar" ? "تم إرسال الملف بأمان" : "File shared securely", "success");
    } finally {
      setUploadingFile(false);
      e.target.value = "";
    }
  };

  const handleToggleBlock = async () => {
    if (!activeConvId) return;
    const action = activeConvStatus === "BLOCKED" ? "UNBLOCK" : "BLOCK";
    const res = await fetch(`/api/conversations/${activeConvId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    if (res.ok) {
      notify(
        action === "BLOCK"
          ? locale === "ar"
            ? "تم حظر المحادثة"
            : "Conversation blocked"
          : locale === "ar"
            ? "تم رفع الحظر"
            : "Conversation unblocked",
        "info"
      );
      await loadMessages(activeConvId);
      await loadInbox();
    }
  };

  const handleReportConv = async () => {
    if (!activeConvId) return;
    const res = await fetch("/api/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        targetType: "MESSAGE",
        targetId: activeConvId,
        category: "HARASSMENT",
        subject: "بلاغ حول محادثة في مركز التواصل",
        description: "طلب مراجعة إدارية لمحادثة داخلية في مركز التواصل بمنصة وِصال.",
      }),
    });
    if (res.ok) {
      notify(locale === "ar" ? "تم إرسال البلاغ لفريق الإشراف" : "Conversation reported to moderation", "success");
    }
  };

  if (authLoading) {
    return <div className="wesal-container py-16 text-center text-sm">...</div>;
  }

  if (!user) {
    return (
      <div className="wesal-container py-16 max-w-md text-center">
        <div className="wesal-card p-8 space-y-4">
          <MessageSquare className="mx-auto h-10 w-10 text-wesal-petrol" />
          <h1 className="font-display text-xl font-extrabold text-wesal-petrol-deep">
            {locale === "ar" ? "مركز التواصل الآمن" : "Secure Messaging Center"}
          </h1>
          <p className="text-xs text-wesal-charcoal-muted">
            {locale === "ar" ? "يرجى تسجيل الدخول للوصول إلى محادثاتك وطلبات التواصل." : "Please sign in to access your conversations."}
          </p>
          <Link href="/auth/login" className="wesal-btn-primary w-full">
            {locale === "ar" ? "تسجيل الدخول" : "Sign In"}
          </Link>
        </div>
      </div>
    );
  }

  const activeConv = conversations.find((c) => c.id === activeConvId) ?? null;
  const pendingRequests = requests.filter((r) => r.status === "PENDING");

  return (
    <div className="wesal-container py-8 sm:py-10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-wesal-petrol-deep">
            {locale === "ar" ? "مركز التواصل والمحادثات الآمنة" : "Secure Messaging & Contact Center"}
          </h1>
          <p className="text-xs text-wesal-charcoal-muted">
            {locale === "ar"
              ? "إدارة طلبات التواصل، المحادثات الموثقة، جدولة اللقاءات الميدانية، ومشاركة المستندات بسرية."
              : "Manage contact requests, encrypted citizen-journalist chats, appointments, and private files."}
          </p>
        </div>
      </div>

      {/* Pending Contact Requests Banner */}
      {pendingRequests.length > 0 && (
        <div className="wesal-card p-5 border-wesal-orange/60 bg-amber-50/40 space-y-3">
          <h2 className="text-sm font-extrabold text-wesal-petrol-deep">
            {locale === "ar"
              ? `طلبات تواصل قيد الانتظار (${pendingRequests.length})`
              : `Pending Contact Requests (${pendingRequests.length})`}
          </h2>
          <div className="grid gap-3 md:grid-cols-2">
            {pendingRequests.map((req) => (
              <div key={req.id} className="rounded-xl border border-wesal-border bg-white p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2 text-xs">
                  <div>
                    <p className="font-bold text-wesal-petrol">{req.story.title}</p>
                    <p className="text-wesal-charcoal-muted mt-0.5">
                      {user.role === "CITIZEN"
                        ? `${req.journalist.fullName} — ${req.journalist.journalistProfile?.mediaOrganization ?? ""}`
                        : req.citizen.fullName}
                    </p>
                  </div>
                  <span className="font-mono text-[10px] text-wesal-gold-dark">{req.story.trackingCode}</span>
                </div>
                <p className="text-xs leading-relaxed text-wesal-charcoal/90 bg-wesal-ivory rounded-lg p-2.5">
                  {req.message}
                </p>
                <div className="flex flex-wrap gap-2">
                  {user.role === "CITIZEN" ? (
                    <>
                      <button
                        type="button"
                        onClick={() => handleRequestAction(req.id, "ACCEPTED")}
                        className="wesal-btn-primary text-xs py-1.5 px-3"
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span>{locale === "ar" ? "قبول وبدء المحادثة" : "Accept & Chat"}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRequestAction(req.id, "DECLINED")}
                        className="wesal-btn-outline text-xs py-1.5 px-3 border-red-200 text-red-700"
                      >
                        <X className="h-3.5 w-3.5" />
                        <span>{locale === "ar" ? "رفض" : "Decline"}</span>
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleRequestAction(req.id, "CANCELLED")}
                      className="wesal-btn-outline text-xs py-1.5 px-3"
                    >
                      {locale === "ar" ? "إلغاء الطلب" : "Cancel Request"}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Main Chat Layout */}
      <div className="grid gap-5 lg:grid-cols-12 min-h-[540px]">
        {/* Conversations List */}
        <div className="lg:col-span-4 wesal-card p-4 flex flex-col">
          <h2 className="text-xs font-extrabold text-wesal-petrol mb-3 px-1">
            {locale === "ar" ? `المحادثات (${conversations.length})` : `Conversations (${conversations.length})`}
          </h2>

          {conversations.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center p-6 text-center text-xs text-wesal-charcoal-muted">
              <MessageSquare className="h-8 w-8 text-wesal-gold mb-2" />
              <p>
                {locale === "ar"
                  ? "لا توجد محادثات نشطة بعد. تبدأ المحادثة تلقائياً عند قبول طلب التواصل."
                  : "No active conversations yet. Conversations open once a contact request is accepted."}
              </p>
            </div>
          ) : (
            <div className="space-y-2 overflow-y-auto">
              {conversations.map((c) => {
                const selected = c.id === activeConvId;
                const peerName =
                  user.id === c.citizen.id ? c.journalist.fullName : c.citizen.fullName;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setActiveConvId(c.id)}
                    className={`w-full rounded-xl border p-3.5 text-start transition-all ${
                      selected
                        ? "border-wesal-petrol bg-wesal-petrol/10"
                        : "border-wesal-border bg-white hover:bg-wesal-ivory"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-bold text-wesal-charcoal">
                        {peerName}
                      </span>
                      {c.unreadCount > 0 && (
                        <span className="rounded-full bg-wesal-orange px-2 py-0.5 text-[10px] font-extrabold text-wesal-charcoal">
                          {c.unreadCount}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 truncate text-[11px] font-semibold text-wesal-petrol">
                      {c.story.title}
                    </p>
                    {c.lastMessage && (
                      <p className="mt-1 truncate text-xs text-wesal-charcoal-muted">
                        {c.lastMessage.content}
                      </p>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Active Chat Thread */}
        <div className="lg:col-span-8 wesal-card flex flex-col overflow-hidden">
          {!activeConv ? (
            <div className="flex-1 flex items-center justify-center p-10 text-sm text-wesal-charcoal-muted">
              {locale === "ar" ? "اختر محادثة من القائمة لعرض الرسائل." : "Select a conversation to view messages."}
            </div>
          ) : (
            <>
              {/* Thread Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-wesal-border bg-wesal-ivory p-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-display text-sm font-extrabold text-wesal-petrol-deep">
                      {user.id === activeConv.citizen.id
                        ? activeConv.journalist.fullName
                        : activeConv.citizen.fullName}
                    </h3>
                    <ShieldCheck className="h-4 w-4 text-wesal-palm" />
                  </div>
                  <p className="text-xs text-wesal-charcoal-muted">
                    {activeConv.story.trackingCode} • {activeConv.story.title}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleToggleBlock}
                    className="inline-flex items-center gap-1 rounded-lg border border-wesal-border bg-white px-2.5 py-1.5 text-xs font-semibold text-wesal-charcoal hover:border-red-300 hover:text-red-700"
                  >
                    <Ban className="h-3.5 w-3.5" />
                    <span>
                      {activeConvStatus === "BLOCKED"
                        ? locale === "ar"
                          ? "رفع الحظر"
                          : "Unblock"
                        : locale === "ar"
                          ? "حظر"
                          : "Block"}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={handleReportConv}
                    className="inline-flex items-center gap-1 rounded-lg border border-wesal-border bg-white px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                  >
                    <Flag className="h-3.5 w-3.5" />
                    <span>{locale === "ar" ? "إبلاغ" : "Report"}</span>
                  </button>
                </div>
              </div>

              {/* Messages Stream */}
              <div className="flex-1 space-y-3 overflow-y-auto p-5 max-h-[420px] bg-[#FAF8F3]">
                {messages.map((m) => {
                  const isMine = m.sender.id === user.id;
                  return (
                    <div
                      key={m.id}
                      className={`flex flex-col ${isMine ? "items-end" : "items-start"}`}
                    >
                      <div
                        className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm shadow-sm ${
                          isMine
                            ? "bg-wesal-petrol text-white"
                            : "border border-wesal-border bg-white text-wesal-charcoal"
                        }`}
                      >
                        <p className={`text-[10px] font-bold mb-1 ${isMine ? "text-wesal-gold-light" : "text-wesal-petrol"}`}>
                          {m.sender.fullName}
                        </p>

                        {m.messageType === "APPOINTMENT" && (
                          <div
                            className={`mb-2 rounded-xl p-2.5 text-xs ${
                              isMine ? "bg-white/15" : "bg-amber-50 border border-amber-200 text-amber-950"
                            }`}
                          >
                            <div className="flex items-center gap-1.5 font-extrabold">
                              <CalendarClock className="h-4 w-4 text-wesal-orange" />
                              <span>{locale === "ar" ? "موعد لقاء ميداني مقترح" : "Scheduled Appointment"}</span>
                            </div>
                            {m.appointmentAt && (
                              <p className="mt-1">{new Date(m.appointmentAt).toLocaleString(locale === "ar" ? "ar-EG" : "en-GB")}</p>
                            )}
                            {m.appointmentLocation && <p className="mt-0.5">{m.appointmentLocation}</p>}
                          </div>
                        )}

                        <p className="whitespace-pre-line leading-relaxed">{m.content}</p>

                        {m.attachment && (
                          <a
                            href={`/api/files/${m.attachment.id}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`mt-2 inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold underline ${
                              isMine ? "bg-white/15 text-white" : "bg-wesal-ivory text-wesal-petrol"
                            }`}
                          >
                            <Paperclip className="h-3.5 w-3.5" />
                            <span>{m.attachment.originalName}</span>
                          </a>
                        )}

                        <span className={`mt-1.5 block text-[10px] ${isMine ? "text-white/70" : "text-wesal-charcoal-muted"}`}>
                          {formatDateLocalized(m.createdAt, locale)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Composer */}
              {activeConvStatus === "BLOCKED" ? (
                <div className="border-t border-wesal-border bg-red-50 p-4 text-center text-xs font-bold text-red-800">
                  {locale === "ar" ? "هذه المحادثة محظورة حالياً ولا يمكن إرسال رسائل." : "This conversation is blocked."}
                </div>
              ) : (
                <form onSubmit={handleSendMessage} className="border-t border-wesal-border bg-white p-4 space-y-3">
                  {showAppt && (
                    <div className="grid gap-2 sm:grid-cols-2 rounded-xl border border-wesal-gold/60 bg-wesal-ivory p-3">
                      <input
                        type="datetime-local"
                        value={apptTime}
                        onChange={(e) => setApptTime(e.target.value)}
                        className="wesal-input text-xs"
                        required
                      />
                      <input
                        type="text"
                        value={apptLocation}
                        onChange={(e) => setApptLocation(e.target.value)}
                        placeholder={locale === "ar" ? "مكان اللقاء المقترح في قنا..." : "Meeting location..."}
                        className="wesal-input text-xs"
                        required
                      />
                    </div>
                  )}

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowAppt((v) => !v)}
                      className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${
                        showAppt
                          ? "border-wesal-orange bg-wesal-orange/20 text-wesal-charcoal"
                          : "border-wesal-border bg-wesal-ivory text-wesal-petrol"
                      }`}
                      title={locale === "ar" ? "جدولة موعد" : "Schedule Appointment"}
                    >
                      <CalendarClock className="h-4 w-4" />
                    </button>

                    <label
                      className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-wesal-border bg-wesal-ivory text-wesal-petrol hover:bg-wesal-ivory-warm"
                      title={locale === "ar" ? "إرفاق ملف" : "Attach File"}
                    >
                      <Paperclip className="h-4 w-4" />
                      <input type="file" onChange={handleSendAttachment} disabled={uploadingFile} className="hidden" />
                    </label>

                    <input
                      type="text"
                      value={text}
                      onChange={(e) => setText(e.target.value)}
                      placeholder={locale === "ar" ? "اكتب رسالتك الآمنة هنا..." : "Write a secure message..."}
                      className="wesal-input flex-1"
                    />

                    <button type="submit" disabled={sending || !text.trim()} className="wesal-btn-primary px-4">
                      <Send className="h-4 w-4" />
                    </button>
                  </div>
                </form>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
