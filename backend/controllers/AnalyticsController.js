const QuizModel = require("../models/QuizModel");
const ModuleModel = require("../models/ModuleModel");
const StudentModel = require("../models/StudentModel");
const StudentSkillStateModel = require("../models/StudentSkillStateModel");
const {
  updateBKT,
  estimateThetaEAP,
  updateSpacedRepetition,
  classifyTier,
  classifyStrength,
  classifyFluency,
  computeNormalizedGain,
  scaleDisplayMastery,
  predictStudentOutcome,
} = require("../services/adaptiveEngine");

const normalizeTopic = (q) =>
  q?.topic && String(q.topic).trim() ? String(q.topic).trim() : "General";

const extractModuleTopics = (moduleDoc) => {
  const fromQuestions = (moduleDoc?.quizQuestions || [])
    .filter((q) => String(q.status || "Active").toLowerCase() !== "hidden")
    .map(normalizeTopic);
  const combined = [...(moduleDoc?.topics || []), ...fromQuestions]
    .map((t) => String(t || "").trim())
    .filter(Boolean);
  return [...new Set(combined)];
};

const evaluateAnswer = (question, selectedAnswer) => {
  if (!question) return { selectedText: "", isCorrect: false };
  const answersList = Array.isArray(question.answer) ? question.answer : [];
  const correctList = Array.isArray(question.correctAnswer)
    ? question.correctAnswer.map(String)
    : question.correctAnswer
    ? [String(question.correctAnswer)]
    : [];

  let selectedText =
    selectedAnswer !== undefined && selectedAnswer !== null
      ? String(selectedAnswer)
      : "";

  // Support index-based selection ("0", "1", ...) as well as direct answer text
  if (
    selectedText !== "" &&
    /^\d+$/.test(selectedText) &&
    Number(selectedText) < answersList.length
  ) {
    selectedText = String(answersList[Number(selectedText)]);
  }

  const isCorrect =
    selectedText !== "" &&
    correctList.some(
      (ans) => ans.trim().toLowerCase() === selectedText.trim().toLowerCase()
    );

  return { selectedText, isCorrect };
};

const formatSkillTopic = (topic, stateDoc, now = new Date()) => {
  if (!stateDoc || (stateDoc.attempts || 0) === 0) {
    return {
      topic,
      baselineMastery: null,
      probMastery: 0.3,
      displayMastery: 0,
      theta: 0,
      tier: "Not Started",
      strengthStatus: "developing",
      fluencyFlag: "developing",
      attempts: 0,
      correctCount: 0,
      accuracy: 0,
      avgResponseTimeMs: 0,
      normalizedGain: 0,
      dueForRetest: false,
      dueDate: null,
      stabilityDays: 1,
      missedCount: 0,
      history: [],
    };
  }

  const accuracy =
    stateDoc.attempts > 0 ? stateDoc.correctCount / stateDoc.attempts : 0;
  const dueDate = stateDoc.fsrs?.dueDate || null;
  const dueForRetest = Boolean(dueDate && new Date(dueDate) <= now);

  return {
    topic,
    baselineMastery: stateDoc.baselineMastery,
    probMastery: Number((stateDoc.probMastery || 0).toFixed(4)),
    displayMastery: Math.round(scaleDisplayMastery(stateDoc.probMastery) * 100),
    theta: Number((stateDoc.theta || 0).toFixed(2)),
    tier: stateDoc.tier || classifyTier(stateDoc.probMastery, stateDoc.attempts),
    strengthStatus:
      stateDoc.strengthStatus || classifyStrength(stateDoc.probMastery),
    fluencyFlag:
      stateDoc.fluencyFlag ||
      classifyFluency(accuracy, stateDoc.avgResponseTimeMs),
    attempts: stateDoc.attempts,
    correctCount: stateDoc.correctCount,
    accuracy: Math.round(accuracy * 100),
    avgResponseTimeMs: Math.round(stateDoc.avgResponseTimeMs || 0),
    normalizedGain: Number((stateDoc.normalizedGain || 0).toFixed(3)),
    dueForRetest,
    dueDate,
    stabilityDays: stateDoc.fsrs?.stability ?? 1,
    missedCount: (stateDoc.missedQuestionIds || []).length,
    history: stateDoc.history || [],
  };
};

