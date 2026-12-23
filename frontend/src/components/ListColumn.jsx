import { useState } from "react";
import { Draggable, Droppable } from "@hello-pangea/dnd";
import CardItem from "./CardItem";

export default function ListColumn({ list, index, cards, onOpenCard, onAddCard, onRenameList, onDeleteList, canEdit }) {
  const [isAddingCard, setIsAddingCard] = useState(false);
  const [newCardTitle, setNewCardTitle] = useState("");
  const [isRenaming, setIsRenaming] = useState(false);
  const [titleDraft, setTitleDraft] = useState(list.title);

  const handleAddCard = async (e) => {
    e.preventDefault();
    if (!newCardTitle.trim()) return;
    await onAddCard(list._id, newCardTitle);
    setNewCardTitle("");
    setIsAddingCard(false);
  };

  const handleRename = async () => {
    if (titleDraft.trim() && titleDraft !== list.title) {
      await onRenameList(list._id, titleDraft);
    }
    setIsRenaming(false);
  };

  return (
    <Draggable draggableId={list._id} index={index} isDragDisabled={!canEdit}>
      {(provided) => (
        <div className="list-column" ref={provided.innerRef} {...provided.draggableProps}>
          <div className="list-column-header" {...provided.dragHandleProps}>
            {isRenaming ? (
              <input
                className="input list-title-input"
                value={titleDraft}
                autoFocus
                onChange={(e) => setTitleDraft(e.target.value)}
                onBlur={handleRename}
                onKeyDown={(e) => e.key === "Enter" && handleRename()}
              />
            ) : (
              <h3 onClick={() => canEdit && setIsRenaming(true)}>{list.title}</h3>
            )}
            {canEdit && (
              <button className="list-delete-btn" onClick={() => onDeleteList(list._id)} title="Delete list">
                ×
              </button>
            )}
          </div>

          <Droppable droppableId={list._id} type="CARD">
            {(dropProvided, dropSnapshot) => (
              <div
                className={`list-cards ${dropSnapshot.isDraggingOver ? "list-cards-over" : ""}`}
                ref={dropProvided.innerRef}
                {...dropProvided.droppableProps}
              >
                {cards.map((card, idx) => (
                  <CardItem key={card._id} card={card} index={idx} onOpen={onOpenCard} canEdit={canEdit} />
                ))}
                {dropProvided.placeholder}
              </div>
            )}
          </Droppable>

          {canEdit && (
            isAddingCard ? (
              <form className="add-card-form" onSubmit={handleAddCard}>
                <input
                  className="input"
                  placeholder="Card title"
                  value={newCardTitle}
                  onChange={(e) => setNewCardTitle(e.target.value)}
                  autoFocus
                />
                <div className="add-card-actions">
                  <button className="btn btn-primary btn-sm" type="submit">Add</button>
                  <button className="btn btn-ghost btn-sm" type="button" onClick={() => setIsAddingCard(false)}>
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <button className="add-card-trigger" onClick={() => setIsAddingCard(true)}>
                + Add a card
              </button>
            )
          )}
        </div>
      )}
    </Draggable>
  );
}
