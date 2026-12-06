import mongoose from "mongoose";

const performanceSchema = new mongoose.Schema(
  {
    candidate: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    interviewId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Interview",
      required: true,
      unique: true,
    },
    technicalScore: { type: Number, default: 0 },
    codingScore: { type: Number, default: 0 },
    communicationScore: { type: Number, default: 0 },
    problemSolvingScore: { type: Number, default: 0 },
    overallScore: { type: Number, default: 0 },
    strengths: { type: [String], default: [] },
    weaknesses: { type: [String], default: [] },
    summary: { type: String, default: "" },
  },
  { timestamps: true }
);

// The dashboard reads every report for one candidate newest-first. Without this
// compound index Mongo loads the matching docs and sorts them in memory.
performanceSchema.index({ candidate: 1, createdAt: -1 });

const Performance = mongoose.model("Performance", performanceSchema);

export default Performance;