module.exports.submitAdaptiveQuiz = async (req, res) => {
  try {
    const {
      studentId,
      moduleId,
      attemptMode = "standard",
      durationSeconds = 0,
      answers = [],
    } = req.body;

    if (!studentId || !moduleId || !Array.isArray(answers) || answers.length === 0) {
      return res.status(400).json({
        message: "studentId, moduleId, and a non-empty answers array are required.",
      });
    }

    const moduleDoc = await ModuleModel.findById(moduleId).lean().exec();
    if (!moduleDoc) {
      return res.status(404).json({ message: "Module not found" });
    }

    const questionMap = new Map(
      (moduleDoc.quizQuestions || []).map((q) => [String(q._id), q])
    );

    const gradedResponses = [];
    const questionReview = [];
    let marks = 0;

    for (const item of answers) {
      const q = questionMap.get(String(item.questionId));
      if (!q) continue;

      const topic = normalizeTopic(q);
      const complexity = Number(q.complexity) || 1;
      const responseTimeMs = Math.max(Number(item.responseTimeMs) || 15000, 500);
      const { selectedText, isCorrect } = evaluateAnswer(q, item.selectedAnswer);

      if (isCorrect) marks += 1;

      gradedResponses.push({
        questionId: q._id,
        topic,
        complexity,
        selectedAnswer: selectedText,
        isCorrect,
        responseTimeMs,
      });

      questionReview.push({
        questionId: q._id,
        question: q.question,
        topic,
        complexity,
        selectedAnswer: selectedText,
        correctAnswer: Array.isArray(q.correctAnswer)
          ? q.correctAnswer[0]
          : q.correctAnswer,
        isCorrect,
        explanation: q.explanation || "",
        responseTimeMs,
      });
    }

    if (gradedResponses.length === 0) {
      return res.status(400).json({ message: "No valid module questions found in submission." });
    }

    const responsesByTopic = new Map();
    for (const resp of gradedResponses) {
      if (!responsesByTopic.has(resp.topic)) {
        responsesByTopic.set(resp.topic, []);
      }
      responsesByTopic.get(resp.topic).push(resp);
    }

    const now = new Date();
    const existingStates = await StudentSkillStateModel.find({
      studentId,
      moduleId,
    }).exec();
    const stateByTopic = new Map(existingStates.map((s) => [s.topic, s]));

    const topicDeltas = [];

    for (const [topic, topicResponses] of responsesByTopic.entries()) {
      let state = stateByTopic.get(topic);
      const isFirstEncounter = !state || (state.attempts || 0) === 0;

      const beforeMastery = state ? state.probMastery : 0.3;
      const beforeDisplayMastery = isFirstEncounter
        ? 0
        : Math.round(scaleDisplayMastery(beforeMastery) * 100);
      const beforeTier = state ? state.tier : "Not Started";

      if (!state) {
        state = new StudentSkillStateModel({
          studentId,
          moduleId,
          topic,
          probMastery: 0.3,
          theta: 0,
          seMeasurement: 1.5,
          attempts: 0,
          correctCount: 0,
          avgResponseTimeMs: 0,
          missedQuestionIds: [],
          history: [],
        });
      }

      let currentMastery = state.probMastery || 0.3;
      let fsrsState = state.fsrs ? { ...state.fsrs.toObject?.() || state.fsrs } : {};
      const missedSet = new Set((state.missedQuestionIds || []).map(String));

      let totalPrevTime = (state.avgResponseTimeMs || 0) * (state.attempts || 0);
      let topicAttempts = state.attempts || 0;
      let topicCorrect = state.correctCount || 0;

      for (const r of topicResponses) {
        currentMastery = updateBKT(
          currentMastery,
          r.isCorrect,
          r.complexity,
          r.responseTimeMs
        );
        fsrsState = updateSpacedRepetition(
          fsrsState,
          r.isCorrect,
          r.responseTimeMs,
          now
        );
        topicAttempts += 1;
        if (r.isCorrect) {
          topicCorrect += 1;
          missedSet.delete(String(r.questionId));
        } else {
          missedSet.add(String(r.questionId));
        }
        totalPrevTime += r.responseTimeMs;
      }

      const irtResult = estimateThetaEAP(
        state.theta || 0,
        state.seMeasurement || 1.5,
        topicResponses.map((r) => ({
          complexity: r.complexity,
          isCorrect: r.isCorrect,
        }))
      );

      if (state.baselineMastery === null || state.baselineMastery === undefined) {
        state.baselineMastery = currentMastery;
      }

      const avgResponseTimeMs =
        topicAttempts > 0 ? totalPrevTime / topicAttempts : 0;
      const accuracy = topicAttempts > 0 ? topicCorrect / topicAttempts : 0;
      const normalizedGain = computeNormalizedGain(
        state.baselineMastery,
        currentMastery
      );
      const tier = classifyTier(currentMastery, topicAttempts);
      const strengthStatus = classifyStrength(currentMastery);
      const fluencyFlag = classifyFluency(accuracy, avgResponseTimeMs);

      state.probMastery = currentMastery;
      state.theta = irtResult.theta;
      state.seMeasurement = irtResult.seMeasurement;
      state.attempts = topicAttempts;
      state.correctCount = topicCorrect;
      state.avgResponseTimeMs = Math.round(avgResponseTimeMs);
      state.tier = tier;
      state.strengthStatus = strengthStatus;
      state.fluencyFlag = fluencyFlag;
      state.normalizedGain = normalizedGain;
      state.fsrs = fsrsState;
      state.missedQuestionIds = [...missedSet];
      state.history.push({
        date: now,
        probMastery: currentMastery,
        theta: irtResult.theta,
        accuracy: Math.round(
          (topicResponses.filter((r) => r.isCorrect).length /
            topicResponses.length) *
            100
        ),
        attemptMode,
      });

      await state.save();
      stateByTopic.set(topic, state);

      const afterDisplayMastery = Math.round(
        scaleDisplayMastery(currentMastery) * 100
      );

      topicDeltas.push({
        topic,
        questionsAnswered: topicResponses.length,
        correctInAttempt: topicResponses.filter((r) => r.isCorrect).length,
        beforeMasteryPct: beforeDisplayMastery,
        afterMasteryPct: afterDisplayMastery,
        deltaPct: afterDisplayMastery - beforeDisplayMastery,
        baselineMasteryPct: Math.round(
          scaleDisplayMastery(state.baselineMastery) * 100
        ),
        normalizedGain,
        beforeTier,
        afterTier: tier,
        strengthStatus,
        fluencyFlag,
      });
    }

    const totalQuestions = gradedResponses.length;
    const scorePercentage = Math.round((marks / totalQuestions) * 100);
    const targetTopics = [...responsesByTopic.keys()];

    const quizRecord = await QuizModel.create({
      studentId,
      moduleId,
      quizDate: now,
      attemptMode,
      totalQuestions,
      durationSeconds: Number(durationSeconds) || 0,
      targetTopics,
      asnweredQuestions: gradedResponses.map((r) => ({
        questionId: r.questionId,
      })),
      responses: gradedResponses,
      marks,
    });

    const recentQuizzes = await QuizModel.find({ studentId, moduleId })
      .sort({ quizDate: 1 })
      .lean()
      .exec();
    const recentPercentages = recentQuizzes.map((qz) => {
      const denom =
        qz.totalQuestions ||
        qz.responses?.length ||
        qz.asnweredQuestions?.length ||
        10;
      return Math.round((qz.marks / denom) * 100);
    });

    const prediction = predictStudentOutcome(
      [...stateByTopic.values()],
      recentPercentages,
      now
    );

    return res.status(200).json({
      quizId: quizRecord._id,
      marks,
      totalQuestions,
      scorePercentage,
      attemptMode,
      questionReview,
      topicDeltas,
      prediction,
    });
  } catch (err) {
    console.error("Error submitting adaptive quiz:", err);
    return res.status(500).json({ message: err.message || "Failed to submit quiz" });
  }
};

