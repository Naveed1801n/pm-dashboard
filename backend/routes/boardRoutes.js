const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/authMiddleware");
const {
  createBoard,
  getMyBoards,
  getBoardById,
  updateBoard,
  deleteBoard,
  addMember,
  updateMemberRole,
  removeMember,
} = require("../controllers/boardController");
const { createList, reorderLists } = require("../controllers/listController");
const { createCard } = require("../controllers/cardController");

router.use(protect);

router.route("/").get(getMyBoards).post(createBoard);
router.route("/:boardId").get(getBoardById).put(updateBoard).delete(deleteBoard);

router.post("/:boardId/members", addMember);
router.put("/:boardId/members/:userId", updateMemberRole);
router.delete("/:boardId/members/:userId", removeMember);

router.post("/:boardId/lists", createList);
router.put("/:boardId/lists/reorder", reorderLists);

module.exports = router;
