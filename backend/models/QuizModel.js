const mongoose = require("mongoose");

const quizSchema = new mongoose.Schema({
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
  quizDate: { type: Date, required: true, default: Date.now },
  attemptMode: {
    type: String,
    enum: ["diagnostic", "standard", "remediation", "retest"],
    default: "standard",
  },
  totalQuestions: { type: Number, default: 10 },
  durationSeconds: { type: Number, default: 0 },
  targetTopics: { type: [String], default: [] },
  asnweredQuestions: [
    {
      questionId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Question",
        required: false,
      },
    },
  ],
  responses: [
    {
      questionId: {
        type: mongoose.Schema.Types.ObjectId,
        required: false,
      },
      topic: { type: String, default: "General" },
      complexity: { type: Number, default: 1 },
      selectedAnswer: { type: String, default: "" },
      isCorrect: { type: Boolean, default: false },
      responseTimeMs: { type: Number, default: 0 },
    },
  ],
  marks: { type: Number, required: true },
});

module.exports = mongoose.model("Quiz", quizSchema);