module.exports.getStudentModuleAnalytics = async (req, res) => {
  try {
    const { studentId, moduleId } = req.params;
    const now = new Date();

    const [moduleDoc, skillStates, quizzes] = await Promise.all([
      ModuleModel.findById(moduleId).lean().exec(),
      StudentSkillStateModel.find({ studentId, moduleId }).lean().exec(),
      QuizModel.find({ studentId, moduleId })
        .sort({ quizDate: 1 })
        .lean()
        .exec(),
    ]);

    if (!moduleDoc) {
      return res.status(404).json({ message: "Module not found" });
    }

    const allTopics = extractModuleTopics(moduleDoc);
    const stateMap = new Map(skillStates.map((s) => [s.topic, s]));
    for (const s of skillStates) {
      if (!allTopics.includes(s.topic)) allTopics.push(s.topic);
    }

    const topics = allTopics.map((topic) =>
      formatSkillTopic(topic, stateMap.get(topic), now)
    );

    const recentPercentages = quizzes.map((qz) => {
      const denom =
        qz.totalQuestions ||
        qz.responses?.length ||
        qz.asnweredQuestions?.length ||
        10;
      return Math.round((qz.marks / denom) * 100);
    });

    const prediction = predictStudentOutcome(skillStates, recentPercentages, now);

    const activeTopics = topics.filter((t) => t.attempts > 0);
    const overallNormalizedGain =
      activeTopics.length > 0
        ? Number(
            (
              activeTopics.reduce((sum, t) => sum + t.normalizedGain, 0) /
              activeTopics.length
            ).toFixed(3)
          )
        : 0;

    return res.status(200).json({
      moduleId,
      moduleName: moduleDoc.moduleName,
      topics,
      strongTopics: topics.filter((t) => t.attempts > 0 && t.strengthStatus === "strong"),
      developingTopics: topics.filter(
        (t) => t.attempts > 0 && t.strengthStatus === "developing"
      ),
      weakTopics: topics.filter((t) => t.attempts > 0 && t.strengthStatus === "weak"),
      dueForRetestTopics: topics.filter((t) => t.dueForRetest),
      overallNormalizedGain,
      prediction,
      recentAttempts: quizzes.map((qz, idx) => {
        const denom =
          qz.totalQuestions ||
          qz.responses?.length ||
          qz.asnweredQuestions?.length ||
          10;
        return {
          _id: qz._id,
          attemptNumber: idx + 1,
          quizDate: qz.quizDate,
          attemptMode: qz.attemptMode || "standard",
          marks: qz.marks,
          totalQuestions: denom,
          scorePercentage: Math.round((qz.marks / denom) * 100),
          durationSeconds: qz.durationSeconds || 0,
          targetTopics: qz.targetTopics || [],
        };
      }),
    });
  } catch (err) {
    console.error("Error fetching student module analytics:", err);
    return res.status(500).json({ message: err.message || "Something went wrong!" });
  }
};

