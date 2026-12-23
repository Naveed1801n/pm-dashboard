const Board = require("../models/Board");
const List = require("../models/List");
const Card = require("../models/Card");
const User = require("../models/User");
const {
  getRole,
  canEditBoard,
  canManageMembers,
  isOwner,
  canManageThisMember,
} = require("../utils/roles");

// @desc    Create a new board (creator becomes owner)
// @route   POST /api/boards
exports.createBoard = async (req, res) => {
  try {
    const { name, description } = req.body;
    if (!name) {
      return res.status(400).json({ success: false, message: "Board name is required" });
    }
    const board = await Board.create({ name, description, owner: req.user.id, members: [] });
    res.status(201).json({ success: true, data: board });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Get all boards the logged-in user owns or is a member of
// @route   GET /api/boards
exports.getMyBoards = async (req, res) => {
  try {
    const boards = await Board.find({
      $or: [{ owner: req.user.id }, { "members.user": req.user.id }],
    })
      .populate("owner", "name email")
      .sort({ updatedAt: -1 });

    const withRole = boards.map((b) => ({
      ...b.toObject(),
      myRole: getRole(b, req.user.id),
    }));

    res.status(200).json({ success: true, count: withRole.length, data: withRole });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Get a single board with its lists and cards
// @route   GET /api/boards/:boardId
exports.getBoardById = async (req, res) => {
  try {
    const board = await Board.findById(req.params.boardId)
      .populate("owner", "name email")
      .populate("members.user", "name email");

    if (!board) {
      return res.status(404).json({ success: false, message: "Board not found" });
    }

    const role = getRole(board, req.user.id);
    if (!role) {
      return res.status(403).json({ success: false, message: "You are not a member of this board" });
    }

    const lists = await List.find({ board: board._id }).sort({ position: 1 });
    const cards = await Card.find({ board: board._id })
      .populate("assignees", "name email")
      .sort({ position: 1 });

    res.status(200).json({
      success: true,
      data: {
        ...board.toObject(),
        myRole: role,
        lists,
        cards,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Update board name/description
// @route   PUT /api/boards/:boardId
exports.updateBoard = async (req, res) => {
  try {
    const board = await Board.findById(req.params.boardId);
    if (!board) {
      return res.status(404).json({ success: false, message: "Board not found" });
    }
    const role = getRole(board, req.user.id);
    if (!canEditBoard(role)) {
      return res.status(403).json({ success: false, message: "You don't have permission to edit this board" });
    }

    const { name, description } = req.body;
    if (name !== undefined) board.name = name;
    if (description !== undefined) board.description = description;
    await board.save();

    res.status(200).json({ success: true, data: board });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Delete a board (owner only) and cascade-delete its lists/cards
// @route   DELETE /api/boards/:boardId
exports.deleteBoard = async (req, res) => {
  try {
    const board = await Board.findById(req.params.boardId);
    if (!board) {
      return res.status(404).json({ success: false, message: "Board not found" });
    }
    const role = getRole(board, req.user.id);
    if (!isOwner(role)) {
      return res.status(403).json({ success: false, message: "Only the board owner can delete this board" });
    }

    await Card.deleteMany({ board: board._id });
    await List.deleteMany({ board: board._id });
    await board.deleteOne();

    res.status(200).json({ success: true, message: "Board deleted successfully" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Add a member to the board by email
// @route   POST /api/boards/:boardId/members
exports.addMember = async (req, res) => {
  try {
    const board = await Board.findById(req.params.boardId);
    if (!board) {
      return res.status(404).json({ success: false, message: "Board not found" });
    }
    const actorRole = getRole(board, req.user.id);
    if (!canManageMembers(actorRole)) {
      return res.status(403).json({ success: false, message: "You don't have permission to manage members" });
    }

    const { email, role = "member" } = req.body;
    if (!email) {
      return res.status(400).json({ success: false, message: "Email is required" });
    }
    if (!["admin", "member", "viewer"].includes(role)) {
      return res.status(400).json({ success: false, message: "Invalid role" });
    }

    const userToAdd = await User.findOne({ email: email.toLowerCase() });
    if (!userToAdd) {
      return res.status(404).json({ success: false, message: "No user found with that email" });
    }
    if (String(userToAdd._id) === String(board.owner)) {
      return res.status(400).json({ success: false, message: "This user already owns the board" });
    }
    if (board.members.some((m) => String(m.user) === String(userToAdd._id))) {
      return res.status(400).json({ success: false, message: "This user is already a member" });
    }
    // Only the owner can add another member as admin
    if (role === "admin" && !isOwner(actorRole)) {
      return res.status(403).json({ success: false, message: "Only the owner can add admins" });
    }

    board.members.push({ user: userToAdd._id, role });
    await board.save();
    await board.populate("members.user", "name email");

    res.status(201).json({ success: true, data: board.members });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Update a member's role
// @route   PUT /api/boards/:boardId/members/:userId
exports.updateMemberRole = async (req, res) => {
  try {
    const board = await Board.findById(req.params.boardId);
    if (!board) {
      return res.status(404).json({ success: false, message: "Board not found" });
    }
    const actorRole = getRole(board, req.user.id);
    const member = board.members.find((m) => String(m.user) === String(req.params.userId));
    if (!member) {
      return res.status(404).json({ success: false, message: "Member not found on this board" });
    }

    if (!canManageMembers(actorRole) || !canManageThisMember(actorRole, member.role)) {
      return res.status(403).json({ success: false, message: "You don't have permission to change this member's role" });
    }

    const { role } = req.body;
    if (!["admin", "member", "viewer"].includes(role)) {
      return res.status(400).json({ success: false, message: "Invalid role" });
    }
    if (role === "admin" && !isOwner(actorRole)) {
      return res.status(403).json({ success: false, message: "Only the owner can promote a member to admin" });
    }

    member.role = role;
    await board.save();
    await board.populate("members.user", "name email");

    res.status(200).json({ success: true, data: board.members });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Remove a member from the board
// @route   DELETE /api/boards/:boardId/members/:userId
exports.removeMember = async (req, res) => {
  try {
    const board = await Board.findById(req.params.boardId);
    if (!board) {
      return res.status(404).json({ success: false, message: "Board not found" });
    }
    const actorRole = getRole(board, req.user.id);
    const member = board.members.find((m) => String(m.user) === String(req.params.userId));
    if (!member) {
      return res.status(404).json({ success: false, message: "Member not found on this board" });
    }

    if (!canManageMembers(actorRole) || !canManageThisMember(actorRole, member.role)) {
      return res.status(403).json({ success: false, message: "You don't have permission to remove this member" });
    }

    board.members = board.members.filter((m) => String(m.user) !== String(req.params.userId));
    await board.save();

    res.status(200).json({ success: true, message: "Member removed successfully" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
