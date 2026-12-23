const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/authMiddleware");
const { deleteComment } = require("../controllers/commentController");

router.use(protect);

router.delete("/:commentId", deleteComment);

module.exports = router;