module.exports.getStudentOverview = async (req, res) => {
  try {
    const { studentId } = req.params;
    const now = new Date();

    const [student, modules, skillStates, quizzes] = await Promise.all([
      StudentModel.findById(studentId).lean().exec(),
      ModuleModel.find().lean().exec(),
      StudentSkillStateModel.find({ studentId }).lean().exec(),
      QuizModel.find({ studentId }).sort({ quizDate: -1 }).lean().exec(),
    ]);

    const studentBatch = student?.studentId
      ? String(student.studentId).split("-")[0]
      : null;

    const accessibleModules = modules.filter((m) => {
      if (!Array.isArray(m.allowedBatches) || m.allowedBatches.length === 0) {
        return true;
      }
      return studentBatch ? m.allowedBatches.includes(studentBatch) : true;
    });

    const statesByModule = new Map();
    for (const s of skillStates) {
      const key = String(s.moduleId);
      if (!statesByModule.has(key)) statesByModule.set(key, []);
      statesByModule.get(key).push(s);
    }

    const quizzesByModule = new Map();
    for (const q of quizzes) {
      const key = String(q.moduleId);
      if (!quizzesByModule.has(key)) quizzesByModule.set(key, []);
      quizzesByModule.get(key).push(q);
    }

    let completedModulesCount = 0;
    const moduleProgress = accessibleModules.map((mod) => {
      const key = String(mod._id);
      const modStates = statesByModule.get(key) || [];
      const modQuizzes = quizzesByModule.get(key) || [];
      const activeStates = modStates.filter((s) => (s.attempts || 0) > 0);
      const avgMastery =
        activeStates.length > 0
          ? Math.round(
              (activeStates.reduce(
                (acc, s) => acc + scaleDisplayMastery(s.probMastery),
                0
              ) /
                activeStates.length) *
                100
            )
          : 0;
      const avgScore =
        modQuizzes.length > 0
          ? Math.round(
              modQuizzes.reduce((acc, qz) => {
                const denom =
                  qz.totalQuestions ||
                  qz.responses?.length ||
                  qz.asnweredQuestions?.length ||
                  10;
                return acc + (qz.marks / denom) * 100;
              }, 0) / modQuizzes.length
            )
          : 0;

      if (modQuizzes.length > 0 && (avgMastery >= 75 || avgScore >= 75)) {
        completedModulesCount += 1;
      }

      const pred = predictStudentOutcome(
        modStates,
        modQuizzes.map((qz) => {
          const denom =
            qz.totalQuestions ||
            qz.responses?.length ||
            qz.asnweredQuestions?.length ||
            10;
          return Math.round((qz.marks / denom) * 100);
        }),
        now
      );

      return {
        moduleId: mod._id,
        moduleName: mod.moduleName,
        attemptsCount: modQuizzes.length,
        avgMasteryPct: avgMastery,
        avgScorePct: avgScore,
        predictedScorePct: pred.predictedScorePct,
        riskLevel: pred.riskLevel,
        weakTopics: pred.weakTopics,
        strongTopics: pred.strongTopics,
        dueTopics: pred.dueTopics,
      };
    });

    const totalStudySeconds = quizzes.reduce((acc, qz) => {
      if (qz.durationSeconds && qz.durationSeconds > 0) {
        return acc + qz.durationSeconds;
      }
      const qCount =
        qz.totalQuestions ||
        qz.responses?.length ||
        qz.asnweredQuestions?.length ||
        10;
      return acc + qCount * 30;
    }, 0);

    const moduleNameMap = new Map(
      modules.map((m) => [String(m._id), m.moduleName])
    );

    const activeStates = skillStates.filter((s) => (s.attempts || 0) > 0);
    const strongTopics = activeStates
      .filter((s) => s.strengthStatus === "strong")
      .map((s) => ({
        moduleId: s.moduleId,
        moduleName: moduleNameMap.get(String(s.moduleId)) || "Module",
        topic: s.topic,
        displayMastery: Math.round(scaleDisplayMastery(s.probMastery) * 100),
      }));

    const weakTopics = activeStates
      .filter((s) => s.strengthStatus === "weak")
      .sort((a, b) => a.probMastery - b.probMastery)
      .map((s) => ({
        moduleId: s.moduleId,
        moduleName: moduleNameMap.get(String(s.moduleId)) || "Module",
        topic: s.topic,
        displayMastery: Math.round(scaleDisplayMastery(s.probMastery) * 100),
        dueForRetest: Boolean(
          s.fsrs?.dueDate && new Date(s.fsrs.dueDate) <= now
        ),
      }));

    const dueRetests = activeStates
      .filter((s) => s.fsrs?.dueDate && new Date(s.fsrs.dueDate) <= now)
      .map((s) => ({
        moduleId: s.moduleId,
        moduleName: moduleNameMap.get(String(s.moduleId)) || "Module",
        topic: s.topic,
        displayMastery: Math.round(scaleDisplayMastery(s.probMastery) * 100),
        dueDate: s.fsrs.dueDate,
      }));

    const upcomingAssessments = accessibleModules
      .flatMap((m) =>
        (m.assessment || [])
          .filter(
            (a) =>
              String(a.assessmentStatus || "").toLowerCase() !== "hidden" &&
              (!a.dueTime || new Date(a.dueTime) >= now)
          )
          .map((a) => ({
            moduleId: m._id,
            moduleName: m.moduleName,
            assessmentName: a.assessmentName,
            unlockTime: a.unlockTime,
            dueTime: a.dueTime,
          }))
      )
      .sort((a, b) => new Date(a.dueTime || 0) - new Date(b.dueTime || 0))
      .slice(0, 5);

    const recentActivity = quizzes.slice(0, 6).map((qz) => {
      const denom =
        qz.totalQuestions ||
        qz.responses?.length ||
        qz.asnweredQuestions?.length ||
        10;
      return {
        moduleId: qz.moduleId,
        moduleName: moduleNameMap.get(String(qz.moduleId)) || "Module",
        attemptMode: qz.attemptMode || "standard",
        quizDate: qz.quizDate,
        marks: qz.marks,
        totalQuestions: denom,
        scorePercentage: Math.round((qz.marks / denom) * 100),
      };
    });

    return res.status(200).json({
      studentId,
      studentCode: student?.studentId || "Student",
      activeCoursesCount: accessibleModules.length,
      completedModulesCount,
      totalStudyMinutes: Math.round(totalStudySeconds / 60),
      strongTopics,
      weakTopics,
      dueRetests,
      upcomingAssessments,
      moduleProgress,
      recentActivity,
    });
  } catch (err) {
    console.error("Error fetching student overview:", err);
    return res.status(500).json({ message: err.message || "Something went wrong!" });
  }
};

