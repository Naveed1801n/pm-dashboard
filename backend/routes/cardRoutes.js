const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/authMiddleware");
const { updateCard, deleteCard, moveCard } = require("../controllers/cardController");
const { getComments, addComment } = require("../controllers/commentController");

router.use(protect);

router.route("/:cardId").put(updateCard).delete(deleteCard);
router.put("/:cardId/move", moveCard);
router.route("/:cardId/comments").get(getComments).post(addComment);

module.exports = router;
