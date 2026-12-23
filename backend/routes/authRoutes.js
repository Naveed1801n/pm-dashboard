const express = require("express");
const router = express.Router();
const { registerUser, loginUser, getProfile, searchUsers } = require("../controllers/authController");
const { protect } = require("../middleware/authMiddleware");

router.post("/register", registerUser);
router.post("/login", loginUser);
router.get("/profile", protect, getProfile);
router.get("/search", protect, searchUsers);

module.exports = router;
