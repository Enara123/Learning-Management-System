import React, { useEffect, useState } from "react";
import { Box, Typography, LinearProgress, Chip, Grid } from "@mui/material";
import Header from "../../components/Header";
import PaperBg from "../../components/PaperBg";
import LMSButton from "../../components/LMSButton";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { DateCalendar } from "@mui/x-date-pickers/DateCalendar";
import MenuBookRoundedIcon from "@mui/icons-material/MenuBookRounded";
import VerifiedRoundedIcon from "@mui/icons-material/VerifiedRounded";
import AccessTimeRoundedIcon from "@mui/icons-material/AccessTimeRounded";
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
    <Box pb="24px">
      <Header
        title="Student Dashboard"
        subtitle={`Welcome${
          overview?.studentCode ? `, ${overview.studentCode}` : ""
        } — Live Mastery & Weak-Topic Insights`}
      />

      {/* Top KPI Row */}
      <Grid container spacing={2.5} mb={3}>
        <Grid item xs={12} sm={4}>
          <PaperBg customWidth="100%" sx={{ p: "20px" }}>
            <Box display="flex" alignItems="center" gap={2}>
              <Box
                sx={{
                  width: 46,
                  height: 46,
                  borderRadius: "12px",
                  backgroundColor: "rgba(13, 148, 136, 0.12)",
                  color: "#0D9488",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <MenuBookRoundedIcon />
              </Box>
              <Box>
                <Typography variant="body2" color="#64748B" fontWeight={600}>
                  Active Courses
                </Typography>
                <Typography variant="h2" color="#0F172A">
                  {activeCourses}
                </Typography>
              </Box>
            </Box>
          </PaperBg>
        </Grid>

        <Grid item xs={12} sm={4}>
          <PaperBg customWidth="100%" sx={{ p: "20px" }}>
            <Box display="flex" alignItems="center" gap={2}>
              <Box
                sx={{
                  width: 46,
                  height: 46,
                  borderRadius: "12px",
                  backgroundColor: "rgba(16, 185, 129, 0.12)",
                  color: "#10B981",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <VerifiedRoundedIcon />
              </Box>
              <Box>
                <Typography variant="body2" color="#64748B" fontWeight={600}>
                  Mastered Courses
                </Typography>
                <Typography variant="h2" color="#0F172A">
                  {completedCourses}
                </Typography>
              </Box>
            </Box>
          </PaperBg>
        </Grid>

        <Grid item xs={12} sm={4}>
          <PaperBg customWidth="100%" sx={{ p: "20px" }}>
            <Box display="flex" alignItems="center" gap={2}>
              <Box
                sx={{
                  width: 46,
                  height: 46,
                  borderRadius: "12px",
                  backgroundColor: "rgba(79, 70, 229, 0.12)",
                  color: "#4F46E5",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <AccessTimeRoundedIcon />
              </Box>
              <Box>
                <Typography variant="body2" color="#64748B" fontWeight={600}>
                  Total Study Time
                </Typography>
                <Typography variant="h2" color="#0F172A">
                  {studyDuration}
                </Typography>
              </Box>
            </Box>
          </PaperBg>
        </Grid>
      </Grid>

      {/* Main 8/4 Content Grid */}
      <Grid container spacing={2.5}>
        <Grid item xs={12} lg={8}>
          <Box display="flex" flexDirection="column" gap={2.5}>
            <PaperBg customWidth="100%" sx={{ p: "24px" }}>
              <Typography variant="h4" mb={1.5}>
                Weak-Side Alerts & Due Retests
              </Typography>
              {weakTopics.length === 0 && dueRetests.length === 0 ? (
                <Typography color="text.secondary">
                  {upcomingAssessments.length > 0
                    ? `Next Assessment: ${upcomingAssessments[0].moduleName} — ${upcomingAssessments[0].assessmentName}`
                    : "No weak topics flagged right now. Take a Diagnostic Baseline Quiz inside a course to map your strengths."}
                </Typography>
              ) : (
                <Grid container spacing={2}>
                  {(dueRetests.length > 0 ? dueRetests : weakTopics)
                    .slice(0, 4)
                    .map((item, idx) => (
                      <Grid
                        item
                        xs={12}
                        sm={6}
                        key={`${item.moduleId}-${item.topic}-${idx}`}
                      >
                        <Box
                          sx={{
                            border: "1px solid #FECDD3",
                            backgroundColor: "#FFF1F2",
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
                            <Typography variant="h5" color="#0F172A">
                              {item.topic}
                            </Typography>
                            <Chip
                              label={`${item.displayMastery}%`}
                              size="small"
                              sx={{
                                backgroundColor: "#FFE4E6",
                                color: "#BE123C",
                              }}
                            />
                          </Box>
                          <Typography variant="body2" color="#64748B" mb={1.5}>
                            {item.moduleName}
                          </Typography>
                          <LMSButton
                            customHeight="34px"
                            customFontSize="13px"
                            onClick={() =>
                              navigate(
                                `/student/courses/attempt-quiz/${item.moduleId}?mode=${
                                  dueRetests.length > 0 ? "retest" : "remediate"
                                }&topics=${encodeURIComponent(item.topic)}`
                              )
                            }
                          >
                            {dueRetests.length > 0
                              ? "Retest Now"
                              : "Drill Topic"}
                          </LMSButton>
                        </Box>
                      </Grid>
                    ))}
                </Grid>
              )}
            </PaperBg>

            <PaperBg customWidth="100%" sx={{ p: "24px" }}>
              <Typography variant="h4" mb={2}>
                Course Mastery Progress
              </Typography>
              {moduleProgress.length === 0 ? (
                <Typography color="text.secondary">
                  No enrolled courses available yet.
                </Typography>
              ) : (
                <Box display="flex" flexDirection="column" gap={1.5}>
                  {moduleProgress.map((mod) => (
                    <Box
                      key={mod.moduleId}
                      onClick={() =>
                        navigate(`/student/course-info/${mod.moduleId}`)
                      }
                      sx={{
                        border: "1px solid #E2E8F0",
                        borderRadius: "12px",
                        p: 2,
                        cursor: "pointer",
                        transition:
                          "border-color 0.15s ease, box-shadow 0.15s ease",
                        "&:hover": {
                          borderColor: "#0D9488",
                          boxShadow: "0 4px 12px rgba(15, 23, 42, 0.05)",
                        },
                      }}
                    >
                      <Box
                        display="flex"
                        justifyContent="space-between"
                        alignItems="center"
                        flexWrap="wrap"
                        gap={1}
                        mb={0.5}
                      >
                        <Typography variant="h5" color="#0F172A">
                          {mod.moduleName}
                        </Typography>
                        <Box display="flex" gap={1}>
                          <Chip
                            label={`Mastery: ${mod.avgMasteryPct}%`}
                            size="small"
                            sx={{
                              backgroundColor: "#CCFBF1",
                              color: "#0F766E",
                            }}
                          />
                          <Chip
                            label={`Predicted: ${mod.predictedScorePct}%`}
                            size="small"
                            variant="outlined"
                            sx={{ borderColor: "#CBD5E1", color: "#475569" }}
                          />
                        </Box>
                      </Box>
                      <LinearProgress
                        variant="determinate"
                        value={mod.avgMasteryPct}
                        sx={{
                          height: 8,
                          borderRadius: 4,
                          my: 1.2,
                          backgroundColor: "#E2E8F0",
                        }}
                      />
                      <Typography variant="body2" color="#64748B">
                        <strong>Strong:</strong>{" "}
                        {mod.strongTopics.join(", ") || "—"} &nbsp;•&nbsp;{" "}
                        <strong>Weak:</strong>{" "}
                        {mod.weakTopics.join(", ") || "—"}
                      </Typography>
                    </Box>
                  ))}
                </Box>
              )}
            </PaperBg>
          </Box>
        </Grid>

        <Grid item xs={12} lg={4}>
          <PaperBg customWidth="100%" sx={{ p: "24px" }}>
            <Typography variant="h4" mb={1.5}>
              Event Calendar
            </Typography>
            <LocalizationProvider dateAdapter={AdapterDayjs}>
              <Box
                sx={{
                  border: "1px solid #E2E8F0",
                  borderRadius: "12px",
                  backgroundColor: "#F8FAFC",
                  overflow: "hidden",
                  mb: 2.5,
                  "& .MuiDateCalendar-root": { width: "100%" },
                }}
              >
                <DateCalendar />
              </Box>
            </LocalizationProvider>

            <Typography variant="h5" mb={1.5}>
              Recent Activity
            </Typography>
            {recentActivity.length === 0 ? (
              <Typography variant="body2" color="text.secondary">
                No recent quiz attempts yet.
              </Typography>
            ) : (
              <Box display="flex" flexDirection="column" gap={1.2}>
                {recentActivity.map((act, idx) => (
                  <Box
                    key={idx}
                    sx={{
                      p: 1.5,
                      borderRadius: "10px",
                      border: "1px solid #E2E8F0",
                      backgroundColor: "#F8FAFC",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <Box>
                      <Typography variant="body2" fontWeight={600} color="#0F172A">
                        {act.moduleName}
                      </Typography>
                      <Typography variant="caption" color="#64748B">
                        {(act.attemptMode || "standard").toUpperCase()} •{" "}
                        {new Date(act.quizDate).toLocaleDateString()}
                      </Typography>
                    </Box>
                    <Chip
                      label={`${act.scorePercentage}%`}
                      size="small"
                      sx={{ backgroundColor: "#CCFBF1", color: "#0F766E" }}
                    />
                  </Box>
                ))}
              </Box>
            )}
          </PaperBg>
        </Grid>
      </Grid>
    </Box>
  );
};

export default StuDashboard;
