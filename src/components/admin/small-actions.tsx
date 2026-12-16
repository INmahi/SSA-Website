"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { setMessageHandled, setUserRole } from "@/app/admin-actions";
import type { Role } from "@/lib/types";

export function HandledToggle({ id, handled }: { id: string; handled: boolean }) {
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => start(async () => { await setMessageHandled(id, !handled); router.refresh(); })}
      className={`flex items-center gap-1.5 border px-2.5 py-1 text-[12px] ${handled ? "border-line text-mute" : "border-ink hover:bg-ink hover:text-paper"}`}
    >
      {pending && <span className="spinner" style={{ width: 10, height: 10 }} />}
      {handled ? "Mark as unread" : "Mark as done"}
    </button>
  );
}

export function RoleSelect({ id, role, disabled }: { id: string; role: Role; disabled?: boolean }) {
  const [value, setValue] = useState(role);
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <span className="flex items-center gap-2">
      <select
        value={value}
        disabled={disabled || pending}
        onChange={(e) => {
          const next = e.target.value as Role;
          const prev = value;
          setValue(next);
          start(async () => {
            const res = await setUserRole(id, next);
            if (!res.ok) {
              setValue(prev);
              setErr(res.error);
            } else setErr(null);
          });
        }}
        className="h-9 border border-line bg-card px-2 text-[13px]"
        aria-label="Role"
      >
        <option value="member">Member (writer)</option>
        <option value="reviewer">Reviewer</option>
        <option value="admin">Admin</option>
      </select>
      {pending && <span className="spinner" />}
      {err && <span className="text-[12px] text-signal">{err}</span>}
    </span>
  );
}
