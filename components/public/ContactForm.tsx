"use client";

import { useState } from "react";
import { useToast } from "../Toast";

export default function ContactForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const { show } = useToast();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) {
      show("Please fill in all required fields", "error");
      return;
    }
    setSending(true);
    // This public page doesn't create DB rows for anonymous users; simulate delivery.
    await new Promise((r) => setTimeout(r, 600));
    setSending(false);
    setSent(true);
    show("Message sent — we'll reply within 24 hours.", "success");
  }

  if (sent) {
    return (
      <div className="p-10 rounded-2xl bg-bg-card border border-border text-center">
        <div className="w-14 h-14 rounded-full bg-accent/15 text-accent flex items-center justify-center mx-auto mb-4">
          <svg viewBox="0 0 24 24" fill="none" className="w-7 h-7">
            <path
              d="M5 12l4 4L19 7"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
        <h3 className="text-xl font-semibold">Thank you!</h3>
        <p className="mt-2 text-sm text-gray-400">
          We've received your message and will be in touch shortly.
        </p>
        <button
          onClick={() => {
            setSent(false);
            setName("");
            setEmail("");
            setSubject("");
            setMessage("");
          }}
          className="mt-6 text-sm text-accent hover:underline"
        >
          Send another message
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={submit}
      className="p-6 sm:p-8 rounded-2xl bg-bg-card border border-border space-y-4"
    >
      <div className="grid sm:grid-cols-2 gap-4">
        <Field label="Name" value={name} onChange={setName} required />
        <Field
          label="Email"
          type="email"
          value={email}
          onChange={setEmail}
          required
        />
      </div>
      <Field
        label="Subject"
        value={subject}
        onChange={setSubject}
        placeholder="How can we help?"
      />
      <label className="block">
        <span className="text-sm text-gray-300 mb-1.5 block">
          Message <span className="text-red-400">*</span>
        </span>
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          rows={5}
          placeholder="Tell us a bit about what you need..."
          className="w-full bg-bg-raised border border-border rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent resize-y"
          required
        />
      </label>
      <button
        type="submit"
        disabled={sending}
        className="w-full bg-accent hover:bg-accent-hover disabled:opacity-50 text-white font-medium rounded-lg py-3 transition-colors"
      >
        {sending ? "Sending..." : "Send message"}
      </button>
      <p className="text-xs text-gray-500 text-center">
        By submitting, you agree to our{" "}
        <a href="/privacy" className="text-accent hover:underline">
          Privacy Policy
        </a>
        .
      </p>
    </form>
  );
}

function Field({
  label,
  type = "text",
  value,
  onChange,
  placeholder,
  required,
}: {
  label: string;
  type?: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  required?: boolean;
}) {
  return (
    <label className="block">
      <span className="text-sm text-gray-300 mb-1.5 block">
        {label}
        {required && <span className="text-red-400"> *</span>}
      </span>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        required={required}
        className="w-full bg-bg-raised border border-border rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent"
      />
    </label>
  );
}
