const ModuleModel = require("../models/ModuleModel");
const QuizModel = require("../models/QuizModel");
const StudentSkillStateModel = require("../models/StudentSkillStateModel");
const {
  fisherYatesShuffle,
  selectAdaptiveQuestions,
} = require("../services/adaptiveEngine");

module.exports.getModules = async (req, res) => {
  try {
    const modules = await ModuleModel.find();
    res.send(modules);
  } catch (err) {
    console.error(err);
    res.status(500).send({ error: err, msg: "Something went wrong!" });
  }
};

module.exports.getModulesById = (req, res) => {
  const { id } = req.params;
  const module = ModuleModel.findById(id)
    .then((data) => {
      if (!data) {
        return res.status(404).send("Module not found");
      }
      res.json(data);
    })
    .catch((err) => {
      console.log(err);
      res.send({ error: err, msg: "Something went wrong!" });
    });
};

module.exports.saveModule = (req, res) => {
  const {
    moduleName,
    moduleDescription,
    noOfAssessments,
    expectedStudyHours,
    moduleStatus,
  } = req.body;

  ModuleModel.create({
    moduleName,
    moduleDescription,
    noOfAssessments,
    expectedStudyHours,
    moduleStatus,
  })
    .then((data) => {
      console.log("Saved Successfully...");
      res.status(201).send(data);
    })
    .catch((err) => {
      console.log(err);
      res.send({ error: err, msg: "Something went wrong!" });
    });
};

module.exports.updateModule = (req, res) => {
  const { id } = req.params;
  const {
    moduleName,
    moduleDescription,
    noOfAssessments,
    expectedStudyHours,
    moduleStatus,
  } = req.body;

  ModuleModel.findByIdAndUpdate(id, {
    moduleName,
    moduleDescription,
    noOfAssessments,
    expectedStudyHours,
    moduleStatus,
  })
    .then(() => res.send("Updated successfully"))
    .catch((err) => {
      console.log(err);
      res.send({ error: err, msg: "Something went wrong!" });
    });
};

module.exports.deleteModule = (req, res) => {
  const { id } = req.params;

  ModuleModel.findByIdAndDelete(id)
    .then(() => res.send("Deleted successfully"))
    .catch((err) => {
      console.log(err);
      res.send({ error: err, msg: "Something went wrong!" });
    });
};

module.exports.addNewQuestion = (req, res) => {
  const { id } = req.params;
  const question = req.body;
  const topic =
    question.topic && String(question.topic).trim()
      ? String(question.topic).trim()
      : "General";

  const newQuestion = {
    questionNumber: question.questionNumber,
    topic,
    complexity: question.complexity,
    question: question.question,
    answer: question.answer,
    status: question.status,
    correctAnswer: question.correctAnswer,
    explanation: question.explanation || "",
  };

  ModuleModel.findOneAndUpdate(
    { _id: id },
    {
      $push: { quizQuestions: newQuestion },
      $addToSet: { topics: topic },
    },
    { new: true }
  )
    .then((updatedModule) => {
      if (!updatedModule) {
        return res.status(404).send("Module not found");
      }
      res.json(updatedModule);
    })
    .catch((err) => {
      console.log(err);
      res.status(500).send({ error: err, msg: "Something went wrong!" });
    });
};

module.exports.updateQuestion = (req, res) => {
  const { id } = req.params;
  const question = req.body;
  const topic =
    question.topic && String(question.topic).trim()
      ? String(question.topic).trim()
      : "General";

  const updatedQuestion = {
    questionNumber: question.questionNumber,
    topic,
    complexity: question.complexity,
    question: question.question,
    answer: question.answer,
    status: question.status,
    correctAnswer: question.correctAnswer,
    explanation: question.explanation || "",
  };

  ModuleModel.findOneAndUpdate(
    { _id: id, "quizQuestions._id": question._id },
    {
      $set: { "quizQuestions.$": updatedQuestion },
      $addToSet: { topics: topic },
    },
    { new: true }
  )
    .then((updatedModule) => {
      if (!updatedModule) {
        return res.status(404).send("Module not found");
      }
      res.json(updatedModule);
    })
    .catch((err) => {
      console.log(err);
      res.status(500).send({ error: err, msg: "Something went wrong!" });
    });
};

module.exports.deleteQuestion = (req, res) => {
  const { id } = req.params;

  ModuleModel.findOneAndUpdate(
    { _id: id },
    { $pull: { quizQuestions: { _id: req.body._id } } },
    { new: true }
  )
    .then((updatedModule) => {
      if (!updatedModule) {
        return res.status(404).send("Module not found");
      }
      res.json(updatedModule);
    })
    .catch((err) => {
      console.log(err);
      res.status(500).send({ error: err, msg: "Something went wrong!" });
    });
};

