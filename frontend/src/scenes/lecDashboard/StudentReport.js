import React, { useEffect, useState } from "react";
import { Box, Typography, Grid } from "@mui/material";
import Header from "../../components/Header";
import PaperBg from "../../components/PaperBg";
import { Pie, Bar } from "react-chartjs-2";
import "chart.js/auto";
import { baseURL } from "../../utils/constant";

const StudentReport = () => {
  const [overview, setOverview] = useState(null);

  useEffect(() => {
    const fetchOverview = async () => {
      try {
        const res = await fetch(`${baseURL}/analytics/lecturer/overview`);
        if (res.ok) {
          setOverview(await res.json());
        }
      } catch (err) {
        console.error("Error fetching report overview:", err);
      }
    };
    fetchOverview();
  }, []);

  const risk = overview?.riskDistribution || { low: 0, medium: 0, high: 0 };
  const modules = overview?.modules || [];

  const pieData = {
    labels: [
      "Low Risk (Strong)",
      "Medium Risk (Developing)",
      "High Risk (Weak)",
    ],
    datasets: [
      {
        data: [risk.low, risk.medium, risk.high],
        backgroundColor: ["#10B981", "#F59E0B", "#EF4444"],
        borderWidth: 0,
      },
    ],
  };

  const barData = {
    labels: modules.map((m) => m.moduleName),
    datasets: [
      {
        label: "Average Mastery (%)",
        data: modules.map((m) => m.avgMastery),
        backgroundColor: "#0D9488",
        borderRadius: 6,
      },
      {
        label: "Pass Rate (%)",
        data: modules.map((m) => m.passRate),
        backgroundColor: "#334155",
        borderRadius: 6,
      },
    ],
  };

  return (
    <Box pb="24px">
      <Header
        title="Students Performance Report"
        subtitle="Live Cohort Risk Distribution & Module Mastery"
      />
      <PaperBg customWidth="100%" sx={{ p: "28px" }}>
        <Grid container spacing={4} alignItems="center">
          <Grid item xs={12} md={5}>
            <Box sx={{ textAlign: "center", maxWidth: 320, mx: "auto" }}>
              <Pie data={pieData} options={{ animation: false }} />
              <Typography variant="h4" mt={2}>
                Cohort Risk Distribution
              </Typography>
            </Box>
          </Grid>
          <Grid item xs={12} md={7}>
            <Typography variant="h4" mb={2}>
              Module Mastery vs. Pass Rate
            </Typography>
            {modules.length > 0 ? (
              <Box sx={{ height: 320 }}>
                <Bar
                  data={barData}
                  options={{
                    maintainAspectRatio: false,
                    animation: false,
                    scales: { y: { min: 0, max: 100 } },
                  }}
                />
              </Box>
            ) : (
              <Typography color="text.secondary">
                No module performance data recorded yet.
              </Typography>
            )}
          </Grid>
        </Grid>
      </PaperBg>
    </Box>
  );
};

export default StudentReport;
