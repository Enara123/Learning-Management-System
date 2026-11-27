import React, { useEffect, useState } from "react";
import { Box, Typography, Chip, Grid } from "@mui/material";
import Header from "../../components/Header";
import PaperBg from "../../components/PaperBg";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { DateCalendar } from "@mui/x-date-pickers/DateCalendar";
import PeopleAltRoundedIcon from "@mui/icons-material/PeopleAltRounded";
import WarningAmberRoundedIcon from "@mui/icons-material/WarningAmberRounded";
import TrendingUpRoundedIcon from "@mui/icons-material/TrendingUpRounded";
import CheckCircleOutlineRoundedIcon from "@mui/icons-material/CheckCircleOutlineRounded";
import { Doughnut, Bar } from "react-chartjs-2";
import "chart.js/auto";
import { useNavigate } from "react-router-dom";
import { baseURL } from "../../utils/constant";

const KpiCard = ({ label, value, sublabel, icon, bgTint, accent }) => (
  <PaperBg customWidth="100%" sx={{ p: "20px" }}>
    <Box display="flex" justifyContent="space-between" alignItems="flex-start">
      <Box>
        <Typography variant="body2" color="#64748B" fontWeight={600} mb={0.5}>
          {label}
        </Typography>
        <Typography
          variant="h2"
          sx={{ fontSize: "28px", fontWeight: 700, color: accent || "#0F172A" }}
        >
          {value}
        </Typography>
        <Typography variant="caption" color="#64748B">
          {sublabel}
        </Typography>
      </Box>
      <Box
        sx={{
          width: 40,
          height: 40,
          borderRadius: "12px",
          backgroundColor: bgTint,
          color: accent,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
        }}
      >
        {icon}
      </Box>
    </Box>
  </PaperBg>
);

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

  const avgPassRate =
    modules.length > 0
      ? Math.round(
          modules.reduce((acc, m) => acc + (m.passRate || 0), 0) / modules.length
        )
      : 0;

  const riskChartData = {
    labels: ["Low Risk", "Medium Risk", "High Risk"],
    datasets: [
      {
        data: [risk.low, risk.medium, risk.high],
        backgroundColor: ["#10B981", "#F59E0B", "#EF4444"],
        borderWidth: 0,
      },
    ],
  };

  const passRateChartData = {
    labels: modules.map((m) => m.moduleName),
    datasets: [
      {
        label: "Pass Rate (%)",
        data: modules.map((m) => m.passRate),
        backgroundColor: "#0D9488",
        borderRadius: 6,
      },
      {
        label: "Avg Mastery (%)",
        data: modules.map((m) => m.avgMastery),
        backgroundColor: "#334155",
        borderRadius: 6,
      },
    ],
  };

  return (
    <Box pb="24px">
      <Header
        title="Lecturer Dashboard"
        subtitle="Live Cohort Risk Predictions, Pass Rates & Normalized Learning Gain"
      />

      {/* Top KPI Row */}
      <Grid container spacing={2.5} mb={3}>
        <Grid item xs={12} sm={6} lg={3}>
          <KpiCard
            label="Active Learners"
            value={risk.totalActive}
            sublabel={`${overview?.totalRegisteredStudents ?? 0} total enrolled`}
            icon={<PeopleAltRoundedIcon fontSize="small" />}
            bgTint="rgba(13, 148, 136, 0.12)"
            accent="#0D9488"
          />
        </Grid>
        <Grid item xs={12} sm={6} lg={3}>
          <KpiCard
            label="High-Risk Learners"
            value={risk.high}
            sublabel={`${risk.medium} medium risk flagged`}
            icon={<WarningAmberRoundedIcon fontSize="small" />}
            bgTint="rgba(239, 68, 68, 0.12)"
            accent="#EF4444"
          />
        </Grid>
        <Grid item xs={12} sm={6} lg={3}>
          <KpiCard
            label="Avg Module Pass Rate"
            value={`${avgPassRate}%`}
            sublabel={`Across ${modules.length} active module(s)`}
            icon={<CheckCircleOutlineRoundedIcon fontSize="small" />}
            bgTint="rgba(16, 185, 129, 0.12)"
            accent="#10B981"
          />
        </Grid>
        <Grid item xs={12} sm={6} lg={3}>
          <KpiCard
            label="Remediation Gain (g)"
            value={`${gainPct >= 0 ? "+" : ""}${gainPct}%`}
            sublabel="Average normalized improvement"
            icon={<TrendingUpRoundedIcon fontSize="small" />}
            bgTint="rgba(79, 70, 229, 0.12)"
            accent="#4F46E5"
          />
        </Grid>
      </Grid>

      <Grid container spacing={2.5}>
        <Grid item xs={12} lg={8}>
          <Grid container spacing={2.5}>
            {/* Student Risk Overview */}
            <Grid item xs={12} md={6}>
              <PaperBg customWidth="100%" customMinHeight={340} sx={{ p: "24px" }}>
                <Typography variant="h4" mb={2}>
                  Student Risk Overview
                </Typography>
                <Box
                  display="flex"
                  alignItems="center"
                  justifyContent="space-between"
                  flexWrap="wrap"
                  gap={2}
                  mt={1}
                >
                  <Box sx={{ width: 185, height: 185, mx: "auto" }}>
                    <Doughnut
                      data={riskChartData}
                      options={{
                        maintainAspectRatio: false,
                        animation: false,
                        cutout: "68%",
                        plugins: { legend: { display: false } },
                      }}
                    />
                  </Box>
                  <Box display="flex" flexDirection="column" gap={1.5} flex="1 1 180px">
                    <Box
                      display="flex"
                      justifyContent="space-between"
                      alignItems="center"
                      sx={{ p: "8px 12px", borderRadius: "10px", backgroundColor: "#F0FDF4" }}
                    >
                      <Typography variant="body2" fontWeight={600} color="#065F46">
                        Low Risk / On Track
                      </Typography>
                      <Typography variant="h5" color="#059669">
                        {risk.low}
                      </Typography>
                    </Box>
                    <Box
                      display="flex"
                      justifyContent="space-between"
                      alignItems="center"
                      sx={{ p: "8px 12px", borderRadius: "10px", backgroundColor: "#FFFBEB" }}
                    >
                      <Typography variant="body2" fontWeight={600} color="#92400E">
                        Medium Risk
                      </Typography>
                      <Typography variant="h5" color="#D97706">
                        {risk.medium}
                      </Typography>
                    </Box>
                    <Box
                      display="flex"
                      justifyContent="space-between"
                      alignItems="center"
                      sx={{ p: "8px 12px", borderRadius: "10px", backgroundColor: "#FFF1F2" }}
                    >
                      <Typography variant="body2" fontWeight={600} color="#9F1239">
                        High Risk
                      </Typography>
                      <Typography variant="h5" color="#E11D48">
                        {risk.high}
                      </Typography>
                    </Box>
                  </Box>
                </Box>
              </PaperBg>
            </Grid>

            {/* Module Pass Rate & Mastery */}
            <Grid item xs={12} md={6}>
              <PaperBg customWidth="100%" customMinHeight={340} sx={{ p: "24px" }}>
                <Typography variant="h4" mb={2}>
                  Module Pass Rate vs. Mastery
                </Typography>
                {modules.length > 0 ? (
                  <Box sx={{ height: 250 }}>
                    <Bar
                      data={passRateChartData}
                      options={{
                        maintainAspectRatio: false,
                        animation: false,
                        scales: {
                          y: { min: 0, max: 100, grid: { color: "#F1F5F9" } },
                          x: { grid: { display: false } },
                        },
                      }}
                    />
                  </Box>
                ) : (
                  <Typography color="text.secondary">
                    Create modules and record quiz attempts to populate pass rates.
                  </Typography>
                )}
              </PaperBg>
            </Grid>

            {/* Existing Modules */}
            <Grid item xs={12}>
              <PaperBg customWidth="100%" sx={{ p: "24px" }}>
                <Typography variant="h4" mb={2}>
                  Modules Performance Summary ({modules.length})
                </Typography>
                {modules.length === 0 ? (
                  <Typography color="text.secondary">
                    No modules created yet.
                  </Typography>
                ) : (
                  <Grid container spacing={1.5}>
                    {modules.map((mod) => (
                      <Grid item xs={12} sm={6} key={mod.moduleId}>
                        <Box
                          onClick={() =>
                            navigate(
                              `/lecturer/module/performance/${mod.moduleId}`
                            )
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
                              boxShadow: "0 4px 12px rgba(15, 23, 42, 0.06)",
                            },
                          }}
                        >
                          <Box
                            display="flex"
                            justifyContent="space-between"
                            alignItems="flex-start"
                            gap={1}
                            mb={0.5}
                          >
                            <Typography variant="h5" color="#0F172A">
                              {mod.moduleName}
                            </Typography>
                            <Chip
                              label={`Gain +${Math.round((mod.avgGain || 0) * 100)}%`}
                              size="small"
                              sx={{
                                backgroundColor: "#CCFBF1",
                                color: "#0F766E",
                              }}
                            />
                          </Box>
                          <Typography variant="body2" color="#64748B">
                            {mod.noOfAssessments} Assessments •{" "}
                            {mod.questionCount} Questions • {mod.activeStudents}{" "}
                            Active
                          </Typography>
                        </Box>
                      </Grid>
                    ))}
                  </Grid>
                )}
              </PaperBg>
            </Grid>
          </Grid>
        </Grid>

        {/* Right Calendar & Upcoming */}
        <Grid item xs={12} lg={4}>
          <PaperBg customWidth="100%" sx={{ p: "24px" }}>
            <Typography variant="h4" mb={1.5}>
              Assignment Schedule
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
              Upcoming Activities
            </Typography>
            {upcomingAssessments.length === 0 ? (
              <Typography variant="body2" color="text.secondary">
                No upcoming assessments scheduled.
              </Typography>
            ) : (
              <Box display="flex" flexDirection="column" gap={1.2}>
                {upcomingAssessments.map((item, idx) => (
                  <Box
                    key={idx}
                    sx={{
                      p: 1.5,
                      borderRadius: "10px",
                      border: "1px solid #E2E8F0",
                      backgroundColor: "#F8FAFC",
                    }}
                  >
                    <Typography variant="body2" fontWeight={600} color="#0F172A">
                      {item.moduleName}
                    </Typography>
                    <Typography variant="body2" color="#475569">
                      {item.assessmentName}
                    </Typography>
                    <Typography variant="caption" color="#64748B">
                      Due:{" "}
                      {item.dueTime
                        ? new Date(item.dueTime).toLocaleString()
                        : "TBD"}
                    </Typography>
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

export default LecDashboard;