module.exports.getModuleCohortAnalytics = async (req, res) => {
  try {
    const { moduleId } = req.params;
    const now = new Date();

    const [moduleDoc, quizzes, skillStates] = await Promise.all([
      ModuleModel.findById(moduleId).lean().exec(),
      QuizModel.find({ moduleId }).sort({ quizDate: 1 }).lean().exec(),
      StudentSkillStateModel.find({ moduleId }).lean().exec(),
    ]);

    if (!moduleDoc) {
      return res.status(404).json({ message: "Module not found" });
    }

    const studentIdSet = new Set([
      ...quizzes.map((q) => String(q.studentId)),
      ...skillStates.map((s) => String(s.studentId)),
    ]);

    const students =
      studentIdSet.size > 0
        ? await StudentModel.find({ _id: { $in: [...studentIdSet] } })
            .lean()
            .exec()
        : [];
    const studentMap = new Map(students.map((s) => [String(s._id), s]));

    const topics = extractModuleTopics(moduleDoc);
    for (const s of skillStates) {
      if (!topics.includes(s.topic)) topics.push(s.topic);
    }

    const statesByStudent = new Map();
    for (const s of skillStates) {
      const sid = String(s.studentId);
      if (!statesByStudent.has(sid)) statesByStudent.set(sid, []);
      statesByStudent.get(sid).push(s);
    }

    const quizzesByStudent = new Map();
    for (const q of quizzes) {
      const sid = String(q.studentId);
      if (!quizzesByStudent.has(sid)) quizzesByStudent.set(sid, []);
      quizzesByStudent.get(sid).push(q);
    }

    let highRiskCount = 0;
    let mediumRiskCount = 0;
    let lowRiskCount = 0;

    const matrix = [...studentIdSet].map((sid) => {
      const stu = studentMap.get(sid);
      const stuStates = statesByStudent.get(sid) || [];
      const stuQuizzes = quizzesByStudent.get(sid) || [];
      const recentPcts = stuQuizzes.map((qz) => {
        const denom =
          qz.totalQuestions ||
          qz.responses?.length ||
          qz.asnweredQuestions?.length ||
          10;
        return Math.round((qz.marks / denom) * 100);
      });

      const prediction = predictStudentOutcome(stuStates, recentPcts, now);
      if (prediction.riskLevel === "high") highRiskCount += 1;
      else if (prediction.riskLevel === "medium") mediumRiskCount += 1;
      else lowRiskCount += 1;

      const stateByTopic = new Map(stuStates.map((s) => [s.topic, s]));
      const topicScores = {};
      for (const topic of topics) {
        topicScores[topic] = formatSkillTopic(topic, stateByTopic.get(topic), now);
      }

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
        studentId: sid,
        indexNumber: stu?.studentId || "Unknown",
        attemptsCount: stuQuizzes.length,
        riskLevel: prediction.riskLevel,
        riskScore: prediction.riskScore,
        predictedScorePct: prediction.predictedScorePct,
        avgNormalizedGain,
        strongTopics: prediction.strongTopics,
        weakTopics: prediction.weakTopics,
        topicScores,
      };
    });

    const topicSummary = topics.map((topic) => {
      const topicRows = matrix
        .map((m) => m.topicScores[topic])
        .filter((cell) => cell && cell.attempts > 0);
      if (topicRows.length === 0) {
        return {
          topic,
          avgMastery: 0,
          avgBaseline: 0,
          avgNormalizedGain: 0,
          weakStudentCount: 0,
          strongStudentCount: 0,
        };
      }
      const avgMastery = Math.round(
        topicRows.reduce((acc, r) => acc + r.displayMastery, 0) /
          topicRows.length
      );
      const baselineRows = topicRows.filter((r) => r.baselineMastery !== null);
      const avgBaseline =
        baselineRows.length > 0
          ? Math.round(
              baselineRows.reduce(
                (acc, r) => acc + scaleDisplayMastery(r.baselineMastery) * 100,
                0
              ) / baselineRows.length
            )
          : avgMastery;
      const avgNormalizedGain = Number(
        (
          topicRows.reduce((acc, r) => acc + r.normalizedGain, 0) /
          topicRows.length
        ).toFixed(3)
      );
      return {
        topic,
        avgMastery,
        avgBaseline,
        avgNormalizedGain,
        weakStudentCount: topicRows.filter((r) => r.strengthStatus === "weak")
          .length,
        strongStudentCount: topicRows.filter(
          (r) => r.strengthStatus === "strong"
        ).length,
      };
    });

    const sortedByMastery = [...topicSummary]
      .filter((t) => t.avgMastery > 0)
      .sort((a, b) => a.avgMastery - b.avgMastery);

    const avgPredictedScore =
      matrix.length > 0
        ? Math.round(
            matrix.reduce((acc, m) => acc + m.predictedScorePct, 0) /
              matrix.length
          )
        : 0;
    const avgNormalizedGain =
      matrix.length > 0
        ? Number(
            (
              matrix.reduce((acc, m) => acc + m.avgNormalizedGain, 0) /
              matrix.length
            ).toFixed(3)
          )
        : 0;

    return res.status(200).json({
      moduleId,
      moduleName: moduleDoc.moduleName,
      topics,
      summary: {
        totalStudents: matrix.length,
        highRiskCount,
        mediumRiskCount,
        lowRiskCount,
        avgPredictedScore,
        avgNormalizedGain,
        weakestTopic: sortedByMastery[0]?.topic || null,
        strongestTopic:
          sortedByMastery[sortedByMastery.length - 1]?.topic || null,
      },
      topicSummary,
      matrix,
    });
  } catch (err) {
    console.error("Error fetching module cohort analytics:", err);
    return res.status(500).json({ message: err.message || "Something went wrong!" });
  }
};

