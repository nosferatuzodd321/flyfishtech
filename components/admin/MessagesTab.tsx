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
  const [selectedUser, setSelectedUser] = useState<{
    id: number;
    name: string;
    email: string;
  } | null>(null);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [pendingPreview, setPendingPreview] = useState<string | null>(null);
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const { show } = useToast();

  const loadThreads = useCallback(async () => {
    const res = await fetch("/api/admin/messages");
    if (res.ok) {
      const d = await res.json();
      setThreads(d.threads);
      onThreadsChanged?.();
    }
    setLoadingThreads(false);
  }, [onThreadsChanged]);

  const loadThread = useCallback(async (userId: number) => {
    const res = await fetch(`/api/admin/messages/${userId}`);
    if (res.ok) {
      const d = await res.json();
      setMessages(d.messages);
      setSelectedUser(d.user);
    }
  }, []);

  useEffect(() => {
    loadThreads();
    const i = setInterval(loadThreads, 5000);
    return () => clearInterval(i);
  }, [loadThreads]);

  useEffect(() => {
    if (selectedId == null) {
      setMessages([]);
      setSelectedUser(null);
      return;
    }
    loadThread(selectedId);
    const i = setInterval(() => loadThread(selectedId), 4000);
    return () => clearInterval(i);
  }, [selectedId, loadThread]);

  useEffect(() => {
    if (scrollerRef.current) {
      scrollerRef.current.scrollTop = scrollerRef.current.scrollHeight;
    }
  }, [messages, pendingPreview]);

  // Clean up preview blob URL when it changes/unmounts.
  useEffect(() => {
    return () => {
      if (pendingPreview) URL.revokeObjectURL(pendingPreview);
    };
  }, [pendingPreview]);

  // Reset attachment when switching threads — easy to send to wrong user otherwise.
  useEffect(() => {
    clearAttachment();
    setText("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  function clearAttachment() {
    setPendingFile((cur) => {
      if (cur) {
        // intentional: we revoke via the preview effect
      }
      return null;
    });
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

  return (
    <div className="gradient-border rounded-2xl bg-bg-card overflow-hidden grid grid-cols-1 md:grid-cols-[300px_1fr] min-h-[520px]">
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
              className="flex-1 overflow-y-auto p-4 flex flex-col gap-2 min-h-[320px]"
            >
              {messages.length === 0 ? (
                <div className="flex-1 flex items-center justify-center text-sm text-gray-500">
                  No messages.
                </div>
              ) : (
                messages.map((m) => (
                  <div
                    key={m.id}
                    className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-sm leading-relaxed ${
                      m.sender === "admin"
                        ? "self-end bg-accent text-white rounded-br-md"
                        : "self-start bg-bg-raised border border-border text-gray-100 rounded-bl-md"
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
                    {m.body && (
                      <div className="whitespace-pre-wrap break-words">
                        {m.body}
                      </div>
                    )}
                    <div
                      className={`text-[10px] mt-1 ${
                        m.sender === "admin"
                          ? "text-white/70"
                          : "text-gray-500"
                      }`}
                    >
                      {m.sender === "admin" ? "You · " : ""}
                      {formatDate(m.created_at)}
                    </div>
                  </div>
                ))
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
