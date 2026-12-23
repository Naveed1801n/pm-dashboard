const List = require("../models/List");
const Card = require("../models/Card");
const Board = require("../models/Board");
const { getRole, canEditContent } = require("../utils/roles");

// Helper: load board and verify the user can edit its content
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

// @desc    Create a new list on a board
// @route   POST /api/boards/:boardId/lists
exports.createList = async (req, res) => {
  try {
    const { board, error } = await getBoardAndCheckEdit(req.params.boardId, req.user.id);
    if (error) return res.status(error.status).json({ success: false, message: error.message });

    const { title } = req.body;
    if (!title) {
      return res.status(400).json({ success: false, message: "List title is required" });
    }

    const lastList = await List.findOne({ board: board._id }).sort({ position: -1 });
    const position = lastList ? lastList.position + 1 : 0;

    const list = await List.create({ title, board: board._id, position });
    res.status(201).json({ success: true, data: list });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Rename a list
// @route   PUT /api/lists/:listId
exports.updateList = async (req, res) => {
  try {
    const list = await List.findById(req.params.listId);
    if (!list) {
      return res.status(404).json({ success: false, message: "List not found" });
    }
    const { error } = await getBoardAndCheckEdit(list.board, req.user.id);
    if (error) return res.status(error.status).json({ success: false, message: error.message });

    const { title } = req.body;
    if (title !== undefined) list.title = title;
    await list.save();

    res.status(200).json({ success: true, data: list });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Delete a list and its cards
// @route   DELETE /api/lists/:listId
exports.deleteList = async (req, res) => {
  try {
    const list = await List.findById(req.params.listId);
    if (!list) {
      return res.status(404).json({ success: false, message: "List not found" });
    }
    const { error } = await getBoardAndCheckEdit(list.board, req.user.id);
    if (error) return res.status(error.status).json({ success: false, message: error.message });

    await Card.deleteMany({ list: list._id });
    await list.deleteOne();

    res.status(200).json({ success: true, message: "List deleted successfully" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Reorder lists on a board (drag-and-drop persistence)
// @route   PUT /api/boards/:boardId/lists/reorder
// @body    { order: [{ id, position }, ...] }
exports.reorderLists = async (req, res) => {
  try {
    const { board, error } = await getBoardAndCheckEdit(req.params.boardId, req.user.id);
    if (error) return res.status(error.status).json({ success: false, message: error.message });

    const { order } = req.body;
    if (!Array.isArray(order)) {
      return res.status(400).json({ success: false, message: "order must be an array of { id, position }" });
    }

    await Promise.all(
      order.map(({ id, position }) =>
        List.findOneAndUpdate({ _id: id, board: board._id }, { position })
      )
    );

    const lists = await List.find({ board: board._id }).sort({ position: 1 });
    res.status(200).json({ success: true, data: lists });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
