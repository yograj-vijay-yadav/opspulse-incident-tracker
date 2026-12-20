import mongoose from "mongoose";

const noteSchema = new mongoose.Schema(
  {
    text: { type: String, required: [true, "Note text is required"], trim: true, maxlength: 500 },
    author: { type: String, default: "On-Call Engineer", trim: true },
  },
  { timestamps: true }
);

const incidentSchema = new mongoose.Schema(
  {
    title: { type: String, required: [true, "Title is required"], trim: true, minlength: 3, maxlength: 120 },
    service: { type: String, required: [true, "Service is required"], trim: true, maxlength: 60 },
    severity: { type: String, enum: ["P1", "P2", "P3", "P4"], default: "P3" },
    status: { type: String, enum: ["Open", "Investigating", "Resolved"], default: "Open" },
    description: { type: String, required: [true, "Description is required"], trim: true, maxlength: 1000 },
    assignee: { type: String, trim: true, default: "Unassigned" },
    notes: [noteSchema],
  },
  { timestamps: true }
);

export default mongoose.model("Incident", incidentSchema);