import React, { useState, useEffect } from "react";
import {
  Box,
  Typography,
  Chip,
  LinearProgress,
  Alert,
  Grid,
} from "@mui/material";
import Header from "../../components/Header";
import PaperBg from "../../components/PaperBg";
import UpcomingAct from "../../components/UpcomingAct";
import StuAssessField from "../../components/StuAssessField";
import QuizField from "../../components/QuizField";
import LMSButton from "../../components/LMSButton";
import { useNavigate, useParams } from "react-router-dom";
import { Radar, Bar } from "react-chartjs-2";
import "chart.js/auto";
import { baseURL } from "../../utils/constant";

const riskChipProps = (level) => {
  if (level === "high") {
    return {
      label: "Risk: HIGH",
      sx: { backgroundColor: "#FFE4E6", color: "#BE123C" },
    };
  }
  if (level === "medium") {
    return {
      label: "Risk: MEDIUM",
      sx: { backgroundColor: "#FEF3C7", color: "#B45309" },
    };
  }
  return {
    label: "Risk: LOW",
    sx: { backgroundColor: "#D1FAE5", color: "#047857" },
  };
};

const strengthColor = (status) => {
  if (status === "strong") return "success";
  if (status === "weak") return "error";
  return "warning";
};

const CourseInfo = () => {
  const [moduleDetails, setModuleDetails] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [quizData, setQuizData] = useState([]);
  const { moduleId } = useParams();
  const navigate = useNavigate();
  const studentId = localStorage.getItem("studentId");

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [modRes, quizRes, analyticsRes] = await Promise.all([
          fetch(`${baseURL}/getmodule/${moduleId}`),
          fetch(`${baseURL}/quiz/get/${studentId}/${moduleId}`),
          fetch(`${baseURL}/analytics/student/${studentId}/module/${moduleId}`),
        ]);

        if (modRes.ok) {
          setModuleDetails(await modRes.json());
        }
        if (quizRes.ok) {
          setQuizData(await quizRes.json());
        }
        if (analyticsRes.ok) {
          setAnalytics(await analyticsRes.json());
        }
      } catch (error) {
        console.error("Error fetching course data: ", error);
      }
    };

    fetchAll();
  }, [moduleId, studentId]);

  if (!moduleDetails) {
    return <Typography>Loading...</Typography>;
  }

  const {
    _id = moduleId,
    moduleName,
    quizQuestions,
    assessment,
  } = moduleDetails;

  const topics = analytics?.topics || [];
  const attemptedTopics = topics.filter((t) => t.attempts > 0);
  const weakTopicNames = (analytics?.weakTopics || []).map((t) => t.topic);
  const dueTopicNames = (analytics?.dueForRetestTopics || []).map(
    (t) => t.topic
  );
  const prediction = analytics?.prediction;

  const chartLabels = topics.map((t) => t.topic);
  const baselineValues = topics.map((t) =>
    t.baselineMastery !== null && t.baselineMastery !== undefined
      ? Math.round(Math.min(Math.max(t.baselineMastery / 0.95, 0), 1) * 100)
      : 0
  );
  const currentValues = topics.map((t) => t.displayMastery || 0);

  const chartData = {
    labels: chartLabels,
    datasets: [
      {
        label: "Baseline Mastery (%)",
        data: baselineValues,
        backgroundColor: "rgba(148, 163, 184, 0.25)",
        borderColor: "#94A3B8",
        borderWidth: 2,
      },
      {
        label: "Current Mastery (%)",
        data: currentValues,
        backgroundColor: "rgba(13, 148, 136, 0.25)",
        borderColor: "#0D9488",
        borderWidth: 2,
      },
    ],
  };

  return (
    <Box pb="24px">
      <Header
        title={moduleName || "Course"}
        subtitle="Predictive Strong vs. Weak Analysis & Adaptive Practice"
      />

      {/* Predictive Summary & Strong vs Weak Profile */}
      {analytics && (
        <Box mb={3}>
          <PaperBg customWidth="100%" sx={{ p: "24px" }}>
            <Box
              display="flex"
              justifyContent="space-between"
              alignItems="center"
              flexWrap="wrap"
              gap={2}
              mb={2}
            >
              <Typography variant="h4">
                Predictive Learning Profile (Strong vs. Weak)
              </Typography>
              <Box display="flex" gap={1} flexWrap="wrap">
                <Chip
                  label={`Predicted Readiness: ${
                    prediction?.predictedScorePct ?? 0
                  }%`}
                  sx={{ backgroundColor: "#CCFBF1", color: "#0F766E" }}
                />
                <Chip {...riskChipProps(prediction?.riskLevel)} />
                <Chip
                  label={`Normalized Gain (g): ${analytics.overallNormalizedGain >= 0 ? "+" : ""
                    }${Math.round((analytics.overallNormalizedGain || 0) * 100)}%`}
                  variant="outlined"
                  sx={{ borderColor: "#CBD5E1", color: "#334155" }}
                />
              </Box>
            </Box>

            {prediction?.recommendedAction && (
              <Alert
                severity={weakTopicNames.length > 0 ? "warning" : "info"}
                sx={{ mb: 2.5, borderRadius: "10px" }}
              >
                <strong>Next Recommended Step:</strong>{" "}
                {prediction.recommendedAction}
              </Alert>
            )}

            <Grid container spacing={3}>
              <Grid item xs={12} md={5}>
                <Box
                  sx={{
                    height: 310,
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "center",
                  }}
                >
                  <Typography variant="h5" mb={1}>
                    Baseline vs. Current Topic Mastery
                  </Typography>
                  {topics.length >= 3 ? (
                    <Box sx={{ height: 270 }}>
                      <Radar
                        data={chartData}
                        options={{
                          maintainAspectRatio: false,
                          animation: false,
                          scales: {
                            r: { min: 0, max: 100, ticks: { stepSize: 25 } },
                          },
                        }}
                      />
                    </Box>
                  ) : topics.length > 0 ? (
                    <Box sx={{ height: 240 }}>
                      <Bar
                        data={chartData}
                        options={{
                          maintainAspectRatio: false,
                          animation: false,
                          scales: { y: { min: 0, max: 100 } },
                        }}
                      />
                    </Box>
                  ) : (
                    <Typography color="text.secondary">
                      No topic-tagged questions yet.
                    </Typography>
                  )}
                </Box>
              </Grid>

              <Grid item xs={12} md={7}>
                <Typography variant="h5" mb={1.5}>
                  Topic Mastery Breakdown ({attemptedTopics.length}/{topics.length}{" "}
                  assessed)
                </Typography>
                <Grid container spacing={1.5}>
                  {topics.map((t) => {
                    const baselinePct =
                      t.baselineMastery !== null &&
                        t.baselineMastery !== undefined
                        ? Math.round(
                          Math.min(Math.max(t.baselineMastery / 0.95, 0), 1) *
                          100
                        )
                        : null;
                    const delta =
                      baselinePct !== null
                        ? t.displayMastery - baselinePct
                        : 0;

                    return (
                      <Grid item xs={12} sm={6} key={t.topic}>
                        <Box
                          sx={{
                            border: "1px solid #E2E8F0",
                            borderRadius: "12px",
                            p: 1.75,
                            backgroundColor: "#FFFFFF",
                          }}
                        >
                          <Box
                            display="flex"
                            justifyContent="space-between"
                            alignItems="center"
                            mb={0.5}
                          >
                            <Typography variant="h6" color="#0F172A">
                              {t.topic}
                            </Typography>
                            <Chip
                              label={t.tier}
                              size="small"
                              color={
                                t.attempts === 0
                                  ? "default"
                                  : strengthColor(t.strengthStatus)
                              }
                            />
                          </Box>

                          <Box
                            display="flex"
                            justifyContent="space-between"
                            mb={0.75}
                          >
                            <Typography variant="body2" color="#475569">
                              Mastery: <strong>{t.displayMastery}%</strong>
                              {baselinePct !== null &&
                                ` (${delta >= 0 ? "+" : ""}${delta}%)`}
                            </Typography>
                            <Typography variant="caption" color="#64748B">
                              {t.attempts > 0 ? t.fluencyFlag : "untested"}
                            </Typography>
                          </Box>

                          <LinearProgress
                            variant="determinate"
                            value={t.displayMastery}
                            color={
                              t.attempts === 0
                                ? "inherit"
                                : strengthColor(t.strengthStatus)
                            }
                            sx={{
                              height: 7,
                              borderRadius: 4,
                              mb: 1.25,
                              backgroundColor: "#E2E8F0",
                            }}
                          />

                          <Box
                            display="flex"
                            justifyContent="space-between"
                            alignItems="center"
                            gap={1}
                          >
                            <Box display="flex" gap={0.5} flexWrap="wrap">
                              {t.dueForRetest && (
                                <Chip
                                  label="Due"
                                  size="small"
                                  color="warning"
                                  variant="outlined"
                                />
                              )}
                              {t.missedCount > 0 && (
                                <Chip
                                  label={`${t.missedCount} missed`}
                                  size="small"
                                  variant="outlined"
                                />
                              )}
                            </Box>
                            <LMSButton
                              customHeight="30px"
                              customFontSize="12px"
                              onClick={() =>
                                navigate(
                                  `/student/courses/attempt-quiz/${moduleId}?mode=remediate&topics=${encodeURIComponent(
                                    t.topic
                                  )}`
                                )
                              }
                            >
                              Drill Topic
                            </LMSButton>
                          </Box>
                        </Box>
                      </Grid>
                    );
                  })}
                </Grid>
              </Grid>
            </Grid>
          </PaperBg>
        </Box>
      )}

      {/* Bottom 8/4 Grid */}
      <Grid container spacing={2.5}>
        <Grid item xs={12} lg={8}>
          <PaperBg customWidth="100%" sx={{ p: "24px" }}>
            <Typography variant="h4" mb={1}>
              Adaptive & Practice Modes
            </Typography>

            <StuAssessField
              title="1. Diagnostic Baseline Quiz"
              questions={`Balanced across ${
                topics.length || 1
              } topic(s) • Maps strong vs. weak side`}
              duration="Duration: 30 mins"
              quizId={_id}
              mode="diagnostic"
              buttonLabel="Start Diagnostic"
            />

            <StuAssessField
              title="2. Weak-Side Remediation Drill"
              questions={
                weakTopicNames.length > 0
                  ? `Targets weak areas: ${weakTopicNames.join(", ")}`
                  : "Targets your lowest-mastery & missed questions"
              }
              duration="Adaptive IRT + Missed Items"
              quizId={_id}
              mode="remediate"
              topics={weakTopicNames}
              buttonLabel="Drill Weak Side"
              highlight={weakTopicNames.length > 0}
            />

            <StuAssessField
              title="3. Weak-Side Retest (Verify Improvement)"
              questions={
                dueTopicNames.length > 0
                  ? `Spaced-repetition check due: ${dueTopicNames.join(", ")}`
                  : "Unseen questions on weak topics to prove gain"
              }
              duration="Measures Normalized Gain (g)"
              quizId={_id}
              mode="retest"
              topics={
                dueTopicNames.length > 0 ? dueTopicNames : weakTopicNames
              }
              buttonLabel="Retest Weak Side"
              highlight={dueTopicNames.length > 0}
            />

            <StuAssessField
              title="4. Standard Practice Quiz"
              questions={`Question Bank Size: ${
                quizQuestions ? quizQuestions.length : 0
              }`}
              duration="Duration: 30 mins"
              quizId={_id}
              mode="standard"
              buttonLabel="Standard Quiz"
            />

            {Array.isArray(assessment) &&
              assessment.map((assessmentItem, index) => (
                <StuAssessField
                  key={index}
                  title={assessmentItem.assessmentName}
                  questions={`Number of Questions: ${
                    assessmentItem.assessmentQuestions
                      ? assessmentItem.assessmentQuestions.length
                      : assessmentItem.assementQuestions
                      ? assessmentItem.assementQuestions.length
                      : 0
                  }`}
                  duration="Duration: 30 mins"
                  assessmentId={assessmentItem._id}
                />
              ))}
          </PaperBg>
        </Grid>

        <Grid item xs={12} lg={4}>
          <Box display="flex" flexDirection="column" gap={2.5}>
            <PaperBg customWidth="100%" sx={{ p: "24px" }}>
              <Typography variant="h4" mb={1}>
                Upcoming Activities
              </Typography>
              {Array.isArray(assessment) && assessment.length > 0 ? (
                assessment.slice(0, 2).map((a, idx) => (
                  <UpcomingAct
                    key={idx}
                    time={`${a.assessmentName} — Due: ${a.dueTime
                      ? new Date(a.dueTime).toLocaleString()
                      : "Not scheduled"
                      }`}
                    duration="30 mins"
                  />
                ))
              ) : (
                <UpcomingAct time="No Assessments Scheduled" duration="0" />
              )}
            </PaperBg>

            <PaperBg customWidth="100%" sx={{ p: "24px" }}>
              <Typography variant="h4" mb={1.5}>
                Quiz Attempts
              </Typography>
              <Box sx={{ overflowY: "auto", maxHeight: "420px" }}>
                {quizData.length === 0 ? (
                  <Typography color="text.secondary">
                    No quiz attempts recorded yet. Start with the Diagnostic
                    Baseline Quiz!
                  </Typography>
                ) : (
                  [...quizData].reverse().map((quiz, index) => (
                    <Box key={quiz._id || index} mb={1.5}>
                      <QuizField
                        title={`Mode: ${(
                          quiz.attemptMode || "standard"
                        ).toUpperCase()}`}
                        time={quiz.quizDate}
                        duration={
                          quiz.durationSeconds
                            ? `${Math.max(
                                1,
                                Math.round(quiz.durationSeconds / 60)
                              )} min`
                            : "30 mins"
                        }
                        score={`${quiz.marks} / ${
                          quiz.totalQuestions ||
                          quiz.responses?.length ||
                          quiz.asnweredQuestions?.length ||
                          10
                        }`}
                      />
                    </Box>
                  ))
                )}
              </Box>
            </PaperBg>
          </Box>
        </Grid>
      </Grid>
    </Box>
  );
};

export default CourseInfo;
