import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";

const ROLE_LABELS = {
  owner: "Owner",
  admin: "Admin",
  member: "Member",
  viewer: "Viewer",
};

export default function BoardsList() {
  const [boards, setBoards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [creating, setCreating] = useState(false);

  const fetchBoards = async () => {
    setLoading(true);
    try {
      const res = await api.get("/boards");
      setBoards(res.data.data);
      setError("");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load boards.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBoards();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setCreating(true);
    try {
      await api.post("/boards", { name, description });
      setName("");
      setDescription("");
      fetchBoards();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to create board.");
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="boards-page">
      <div className="boards-header">
        <h1>Your boards</h1>
      </div>

      <form className="new-board-form" onSubmit={handleCreate}>
        <input
          className="input"
          placeholder="New board name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <input
          className="input"
          placeholder="Description (optional)"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        <button className="btn btn-primary" type="submit" disabled={creating || !name.trim()}>
          {creating ? "Creating..." : "Create board"}
        </button>
      </form>

      {error && <p className="form-error">{error}</p>}

      {loading ? (
        <p className="empty-state">Loading boards...</p>
      ) : boards.length === 0 ? (
        <p className="empty-state">No boards yet — create your first one above.</p>
      ) : (
        <div className="boards-grid">
          {boards.map((board) => (
            <Link to={`/boards/${board._id}`} className="board-card" key={board._id}>
              <div className="board-card-top">
                <h3>{board.name}</h3>
                <span className={`role-badge role-badge-${board.myRole}`}>
                  {ROLE_LABELS[board.myRole]}
                </span>
              </div>
              {board.description && <p className="board-card-desc">{board.description}</p>}
              <p className="board-card-meta">
                {board.members.length + 1} member{board.members.length === 0 ? "" : "s"}
              </p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
