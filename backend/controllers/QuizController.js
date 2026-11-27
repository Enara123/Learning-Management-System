const QuizModel = require("../models/QuizModel");
const StudentModel = require("../models/StudentModel");
const ModuleModel = require("../models/ModuleModel");
const StudentSkillStateModel = require("../models/StudentSkillStateModel");
const { predictStudentOutcome } = require("../services/adaptiveEngine");

module.exports.getQuiz = async (req, res) => {
  try {
    const quiz = await QuizModel.find();
    res.status(200).json(quiz);
  } catch (error) {
    res.status(404).json({ message: error.message });
  }
};

module.exports.saveQuizMarks = async (req, res) => {
  const { studentId, moduleId, marks, asnweredQuestions } = req.body;

  QuizModel.create({ studentId, moduleId, marks, asnweredQuestions })
    .then((data) => {
      console.log("Quiz marks saved successfully");
      res.status(200).json(data);
    })
    .catch((err) => {
      console.log("Error saving quiz marks", err);
      res.status(400).json({ message: err.message });
    });
};

module.exports.getQuizByStudentIdAndModuleId = async (req, res) => {
  const { studentId, moduleId } = req.params;

  QuizModel.find({ studentId, moduleId })
    .then((data) => {
      console.log("Quiz marks fetched successfully");
      res.status(200).json(data);
    })
    .catch((err) => {
      console.log("Error fetching quiz marks", err);
      res.status(400).json({ message: err.message });
    });
};

const calculateGrade = (percentage) => {
  if (percentage >= 75) {
    return "A";
  } else if (percentage >= 60) {
    return "B";
  } else if (percentage >= 40) {
    return "C";
  } else if (percentage >= 30) {
    return "D";
  } else {
    return "F";
  }
};

module.exports.getMarksByModuleId = async (req, res) => {
  const { moduleId } = req.params;

  try {
    const [moduleDoc, quizData, skillStates] = await Promise.all([
      ModuleModel.findById(moduleId).select("quizQuestions").lean().exec(),
      QuizModel.find({ moduleId }).sort({ quizDate: 1 }).lean().exec(),
      StudentSkillStateModel.find({ moduleId }).lean().exec(),
    ]);

    const questionMap = new Map(
      (moduleDoc?.quizQuestions || []).map((q) => [String(q._id), q])
    );

    const studentIds = [...new Set(quizData.map((q) => String(q.studentId)))];
    const students =
      studentIds.length > 0
        ? await StudentModel.find({ _id: { $in: studentIds } })
            .lean()
            .exec()
        : [];
    const studentMap = new Map(students.map((s) => [String(s._id), s]));

    const statesByStudent = new Map();
    for (const s of skillStates) {
      const key = String(s.studentId);
      if (!statesByStudent.has(key)) statesByStudent.set(key, []);
      statesByStudent.get(key).push(s);
    }

    const marksObject = {};

    for (const quiz of quizData) {
      const sid = String(quiz.studentId);
      if (!marksObject[sid]) {
        marksObject[sid] = {
          studentId: quiz.studentId,
          attempts: [],
          studentObject: studentMap.get(sid) || null,
        };
      }

      const rawItems =
        Array.isArray(quiz.responses) && quiz.responses.length > 0
          ? quiz.responses
          : quiz.asnweredQuestions || [];

      const totalQuestions = quiz.totalQuestions || rawItems.length || 10;

      const attemptInfo = rawItems.map((item) => {
        const qId = String(item.questionId);
        const qDoc = questionMap.get(qId);
        const complexityValue = qDoc?.complexity ?? item.complexity ?? 1;
        const questionNumber = qDoc?.questionNumber ?? null;
        const topic =
          (qDoc?.topic && String(qDoc.topic).trim()) ||
          item.topic ||
          "General";
        return {
          questionId: item.questionId,
          questionNumber,
          topic,
          complexity: {
            questionId: item.questionId,
            complexity: complexityValue,
            questionNumber,
            topic,
          },
        };
      });

      marksObject[sid].attempts.push({
        attemptMode: quiz.attemptMode || "standard",
        marks: quiz.marks,
        totalQuestions,
        quizDate: quiz.quizDate,
        questions: attemptInfo,
      });
    }

    let id = 0;

    const marksArray = Object.values(marksObject).map(
      ({ studentId, attempts, studentObject }) => {
        id++;
        const noOfAttempts = attempts.length;
        const marksPercentage = attempts.map((attempt) =>
          attempt.totalQuestions > 0
            ? (attempt.marks / attempt.totalQuestions) * 100
            : 0
        );
        const totalMarks = attempts.reduce((acc, a) => acc + a.marks, 0);
        const totalPossible = attempts.reduce(
          (acc, a) => acc + (a.totalQuestions || 10),
          0
        );
        const accuracy =
          totalPossible > 0 ? (totalMarks / totalPossible) * 100 : 0;
        const highestMark =
          marksPercentage.length > 0 ? Math.max(...marksPercentage) : 0;
        const lowestMark =
          marksPercentage.length > 0 ? Math.min(...marksPercentage) : 0;
        const grade = calculateGrade(accuracy);

        const stuStates = statesByStudent.get(String(studentId)) || [];
        const prediction = predictStudentOutcome(stuStates, marksPercentage);
        const activeStates = stuStates.filter((s) => (s.attempts || 0) > 0);
        const avgNormalizedGain =
          activeStates.length > 0
            ? Number(
                (
                  activeStates.reduce(
                    (acc, s) => acc + (s.normalizedGain || 0),
                    0
                  ) / activeStates.length
                ).toFixed(3)
              )
            : 0;

        return {
          id,
          indexNumber: studentObject?.studentId || "Unknown",
          highestMark: Number(highestMark.toFixed(2)),
          lowestMark: Number(lowestMark.toFixed(2)),
          noOfAttempts,
          accuracy: Number(accuracy.toFixed(2)),
          marksPercentage,
          studentId,
          attempts,
          grade,
          riskLevel: prediction.riskLevel,
          riskScore: prediction.riskScore,
          predictedScorePct: prediction.predictedScorePct,
          strongTopics: prediction.strongTopics,
          weakTopics: prediction.weakTopics,
          avgNormalizedGain,
        };
      }
    );

    const sortedMarksArray = marksArray.sort((a, b) =>
      b.accuracy !== a.accuracy
        ? b.accuracy - a.accuracy
        : b.noOfAttempts - a.noOfAttempts
    );

    sortedMarksArray.forEach((student, index) => (student.rank = index + 1));

    res.status(200).json(sortedMarksArray);
  } catch (err) {
    console.log("Error fetching quiz marks", err);
    res.status(400).json({ message: err.message });
  }
};
