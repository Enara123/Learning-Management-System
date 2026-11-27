import React, { useEffect, useRef, useState } from "react";
import {
  Box,
  Button,
  Typography,
  Chip,
  Alert,
  Divider,
  LinearProgress,
  Grid,
} from "@mui/material";
import Header from "../../components/Header";
import PaperBg from "../../components/PaperBg";
import QuestionCard from "../../components/QuestionCard";
import LMSButton from "../../components/LMSButton";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { baseURL } from "../../utils/constant";

const QuestionPreview = ({ number, active, answered, onClick }) => {
  return (
    <Box
      onClick={onClick}
      sx={{
        cursor: "pointer",
        width: "40px",
        height: "40px",
        borderRadius: "10px",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontWeight: 700,
        fontSize: "14px",
        border: active ? "2px solid #0D9488" : "1px solid #E2E8F0",
        backgroundColor: active
          ? "#0D9488"
          : answered
          ? "#D1FAE5"
          : "#F8FAFC",
        color: active ? "#FFFFFF" : answered ? "#065F46" : "#475569",
        transition: "all 0.15s ease",
      }}
    >
      {number}
    </Box>
  );
};

const AttemptQuiz = () => {
  const [questionData, setQuestionData] = useState(null);
  const [selectedAnswers, setSelectedAnswers] = useState([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [targetTopics, setTargetTopics] = useState([]);
  const [errorMessage, setErrorMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submissionResult, setSubmissionResult] = useState(null);
  const [timeLeft, setTimeLeft] = useState(1800);

  const { moduleId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const mode = searchParams.get("mode") || "standard";
  const topicsParam = searchParams.get("topics") || "";
  const studentId = localStorage.getItem("studentId");

  const questionStartRef = useRef(Date.now());
  const questionTimesRef = useRef({});
  const quizStartRef = useRef(Date.now());

  useEffect(() => {
    if (submissionResult) return undefined;
    const timer = setInterval(() => {
      setTimeLeft((prevTime) => Math.max(0, prevTime - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [submissionResult]);

  useEffect(() => {
    const fetchQuestionData = async () => {
      setQuestionData(null);
      setSubmissionResult(null);
      setErrorMessage("");
      setCurrentQuestionIndex(0);
      questionTimesRef.current = {};
      quizStartRef.current = Date.now();
      questionStartRef.current = Date.now();

      try {
        const params = new URLSearchParams({ mode, count: "10" });
        if (topicsParam) params.set("topics", topicsParam);

        const response = await fetch(
          `${baseURL}/module/${moduleId}/adaptive-quiz/${studentId}?${params.toString()}`
        );

        if (!response.ok) {
          throw new Error(`Failed to fetch quiz questions (${response.status})`);
        }

        const responseData = await response.json();
        const questions = responseData.questions || [];
        setQuestionData(questions);
        setTargetTopics(responseData.targetTopics || []);
        setSelectedAnswers(Array(questions.length).fill(""));
      } catch (error) {
        console.error("Error fetching question data: ", error);
        setErrorMessage(
          error.message || "Unable to load questions for this module."
        );
        setQuestionData([]);
      }
    };

    fetchQuestionData();
  }, [moduleId, mode, topicsParam, studentId]);

  const recordTimeForCurrentQuestion = (index) => {
    if (!questionData || !questionData[index]) return;
    const now = Date.now();
    const elapsed = Math.max(now - questionStartRef.current, 500);
    const qId = questionData[index]._id;
    questionTimesRef.current[qId] =
      (questionTimesRef.current[qId] || 0) + elapsed;
    questionStartRef.current = now;
  };

  const switchQuestion = (newIndex) => {
    recordTimeForCurrentQuestion(currentQuestionIndex);
    setCurrentQuestionIndex(newIndex);
  };

  const handleNextClick = () => {
    switchQuestion(Math.min(currentQuestionIndex + 1, questionData.length - 1));
  };

  const handlePrevClick = () => {
    switchQuestion(Math.max(currentQuestionIndex - 1, 0));
  };

  const handleRadioChange = (event) => {
    const updatedAnswers = [...selectedAnswers];
    updatedAnswers[currentQuestionIndex] = event.target.value;
    setSelectedAnswers(updatedAnswers);
  };

  const handleSubmitClick = async () => {
    if (!questionData || questionData.length === 0 || submitting) return;
    setSubmitting(true);
    recordTimeForCurrentQuestion(currentQuestionIndex);

    const durationSeconds = Math.max(
      1,
      Math.round((Date.now() - quizStartRef.current) / 1000)
    );

    const answersPayload = questionData.map((question, idx) => {
      const selectedIdx = selectedAnswers[idx];
      const selectedText =
        selectedIdx !== "" && question.answer?.[Number(selectedIdx)] !== undefined
          ? question.answer[Number(selectedIdx)]
          : "";
      return {
        questionId: question._id,
        selectedAnswer: selectedText,
        responseTimeMs: questionTimesRef.current[question._id] || 15000,
      };
    });

    try {
      const response = await fetch(`${baseURL}/quiz/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId,
          moduleId,
          attemptMode: mode === "remediate" ? "remediation" : mode,
          durationSeconds,
          answers: answersPayload,
        }),
      });

      if (!response.ok) {
        throw new Error(`Submission failed (${response.status})`);
      }

      const result = await response.json();
      setSubmissionResult(result);
    } catch (error) {
      console.error("Error submitting quiz:", error);
      setErrorMessage(error.message || "Error submitting quiz.");
    } finally {
      setSubmitting(false);
    }
  };

  useEffect(() => {
    if (timeLeft === 0 && questionData?.length > 0 && !submissionResult) {
      handleSubmitClick();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeLeft]);

  const formatTime = (seconds) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${String(minutes).padStart(2, "0")}:${String(
      remainingSeconds
    ).padStart(2, "0")}`;
  };

  if (questionData === null) {
    return (
      <Box>
        <Header title="Attempt Quiz" subtitle={`Mode: ${mode}`} />
        <Typography>Loading adaptive questions...</Typography>
      </Box>
    );
  }

  if (questionData.length === 0) {
    return (
      <Box>
        <Header title="Attempt Quiz" subtitle={`Mode: ${mode}`} />
        <Alert severity="info" sx={{ maxWidth: 700, mb: 2 }}>
          {errorMessage ||
            "All unseen questions in standard mode have been completed! Try Weak-Side Remediation or Retest mode to reinforce or verify your weak topics."}
        </Alert>
        <Box display="flex" gap={1.5}>
          <LMSButton
            onClick={() =>
              navigate(
                `/student/courses/attempt-quiz/${moduleId}?mode=remediate`
              )
            }
          >
            Drill Weak Side
          </LMSButton>
          <Button
            variant="outlined"
            onClick={() => navigate(`/student/course-info/${moduleId}`)}
          >
            Back to Course
          </Button>
        </Box>
      </Box>
    );
  }

  if (submissionResult) {
    const {
      marks,
      totalQuestions,
      scorePercentage,
      topicDeltas = [],
      questionReview = [],
      prediction,
    } = submissionResult;

    return (
      <Box pb="24px">
        <Header
          title="Quiz Results & Improvement Proof"
          subtitle={`Mode: ${mode.toUpperCase()} • Score: ${marks}/${totalQuestions} (${scorePercentage}%)`}
        />

        <PaperBg customWidth="100%" sx={{ p: "24px", mb: 3 }}>
          <Box
            display="flex"
            justifyContent="space-between"
            alignItems="center"
            flexWrap="wrap"
            gap={2}
            mb={2}
          >
            <Box>
              <Typography variant="h1" color="#0D9488" fontWeight={700}>
                {marks} / {totalQuestions} ({scorePercentage}%)
              </Typography>
              <Typography variant="body1" color="#475569" mt={0.5}>
                Predicted Exam Readiness:{" "}
                <strong>{prediction?.predictedScorePct ?? scorePercentage}%</strong>{" "}
                • Risk Level:{" "}
                <strong>
                  {(prediction?.riskLevel || "medium").toUpperCase()}
                </strong>
              </Typography>
            </Box>
            <Box display="flex" gap={1.5} flexWrap="wrap" alignItems="center">
              <LMSButton
                customHeight="40px"
                onClick={() =>
                  navigate(
                    `/student/courses/attempt-quiz/${moduleId}?mode=remediate`
                  )
                }
              >
                Drill Weak Areas
              </LMSButton>
              <LMSButton
                customHeight="40px"
                onClick={() =>
                  navigate(
                    `/student/courses/attempt-quiz/${moduleId}?mode=retest`
                  )
                }
              >
                Retest Weak Areas
              </LMSButton>
              <Button
                variant="outlined"
                sx={{ height: "40px" }}
                onClick={() => navigate(`/student/course-info/${moduleId}`)}
              >
                Back to Course Analytics
              </Button>
            </Box>
          </Box>

          <Divider sx={{ my: 2 }} />
          <Typography variant="h4" mb={1.5}>
            Topic Mastery Deltas
          </Typography>
          <Grid container spacing={2}>
            {topicDeltas.map((td) => (
              <Grid item xs={12} sm={6} md={4} key={td.topic}>
                <Box
                  sx={{
                    border: "1px solid #E2E8F0",
                    borderRadius: "12px",
                    p: 2,
                    backgroundColor: "#F8FAFC",
                  }}
                >
                  <Box
                    display="flex"
                    justifyContent="space-between"
                    alignItems="center"
                    mb={0.5}
                  >
                    <Typography variant="h5" color="#0F172A">
                      {td.topic}
                    </Typography>
                    <Chip
                      label={`${td.deltaPct >= 0 ? "+" : ""}${td.deltaPct}%`}
                      size="small"
                      color={td.deltaPct >= 0 ? "success" : "error"}
                    />
                  </Box>
                  <Typography variant="body2" color="#334155" mb={0.5}>
                    Mastery: <strong>{td.beforeMasteryPct}%</strong> →{" "}
                    <strong>{td.afterMasteryPct}%</strong>
                  </Typography>
                  <Typography variant="caption" color="#64748B" display="block" mb={1}>
                    Tier: {td.beforeTier} → <strong>{td.afterTier}</strong> •
                    Gain (g): {Math.round(td.normalizedGain * 100)}%
                  </Typography>
                  <LinearProgress
                    variant="determinate"
                    value={td.afterMasteryPct}
                    color={
                      td.strengthStatus === "strong"
                        ? "success"
                        : td.strengthStatus === "weak"
                        ? "error"
                        : "warning"
                    }
                    sx={{ height: 8, borderRadius: 4, backgroundColor: "#E2E8F0" }}
                  />
                </Box>
              </Grid>
            ))}
          </Grid>
        </PaperBg>

        <PaperBg customWidth="100%" sx={{ p: "24px" }}>
          <Typography variant="h4" mb={2}>
            Question Review & Explanations
          </Typography>
          <Box display="flex" flexDirection="column" gap={2}>
            {questionReview.map((item, idx) => (
              <Box
                key={item.questionId || idx}
                sx={{
                  borderLeft: `4px solid ${
                    item.isCorrect ? "#10B981" : "#EF4444"
                  }`,
                  backgroundColor: "#F8FAFC",
                  borderRadius: "0 10px 10px 0",
                  p: 2,
                }}
              >
                <Box
                  display="flex"
                  gap={1}
                  alignItems="center"
                  flexWrap="wrap"
                  mb={0.5}
                >
                  <Typography variant="h6" color="#0F172A">
                    {idx + 1}. {item.question}
                  </Typography>
                  <Chip label={item.topic} size="small" />
                  <Chip
                    label={item.isCorrect ? "Correct" : "Incorrect"}
                    size="small"
                    color={item.isCorrect ? "success" : "error"}
                  />
                </Box>
                <Typography variant="body2" color="#334155">
                  Your Answer:{" "}
                  <strong>{item.selectedAnswer || "Unanswered"}</strong> |
                  Correct Answer: <strong>{item.correctAnswer}</strong>
                </Typography>
                {item.explanation && (
                  <Typography variant="body2" color="#64748B" mt={0.5}>
                    Explanation: {item.explanation}
                  </Typography>
                )}
              </Box>
            ))}
          </Box>
        </PaperBg>
      </Box>
    );
  }

  const currentQuestion = questionData[currentQuestionIndex];
  const isLastQuestion = currentQuestionIndex === questionData.length - 1;

  return (
    <Box pb="24px">
      <Header
        title={`Attempt Quiz (${mode.toUpperCase()})`}
        subtitle={
          targetTopics.length > 0
            ? `Focus Topics: ${targetTopics.join(", ")}`
            : undefined
        }
      />
      <Grid container spacing={2.5}>
        <Grid item xs={12} lg={8}>
          <QuestionCard
            key={currentQuestion._id}
            questionNumber={currentQuestionIndex + 1}
            question={currentQuestion.question}
            answer={currentQuestion.answer}
            topic={currentQuestion.topic}
            complexity={currentQuestion.complexity}
            attemptMode={mode}
            selectedAnswer={selectedAnswers[currentQuestionIndex]}
            handleRadioChange={handleRadioChange}
          />
          <Box display="flex" justifyContent="space-between" mt={2.5}>
            <Button
              variant="outlined"
              onClick={handlePrevClick}
              disabled={currentQuestionIndex === 0}
            >
              {"<"} Previous
            </Button>
            {isLastQuestion ? (
              <LMSButton onClick={handleSubmitClick} disabled={submitting}>
                {submitting ? "Grading..." : "Submit Quiz"}
              </LMSButton>
            ) : (
              <LMSButton onClick={handleNextClick}>Next {">"}</LMSButton>
            )}
          </Box>
        </Grid>

        <Grid item xs={12} lg={4}>
          <PaperBg customWidth="100%" sx={{ p: "24px" }}>
            <Typography variant="h4" mb={2}>
              Quiz Navigation
            </Typography>
            <Box display="flex" flexWrap="wrap" gap={1.2} mb={3}>
              {questionData.map((question, index) => (
                <QuestionPreview
                  key={question._id || index}
                  number={index + 1}
                  active={index === currentQuestionIndex}
                  answered={selectedAnswers[index] !== ""}
                  onClick={() => switchQuestion(index)}
                />
              ))}
            </Box>
            <Box
              sx={{
                p: 2,
                borderRadius: "12px",
                backgroundColor: "#FFF1F2",
                border: "1px solid #FECDD3",
              }}
            >
              <Typography variant="caption" color="#9F1239" fontWeight={600}>
                TIME REMAINING
              </Typography>
              <Typography variant="h2" color="#E11D48" fontWeight={700}>
                {formatTime(timeLeft)}
              </Typography>
            </Box>
          </PaperBg>
        </Grid>
      </Grid>
    </Box>
  );
};

export default AttemptQuiz;
