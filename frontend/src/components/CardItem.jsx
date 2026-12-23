import { Draggable } from "@hello-pangea/dnd";

const PRIORITY_COLORS = {
  low: "label-low",
  medium: "label-medium",
  high: "label-high",
};

export default function CardItem({ card, index, onOpen, canEdit }) {
  return (
    <Draggable draggableId={card._id} index={index} isDragDisabled={!canEdit}>
      {(provided, snapshot) => (
        <div
          className={`card-item ${snapshot.isDragging ? "card-item-dragging" : ""}`}
          ref={provided.innerRef}
          {...provided.draggableProps}
          {...provided.dragHandleProps}
          onClick={() => onOpen(card._id)}
        >
          {card.labels && card.labels.length > 0 && (
            <div className="card-item-labels">
              {card.labels.map((label) => (
                <span key={label} className={`label-chip ${PRIORITY_COLORS[label] || ""}`}>
                  {label}
                </span>
              ))}
            </div>
          )}
          <p className="card-item-title">{card.title}</p>
          <div className="card-item-meta">
            {card.dueDate && (
              <span className="card-item-due">{new Date(card.dueDate).toLocaleDateString()}</span>
            )}
            {card.assignees && card.assignees.length > 0 && (
              <span className="card-item-assignees">
                {card.assignees.map((a) => a.name.split(" ")[0]).join(", ")}
              </span>
            )}
          </div>
        </div>
      )}
    </Draggable>
  );
}