module.exports.hideQuestion = (req, res) => {
  const { id } = req.params;

  ModuleModel.findOneAndUpdate(
    { _id: id, "quizQuestions._id": req.body._id },
    { $set: { "quizQuestions.$.status": "Hidden" } },
    { new: true }
  )
    .then((updatedModule) => {
      if (!updatedModule) {
        return res.status(404).send("Module not found");
      }
      res.json(updatedModule);
    })
    .catch((err) => {
      console.log(err);
      res.status(500).send({ error: err, msg: "Something went wrong!" });
    });
};

module.exports.unHideQuestion = (req, res) => {
  const { id } = req.params;

  ModuleModel.findOneAndUpdate(
    { _id: id, "quizQuestions._id": req.body._id },
    { $set: { "quizQuestions.$.status": "Active" } },
    { new: true }
  )
    .then((updatedModule) => {
      if (!updatedModule) {
        return res.status(404).send("Module not found");
      }
      res.json(updatedModule);
    })
    .catch((err) => {
      console.log(err);
      res.status(500).send({ error: err, msg: "Something went wrong!" });
    });
};

module.exports.getQuestions = async (req, res) => {
  try {
    const { studentId, moduleId } = req.params;

    const answeredQuestions = await QuizModel.find({ studentId, moduleId })
      .select("asnweredQuestions.questionId")
      .exec()
      .then((quizData) =>
        quizData.flatMap((data) =>
          (data.asnweredQuestions || []).map((ans) => String(ans.questionId))
        )
      );

    const answeredSet = new Set(answeredQuestions);

    const module = await ModuleModel.findById(moduleId)
      .select("quizQuestions")
      .exec();

    if (!module) {
      return res.status(404).send("Module not found");
    }

    const availableQuestions = module.quizQuestions.filter(
      (question) =>
        !answeredSet.has(String(question._id)) &&
        String(question.status || "Active").toLowerCase() !== "hidden"
    );

    if (availableQuestions.length === 0) {
      return res.status(404).send("Questions are finished");
    }

    const shuffledQuestions = fisherYatesShuffle(availableQuestions);

    const randomQuestions = shuffledQuestions.slice(0, 10);

    res.json(randomQuestions);
  } catch (err) {
    console.error("Error fetching questions:", err);
    res.status(500).send({ error: err, msg: "Something went wrong!" });
  }
};

module.exports.getAdaptiveQuestions = async (req, res) => {
  try {
    const { studentId, moduleId } = req.params;
    const rawMode = String(req.query.mode || "standard").toLowerCase();
    const allowedModes = ["diagnostic", "standard", "remediate", "retest"];
    const mode = allowedModes.includes(rawMode) ? rawMode : "standard";
    const focusTopics = req.query.topics
      ? String(req.query.topics)
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean)
      : [];
    const count = Math.min(Math.max(Number(req.query.count) || 10, 1), 30);

    const [module, skillStates, quizzes] = await Promise.all([
      ModuleModel.findById(moduleId)
        .select("moduleName quizQuestions")
        .lean()
        .exec(),
      StudentSkillStateModel.find({ studentId, moduleId }).lean().exec(),
      QuizModel.find({ studentId, moduleId })
        .select("asnweredQuestions responses")
        .lean()
        .exec(),
    ]);

    if (!module) {
      return res.status(404).json({ message: "Module not found" });
    }

    const answeredQuestionIds = quizzes.flatMap((q) => {
      const legacy = (q.asnweredQuestions || []).map((a) => String(a.questionId));
      const rich = (q.responses || []).map((r) => String(r.questionId));
      return [...legacy, ...rich];
    });

    const { selectedQuestions, targetTopics } = selectAdaptiveQuestions({
      allQuestions: module.quizQuestions || [],
      skillStates,
      answeredQuestionIds,
      mode,
      focusTopics,
      count,
    });

    // Never leak correctAnswer or explanation to client before submission
    const sanitizedQuestions = selectedQuestions.map((q) => ({
      _id: q._id,
      questionNumber: q.questionNumber,
      topic: (q.topic && String(q.topic).trim()) || "General",
      complexity: q.complexity || 1,
      question: q.question,
      answer: q.answer || [],
    }));

    return res.status(200).json({
      moduleId,
      moduleName: module.moduleName,
      mode,
      targetTopics,
      totalAvailable: (module.quizQuestions || []).filter(
        (q) => String(q.status || "Active").toLowerCase() !== "hidden"
      ).length,
      questions: sanitizedQuestions,
    });
  } catch (err) {
    console.error("Error fetching adaptive questions:", err);
    return res.status(500).json({ message: err.message || "Something went wrong!" });
  }
};

