"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useToast } from "../Toast";
import { formatDate } from "@/lib/format";
import { compressImage } from "@/lib/image-compress";

type Thread = {
  user_id: number;
  name: string;
  email: string;
  last_body: string;
  last_at: string;
  last_sender: "user" | "admin";
};

type Message = {
  id: number;
  sender: "user" | "admin";
  body: string;
  attachment_path: string | null;
  created_at: string;
  edited_at: string | null;
};

type SelectedUser = {
  id: number;
  name: string;
  email: string;
  last_support_seen_at: string | null;
};

const MAX_BYTES = 3 * 1024 * 1024;
const ALLOWED_MIME = ["image/jpeg", "image/png", "image/webp", "image/gif"];

export default function MessagesTab({
  onThreadsChanged,
}: {
  onThreadsChanged?: () => void;
} = {}) {
  const [threads, setThreads] = useState<Thread[]>([]);
  const [loadingThreads, setLoadingThreads] = useState(true);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [selectedUser, setSelectedUser] = useState<SelectedUser | null>(null);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [pendingPreview, setPendingPreview] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<number | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editText, setEditText] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const editRef = useRef<HTMLTextAreaElement | null>(null);
  const { show } = useToast();

  const loadThreads = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/messages");
      if (res.ok) {
        const d = await res.json();
        if (Array.isArray(d.threads)) setThreads(d.threads);
        onThreadsChanged?.();
      }
    } catch {
      // Transient poll error — keep the current list.
    } finally {
      setLoadingThreads(false);
    }
  }, [onThreadsChanged]);

  const loadThread = useCallback(async (userId: number) => {
    try {
      const res = await fetch(`/api/admin/messages/${userId}`);
      if (res.ok) {
        const d = await res.json();
        setMessages(d.messages);
        setSelectedUser(d.user);
      }
    } catch {
      // Transient poll error — keep the current thread.
    }
  }, []);

  useEffect(() => {
    loadThreads();
    const i = setInterval(() => {
      if (typeof document !== "undefined" && document.hidden) return;
      loadThreads();
    }, 10000);
    return () => clearInterval(i);
  }, [loadThreads]);

  useEffect(() => {
    if (selectedId == null) {
      setMessages([]);
      setSelectedUser(null);
      return;
    }
    loadThread(selectedId);
    const i = setInterval(() => {
      if (typeof document !== "undefined" && document.hidden) return;
      loadThread(selectedId);
    }, 8000);
    return () => clearInterval(i);
  }, [selectedId, loadThread]);

  useEffect(() => {
    if (scrollerRef.current) {
      scrollerRef.current.scrollTop = scrollerRef.current.scrollHeight;
    }
  }, [messages, pendingPreview]);

  useEffect(() => {
    return () => {
      if (pendingPreview) URL.revokeObjectURL(pendingPreview);
    };
  }, [pendingPreview]);

  useEffect(() => {
    clearAttachment();
    setText("");
    setEditingId(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  useEffect(() => {
    if (editingId !== null && editRef.current) {
      editRef.current.focus();
      editRef.current.selectionStart = editRef.current.value.length;
    }
  }, [editingId]);

  function clearAttachment() {
    setPendingFile(null);
    setPendingPreview((p) => {
      if (p) URL.revokeObjectURL(p);
      return null;
    });
  }

  async function pickFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    if (!ALLOWED_MIME.includes(f.type)) {
      show("Only JPG, PNG, WebP, or GIF images are allowed.", "error");
      return;
    }
    if (f.size > MAX_BYTES * 4) {
      show("Image is too large.", "error");
      return;
    }
    try {
      const out =
        f.type === "image/gif" ? f : await compressImage(f, { maxDim: 1600, quality: 0.85 });
      if (out.size > MAX_BYTES) {
        show("Image is too large after compression.", "error");
        return;
      }
      if (pendingPreview) URL.revokeObjectURL(pendingPreview);
      setPendingFile(out);
      setPendingPreview(URL.createObjectURL(out));
    } catch {
      show("Could not read that image.", "error");
    }
  }

  async function send() {
    if (!selectedId) return;
    const body = text.trim();
    if ((!body && !pendingFile) || sending) return;
    setSending(true);
    try {
      let res: Response;
      if (pendingFile) {
        const form = new FormData();
        form.append("body", body);
        form.append("attachment", pendingFile);
        res = await fetch(`/api/admin/messages/${selectedId}`, {
          method: "POST",
          body: form,
        });
      } else {
        res = await fetch(`/api/admin/messages/${selectedId}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ body }),
        });
      }
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        show(d.error || "Failed to send", "error");
        return;
      }
      setText("");
      clearAttachment();
      await Promise.all([loadThread(selectedId), loadThreads()]);
    } finally {
      setSending(false);
    }
  }

  async function deleteMessage(msgId: number) {
    if (!selectedId || deletingId) return;
    if (!confirm("Delete this message? This can't be undone.")) return;
    setDeletingId(msgId);
    try {
      const res = await fetch(`/api/admin/messages/${selectedId}/${msgId}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        show(d.error || "Failed to delete", "error");
        return;
      }
      await Promise.all([loadThread(selectedId), loadThreads()]);
    } catch {
      show("Network error.", "error");
    } finally {
      setDeletingId(null);
    }
  }

  function startEdit(msg: Message) {
    setEditingId(msg.id);
    setEditText(msg.body);
  }

  function cancelEdit() {
    setEditingId(null);
    setEditText("");
  }

  async function saveEdit() {
    if (!selectedId || editingId == null) return;
    if (!editText.trim()) {
      show("Message cannot be empty", "error");
      return;
    }
    setSavingEdit(true);
    try {
      const res = await fetch(`/api/admin/messages/${selectedId}/${editingId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: editText.trim() }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        show(d.error || "Failed to save", "error");
        return;
      }
      setEditingId(null);
      setEditText("");
      await loadThread(selectedId);
    } finally {
      setSavingEdit(false);
    }
  }

  // Find the id of the last admin message that the user has seen, so we
  // can render the "Seen" tick only on that one (WhatsApp-style).
  const lastSeenAdminMsgId = (() => {
    const lss = selectedUser?.last_support_seen_at;
    if (!lss) return null;
    const seenTs = new Date(lss).getTime();
    let result: number | null = null;
    for (const m of messages) {
      if (m.sender === "admin" && new Date(m.created_at).getTime() <= seenTs) {
        result = m.id;
      }
    }
    return result;
  })();

  return (
    <div className="gradient-border rounded-2xl bg-bg-card overflow-hidden grid grid-cols-1 md:grid-cols-[300px_1fr] min-h-[520px]">
      {/* Thread list */}
      <aside className="border-b md:border-b-0 md:border-r border-border">
        <div className="px-4 py-3 border-b border-border">
          <div className="font-medium text-sm">Conversations</div>
          <div className="text-xs text-gray-500 mt-0.5">
            {threads.length} user{threads.length === 1 ? "" : "s"}
          </div>
        </div>
        <div className="max-h-[600px] overflow-y-auto">
          {loadingThreads ? (
            <div className="p-6 text-center text-sm text-gray-500">Loading...</div>
          ) : threads.length === 0 ? (
            <div className="p-6 text-center text-sm text-gray-500">
              No messages yet.
            </div>
          ) : (
            threads.map((t) => {
              const unread =
                t.last_sender === "user" && selectedId !== t.user_id;
              return (
                <button
                  key={t.user_id}
                  onClick={() => setSelectedId(t.user_id)}
                  className={`w-full text-left px-4 py-3 border-b border-border/60 last:border-0 transition-colors ${
                    selectedId === t.user_id
                      ? "bg-accent/10"
                      : "hover:bg-bg-hover"
                  }`}
                >
                  <div className="flex items-center gap-2 mb-1">
                    <div className="relative">
                      <div className="w-7 h-7 rounded-full bg-gradient-to-br from-accent to-accent-hover flex items-center justify-center text-[11px] font-semibold text-white">
                        {t.name.charAt(0).toUpperCase()}
                      </div>
                      {unread && (
                        <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-red-500 border border-bg-card" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div
                        className={`text-sm truncate ${
                          unread ? "font-semibold text-gray-100" : "font-medium"
                        }`}
                      >
                        {t.name}
                      </div>
                      <div className="text-[10px] text-gray-500 truncate">
                        {t.email}
                      </div>
                    </div>
                    <div className="text-[10px] text-gray-500 shrink-0">
                      {formatDate(t.last_at)}
                    </div>
                  </div>
                  <div
                    className={`text-xs truncate ${
                      unread ? "text-gray-200" : "text-gray-400"
                    }`}
                  >
                    {t.last_sender === "admin" && (
                      <span className="text-gray-500">You: </span>
                    )}
                    {t.last_body}
                  </div>
                </button>
              );
            })
          )}
        </div>
      </aside>

      {/* Chat pane */}
      <section className="flex flex-col min-h-[480px]">
        {selectedId == null || !selectedUser ? (
          <div className="flex-1 flex items-center justify-center text-sm text-gray-500 p-10 text-center">
            Select a conversation to view messages.
          </div>
        ) : (
          <>
            <div className="px-5 py-3 border-b border-border">
              <div className="font-medium text-sm">{selectedUser.name}</div>
              <div className="text-xs text-gray-500">{selectedUser.email}</div>
            </div>

            <div
              ref={scrollerRef}
              className="flex-1 overflow-y-auto p-4 flex flex-col gap-1 min-h-[320px]"
            >
              {messages.length === 0 ? (
                <div className="flex-1 flex items-center justify-center text-sm text-gray-500">
                  No messages.
                </div>
              ) : (
                messages.map((m) => {
                  const isAdmin = m.sender === "admin";
                  const isEditing = editingId === m.id;
                  const isHovered = hoveredId === m.id;

                  return (
                    <div
                      key={m.id}
                      className={`flex flex-col ${isAdmin ? "items-end" : "items-start"}`}
                      onMouseEnter={() => setHoveredId(m.id)}
                      onMouseLeave={() => setHoveredId(null)}
                    >
                      <div className={`flex items-end gap-1.5 max-w-[82%] ${isAdmin ? "flex-row-reverse" : "flex-row"}`}>
                        {/* Action buttons — visible on hover */}
                        <div
                          className={`flex gap-1 mb-1 transition-opacity ${
                            isHovered && !isEditing ? "opacity-100" : "opacity-0 pointer-events-none"
                          }`}
                        >
                          {isAdmin && (
                            <button
                              onClick={() => startEdit(m)}
                              className="p-1 rounded-md bg-bg-raised border border-border text-gray-400 hover:text-gray-100 hover:border-accent transition-colors"
                              title="Edit message"
                            >
                              <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none">
                                <path
                                  d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"
                                  stroke="currentColor"
                                  strokeWidth="2"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                />
                                <path
                                  d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"
                                  stroke="currentColor"
                                  strokeWidth="2"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                />
                              </svg>
                            </button>
                          )}
                          <button
                            onClick={() => deleteMessage(m.id)}
                            disabled={deletingId === m.id}
                            className="p-1 rounded-md bg-bg-raised border border-border text-gray-400 hover:text-red-400 hover:border-red-500/40 transition-colors disabled:opacity-40"
                            title="Delete message"
                          >
                            <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none">
                              <polyline
                                points="3 6 5 6 21 6"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                              <path
                                d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                              <path
                                d="M10 11v6M14 11v6"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                              />
                            </svg>
                          </button>
                        </div>

                        {/* Bubble */}
                        <div
                          className={`rounded-2xl px-3.5 py-2 text-sm leading-relaxed ${
                            isAdmin
                              ? "bg-accent text-white rounded-br-md"
                              : "bg-bg-raised border border-border text-gray-100 rounded-bl-md"
                          }`}
                        >
                          {m.attachment_path && (
                            <a
                              href={`/api/uploads/${m.attachment_path}`}
                              target="_blank"
                              rel="noreferrer noopener"
                              className="block mb-1.5"
                            >
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={`/api/uploads/${m.attachment_path}`}
                                alt="attachment"
                                loading="lazy"
                                className="rounded-lg max-h-56 max-w-full object-contain bg-black/20"
                              />
                            </a>
                          )}

                          {isEditing ? (
                            <div className="flex flex-col gap-2 min-w-[200px]">
                              <textarea
                                ref={editRef}
                                value={editText}
                                onChange={(e) => setEditText(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter" && !e.shiftKey) {
                                    e.preventDefault();
                                    saveEdit();
                                  }
                                  if (e.key === "Escape") cancelEdit();
                                }}
                                rows={2}
                                className="resize-none bg-white/10 border border-white/20 rounded-lg px-2.5 py-1.5 text-sm text-white placeholder-white/50 focus:outline-none focus:border-white/50 w-full"
                              />
                              <div className="flex gap-1.5 justify-end">
                                <button
                                  onClick={cancelEdit}
                                  className="px-2.5 py-1 rounded-md text-xs bg-white/10 hover:bg-white/20 text-white/80 transition-colors"
                                >
                                  Cancel
                                </button>
                                <button
                                  onClick={saveEdit}
                                  disabled={savingEdit}
                                  className="px-2.5 py-1 rounded-md text-xs bg-white/20 hover:bg-white/30 text-white font-medium disabled:opacity-50 transition-colors"
                                >
                                  {savingEdit ? "Saving…" : "Save"}
                                </button>
                              </div>
                            </div>
                          ) : (
                            m.body && (
                              <div className="whitespace-pre-wrap break-words">
                                {m.body}
                              </div>
                            )
                          )}

                          {!isEditing && (
                            <div
                              className={`text-[10px] mt-1 flex items-center gap-1 ${
                                isAdmin ? "text-white/60 justify-end" : "text-gray-500"
                              }`}
                            >
                              {isAdmin ? "You · " : ""}
                              {formatDate(m.created_at)}
                              {m.edited_at && (
                                <span className={isAdmin ? "text-white/40" : "text-gray-600"}>
                                  · edited
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Seen indicator — only on the last admin message the user has read */}
                      {isAdmin && m.id === lastSeenAdminMsgId && (
                        <div className="flex items-center gap-0.5 text-[10px] text-accent/70 mt-0.5 mr-0.5">
                          <svg viewBox="0 0 24 24" className="w-3 h-3" fill="none">
                            <path d="M20 6L9 17l-5-5" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                          <svg viewBox="0 0 24 24" className="w-3 h-3 -ml-1.5" fill="none">
                            <path d="M20 6L9 17l-5-5" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                          Seen
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            {pendingPreview && (
              <div className="mx-3 mb-2 flex items-center gap-2 p-2 rounded-lg border border-border bg-bg-raised">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={pendingPreview}
                  alt="preview"
                  className="w-12 h-12 rounded object-cover"
                />
                <div className="flex-1 min-w-0">
                  <div className="text-xs text-gray-300 truncate">
                    {pendingFile?.name ?? "image"}
                  </div>
                  <div className="text-[10px] text-gray-500">
                    {((pendingFile?.size ?? 0) / 1024).toFixed(0)} KB · ready
                  </div>
                </div>
                <button
                  onClick={clearAttachment}
                  className="p-1.5 rounded-md hover:bg-bg-hover text-gray-400 hover:text-gray-200"
                  aria-label="Remove attachment"
                >
                  <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none">
                    <path
                      d="M6 6l12 12M6 18L18 6"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                  </svg>
                </button>
              </div>
            )}

            <div className="border-t border-border p-3 flex items-end gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="p-2.5 rounded-lg border border-border bg-bg-raised hover:bg-bg-hover text-gray-300 transition-colors"
                aria-label="Attach image"
                title="Attach image"
              >
                <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none">
                  <path
                    d="M21 12.5L12.5 21a5 5 0 0 1-7-7l9-9a3.5 3.5 0 0 1 5 5l-9 9a2 2 0 0 1-3-3l8-8"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={pickFile}
                className="hidden"
              />
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    send();
                  }
                }}
                rows={2}
                placeholder="Reply to user..."
                className="flex-1 resize-none bg-bg-raised border border-border rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent"
              />
              <button
                onClick={send}
                disabled={sending || (!text.trim() && !pendingFile)}
                className="bg-accent hover:bg-accent-hover disabled:opacity-40 disabled:cursor-not-allowed px-4 py-2.5 rounded-lg text-white text-sm font-medium"
              >
                {sending ? "..." : "Send"}
              </button>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
