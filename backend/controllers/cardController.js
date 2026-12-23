const Card = require("../models/Card");
const List = require("../models/List");
const Board = require("../models/Board");
const { getRole, canEditContent } = require("../utils/roles");

async function getBoardAndCheckEdit(boardId, userId) {
  const board = await Board.findById(boardId);
  if (!board) return { error: { status: 404, message: "Board not found" } };
  const role = getRole(board, userId);
  if (!role) return { error: { status: 403, message: "You are not a member of this board" } };
  if (!canEditContent(role)) {
    return { error: { status: 403, message: "You don't have permission to edit this board's content" } };
  }
  return { board, role };
}

// @desc    Create a card in a list
// @route   POST /api/lists/:listId/cards
exports.createCard = async (req, res) => {
  try {
    const list = await List.findById(req.params.listId);
    if (!list) {
      return res.status(404).json({ success: false, message: "List not found" });
    }
    const { error } = await getBoardAndCheckEdit(list.board, req.user.id);
    if (error) return res.status(error.status).json({ success: false, message: error.message });

    const { title, description, labels, dueDate, assignees } = req.body;
    if (!title) {
      return res.status(400).json({ success: false, message: "Card title is required" });
    }

    const lastCard = await Card.findOne({ list: list._id }).sort({ position: -1 });
    const position = lastCard ? lastCard.position + 1 : 0;

    const card = await Card.create({
      title,
      description,
      labels,
      dueDate,
      assignees,
      list: list._id,
      board: list.board,
      position,
      createdBy: req.user.id,
    });

    res.status(201).json({ success: true, data: card });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Update a card's details
// @route   PUT /api/cards/:cardId
exports.updateCard = async (req, res) => {
  try {
    const card = await Card.findById(req.params.cardId);
    if (!card) {
      return res.status(404).json({ success: false, message: "Card not found" });
    }
    const { error } = await getBoardAndCheckEdit(card.board, req.user.id);
    if (error) return res.status(error.status).json({ success: false, message: error.message });

    const { title, description, labels, dueDate, assignees } = req.body;
    if (title !== undefined) card.title = title;
    if (description !== undefined) card.description = description;
    if (labels !== undefined) card.labels = labels;
    if (dueDate !== undefined) card.dueDate = dueDate;
    if (assignees !== undefined) card.assignees = assignees;
    await card.save();

    res.status(200).json({ success: true, data: card });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Delete a card
// @route   DELETE /api/cards/:cardId
exports.deleteCard = async (req, res) => {
  try {
    const card = await Card.findById(req.params.cardId);
    if (!card) {
      return res.status(404).json({ success: false, message: "Card not found" });
    }
    const { error } = await getBoardAndCheckEdit(card.board, req.user.id);
    if (error) return res.status(error.status).json({ success: false, message: error.message });

    await card.deleteOne();
    res.status(200).json({ success: true, message: "Card deleted successfully" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Move a card to a (possibly different) list at a specific position — drag-and-drop persistence
// @route   PUT /api/cards/:cardId/move
// @body    { listId, position }
exports.moveCard = async (req, res) => {
  try {
    const card = await Card.findById(req.params.cardId);
    if (!card) {
      return res.status(404).json({ success: false, message: "Card not found" });
    }
    const { error } = await getBoardAndCheckEdit(card.board, req.user.id);
    if (error) return res.status(error.status).json({ success: false, message: error.message });

    const { listId, position } = req.body;
    if (!listId || position === undefined) {
      return res.status(400).json({ success: false, message: "listId and position are required" });
    }

    const targetList = await List.findById(listId);
    if (!targetList || String(targetList.board) !== String(card.board)) {
      return res.status(400).json({ success: false, message: "Target list is invalid for this board" });
    }

    const oldListId = String(card.list);
    const newListId = String(listId);

    if (oldListId === newListId) {
      // Reordering within the same list
      const siblings = await Card.find({ list: oldListId, _id: { $ne: card._id } }).sort({ position: 1 });
      const clampedPos = Math.max(0, Math.min(position, siblings.length));
      siblings.splice(clampedPos, 0, card);
      await Promise.all(siblings.map((c, idx) => Card.findByIdAndUpdate(c._id, { position: idx })));
    } else {
      // Moving to a different list: reindex the old list, then insert into the new list
      const oldSiblings = await Card.find({ list: oldListId, _id: { $ne: card._id } }).sort({ position: 1 });
      await Promise.all(oldSiblings.map((c, idx) => Card.findByIdAndUpdate(c._id, { position: idx })));

      const newSiblings = await Card.find({ list: newListId }).sort({ position: 1 });
      const clampedPos = Math.max(0, Math.min(position, newSiblings.length));
      newSiblings.splice(clampedPos, 0, card);
      await Promise.all(
        newSiblings.map((c, idx) => {
          const updates = { position: idx };
          if (String(c._id) === String(card._id)) updates.list = newListId;
          return Card.findByIdAndUpdate(c._id, updates);
        })
      );
    }

    const updatedCard = await Card.findById(card._id);
    res.status(200).json({ success: true, data: updatedCard });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
