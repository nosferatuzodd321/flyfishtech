"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { formatDate, formatUsd } from "@/lib/format";
import UserDetailPanel from "./UserDetailPanel";
import CreateUserModal from "./CreateUserModal";

type UserRow = {
  id: number;
  name: string;
  email: string;
  balance: number;
  created_at: string;
  active_trades: number;
  is_blocked: number;
};

type SortKey = "newest" | "oldest" | "name" | "balance_desc" | "balance_asc";

export default function UsersTab() {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [sort, setSort] = useState<SortKey>("newest");
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const LIMIT = 50;

  const load = useCallback(
    async (p: number, q: string, s: SortKey) => {
      setLoading(true);
      const params = new URLSearchParams({
        page: String(p),
        limit: String(LIMIT),
        sort: s,
      });
      if (q) params.set("search", q);
      const res = await fetch(`/api/admin/users?${params}`);
      if (res.ok) {
        const d = await res.json();
        setUsers(d.users);
        setTotal(d.total);
        setPages(d.pages);
      }
      setLoading(false);
    },
    [],
  );

  useEffect(() => {
    load(page, debouncedQuery, sort);
  }, [load, page, debouncedQuery, sort]);

  function handleQueryChange(v: string) {
    setQuery(v);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setPage(1);
      setDebouncedQuery(v);
    }, 350);
  }

  function handleSortChange(s: SortKey) {
    setSort(s);
    setPage(1);
  }

  function exportCsv() {
    const rows = [
      ["ID", "Name", "Email", "Balance", "Created"],
      ...users.map((u) => [
        String(u.id),
        u.name,
        u.email,
        u.balance.toFixed(2),
        u.created_at,
      ]),
    ];
    const csv = rows
      .map((r) =>
        r
          .map((cell) => {
            const s = String(cell ?? "");
            return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
          })
          .join(","),
      )
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `flyfishtech-users-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  return (
    <>
      <div className="gradient-border rounded-2xl bg-bg-card overflow-hidden">
        <div className="px-5 py-4 border-b border-border flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <div>
              <div className="font-medium">Users</div>
              <div className="text-xs text-gray-500 mt-0.5">
                {total} user{total === 1 ? "" : "s"}
                {debouncedQuery ? " · filtered" : ""}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setCreateOpen(true)}
                className="text-xs px-3 py-1.5 rounded-lg bg-accent hover:bg-accent-hover text-white inline-flex items-center gap-1.5"
              >
                <svg viewBox="0 0 24 24" fill="none" className="w-3.5 h-3.5">
                  <path
                    d="M12 5v14M5 12h14"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </svg>
                Create user
              </button>
              <button
                onClick={exportCsv}
                className="text-xs px-3 py-1.5 rounded-lg bg-bg-raised border border-border hover:bg-bg-hover text-gray-200 inline-flex items-center gap-1.5"
              >
                <svg viewBox="0 0 24 24" fill="none" className="w-3.5 h-3.5">
                  <path
                    d="M12 3v12m0 0l-4-4m4 4l4-4M5 21h14"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                Export CSV
              </button>
              <button
                onClick={() => load(page, debouncedQuery, sort)}
                className="text-xs px-3 py-1.5 rounded-lg bg-bg-raised border border-border hover:bg-bg-hover"
              >
                Refresh
              </button>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <svg
                className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500"
                viewBox="0 0 24 24"
                fill="none"
              >
                <circle
                  cx="11"
                  cy="11"
                  r="7"
                  stroke="currentColor"
                  strokeWidth="2"
                />
                <path
                  d="M20 20l-3.5-3.5"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
              <input
                type="text"
                value={query}
                onChange={(e) => handleQueryChange(e.target.value)}
                placeholder="Search by name or email..."
                className="w-full bg-bg-raised border border-border rounded-lg pl-9 pr-3 py-2 text-sm placeholder-gray-500 focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent"
              />
              {query && (
                <button
                  onClick={() => handleQueryChange("")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded text-gray-500 hover:text-gray-200 hover:bg-bg-hover"
                  aria-label="Clear search"
                >
                  <svg viewBox="0 0 24 24" fill="none" className="w-3.5 h-3.5">
                    <path
                      d="M6 6l12 12M6 18L18 6"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                  </svg>
                </button>
              )}
            </div>
            <select
              value={sort}
              onChange={(e) => handleSortChange(e.target.value as SortKey)}
              className="bg-bg-raised border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent"
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="name">Name (A–Z)</option>
              <option value="balance_desc">Balance (high → low)</option>
              <option value="balance_asc">Balance (low → high)</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="p-10 text-center text-gray-500 text-sm">Loading...</div>
        ) : total === 0 && !debouncedQuery ? (
          <div className="p-10 text-center text-gray-500 text-sm">
            No users registered yet.
          </div>
        ) : users.length === 0 ? (
          <div className="p-10 text-center text-gray-500 text-sm">
            No users match &ldquo;{query}&rdquo;.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wider text-gray-500 border-b border-border">
                  <th className="px-5 py-3 font-medium">User</th>
                  <th className="px-5 py-3 font-medium">Email</th>
                  <th className="px-5 py-3 font-medium">Joined</th>
                  <th className="px-5 py-3 font-medium text-right">Balance</th>
                  <th className="px-5 py-3 font-medium w-20" />
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr
                    key={u.id}
                    onClick={() => setSelectedId(u.id)}
                    className="border-b border-border/60 last:border-0 hover:bg-bg-hover/60 transition-colors cursor-pointer"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <Avatar name={u.name} />
                        <div className="flex items-center gap-2 min-w-0 flex-wrap">
                          <div
                            className={`font-medium truncate ${
                              u.is_blocked ? "text-gray-400 line-through" : ""
                            }`}
                          >
                            {u.name}
                          </div>
                          {u.is_blocked ? (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-red-500/15 text-red-400 border border-red-500/40 text-[10px] font-semibold uppercase tracking-wider whitespace-nowrap">
                              Suspended
                            </span>
                          ) : (
                            u.active_trades > 0 && (
                              <span
                                title={`${u.active_trades} open trade${u.active_trades === 1 ? "" : "s"}`}
                                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-accent/15 text-accent border border-accent/30 text-[10px] font-semibold uppercase tracking-wider whitespace-nowrap"
                              >
                                <span className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />
                                {u.active_trades} active
                              </span>
                            )
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-gray-400">{u.email}</td>
                    <td className="px-5 py-4 text-gray-500 text-xs">
                      {formatDate(u.created_at)}
                    </td>
                    <td className="px-5 py-4 text-right font-semibold">
                      {formatUsd(u.balance)}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <span className="text-xs text-accent">Manage →</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {pages > 1 && (
          <div className="px-5 py-3 border-t border-border flex items-center justify-between text-xs text-gray-500">
            <span>
              Page {page} of {pages} · {total} total
            </span>
            <div className="flex items-center gap-1">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-2.5 py-1 rounded bg-bg-raised border border-border hover:bg-bg-hover disabled:opacity-40 disabled:cursor-not-allowed"
              >
                ← Prev
              </button>
              <button
                disabled={page >= pages}
                onClick={() => setPage((p) => Math.min(pages, p + 1))}
                className="px-2.5 py-1 rounded bg-bg-raised border border-border hover:bg-bg-hover disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Next →
              </button>
            </div>
          </div>
        )}
      </div>

      <UserDetailPanel
        userId={selectedId}
        onClose={() => setSelectedId(null)}
        onChanged={() => load(page, debouncedQuery, sort)}
      />

      <CreateUserModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={() => {
          setCreateOpen(false);
          setPage(1);
          load(1, debouncedQuery, sort);
        }}
      />
    </>
  );
}

function Avatar({ name }: { name: string }) {
  const initial = name.charAt(0).toUpperCase();
  return (
    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-accent to-accent-hover flex items-center justify-center text-xs font-semibold text-white">
      {initial}
    </div>
  );
}