module.exports.getQuestion = async (req, res) => {
  const { moduleId, questionId } = req.params;

  try {
    const question = await ModuleModel.findOne(
      { _id: moduleId, "quizQuestions._id": questionId },
      { "quizQuestions.$": 1 }
    ).exec();

    res.json(question);
  } catch (err) {
    console.log("Error fetching question", err);
    res.status(400).json({ message: err.message });
  }
};


module.exports.getQuizQuestions = async (req, res) => {
  try {
    const { moduleId } = req.params;

    const module = await ModuleModel.findById(moduleId)
      .select("quizQuestions")
      .exec();

    if (!module) {
      return res.status(404).send("Module not found");
    }

    res.json(module);
  } catch (err) {
    console.error("Error fetching quiz questions:", err);
    res.status(500).send({ error: err, msg: "Something went wrong!" });
  }
};

module.exports.addAssessment = (req, res) => {
  const { id } = req.params;
  const assessment = req.body;

  const newAssessment = {
    assessmentNumber: assessment.assessmentNumber,
    assessmentName: assessment.assessmentName,
    assessmentDescription: assessment.assessmentDescription,
    assessmentStatus: assessment.assessmentStatus,
    unlockTime: assessment.unlockTime,
    dueTime: assessment.dueTime,
    assessmentQuestions: assessment.assessmentQuestions,
  };

  ModuleModel.findOneAndUpdate(
    { _id: id },
    { $push: { assessment: newAssessment } },
    { new: true }
  )
    .then((updatedModule) => {
      if (!updatedModule) {
        return res.status(404).send("Module not found");
      }
      res.json(updatedModule);
    })
    .catch((err) => {
      console.log(err);
      res.status(500).send({ error: err, msg: "Something went wrong!" });
    });
};

module.exports.updateAssessment = (req, res) => {
  const { id } = req.params;
  const assessment = req.body;

  const updatedAssessment = {
    assessmentNumber: assessment.assessmentNumber,
    assessmentName: assessment.assessmentName,
    assessmentDescription: assessment.assessmentDescription,
    assessmentStatus: assessment.assessmentStatus,
    unlockTime: assessment.unlockTime,
    dueTime: assessment.dueTime,
    assessmentQuestions: assessment.assessmentQuestions,
  };

  ModuleModel.findOneAndUpdate(
    { _id: id, "assessment._id": assessment._id },
    { $set: { "assessment.$": updatedAssessment } },
    { new: true }
  )
    .then((updatedModule) => {
      if (!updatedModule) {
        return res.status(404).send("Module not found");
      }
      res.json(updatedModule);
    })
    .catch((err) => {
      console.log(err);
      res.status(500).send({ error: err, msg: "Something went wrong!" });
    });
};

module.exports.deleteAssessment = (req, res) => {
  const { id } = req.params;

  ModuleModel.findOneAndUpdate(
    { _id: id },
    { $pull: { assessment: { _id: req.body._id } } },
    { new: true }
  )
    .then((updatedModule) => {
      if (!updatedModule) {
        return res.status(404).send("Module not found");
      }
      res.json(updatedModule);
    })
    .catch((err) => {
      console.log(err);
      res.status(500).send({ error: err, msg: "Something went wrong!" });
    });
};

module.exports.hideAssessment = (req, res) => {
  const { id } = req.params;

  ModuleModel.findOneAndUpdate(
    { _id: id, "assessment._id": req.body._id },
    { $set: { "assessment.$.assessmentStatus": "Hidden" } },
    { new: true }
  )
    .then((updatedModule) => {
      if (!updatedModule) {
        return res.status(404).send("Module not found");
      }
      res.json(updatedModule);
    })
    .catch((err) => {
      console.log(err);
      res.status(500).send({ error: err, msg: "Something went wrong!" });
    });
};

module.exports.unHideAssessment = (req, res) => {
  const { id } = req.params;

  ModuleModel.findOneAndUpdate(
    { _id: id, "assessment._id": req.body._id },
    { $set: { "assessment.$.assessmentStatus": "Active" } },
    { new: true }
  )
    .then((updatedModule) => {
      if (!updatedModule) {
        return res.status(404).send("Module not found");
      }
      res.json(updatedModule);
    })
    .catch((err) => {
      console.log(err);
      res.status(500).send({ error: err, msg: "Something went wrong!" });
    });
};

module.exports.getAssessments = (req, res) => {
  const { id } = req.params;

  ModuleModel.findById(id)
    .select("assessment")
    .exec()
    .then((module) => {
      if (!module) {
        return res.status(404).send("Module not found");
      }
      res.json(module.assessment);
    })
    .catch((err) => {
      console.log(err);
      res.status(500).send({ error: err, msg: "Something went wrong!" });
    });
};