module.exports.getLecturerOverview = async (req, res) => {
  try {
    const now = new Date();
    const [modules, studentsCount, quizzes, skillStates] = await Promise.all([
      ModuleModel.find().lean().exec(),
      StudentModel.countDocuments(),
      QuizModel.find().sort({ quizDate: 1 }).lean().exec(),
      StudentSkillStateModel.find().lean().exec(),
    ]);

    const statesByStudentModule = new Map();
    for (const s of skillStates) {
      const key = `${s.studentId}:${s.moduleId}`;
      if (!statesByStudentModule.has(key)) statesByStudentModule.set(key, []);
      statesByStudentModule.get(key).push(s);
    }

    const quizzesByStudentModule = new Map();
    const quizzesByModule = new Map();
    for (const q of quizzes) {
      const smKey = `${q.studentId}:${q.moduleId}`;
      if (!quizzesByStudentModule.has(smKey)) quizzesByStudentModule.set(smKey, []);
      quizzesByStudentModule.get(smKey).push(q);

      const mKey = String(q.moduleId);
      if (!quizzesByModule.has(mKey)) quizzesByModule.set(mKey, []);
      quizzesByModule.get(mKey).push(q);
    }

    // Aggregate per-student overall risk (latest / worst across modules)
    const studentKeys = new Set([
      ...quizzes.map((q) => String(q.studentId)),
      ...skillStates.map((s) => String(s.studentId)),
    ]);

    let low = 0;
    let medium = 0;
    let high = 0;

    for (const sid of studentKeys) {
      const stuStates = skillStates.filter((s) => String(s.studentId) === sid);
      const stuQuizzes = quizzes.filter((q) => String(q.studentId) === sid);
      const pcts = stuQuizzes.map((qz) => {
        const denom =
          qz.totalQuestions ||
          qz.responses?.length ||
          qz.asnweredQuestions?.length ||
          10;
        return Math.round((qz.marks / denom) * 100);
      });
      const pred = predictStudentOutcome(stuStates, pcts, now);
      if (pred.riskLevel === "high") high += 1;
      else if (pred.riskLevel === "medium") medium += 1;
      else low += 1;
    }

    const moduleSummaries = modules.map((m) => {
      const mKey = String(m._id);
      const mQuizzes = quizzesByModule.get(mKey) || [];
      const mStates = skillStates.filter(
        (s) => String(s.moduleId) === mKey && (s.attempts || 0) > 0
      );

      // Group quizzes by student to compute module pass rate (>= 40% avg)
      const byStu = new Map();
      for (const qz of mQuizzes) {
        const sid = String(qz.studentId);
        if (!byStu.has(sid)) byStu.set(sid, []);
        const denom =
          qz.totalQuestions ||
          qz.responses?.length ||
          qz.asnweredQuestions?.length ||
          10;
        byStu.get(sid).push((qz.marks / denom) * 100);
      }

      let passed = 0;
      for (const pcts of byStu.values()) {
        const avg = pcts.reduce((a, b) => a + b, 0) / pcts.length;
        if (avg >= 40) passed += 1;
      }

      const passRate =
        byStu.size > 0 ? Math.round((passed / byStu.size) * 100) : 0;
      const avgMastery =
        mStates.length > 0
          ? Math.round(
              (mStates.reduce(
                (acc, s) => acc + scaleDisplayMastery(s.probMastery),
                0
              ) /
                mStates.length) *
                100
            )
          : 0;
      const avgGain =
        mStates.length > 0
          ? Number(
              (
                mStates.reduce((acc, s) => acc + (s.normalizedGain || 0), 0) /
                mStates.length
              ).toFixed(3)
            )
          : 0;

      return {
        moduleId: m._id,
        moduleName: m.moduleName,
        moduleDescription: m.moduleDescription || "",
        noOfAssessments: m.noOfAssessments || (m.assessment || []).length,
        expectedStudyHours: m.expectedStudyHours || 0,
        questionCount: (m.quizQuestions || []).length,
        activeStudents: byStu.size,
        passRate,
        avgMastery,
        avgGain,
      };
    });

    const multiSnapshotStates = skillStates.filter(
      (s) => (s.history || []).length >= 2
    );
    const overallPerformanceIncrease =
      multiSnapshotStates.length > 0
        ? Number(
            (
              (multiSnapshotStates.reduce(
                (acc, s) => acc + (s.normalizedGain || 0),
                0
              ) /
                multiSnapshotStates.length) *
              100
            ).toFixed(2)
          )
        : 0;

    const upcomingAssessments = modules
      .flatMap((m) =>
        (m.assessment || [])
          .filter(
            (a) =>
              String(a.assessmentStatus || "").toLowerCase() !== "hidden" &&
              (!a.dueTime || new Date(a.dueTime) >= now)
          )
          .map((a) => ({
            moduleId: m._id,
            moduleName: m.moduleName,
            assessmentName: a.assessmentName,
            unlockTime: a.unlockTime,
            dueTime: a.dueTime,
          }))
      )
      .sort((a, b) => new Date(a.dueTime || 0) - new Date(b.dueTime || 0))
      .slice(0, 6);

    return res.status(200).json({
      totalRegisteredStudents: studentsCount,
      riskDistribution: {
        low,
        medium,
        high,
        totalActive: studentKeys.size,
      },
      overallPerformanceIncrease,
      modules: moduleSummaries,
      upcomingAssessments,
    });
  } catch (err) {
    console.error("Error fetching lecturer overview:", err);
    return res.status(500).json({ message: err.message || "Something went wrong!" });
  }
};
