const mongoose = require("mongoose");

const cardSchema = new mongoose.Schema(
  {
    title: { type: String, required: [true, "Card title is required"], trim: true },
    description: { type: String, trim: true, default: "" },
    list: { type: mongoose.Schema.Types.ObjectId, ref: "List", required: true },
    board: { type: mongoose.Schema.Types.ObjectId, ref: "Board", required: true }, // denormalized for fast queries
    position: { type: Number, required: true, default: 0 },
    labels: { type: [String], default: [] },
    dueDate: { type: Date },
    assignees: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

cardSchema.index({ list: 1, position: 1 });
cardSchema.index({ board: 1 });

module.exports = mongoose.model("Card", cardSchema);
