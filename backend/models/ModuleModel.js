const mongoose = require("mongoose");

const moduleSchema = new mongoose.Schema({
  moduleName: { type: String, required: true, unique: true },
  moduleDescription: String,
  noOfAssessments: Number,
  expectedStudyHours: Number,
  moduleStatus: String,
  topics: { type: [String], default: [] },
  assessment: [
    {
      assessmentNumber: Number,
      assessmentName: String,
      assessmentDescription: String,
      assessmentStatus: String,
      unlockTime: Date,
      dueTime: Date,
      assessmentQuestions: [
        {
          questionNumber: Number,
          question: String,
          answer: [String],
          status: String,
          correctAnswer: [String],
        },
      ],
      assementQuestions: [
        {
          questionNumber: Number,
          question: String,
          answer: [String],
          status: String,
          correctAnswer: [String],
        },
      ],
    },
  ],

  quizQuestions: [
    {
      questionNumber: Number,
      topic: { type: String, default: "General", trim: true },
      complexity: Number,
      question: String,
      answer: [String],
      status: String,
      correctAnswer: [String],
      explanation: { type: String, default: "" },
    },
  ],
  allowedBatches: [String],
});

module.exports = mongoose.model("Module", moduleSchema);