module.exports.addAssessmentQuestion = (req, res) => {
  const { id, assessmentId } = req.params;
  const question = req.body;

  const newQuestion = {
    questionNumber: question.questionNumber,
    question: question.question,
    answer: question.answer,
    status: question.status,
    correctAnswer: question.correctAnswer,
  };

  ModuleModel.findOneAndUpdate(
    { _id: id, "assessment._id": assessmentId },
    { $push: { "assessment.$.assessmentQuestions": newQuestion } },
    { new: true }
  )
    .then((updatedModule) => {
      if (!updatedModule) {
        return res.status(404).send("Module not found");
      }
      res.json(updatedModule);
    })
    .catch((err) => {
      console.log(err);
      res.status(500).send({ error: err, msg: "Something went wrong!" });
    });
};

module.exports.updateAssessmentQuestion = (req, res) => {
  const { id } = req.params;
  const question = req.body;

  const updatedQuestion = {
    questionNumber: question.questionNumber,
    question: question.question,
    answer: question.answer,
    status: question.status,
    correctAnswer: question.correctAnswer,
  };

  ModuleModel.findOneAndUpdate(
    { _id: id, "assessment._id": question._id },
    { $set: { "assessment.$.assessmentQuestions.$": updatedQuestion } },
    { new: true }
  )
    .then((updatedModule) => {
      if (!updatedModule) {
        return res.status(404).send("Module not found");
      }
      res.json(updatedModule);
    })
    .catch((err) => {
      console.log(err);
      res.status(500).send({ error: err, msg: "Something went wrong!" });
    });
};

module.exports.deleteAssessmentQuestion = (req, res) => {
  const { id } = req.params;

  ModuleModel.findOneAndUpdate(
    { _id: id, "assessment._id": req.body._id },
    { $pull: { "assessment.$.assessmentQuestions": { _id: req.body._id } } },
    { new: true }
  )
    .then((updatedModule) => {
      if (!updatedModule) {
        return res.status(404).send("Module not found");
      }
      res.json(updatedModule);
    })
    .catch((err) => {
      console.log(err);
      res.status(500).send({ error: err, msg: "Something went wrong!" });
    });
};

module.exports.hideAssessmentQuestion = (req, res) => {
  const { id } = req.params;

  ModuleModel.findOneAndUpdate(
    { _id: id, "assessment._id": req.body._id },
    { $set: { "assessment.$.assessmentQuestions.$.status": "Hidden" } },
    { new: true }
  )
    .then((updatedModule) => {
      if (!updatedModule) {
        return res.status(404).send("Module not found");
      }
      res.json(updatedModule);
    })
    .catch((err) => {
      console.log(err);
      res.status(500).send({ error: err, msg: "Something went wrong!" });
    });
};

module.exports.unHideAssessmentQuestion = (req, res) => {
  const { id } = req.params;

  ModuleModel.findOneAndUpdate(
    { _id: id, "assessment._id": req.body._id },
    { $set: { "assessment.$.assessmentQuestions.$.status": "Active" } },
    { new: true }
  )
    .then((updatedModule) => {
      if (!updatedModule) {
        return res.status(404).send("Module not found");
      }
      res.json(updatedModule);
    })
    .catch((err) => {
      console.log(err);
      res.status(500).send({ error: err, msg: "Something went wrong!" });
    });
};

module.exports.getAssessmentQuestions = (req, res) => {
  const { id } = req.params;

  ModuleModel.findById(id)
    .select("assessment.assessmentQuestions")
    .exec()
    .then((module) => {
      if (!module) {
        return res.status(404).send("Module not found");
      }
      res.json(module.assessment.assessmentQuestions);
    })
    .catch((err) => {
      console.log(err);
      res.status(500).send({ error: err, msg: "Something went wrong!" });
    });
};

module.exports.setAllowedBatch = (req, res) => {
  const { id } = req.params;

  const { batchId } = req.body;

  ModuleModel.findOneAndUpdate(
    { _id: id },
    { $push: { allowedBatches: batchId } },
    { new: true }
  )
    .then((updatedModule) => {
      if (!updatedModule) {
        return res.status(404).send("Module not found");
      }
      res.json(updatedModule);
    })
    .catch((err) => {
      console.log(err);
      res.status(500).send({ error: err, msg: "Something went wrong!" });
    });
};

module.exports.getAllowedBatches = (req, res) => {
  const { id } = req.params;

  ModuleModel.findById(id)
    .select("allowedBatches")
    .exec()
    .then((module) => {
      if (!module) {
        return res.status(404).send("Module not found");
      }
      res.json(module.allowedBatches);
    })
    .catch((err) => {
      console.log(err);
      res.status(500).send({ error: err, msg: "Something went wrong!" });
    });
};
