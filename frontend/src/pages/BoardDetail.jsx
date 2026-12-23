import { useEffect, useState, useMemo, useCallback } from "react";
import { useParams, Link } from "react-router-dom";
import { DragDropContext, Droppable } from "@hello-pangea/dnd";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import ListColumn from "../components/ListColumn";
import CardModal from "../components/CardModal";
import MembersPanel from "../components/MembersPanel";

export default function BoardDetail() {
  const { boardId } = useParams();
  const { user } = useAuth();
  const [board, setBoard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [newListTitle, setNewListTitle] = useState("");
  const [isAddingList, setIsAddingList] = useState(false);
  const [openCardId, setOpenCardId] = useState(null);
  const [showMembers, setShowMembers] = useState(false);

  const fetchBoard = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/boards/${boardId}`);
      setBoard(res.data.data);
      setError("");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load board.");
    } finally {
      setLoading(false);
    }
  }, [boardId]);

  useEffect(() => {
    fetchBoard();
  }, [fetchBoard]);

  const canEdit = board && ["owner", "admin", "member"].includes(board.myRole);
  const canManageMembers = board && ["owner", "admin"].includes(board.myRole);

  const sortedLists = useMemo(() => {
    if (!board) return [];
    return [...board.lists].sort((a, b) => a.position - b.position);
  }, [board]);

  const cardsByList = useMemo(() => {
    if (!board) return {};
    const map = {};
    for (const list of sortedLists) map[list._id] = [];
    for (const card of board.cards) {
      if (map[card.list]) map[card.list].push(card);
    }
    for (const listId in map) {
      map[listId].sort((a, b) => a.position - b.position);
    }
    return map;
  }, [board, sortedLists]);

  const handleAddList = async (e) => {
    e.preventDefault();
    if (!newListTitle.trim()) return;
    try {
      await api.post(`/boards/${boardId}/lists`, { title: newListTitle });
      setNewListTitle("");
      setIsAddingList(false);
      fetchBoard();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to create list.");
    }
  };

  const handleRenameList = async (listId, title) => {
    try {
      await api.put(`/lists/${listId}`, { title });
      fetchBoard();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to rename list.");
    }
  };

  const handleDeleteList = async (listId) => {
    if (!confirm("Delete this list and all its cards?")) return;
    try {
      await api.delete(`/lists/${listId}`);
      fetchBoard();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete list.");
    }
  };

  const handleAddCard = async (listId, title) => {
    try {
      await api.post(`/lists/${listId}/cards`, { title });
      fetchBoard();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to create card.");
    }
  };

  const handleCardUpdated = (updatedCard) => {
    setBoard((prev) => ({
      ...prev,
      cards: prev.cards.map((c) => (c._id === updatedCard._id ? { ...c, ...updatedCard } : c)),
    }));
    fetchBoard();
  };

  const handleCardDeleted = (cardId) => {
    setBoard((prev) => ({ ...prev, cards: prev.cards.filter((c) => c._id !== cardId) }));
  };

  const onDragEnd = async (result) => {
    const { source, destination, type } = result;
    if (!destination) return;
    if (source.droppableId === destination.droppableId && source.index === destination.index) return;

    if (type === "LIST") {
      const reordered = Array.from(sortedLists);
      const [moved] = reordered.splice(source.index, 1);
      reordered.splice(destination.index, 0, moved);

      setBoard((prev) => ({
        ...prev,
        lists: reordered.map((l, idx) => ({ ...l, position: idx })),
      }));

      try {
        await api.put(`/boards/${boardId}/lists/reorder`, {
          order: reordered.map((l, idx) => ({ id: l._id, position: idx })),
        });
      } catch (err) {
        setError(err.response?.data?.message || "Failed to reorder lists.");
        fetchBoard();
      }
      return;
    }

    // Card drag
    const sourceListId = source.droppableId;
    const destListId = destination.droppableId;
    const cardId = result.draggableId;

    setBoard((prev) => {
      const cards = [...prev.cards];
      const movingIdx = cards.findIndex((c) => c._id === cardId);
      const [movingCard] = cards.splice(movingIdx, 1);

      const destCardsInList = cards.filter((c) => c.list === destListId).sort((a, b) => a.position - b.position);
      destCardsInList.splice(destination.index, 0, { ...movingCard, list: destListId });

      // Rebuild full card list: everything not in dest list, plus the reindexed dest list
      const others = cards.filter((c) => c.list !== destListId);
      const reindexedDest = destCardsInList.map((c, idx) => ({ ...c, position: idx }));

      return { ...prev, cards: [...others, ...reindexedDest] };
    });

    try {
      await api.put(`/cards/${cardId}/move`, { listId: destListId, position: destination.index });
    } catch (err) {
      setError(err.response?.data?.message || "Failed to move card.");
      fetchBoard();
    }
  };

  if (loading) return <p className="empty-state">Loading board...</p>;
  if (error && !board) return <p className="form-error">{error}</p>;
  if (!board) return null;

  return (
    <div className="board-detail">
      <div className="board-detail-header">
        <div>
          <Link to="/boards" className="back-link">← All boards</Link>
          <h1>{board.name}</h1>
        </div>
        <button className="btn btn-ghost" onClick={() => setShowMembers(true)}>
          Members ({board.members.length + 1})
        </button>
      </div>

      {error && <p className="form-error">{error}</p>}

      <DragDropContext onDragEnd={onDragEnd}>
        <Droppable droppableId="all-lists" type="LIST" direction="horizontal">
          {(provided) => (
            <div className="board-lists" ref={provided.innerRef} {...provided.droppableProps}>
              {sortedLists.map((list, idx) => (
                <ListColumn
                  key={list._id}
                  list={list}
                  index={idx}
                  cards={cardsByList[list._id] || []}
                  onOpenCard={setOpenCardId}
                  onAddCard={handleAddCard}
                  onRenameList={handleRenameList}
                  onDeleteList={handleDeleteList}
                  canEdit={canEdit}
                />
              ))}
              {provided.placeholder}

              {canEdit && (
                isAddingList ? (
                  <form className="add-list-form" onSubmit={handleAddList}>
                    <input
                      className="input"
                      placeholder="List title"
                      value={newListTitle}
                      onChange={(e) => setNewListTitle(e.target.value)}
                      autoFocus
                    />
                    <div className="add-card-actions">
                      <button className="btn btn-primary btn-sm" type="submit">Add list</button>
                      <button className="btn btn-ghost btn-sm" type="button" onClick={() => setIsAddingList(false)}>
                        Cancel
                      </button>
                    </div>
                  </form>
                ) : (
                  <button className="add-list-trigger" onClick={() => setIsAddingList(true)}>
                    + Add another list
                  </button>
                )
              )}
            </div>
          )}
        </Droppable>
      </DragDropContext>

      {openCardId && (
        <CardModal
          cardId={openCardId}
          board={board}
          canEdit={canEdit}
          onClose={() => setOpenCardId(null)}
          onUpdated={handleCardUpdated}
          onDeleted={handleCardDeleted}
        />
      )}

      {showMembers && (
        <MembersPanel
          board={board}
          myRole={board.myRole}
          currentUserId={user?.id}
          onClose={() => setShowMembers(false)}
          onChanged={fetchBoard}
        />
      )}
    </div>
  );
}
