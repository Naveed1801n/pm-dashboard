const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/authMiddleware");
const { updateList, deleteList } = require("../controllers/listController");
const { createCard } = require("../controllers/cardController");

router.use(protect);

router.route("/:listId").put(updateList).delete(deleteList);
router.post("/:listId/cards", createCard);

module.exports = router;
