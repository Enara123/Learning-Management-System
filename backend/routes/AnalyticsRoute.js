const { Router } = require("express");
const {
  submitAdaptiveQuiz,
  getStudentModuleAnalytics,
  getStudentOverview,
  getModuleCohortAnalytics,
  getLecturerOverview,
} = require("../controllers/AnalyticsController");

const router = Router();

router.post("/quiz/submit", submitAdaptiveQuiz);
router.get(
  "/analytics/student/:studentId/module/:moduleId",
  getStudentModuleAnalytics
);
router.get("/analytics/student/:studentId/overview", getStudentOverview);
router.get("/analytics/module/:moduleId/cohort", getModuleCohortAnalytics);
router.get("/analytics/lecturer/overview", getLecturerOverview);

module.exports = router;
