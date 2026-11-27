const mongoose = require("mongoose");

const studentSkillStateSchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: true,
    },
    moduleId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Module",
      required: true,
    },
    topic: { type: String, required: true, trim: true },
    baselineMastery: { type: Number, default: null },
    probMastery: { type: Number, default: 0.3 },
    theta: { type: Number, default: 0 },
    seMeasurement: { type: Number, default: 1.5 },
    tier: {
      type: String,
      enum: [
        "Not Started",
        "Attempted",
        "Familiar",
        "Proficient",
        "Mastered",
      ],
      default: "Not Started",
    },
    strengthStatus: {
      type: String,
      enum: ["strong", "developing", "weak"],
      default: "developing",
    },
    attempts: { type: Number, default: 0 },
    correctCount: { type: Number, default: 0 },
    avgResponseTimeMs: { type: Number, default: 0 },
    fluencyFlag: {
      type: String,
      enum: ["fluent", "developing", "fragile", "careless", "gap"],
      default: "developing",
    },
    normalizedGain: { type: Number, default: 0 },
    fsrs: {
      stability: { type: Number, default: 1 },
      difficulty: { type: Number, default: 5 },
      reps: { type: Number, default: 0 },
      lapses: { type: Number, default: 0 },
      lastReviewedAt: { type: Date, default: null },
      dueDate: { type: Date, default: null },
    },
    missedQuestionIds: [{ type: mongoose.Schema.Types.ObjectId }],
    history: [
      {
        date: { type: Date, default: Date.now },
        probMastery: Number,
        theta: Number,
        accuracy: Number,
        attemptMode: String,
      },
    ],
  },
  { timestamps: true }
);

studentSkillStateSchema.index(
  { studentId: 1, moduleId: 1, topic: 1 },
  { unique: true }
);

module.exports = mongoose.model("StudentSkillState", studentSkillStateSchema);
