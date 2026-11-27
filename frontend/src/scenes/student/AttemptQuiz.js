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
        width: "35px",
        height: "46px",
        backgroundColor: "#D9D9D9",
        margin: "8px",
        borderRadius: "4px",
        overflow: "hidden",
      }}
    >
      <Typography variant="h6" textAlign="center" color="#000000">
        {number}
      </Typography>
      <Box
        sx={{
          width: "35px",
          height: "23px",
          backgroundColor: active
            ? "#0BE2E2"
            : answered
              ? "#2E7D32"
              : "#505050",
        }}
      />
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
    return `${String(minutes).padStart(2, "0")} Minutes ${String(
      remainingSeconds
    ).padStart(2, "0")} Seconds`;
  };

  if (questionData === null) {
    return (
      <Box mt="20px">
        <Header title="Attempt Quiz" subtitle={`Mode: ${mode}`} />
        <Typography>Loading adaptive questions...</Typography>
      </Box>
    );
  }

  if (questionData.length === 0) {
    return (
      <Box mt="20px">
        <Header title="Attempt Quiz" subtitle={`Mode: ${mode}`} />
        <Alert severity="info" sx={{ maxWidth: 700, mb: 2 }}>
          {errorMessage ||
            "All unseen questions in standard mode have been completed! Try Weak-Side Remediation or Retest mode to reinforce or verify your weak topics."}
        </Alert>
        <Box display="flex" gap={2}>
          <LMSButton
            customWidth="220px"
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
      <Box mt="20px" pb="40px">
        <Header
          title="Quiz Results & Improvement Proof"
          subtitle={`Mode: ${mode.toUpperCase()} • Score: ${marks}/${totalQuestions} (${scorePercentage}%)`}
        />

        <PaperBg customWidth="100%" customMinHeight={220} sx={{ p: "24px", mb: "24px" }}>
          <Box
            display="flex"
            justifyContent="space-between"
            alignItems="center"
            flexWrap="wrap"
            gap={2}
            mb={2}
          >
            <Box>
              <Typography variant="h2" color="#0BE2E2" fontWeight="bold">
                {marks} / {totalQuestions} ({scorePercentage}%)
              </Typography>
              <Typography variant="body1" color="text.secondary">
                Predicted Exam Readiness:{" "}
                <strong>{prediction?.predictedScorePct ?? scorePercentage}%</strong>{" "}
                • Risk Level:{" "}
                <strong>
                  {(prediction?.riskLevel || "medium").toUpperCase()}
                </strong>
              </Typography>
            </Box>
            <Box display="flex" gap={1.5} flexWrap="wrap">
              <LMSButton
                customWidth="200px"
                customHeight="42px"
                customFontSize="14px"
                onClick={() =>
                  navigate(
                    `/student/courses/attempt-quiz/${moduleId}?mode=remediate`
                  )
                }
              >
                Drill Weak Areas
              </LMSButton>
              <LMSButton
                customWidth="200px"
                customHeight="42px"
                customFontSize="14px"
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
                    border: "1px solid #D9D9D9",
                    borderRadius: "12px",
                    p: 2,
                  }}
                >
                  <Box
                    display="flex"
                    justifyContent="space-between"
                    alignItems="center"
                    mb={0.5}
                  >
                    <Typography variant="h5">{td.topic}</Typography>
                    <Chip
                      label={`${td.deltaPct >= 0 ? "+" : ""}${td.deltaPct}%`}
                      size="small"
                      color={td.deltaPct >= 0 ? "success" : "error"}
                    />
                  </Box>
                  <Typography variant="body2" mb={0.5}>
                    Mastery: <strong>{td.beforeMasteryPct}%</strong> →{" "}
                    <strong>{td.afterMasteryPct}%</strong>
                  </Typography>
                  <Typography variant="body2" color="text.secondary" mb={1}>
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
                    sx={{ height: 8, borderRadius: 4 }}
                  />
                </Box>
              </Grid>
            ))}
          </Grid>
        </PaperBg>

        <PaperBg customWidth="100%" customMinHeight={200} sx={{ p: "24px" }}>
          <Typography variant="h4" mb={2}>
            Question Review & Explanations
          </Typography>
          {questionReview.map((item, idx) => (
            <Box
              key={item.questionId || idx}
              sx={{
                borderLeft: `4px solid ${item.isCorrect ? "#2E7D32" : "#D32F2F"}`,
                pl: 2,
                py: 1,
                mb: 2,
              }}
            >
              <Box display="flex" gap={1} alignItems="center" mb={0.5}>
                <Typography variant="h6">
                  {idx + 1}. {item.question}
                </Typography>
                <Chip label={item.topic} size="small" />
                <Chip
                  label={item.isCorrect ? "Correct" : "Incorrect"}
                  size="small"
                  color={item.isCorrect ? "success" : "error"}
                />
              </Box>
              <Typography variant="body2">
                Your Answer: <strong>{item.selectedAnswer || "Unanswered"}</strong>{" "}
                | Correct Answer: <strong>{item.correctAnswer}</strong>
              </Typography>
              {item.explanation && (
                <Typography variant="body2" color="text.secondary" mt={0.5}>
                  Explanation: {item.explanation}
                </Typography>
              )}
            </Box>
          ))}
        </PaperBg>
      </Box>
    );
  }

  const currentQuestion = questionData[currentQuestionIndex];
  const isLastQuestion = currentQuestionIndex === questionData.length - 1;

  return (
    <Box mt="20px">
      <Box
        display="flex"
        justifyContent="space-between"
        alignItems="center"
        flexWrap="wrap"
      >
        <Header
          title={`Attempt Quiz (${mode.toUpperCase()})`}
          subtitle={
            targetTopics.length > 0
              ? `Focus Topics: ${targetTopics.join(", ")}`
              : undefined
          }
        />
      </Box>
      <Box display="flex" flexWrap="wrap" gap="24px">
        <Box>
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
          <Box
            display="flex"
            justifyContent="space-between"
            sx={{
              mt: "20px",
              mb: "50px",
              paddingRight: "80px",
              paddingLeft: "80px",
            }}
          >
            <Button
              sx={{ fontSize: "16px", color: "#5D5D5D" }}
              onClick={handlePrevClick}
              disabled={currentQuestionIndex === 0}
            >
              {"<"} Previous
            </Button>
            {isLastQuestion ? (
              <Button
                variant="contained"
                color="primary"
                sx={{ fontSize: "16px" }}
                onClick={handleSubmitClick}
                disabled={submitting}
              >
                {submitting ? "Grading..." : "Submit"}
              </Button>
            ) : (
              <Button
                sx={{ fontSize: "16px", color: "#5D5D5D" }}
                onClick={handleNextClick}
              >
                Next {">"}{" "}
              </Button>
            )}
          </Box>
        </Box>

        <Box>
          <PaperBg customWidth={420} customMinHeight={300}>
            <Box sx={{ padding: "20px 30px" }}>
              <Typography variant="h4">Quiz Navigation</Typography>
            </Box>
            <Box display="flex" flexWrap="wrap" sx={{ ml: "20px", mr: "20px" }}>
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
            <Typography
              variant="h5"
              color="#FF0000"
              m="20px 30px"
              sx={{ fontSize: "20px" }}
            >
              {`Time Left: ${formatTime(timeLeft)}`}
            </Typography>
          </PaperBg>
        </Box>
      </Box>
    </Box>
  );
};

export default AttemptQuiz;