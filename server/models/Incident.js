import mongoose from "mongoose";
import { SLA_THRESHOLDS_HOURS, isIncidentSlaAtRisk } from "../utils/sla.js";

const noteSchema = new mongoose.Schema(
  {
    text: {
      type: String,
      required: [true, "Note text is required"],
      trim: true,
      minlength: [1, "Note text is required"],
      maxlength: [500, "Note must be 500 characters or fewer"],
    },
    author: {
      type: String,
      default: "On-Call Engineer",
      trim: true,
      maxlength: [60, "Author must be 60 characters or fewer"],
    },
    isSystemEvent: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

const incidentSchema = new mongoose.Schema(
  {
    // Stable identifier for idempotent seeding. Hidden from API responses.
    seedKey: { type: String, unique: true, sparse: true, select: false },
    title: {
      type: String,
      required: [true, "Title is required"],
      trim: true,
      minlength: [3, "Title must be at least 3 characters"],
      maxlength: [120, "Title must be 120 characters or fewer"],
    },
    service: {
      type: String,
      required: [true, "Service is required"],
      trim: true,
      minlength: [2, "Service must be at least 2 characters"],
      maxlength: [60, "Service must be 60 characters or fewer"],
    },
    severity: {
      type: String,
      enum: {
        values: ["P1", "P2", "P3", "P4"],
        message: "Severity must be one of P1, P2, P3 or P4",
      },
      default: "P3",
    },
    status: {
      type: String,
      enum: {
        values: ["Open", "Investigating", "Resolved"],
        message: "Status must be Open, Investigating or Resolved",
      },
      default: "Open",
    },
    description: {
      type: String,
      required: [true, "Description is required"],
      trim: true,
      maxlength: [1000, "Description must be 1000 characters or fewer"],
    },
    assignee: {
      type: String,
      trim: true,
      default: "Unassigned",
      maxlength: [60, "Assignee must be 60 characters or fewer"],
    },
    notes: { type: [noteSchema], default: [] },
    resolvedAt: { type: Date, default: null },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

incidentSchema.index({ status: 1, severity: 1, createdAt: -1 });

incidentSchema.virtual("isSlaAtRisk").get(function () {
  return isIncidentSlaAtRisk(this);
});

incidentSchema.virtual("slaThresholdHours").get(function () {
  return SLA_THRESHOLDS_HOURS[this.severity] ?? SLA_THRESHOLDS_HOURS.P3;
});

export default mongoose.model("Incident", incidentSchema);
