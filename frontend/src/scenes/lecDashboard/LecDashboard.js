import React, { useEffect, useState } from "react";
import { Box, Typography, createTheme, Chip, Grid } from "@mui/material";
import Header from "../../components/Header";
import PaperBg from "../../components/PaperBg";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { DateCalendar } from "@mui/x-date-pickers/DateCalendar";
import { ThemeProvider } from "@emotion/react";
import { Doughnut, Bar } from "react-chartjs-2";
import "chart.js/auto";
import { useNavigate } from "react-router-dom";
import { baseURL } from "../../utils/constant";

const LecDashboard = () => {
  const [overview, setOverview] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchOverview = async () => {
      try {
        const res = await fetch(`${baseURL}/analytics/lecturer/overview`);
        if (res.ok) {
          setOverview(await res.json());
        }
      } catch (err) {
        console.error("Error fetching lecturer overview:", err);
      }
    };
    fetchOverview();
  }, []);

  const modules = overview?.modules || [];
  const risk = overview?.riskDistribution || {
    low: 0,
    medium: 0,
    high: 0,
    totalActive: 0,
  };
  const gainPct = overview?.overallPerformanceIncrease ?? 0;
  const upcomingAssessments = overview?.upcomingAssessments || [];

  const riskChartData = {
    labels: ["Low Risk", "Medium Risk", "High Risk"],
    datasets: [
      {
        data: [risk.low, risk.medium, risk.high],
        backgroundColor: ["#0BE2E2", "#A09D9D", "#444444"],
        hoverBackgroundColor: ["#09CACA", "#888585", "#222222"],
      },
    ],
  };

  const passRateChartData = {
    labels: modules.map((m) => m.moduleName),
    datasets: [
      {
        label: "Pass Rate (%)",
        data: modules.map((m) => m.passRate),
        backgroundColor: "#0BE2E2",
      },
      {
        label: "Avg Mastery (%)",
        data: modules.map((m) => m.avgMastery),
        backgroundColor: "#444444",
      },
    ],
  };

  return (
    <Box mt="20px" pb="40px">
      <Box>
        <Header
          title="Dashboard"
          subtitle="Live Cohort Risk Predictions, Pass Rates & Normalized Learning Gain"
        />
      </Box>

      <Grid container spacing={2.5}>
        <Grid item xs={12} lg={8}>
          <Grid container spacing={2.5}>
            {/* Existing Modules Card */}
            <Grid item xs={12} md={5}>
              <PaperBg customWidth="100%" customMinHeight={380} sx={{ p: "24px" }}>
                <Typography variant="h4" mb={2}>
                  Existing Modules ({modules.length})
                </Typography>
                {modules.length === 0 ? (
                  <Typography color="text.secondary">
                    No modules created yet.
                  </Typography>
                ) : (
                  <Box display="flex" flexDirection="column" gap={2}>
                    {modules.slice(0, 4).map((mod, idx) => (
                      <Box
                        key={mod.moduleId}
                        display="flex"
                        sx={{ cursor: "pointer" }}
                        onClick={() =>
                          navigate(`/lecturer/module/performance/${mod.moduleId}`)
                        }
                      >
                        <Box
                          sx={{
                            width: "18px",
                            height: "18px",
                            mt: "4px",
                            flexShrink: 0,
                            backgroundColor: idx % 2 === 0 ? "#0BE2E2" : "#666666",
                          }}
                        />
                        <Box sx={{ ml: "14px" }}>
                          <Typography variant="h5" fontWeight="medium">
                            {mod.moduleName}
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                            {mod.noOfAssessments} Assessments •{" "}
                            {mod.questionCount} Questions • {mod.activeStudents}{" "}
                            Active
                          </Typography>
                        </Box>
                      </Box>
                    ))}
                  </Box>
                )}
              </PaperBg>
            </Grid>

            {/* Student Overview (Predictive Risk) */}
            <Grid item xs={12} md={7}>
              <PaperBg customWidth="100%" customMinHeight={380} sx={{ p: "24px" }}>
                <Typography variant="h4" mb={2}>
                  Student Risk Overview ({risk.totalActive} active /{" "}
                  {overview?.totalRegisteredStudents ?? 0} total)
                </Typography>
                <Box
                  display="flex"
                  alignItems="center"
                  flexWrap="wrap"
                  gap={3}
                  mt={2}
                >
                  <Box sx={{ width: 200, height: 200 }}>
                    <Doughnut
                      data={riskChartData}
                      options={{ maintainAspectRatio: false, animation: false }}
                    />
                  </Box>
                  <Box display="flex" flexDirection="column" gap={1.5}>
                    <Box display="flex" alignItems="center" gap={1.5}>
                      <Box
                        sx={{
                          width: 20,
                          height: 20,
                          backgroundColor: "#0BE2E2",
                        }}
                      />
                      <Typography>Low Risk / On Track — {risk.low}</Typography>
                    </Box>
                    <Box display="flex" alignItems="center" gap={1.5}>
                      <Box
                        sx={{
                          width: 20,
                          height: 20,
                          backgroundColor: "#A09D9D",
                        }}
                      />
                      <Typography>
                        Medium Risk Factor — {risk.medium}
                      </Typography>
                    </Box>
                    <Box display="flex" alignItems="center" gap={1.5}>
                      <Box
                        sx={{
                          width: 20,
                          height: 20,
                          backgroundColor: "#444444",
                        }}
                      />
                      <Typography>High Risk Factor — {risk.high}</Typography>
                    </Box>
                  </Box>
                </Box>
              </PaperBg>
            </Grid>

            {/* Module Pass Rate & Mastery */}
            <Grid item xs={12} md={7}>
              <PaperBg customWidth="100%" customMinHeight={380} sx={{ p: "24px" }}>
                <Typography variant="h4" mb={2}>
                  Module Pass Rate vs. Avg Mastery
                </Typography>
                {modules.length > 0 ? (
                  <Box sx={{ height: 280 }}>
                    <Bar
                      data={passRateChartData}
                      options={{
                        maintainAspectRatio: false,
                        animation: false,
                        scales: { y: { min: 0, max: 100 } },
                      }}
                    />
                  </Box>
                ) : (
                  <Typography color="text.secondary">
                    Create modules and record quiz attempts to populate pass
                    rates.
                  </Typography>
                )}
              </PaperBg>
            </Grid>

            {/* Latest Predictive Gain */}
            <Grid item xs={12} md={5}>
              <PaperBg customWidth="100%" customMinHeight={380} sx={{ p: "24px" }}>
                <Typography variant="h4">Remediation Impact</Typography>
                <Typography
                  variant="h1"
                  fontWeight="bold"
                  color="#0BE2E2"
                  sx={{ mt: "20px" }}
                >
                  {gainPct >= 0 ? "+" : ""}
                  {gainPct} %
                </Typography>
                <Typography variant="body1" color="text.secondary" mb={2}>
                  Avg Normalized Learning Gain (g)
                </Typography>
                <Box display="flex" flexDirection="column" gap={1.5}>
                  {modules.slice(0, 3).map((m) => (
                    <Box
                      key={m.moduleId}
                      display="flex"
                      justifyContent="space-between"
                      alignItems="center"
                    >
                      <Typography variant="body2">{m.moduleName}</Typography>
                      <Chip
                        label={`Mastery ${m.avgMastery}% | Gain ${Math.round(
                          (m.avgGain || 0) * 100
                        )}%`}
                        size="small"
                      />
                    </Box>
                  ))}
                </Box>
              </PaperBg>
            </Grid>
          </Grid>
        </Grid>

        {/* Right Calendar & Upcoming */}
        <Grid item xs={12} lg={4}>
          <PaperBg customWidth="100%" customMinHeight={780} sx={{ p: "24px" }}>
            <Typography variant="h4" mb={1}>
              Assignment Schedule
            </Typography>
            <LocalizationProvider dateAdapter={AdapterDayjs}>
              <ThemeProvider theme={createTheme({ palette: { mode: "dark" } })}>
                <Box
                  sx={{
                    my: 2,
                    backgroundColor: "#000",
                    color: "#fff",
                    borderRadius: "20px",
                  }}
                >
                  <DateCalendar />
                </Box>
              </ThemeProvider>
            </LocalizationProvider>
            <Typography variant="h5" mt={2} mb={1}>
              Upcoming Activities
            </Typography>
            {upcomingAssessments.length === 0 ? (
              <Typography variant="body2" color="text.secondary">
                No upcoming assessments scheduled.
              </Typography>
            ) : (
              upcomingAssessments.map((item, idx) => (
                <Box
                  key={idx}
                  sx={{ borderBottom: "1px solid #EAEAEA", py: 1 }}
                >
                  <Typography variant="body2" fontWeight="bold">
                    {item.moduleName}: {item.assessmentName}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Due:{" "}
                    {item.dueTime
                      ? new Date(item.dueTime).toLocaleString()
                      : "TBD"}
                  </Typography>
                </Box>
              ))
            )}
          </PaperBg>
        </Grid>
      </Grid>
    </Box>
  );
};

export default LecDashboard;
