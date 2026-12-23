const Comment = require("../models/Comment");
const Card = require("../models/Card");
const Board = require("../models/Board");
const { getRole } = require("../utils/roles");

// @desc    Get all comments on a card
// @route   GET /api/cards/:cardId/comments
exports.getComments = async (req, res) => {
  try {
    const card = await Card.findById(req.params.cardId);
    if (!card) {
      return res.status(404).json({ success: false, message: "Card not found" });
    }
    const board = await Board.findById(card.board);
    const role = getRole(board, req.user.id);
    if (!role) {
      return res.status(403).json({ success: false, message: "You are not a member of this board" });
    }

    const comments = await Comment.find({ card: card._id })
      .populate("user", "name email")
      .sort({ createdAt: 1 });

    res.status(200).json({ success: true, count: comments.length, data: comments });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Add a comment to a card (any board member, including viewers, can comment)
// @route   POST /api/cards/:cardId/comments
exports.addComment = async (req, res) => {
  try {
    const card = await Card.findById(req.params.cardId);
    if (!card) {
      return res.status(404).json({ success: false, message: "Card not found" });
    }
    const board = await Board.findById(card.board);
    const role = getRole(board, req.user.id);
    if (!role) {
      return res.status(403).json({ success: false, message: "You are not a member of this board" });
    }

    const { text } = req.body;
    if (!text) {
      return res.status(400).json({ success: false, message: "Comment text is required" });
    }

    const comment = await Comment.create({ card: card._id, user: req.user.id, text });
    await comment.populate("user", "name email");

    res.status(201).json({ success: true, data: comment });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Delete a comment (author or board owner/admin only)
// @route   DELETE /api/comments/:commentId
exports.deleteComment = async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.commentId);
    if (!comment) {
      return res.status(404).json({ success: false, message: "Comment not found" });
    }
    const card = await Card.findById(comment.card);
    const board = await Board.findById(card.board);
    const role = getRole(board, req.user.id);

    const isAuthor = String(comment.user) === String(req.user.id);
    const isPrivileged = role === "owner" || role === "admin";
    if (!isAuthor && !isPrivileged) {
      return res.status(403).json({ success: false, message: "You don't have permission to delete this comment" });
    }

    await comment.deleteOne();
    res.status(200).json({ success: true, message: "Comment deleted successfully" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
