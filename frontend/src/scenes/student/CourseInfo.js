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

const riskColor = (level) => {
  if (level === "high") return "error";
  if (level === "medium") return "warning";
  return "success";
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
    return <p>Loading...</p>;
  }

  const {
    _id = moduleId,
    moduleName,
    quizQuestions,
    assessment,
  } = moduleDetails;
  const paperBgStyle = { padding: "24px" };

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
        backgroundColor: "rgba(160, 157, 157, 0.25)",
        borderColor: "#888888",
        borderWidth: 2,
      },
      {
        label: "Current Mastery (%)",
        data: currentValues,
        backgroundColor: "rgba(11, 226, 226, 0.28)",
        borderColor: "#0BE2E2",
        borderWidth: 2,
      },
    ],
  };

  return (
    <Box mt="20px" pb="40px">
      <Box display="flex" justifyContent="space-between" alignItems="center">
        <Header
          title={moduleName || "Course"}
          subtitle="Predictive Strong vs. Weak Analysis & Adaptive Practice"
        />
      </Box>

      {/* Predictive Summary & Strong vs Weak Profile */}
      {analytics && (
        <Box mb="24px">
          <PaperBg customWidth="100%" customMinHeight={260} sx={paperBgStyle}>
            <Box
              display="flex"
              justifyContent="space-between"
              alignItems="center"
              flexWrap="wrap"
              gap={2}
              mb={2}
            >
              <Typography variant="h3">
                Predictive Learning Profile (Strong vs. Weak)
              </Typography>
              <Box display="flex" gap={1.5} flexWrap="wrap">
                <Chip
                  label={`Predicted Exam Readiness: ${
                    prediction?.predictedScorePct ?? 0
                  }%`}
                  color="info"
                  sx={{ fontWeight: "bold" }}
                />
                <Chip
                  label={`Risk: ${(
                    prediction?.riskLevel || "medium"
                  ).toUpperCase()}`}
                  color={riskColor(prediction?.riskLevel)}
                  sx={{ fontWeight: "bold" }}
                />
                <Chip
                  label={`Normalized Gain (g): ${
                    analytics.overallNormalizedGain >= 0 ? "+" : ""
                  }${Math.round((analytics.overallNormalizedGain || 0) * 100)}%`}
                  variant="outlined"
                  sx={{ fontWeight: "bold" }}
                />
              </Box>
            </Box>

            {prediction?.recommendedAction && (
              <Alert severity={weakTopicNames.length > 0 ? "warning" : "info"} sx={{ mb: 2 }}>
                <strong>Next Recommended Step:</strong>{" "}
                {prediction.recommendedAction}
              </Alert>
            )}

            <Grid container spacing={3}>
              <Grid item xs={12} md={5}>
                <Box
                  sx={{
                    height: 300,
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "center",
                  }}
                >
                  <Typography variant="h5" mb={1}>
                    Baseline vs. Current Topic Mastery
                  </Typography>
                  {topics.length >= 3 ? (
                    <Box sx={{ height: 260 }}>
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
                  Topic Mastery Breakdown ({attemptedTopics.length}/{topics.length} assessed)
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
                            border: "1px solid #D9D9D9",
                            borderRadius: "12px",
                            p: 1.5,
                          }}
                        >
                          <Box
                            display="flex"
                            justifyContent="space-between"
                            alignItems="center"
                            mb={0.5}
                          >
                            <Typography variant="h6">{t.topic}</Typography>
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
                            mb={0.5}
                          >
                            <Typography variant="body2" color="text.secondary">
                              Mastery: <strong>{t.displayMastery}%</strong>
                              {baselinePct !== null &&
                                ` (Baseline ${baselinePct}%, ${
                                  delta >= 0 ? "+" : ""
                                }${delta}%)`}
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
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
                            sx={{ height: 8, borderRadius: 4, mb: 1 }}
                          />

                          <Box
                            display="flex"
                            justifyContent="space-between"
                            alignItems="center"
                          >
                            <Box display="flex" gap={0.5}>
                              {t.dueForRetest && (
                                <Chip
                                  label="Due for Retest"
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
                              customWidth="120px"
                              customHeight="30px"
                              customFontSize="12px"
                              sx={{ mt: 0, mb: 0 }}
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

      <Box display="flex" flexWrap="wrap" gap="24px">
        <Box sx={{ flex: "1 1 650px" }}>
          <Box>
            <PaperBg customWidth="100%" customMinHeight={180} sx={paperBgStyle}>
              <Typography variant="h3" mb={1}>
                Upcoming Activities
              </Typography>
              {Array.isArray(assessment) && assessment.length > 0 ? (
                assessment.slice(0, 2).map((a, idx) => (
                  <UpcomingAct
                    key={idx}
                    time={`${a.assessmentName} — Due: ${
                      a.dueTime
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
          </Box>

          <Box mt="24px">
            <PaperBg customWidth="100%" customMinHeight={480} sx={paperBgStyle}>
              <Typography variant="h3" mb={1}>
                Adaptive & Practice Modes
              </Typography>

              <StuAssessField
                title="1. Diagnostic Baseline Quiz"
                questions={`Balanced across ${
                  topics.length || 1
                } topic(s) • Maps strong vs. weak side`}
                duration="Duration : 30 mins"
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
                questions={`Question Bank Size : ${
                  quizQuestions ? quizQuestions.length : 0
                }`}
                duration="Duration : 30 mins"
                quizId={_id}
                mode="standard"
                buttonLabel="Standard Quiz"
              />

              {Array.isArray(assessment) &&
                assessment.map((assessmentItem, index) => (
                  <StuAssessField
                    key={index}
                    title={assessmentItem.assessmentName}
                    questions={`Number of Questions : ${
                      assessmentItem.assessmentQuestions
                        ? assessmentItem.assessmentQuestions.length
                        : assessmentItem.assementQuestions
                        ? assessmentItem.assementQuestions.length
                        : 0
                    }`}
                    duration="Duration : 30 mins"
                    assessmentId={assessmentItem._id}
                  />
                ))}
            </PaperBg>
          </Box>
        </Box>

        <Box sx={{ flex: "0 1 420px" }}>
          <PaperBg customWidth="100%" customMinHeight={680} sx={paperBgStyle}>
            <Typography variant="h3" mb={2}>
              Quiz Attempts
            </Typography>
            <Box sx={{ overflowY: "auto", maxHeight: "600px" }}>
              {quizData.length === 0 ? (
                <Typography color="text.secondary">
                  No quiz attempts recorded yet. Start with the Diagnostic
                  Baseline Quiz!
                </Typography>
              ) : (
                [...quizData].reverse().map((quiz, index) => (
                  <Box key={quiz._id || index} mb={2}>
                    <QuizField
                      title={`Mode: ${(
                        quiz.attemptMode || "standard"
                      ).toUpperCase()}`}
                      time={quiz.quizDate}
                      duration={
                        quiz.durationSeconds
                          ? `${Math.max(1, Math.round(quiz.durationSeconds / 60))} min`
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
      </Box>
    </Box>
  );
};

export default CourseInfo;
