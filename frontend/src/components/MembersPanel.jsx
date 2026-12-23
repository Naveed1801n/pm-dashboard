import { useState } from "react";
import api from "../api/axios";

const ROLE_LABELS = { owner: "Owner", admin: "Admin", member: "Member", viewer: "Viewer" };

export default function MembersPanel({ board, myRole, currentUserId, onClose, onChanged }) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("member");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const canManageMembers = myRole === "owner" || myRole === "admin";

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    setError("");
    try {
      await api.post(`/boards/${board._id}/members`, { email, role });
      setEmail("");
      setRole("member");
      onChanged();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to add member.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRoleChange = async (userId, newRole) => {
    try {
      await api.put(`/boards/${board._id}/members/${userId}`, { role: newRole });
      onChanged();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update role.");
    }
  };

  const handleRemove = async (userId) => {
    try {
      await api.delete(`/boards/${board._id}/members/${userId}`);
      onChanged();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to remove member.");
    }
  };

  // Whether the current viewer can manage a specific member row (mirrors backend rule:
  // admins cannot manage other admins, only the owner can)
  const canManageThisMember = (targetRole) => {
    if (myRole === "owner") return true;
    if (myRole === "admin") return targetRole !== "admin";
    return false;
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-card members-panel" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>Board members</h3>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>

        <div className="modal-body">
          <ul className="member-list">
            <li className="member-row">
              <span className="member-name">{board.owner.name} <span className="member-email">({board.owner.email})</span></span>
              <span className="role-badge role-badge-owner">Owner</span>
            </li>
            {board.members.map((m) => (
              <li className="member-row" key={m.user._id}>
                <span className="member-name">
                  {m.user.name} <span className="member-email">({m.user.email})</span>
                </span>
                {canManageMembers && canManageThisMember(m.role) ? (
                  <div className="member-controls">
                    <select
                      className="input select member-role-select"
                      value={m.role}
                      onChange={(e) => handleRoleChange(m.user._id, e.target.value)}
                    >
                      <option value="admin" disabled={myRole !== "owner"}>Admin</option>
                      <option value="member">Member</option>
                      <option value="viewer">Viewer</option>
                    </select>
                    <button className="btn btn-danger btn-sm" onClick={() => handleRemove(m.user._id)}>
                      Remove
                    </button>
                  </div>
                ) : (
                  <span className={`role-badge role-badge-${m.role}`}>{ROLE_LABELS[m.role]}</span>
                )}
              </li>
            ))}
          </ul>

          {canManageMembers && (
            <form className="add-member-form" onSubmit={handleAdd}>
              <input
                className="input"
                type="email"
                placeholder="Member's email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <select className="input select" value={role} onChange={(e) => setRole(e.target.value)}>
                <option value="admin" disabled={myRole !== "owner"}>Admin</option>
                <option value="member">Member</option>
                <option value="viewer">Viewer</option>
              </select>
              <button className="btn btn-primary" type="submit" disabled={submitting}>
                {submitting ? "Adding..." : "Add member"}
              </button>
            </form>
          )}

          {error && <p className="form-error">{error}</p>}
        </div>
      </div>
    </div>
  );
}
