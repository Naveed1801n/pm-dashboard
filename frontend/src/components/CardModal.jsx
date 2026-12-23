import { useEffect, useState } from "react";
import api from "../api/axios";

export default function CardModal({ cardId, board, canEdit, onClose, onUpdated, onDeleted }) {
  const [card, setCard] = useState(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [assignees, setAssignees] = useState([]);
  const [labels, setLabels] = useState([]);
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const allMembers = board
    ? [board.owner, ...board.members.map((m) => m.user)].filter(Boolean)
    : [];

  useEffect(() => {
    const found = board?.cards?.find((c) => c._id === cardId);
    if (found) {
      setCard(found);
      setTitle(found.title);
      setDescription(found.description || "");
      setDueDate(found.dueDate ? found.dueDate.slice(0, 10) : "");
      setAssignees((found.assignees || []).map((a) => a._id || a));
      setLabels(found.labels || []);
    }
    fetchComments();
  }, [cardId]);

  const fetchComments = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/cards/${cardId}/comments`);
      setComments(res.data.data);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load comments.");
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    try {
      const res = await api.put(`/cards/${cardId}`, {
        title,
        description,
        dueDate: dueDate || null,
        assignees,
        labels,
      });
      onUpdated(res.data.data);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update card.");
    }
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/cards/${cardId}`);
      onDeleted(cardId);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete card.");
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    try {
      const res = await api.post(`/cards/${cardId}/comments`, { text: newComment });
      setComments((prev) => [...prev, res.data.data]);
      setNewComment("");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to add comment.");
    }
  };

  const toggleLabel = (label) => {
    setLabels((prev) => (prev.includes(label) ? prev.filter((l) => l !== label) : [...prev, label]));
  };

  const toggleAssignee = (userId) => {
    setAssignees((prev) => (prev.includes(userId) ? prev.filter((a) => a !== userId) : [...prev, userId]));
  };

  if (!card) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <input
            className="input modal-title-input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            disabled={!canEdit}
          />
          <button className="modal-close" onClick={onClose}>×</button>
        </div>

        <div className="modal-body">
          <label className="field-label">Description</label>
          <textarea
            className="input"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            disabled={!canEdit}
            placeholder="Add a more detailed description..."
          />

          <div className="modal-row">
            <div>
              <label className="field-label">Due date</label>
              <input
                className="input"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                disabled={!canEdit}
              />
            </div>
            <div>
              <label className="field-label">Priority label</label>
              <div className="label-picker">
                {["low", "medium", "high"].map((label) => (
                  <button
                    type="button"
                    key={label}
                    className={`label-chip label-${label} ${labels.includes(label) ? "label-chip-active" : ""}`}
                    onClick={() => canEdit && toggleLabel(label)}
                    disabled={!canEdit}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <label className="field-label">Assignees</label>
          <div className="assignee-picker">
            {allMembers.map((m) => (
              <button
                type="button"
                key={m._id}
                className={`assignee-chip ${assignees.includes(m._id) ? "assignee-chip-active" : ""}`}
                onClick={() => canEdit && toggleAssignee(m._id)}
                disabled={!canEdit}
              >
                {m.name}
              </button>
            ))}
          </div>

          {error && <p className="form-error">{error}</p>}

          {canEdit && (
            <div className="modal-actions">
              <button className="btn btn-primary" onClick={handleSave}>Save changes</button>
              <button className="btn btn-danger" onClick={handleDelete}>Delete card</button>
            </div>
          )}

          <div className="comments-section">
            <h4>Comments</h4>
            {loading ? (
              <p className="empty-state">Loading comments...</p>
            ) : comments.length === 0 ? (
              <p className="empty-state">No comments yet.</p>
            ) : (
              <ul className="comment-list">
                {comments.map((c) => (
                  <li className="comment-item" key={c._id}>
                    <span className="comment-author">{c.user?.name || "Unknown"}</span>
                    <span className="comment-text">{c.text}</span>
                    <span className="comment-time">{new Date(c.createdAt).toLocaleString()}</span>
                  </li>
                ))}
              </ul>
            )}
            <form className="comment-form" onSubmit={handleAddComment}>
              <input
                className="input"
                placeholder="Write a comment..."
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
              />
              <button className="btn btn-primary btn-sm" type="submit">Post</button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
