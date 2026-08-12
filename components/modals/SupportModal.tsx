"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Modal from "../Modal";
import { useToast } from "../Toast";
import { formatDate } from "@/lib/format";
import { compressImage } from "@/lib/image-compress";

type Message = {
  id: number;
  sender: "user" | "admin";
  body: string;
  attachment_path: string | null;
  created_at: string;
};

const MAX_BYTES = 3 * 1024 * 1024;
const ALLOWED_MIME = ["image/jpeg", "image/png", "image/webp", "image/gif"];

export default function SupportModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [pendingPreview, setPendingPreview] = useState<string | null>(null);
  const { show } = useToast();
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/messages");
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.messages)) setMessages(data.messages);
      }
    } catch {
      // Transient error — keep the current thread.
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    load().finally(() => setLoading(false));
    const i = setInterval(() => {
      if (typeof document !== "undefined" && document.hidden) return;
      load();
    }, 8000);
    return () => clearInterval(i);
  }, [open, load]);

  useEffect(() => {
    if (scrollerRef.current) {
      scrollerRef.current.scrollTop = scrollerRef.current.scrollHeight;
    }
  }, [messages, pendingPreview]);

  // Free the object URL when preview changes/unmounts so we don't leak.
  useEffect(() => {
    return () => {
      if (pendingPreview) URL.revokeObjectURL(pendingPreview);
    };
  }, [pendingPreview]);

  async function pickFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    if (!ALLOWED_MIME.includes(f.type)) {
      show("Only JPG, PNG, WebP, or GIF images are allowed.", "error");
      return;
    }
    if (f.size > MAX_BYTES * 4) {
      // Hard upper bound before compression — reject obvious abuse.
      show("Image is too large.", "error");
      return;
    }
    try {
      // Compress on the client so we don't waste bandwidth/disk on the server.
      // GIFs are passed through to preserve animation.
      const out =
        f.type === "image/gif" ? f : await compressImage(f, { maxDim: 1600, quality: 0.85 });
      if (out.size > MAX_BYTES) {
        show("Image is too large after compression. Try a smaller one.", "error");
        return;
      }
      if (pendingPreview) URL.revokeObjectURL(pendingPreview);
      setPendingFile(out);
      setPendingPreview(URL.createObjectURL(out));
    } catch (err) {
      show("Could not read that image.", "error");
    }
  }

  function clearAttachment() {
    if (pendingPreview) URL.revokeObjectURL(pendingPreview);
    setPendingFile(null);
    setPendingPreview(null);
  }

  async function send() {
    const body = text.trim();
    if ((!body && !pendingFile) || sending) return;
    setSending(true);
    try {
      let res: Response;
      if (pendingFile) {
        const form = new FormData();
        form.append("body", body);
        form.append("attachment", pendingFile);
        res = await fetch("/api/messages", { method: "POST", body: form });
      } else {
        res = await fetch("/api/messages", {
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
      await load();
    } finally {
      setSending(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Support"
      widthClass="max-w-lg"
    >
      <div className="text-sm text-gray-400 mb-3">
        Chat with our support team. Include screenshots if it helps.
      </div>

      <div
        ref={scrollerRef}
        className="bg-bg rounded-xl border border-border p-3 h-72 overflow-y-auto flex flex-col gap-2 mb-3"
      >
        {loading && messages.length === 0 ? (
          <div className="flex-1 flex items-center justify-center text-sm text-gray-500">
            Loading...
          </div>
        ) : messages.length === 0 ? (
          <div className="flex-1 flex items-center justify-center text-sm text-gray-500 text-center px-4">
            No messages yet.
          </div>
        ) : (
          messages.map((m) => (
            <div
              key={m.id}
              className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-sm leading-relaxed ${
                m.sender === "user"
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
                <div className="whitespace-pre-wrap break-words">{m.body}</div>
              )}
              <div
                className={`text-[10px] mt-1 ${
                  m.sender === "user" ? "text-white/70" : "text-gray-500"
                }`}
              >
                {m.sender === "admin" ? "Support · " : ""}
                {formatDate(m.created_at)}
              </div>
            </div>
          ))
        )}
      </div>

      {pendingPreview && (
        <div className="mb-2 flex items-center gap-2 p-2 rounded-lg border border-border bg-bg-raised">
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
              {((pendingFile?.size ?? 0) / 1024).toFixed(0)} KB · ready to send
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

      <div className="flex items-end gap-2">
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
          placeholder="Type your message..."
          className="flex-1 resize-none bg-bg-raised border border-border rounded-lg px-3.5 py-2.5 text-sm text-gray-100 placeholder-gray-500 focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent"
        />
        <button
          onClick={send}
          disabled={sending || (!text.trim() && !pendingFile)}
          className="bg-accent hover:bg-accent-hover disabled:opacity-40 disabled:cursor-not-allowed px-4 py-2.5 rounded-lg text-white text-sm font-medium transition-colors"
        >
          {sending ? "..." : "Send"}
        </button>
      </div>
    </Modal>
  );
}
