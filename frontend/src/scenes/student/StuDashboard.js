import React, { useEffect, useState } from "react";
import {
  Box,
  Typography,
  createTheme,
  LinearProgress,
  Chip,
  Grid,
} from "@mui/material";
import Header from "../../components/Header";
import PaperBg from "../../components/PaperBg";
import courses from "../../icons/courses.png";
import completed from "../../icons/completed.png";
import study from "../../icons/study.png";
import LMSButton from "../../components/LMSButton";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { DateCalendar } from "@mui/x-date-pickers/DateCalendar";
import { ThemeProvider } from "@emotion/react";
import { useNavigate } from "react-router-dom";
import { baseURL } from "../../utils/constant";

const formatStudyDuration = (minutes) => {
  const mins = Number(minutes) || 0;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${h}h ${m}m`;
};

const StuDashboard = () => {
  const [overview, setOverview] = useState(null);
  const navigate = useNavigate();
  const studentId = localStorage.getItem("studentId");

  useEffect(() => {
    if (!studentId) return;
    const fetchOverview = async () => {
      try {
        const res = await fetch(
          `${baseURL}/analytics/student/${studentId}/overview`
        );
        if (res.ok) {
          setOverview(await res.json());
        }
      } catch (err) {
        console.error("Error fetching student overview:", err);
      }
    };
    fetchOverview();
  }, [studentId]);

  const activeCourses = overview?.activeCoursesCount ?? 0;
  const completedCourses = overview?.completedModulesCount ?? 0;
  const studyDuration = formatStudyDuration(overview?.totalStudyMinutes ?? 0);
  const weakTopics = overview?.weakTopics || [];
  const dueRetests = overview?.dueRetests || [];
  const moduleProgress = overview?.moduleProgress || [];
  const upcomingAssessments = overview?.upcomingAssessments || [];
  const recentActivity = overview?.recentActivity || [];

  return (
    <Box mt="20px" pb="40px">
      <Box display="flex" justifyContent="space-between" alignItems="center">
        <Header
          title="Dashboard"
          subtitle={`Welcome${
            overview?.studentCode ? `, ${overview.studentCode}` : ""
          } — Live Mastery & Weak-Topic Insights`}
        />
      </Box>

      <Box display="flex" flexWrap="wrap" gap="20px">
        {/* Left KPI Column */}
        <Box display="flex" flexDirection="column" gap="12px">
          <PaperBg customWidth={320} customHeight={220}>
            <Box sx={{ textAlign: "center", p: 2 }}>
              <img
                src={courses}
                alt="courses"
                style={{ marginTop: "20px", width: "56px" }}
              />
              <Typography variant="h1" fontWeight="bold" color="#0BE2E2">
                {activeCourses}
              </Typography>
              <Typography variant="h6">Active Courses</Typography>
            </Box>
          </PaperBg>

          <PaperBg customWidth={320} customHeight={220}>
            <Box sx={{ textAlign: "center", p: 2 }}>
              <img
                src={completed}
                alt="completed"
                style={{ marginTop: "20px", width: "56px" }}
              />
              <Typography variant="h1" fontWeight="bold" color="#0BE2E2">
                {completedCourses}
              </Typography>
              <Typography variant="h6">Mastered Courses</Typography>
            </Box>
          </PaperBg>

          <PaperBg customWidth={320} customHeight={220}>
            <Box sx={{ textAlign: "center", p: 2 }}>
              <img
                src={study}
                alt="study"
                style={{ marginTop: "20px", width: "56px" }}
              />
              <Typography
                variant="h1"
                fontWeight="bold"
                color="#0BE2E2"
                sx={{ mt: "8px" }}
              >
                {studyDuration}
              </Typography>
              <Typography variant="h6">Total Study Time</Typography>
            </Box>
          </PaperBg>
        </Box>

        {/* Center Analytics & Courses */}
        <Box sx={{ flex: "1 1 520px" }} display="flex" flexDirection="column" gap="20px">
          <PaperBg customWidth="100%" customMinHeight={220} sx={{ p: "24px" }}>
            <Typography variant="h4" mb={1.5}>
              Weak-Side Alerts & Due Retests
            </Typography>
            {weakTopics.length === 0 && dueRetests.length === 0 ? (
              <Box>
                <Typography color="text.secondary" mb={1}>
                  {upcomingAssessments.length > 0
                    ? `Next Assessment: ${upcomingAssessments[0].moduleName} — ${upcomingAssessments[0].assessmentName}`
                    : "No weak topics flagged right now. Take a Diagnostic Baseline Quiz inside a course to map your strengths."}
                </Typography>
              </Box>
            ) : (
              <Grid container spacing={1.5}>
                {(dueRetests.length > 0 ? dueRetests : weakTopics)
                  .slice(0, 4)
                  .map((item, idx) => (
                    <Grid item xs={12} sm={6} key={`${item.moduleId}-${item.topic}-${idx}`}>
                      <Box
                        sx={{
                          border: "1px solid #FFCDD2",
                          backgroundColor: "rgba(211, 47, 47, 0.04)",
                          borderRadius: "10px",
                          p: 1.5,
                        }}
                      >
                        <Box
                          display="flex"
                          justifyContent="space-between"
                          alignItems="center"
                          mb={0.5}
                        >
                          <Typography variant="h6">{item.topic}</Typography>
                          <Chip
                            label={`${item.displayMastery}%`}
                            size="small"
                            color="error"
                          />
                        </Box>
                        <Typography variant="body2" color="text.secondary" mb={1}>
                          {item.moduleName}
                        </Typography>
                        <LMSButton
                          customWidth="140px"
                          customHeight="32px"
                          customFontSize="12px"
                          sx={{ mt: 0, mb: 0 }}
                          onClick={() =>
                            navigate(
                              `/student/courses/attempt-quiz/${item.moduleId}?mode=${
                                dueRetests.length > 0 ? "retest" : "remediate"
                              }&topics=${encodeURIComponent(item.topic)}`
                            )
                          }
                        >
                          {dueRetests.length > 0 ? "Retest Now" : "Drill Topic"}
                        </LMSButton>
                      </Box>
                    </Grid>
                  ))}
              </Grid>
            )}
          </PaperBg>

          <PaperBg customWidth="100%" customMinHeight={440} sx={{ p: "24px" }}>
            <Typography variant="h4" mb={2}>
              Course Mastery Progress
            </Typography>
            {moduleProgress.length === 0 ? (
              <Typography color="text.secondary">
                No enrolled courses available yet.
              </Typography>
            ) : (
              <Box display="flex" flexDirection="column" gap={2}>
                {moduleProgress.map((mod) => (
                  <Box
                    key={mod.moduleId}
                    sx={{
                      border: "1px solid #E0E0E0",
                      borderRadius: "12px",
                      p: 2,
                      cursor: "pointer",
                    }}
                    onClick={() =>
                      navigate(`/student/course-info/${mod.moduleId}`)
                    }
                  >
                    <Box
                      display="flex"
                      justifyContent="space-between"
                      alignItems="center"
                      mb={0.5}
                    >
                      <Typography variant="h5">{mod.moduleName}</Typography>
                      <Box display="flex" gap={1}>
                        <Chip
                          label={`Mastery: ${mod.avgMasteryPct}%`}
                          size="small"
                          color="info"
                        />
                        <Chip
                          label={`Predicted: ${mod.predictedScorePct}%`}
                          size="small"
                          variant="outlined"
                        />
                      </Box>
                    </Box>
                    <LinearProgress
                      variant="determinate"
                      value={mod.avgMasteryPct}
                      sx={{ height: 10, borderRadius: 5, my: 1 }}
                    />
                    <Typography variant="body2" color="text.secondary">
                      Strong: {mod.strongTopics.join(", ") || "—"} | Weak:{" "}
                      {mod.weakTopics.join(", ") || "—"}
                    </Typography>
                  </Box>
                ))}
              </Box>
            )}
          </PaperBg>
        </Box>

        {/* Right Calendar & Recent Activity */}
        <Box sx={{ flex: "0 1 380px" }}>
          <PaperBg customWidth="100%" customMinHeight={680} sx={{ p: "20px" }}>
            <Typography sx={{ mt: "10px", textAlign: "center" }} variant="h4">
              Event Calendar
            </Typography>
            <LocalizationProvider dateAdapter={AdapterDayjs}>
              <ThemeProvider theme={createTheme({ palette: { mode: "dark" } })}>
                <Box
                  sx={{
                    m: "16px 10px",
                    backgroundColor: "#000",
                    color: "#fff",
                    borderRadius: "20px",
                  }}
                >
                  <DateCalendar />
                </Box>
              </ThemeProvider>
            </LocalizationProvider>

            <Typography sx={{ mt: "16px", mb: "8px" }} variant="h4">
              Recent Activity
            </Typography>
            {recentActivity.length === 0 ? (
              <Typography variant="body2" color="text.secondary">
                No recent quiz attempts yet.
              </Typography>
            ) : (
              <Box display="flex" flexDirection="column" gap={1}>
                {recentActivity.map((act, idx) => (
                  <Box
                    key={idx}
                    sx={{
                      borderBottom: "1px solid #EAEAEA",
                      pb: 1,
                      display: "flex",
                      justifyContent: "space-between",
                    }}
                  >
                    <Box>
                      <Typography variant="body2" fontWeight="bold">
                        {act.moduleName}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {(act.attemptMode || "standard").toUpperCase()} •{" "}
                        {new Date(act.quizDate).toLocaleDateString()}
                      </Typography>
                    </Box>
                    <Typography variant="h6" color="#0BE2E2">
                      {act.scorePercentage}%
                    </Typography>
                  </Box>
                ))}
              </Box>
            )}
          </PaperBg>
        </Box>
      </Box>
    </Box>
  );
};

export default StuDashboard;
