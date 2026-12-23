const mongoose = require("mongoose");

const commentSchema = new mongoose.Schema(
  {
    card: { type: mongoose.Schema.Types.ObjectId, ref: "Card", required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    text: { type: String, required: [true, "Comment text is required"], trim: true },
  },
  { timestamps: true }
);

commentSchema.index({ card: 1, createdAt: 1 });

module.exports = mongoose.model("Comment", commentSchema);
