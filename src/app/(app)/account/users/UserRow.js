"use client";

import { useRef, useState } from "react";
import { updateUserRole, updateUserApproval, setUserActive } from "@/lib/actions";
import ResetPasswordForm from "./ResetPasswordForm";

export default function UserRow({ user, isSelf }) {
  const [showReset, setShowReset] = useState(false);
  const [showLogin, setShowLogin] = useState(false);
  const roleFormRef = useRef(null);
  const approvalFormRef = useRef(null);

  const boundUpdateRole = updateUserRole.bind(null, user.id);
  const boundSetActive = setUserActive.bind(null, user.id, !user.active);
  const boundUpdateApproval = updateUserApproval.bind(null, user.id);

  return (
    <div className="rounded-xl border border-line bg-white p-3 text-sm">
      <div className="flex items-center justify-between">
        <div>
          <p className="font-medium">{user.display_name}</p>
          {showLogin ? (
            <p className="font-mono text-xs text-muted">{user.username}</p>
          ) : (
            <button onClick={() => setShowLogin(true)} className="text-xs text-faint underline">
              Show login
            </button>
          )}
        </div>
        <span
          className={`rounded-full px-2 py-0.5 text-xs ${
            user.active ? "bg-good-bg text-good" : "bg-bad-bg text-bad"
          }`}
        >
          {user.active ? "Active" : "Deactivated"}
        </span>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <form ref={roleFormRef} action={boundUpdateRole}>
          <select
            name="role"
            defaultValue={user.role}
            disabled={isSelf}
            onChange={() => roleFormRef.current?.requestSubmit()}
            className="rounded-lg border border-line-strong px-2 py-1 text-xs disabled:opacity-40"
          >
            <option value="viewer">Viewer</option>
            <option value="stock_editor">Stock Editor</option>
            <option value="manager">Manager</option>
            <option value="admin">Admin</option>
          </select>
        </form>

        <form action={boundSetActive}>
          <button
            disabled={isSelf}
            className={`rounded-lg px-2 py-1 text-xs disabled:opacity-40 ${
              user.active ? "border border-red-200 text-bad" : "border border-green-200 text-good"
            }`}
          >
            {user.active ? "Deactivate" : "Reactivate"}
          </button>
        </form>

        <button
          onClick={() => setShowReset((v) => !v)}
          className="rounded-lg border border-line px-2 py-1 text-xs text-muted"
        >
          {showReset ? "Cancel" : "Reset password"}
        </button>
      </div>

      <form ref={approvalFormRef} action={boundUpdateApproval} className="mt-2">
        <label className="flex items-center gap-1.5 text-xs text-muted">
          <input
            type="checkbox"
            name="needs_approval"
            defaultChecked={user.needs_approval}
            onChange={() => approvalFormRef.current?.requestSubmit()}
          />
          Needs approval — their sales, holds, and transfers require an admin to approve
        </label>
      </form>

      {isSelf ? (
        <p className="mt-2 text-xs text-faint">You can&apos;t change your own role or deactivate yourself here.</p>
      ) : null}

      {showReset ? <ResetPasswordForm userId={user.id} /> : null}
    </div>
  );
}
