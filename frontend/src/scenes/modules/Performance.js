import React, { useState, useEffect } from "react";
import {
  Box,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Button,
  Chip,
  Grid,
  Tooltip,
} from "@mui/material";
import DownloadRoundedIcon from "@mui/icons-material/DownloadRounded";
import PaperBg from "../../components/PaperBg";
import Header from "../../components/Header";
import LMSButton from "../../components/LMSButton";
import { useParams } from "react-router-dom";
import axios from "axios";
import { Line, Bar } from "react-chartjs-2";
import "chart.js/auto";
import generatePDF from "./reportGenerator";
import { baseURL } from "../../utils/constant";

const riskChipProps = (riskLevel) => {
  if (riskLevel === "high") {
    return {
      label: "HIGH",
      sx: { backgroundColor: "#FFE4E6", color: "#BE123C" },
    };
  }
  if (riskLevel === "medium") {
    return {
      label: "MEDIUM",
      sx: { backgroundColor: "#FEF3C7", color: "#B45309" },
    };
  }
  return {
    label: "LOW",
    sx: { backgroundColor: "#D1FAE5", color: "#047857" },
  };
};

const heatmapCellStyle = (cell) => {
  if (!cell || cell.attempts === 0) {
    return { backgroundColor: "#F1F5F9", color: "#64748B" };
  }
  if (cell.displayMastery >= 75) {
    return {
      backgroundColor: "#D1FAE5",
      color: "#065F46",
      fontWeight: 700,
    };
  }
  if (cell.displayMastery >= 45) {
    return {
      backgroundColor: "#FEF3C7",
      color: "#92400E",
      fontWeight: 700,
    };
  }
  return {
    backgroundColor: "#FFE4E6",
    color: "#9F1239",
    fontWeight: 700,
  };
};

const Performance = () => {
  const [attemptData, setAttemptData] = useState([]);
  const [cohortData, setCohortData] = useState(null);
  const [expandedRow, setExpandedRow] = useState(null);
  const { moduleId } = useParams();

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [marksRes, cohortRes] = await Promise.all([
          axios.get(`${baseURL}/quiz/getmarks/${moduleId}`),
          axios.get(`${baseURL}/analytics/module/${moduleId}/cohort`),
        ]);
        setAttemptData(marksRes.data || []);
        setCohortData(cohortRes.data || null);
      } catch (error) {
        console.error("Error fetching performance data:", error);
      }
    };

    fetchData();
  }, [moduleId]);

  const calculateAverageMarks = (marksPercentage) => {
    if (!Array.isArray(marksPercentage) || marksPercentage.length === 0) {
      return "0.00";
    }
    const sum = marksPercentage.reduce((acc, mark) => acc + mark, 0);
    return (sum / marksPercentage.length).toFixed(2);
  };

  const handleViewClick = (rowId) => {
    setExpandedRow(expandedRow === rowId ? null : rowId);
  };

  const cohortMatrixByStudent = new Map(
    (cohortData?.matrix || []).map((m) => [String(m.studentId), m])
  );
  const topics = cohortData?.topics || [];
  const summary = cohortData?.summary;

  return (
    <Box pb="24px">
      <Header
        title="Module Performance & Predictive Analytics"
        subtitle={
          cohortData?.moduleName
            ? `${cohortData.moduleName} • Strong vs. Weak Topics, Risk Forecasting & Learning Gain`
            : "Strong vs. Weak Topics, At-Risk Forecasting & Improvement Tracking"
        }
        action={
          <LMSButton
            customHeight="42px"
            customFontSize="14px"
            startIcon={<DownloadRoundedIcon />}
            onClick={() => generatePDF(attemptData)}
          >
            Export Predictive Report
          </LMSButton>
        }
      />

      {/* Cohort Predictive KPIs */}
      {summary && (
        <Grid container spacing={2.5} mb={3}>
          <Grid item xs={12} sm={6} lg={3}>
            <PaperBg customWidth="100%" sx={{ p: 2.5 }}>
              <Typography variant="body2" color="#64748B" fontWeight={600}>
                Avg Predicted Readiness
              </Typography>
              <Typography variant="h2" color="#0D9488" fontWeight={700} mt={0.5}>
                {summary.avgPredictedScore}%
              </Typography>
              <Typography variant="caption" color="#64748B">
                Across {summary.totalStudents} active student(s)
              </Typography>
            </PaperBg>
          </Grid>

          <Grid item xs={12} sm={6} lg={3}>
            <PaperBg customWidth="100%" sx={{ p: 2.5 }}>
              <Typography variant="body2" color="#64748B" fontWeight={600}>
                Student Risk Breakdown
              </Typography>
              <Box display="flex" gap={1} mt={1.2} flexWrap="wrap">
                <Chip
                  label={`High: ${summary.highRiskCount}`}
                  size="small"
                  sx={{ backgroundColor: "#FFE4E6", color: "#BE123C" }}
                />
                <Chip
                  label={`Med: ${summary.mediumRiskCount}`}
                  size="small"
                  sx={{ backgroundColor: "#FEF3C7", color: "#B45309" }}
                />
                <Chip
                  label={`Low: ${summary.lowRiskCount}`}
                  size="small"
                  sx={{ backgroundColor: "#D1FAE5", color: "#047857" }}
                />
              </Box>
            </PaperBg>
          </Grid>

          <Grid item xs={12} sm={6} lg={3}>
            <PaperBg customWidth="100%" sx={{ p: 2.5 }}>
              <Typography variant="body2" color="#64748B" fontWeight={600}>
                Class Weakest Topic
              </Typography>
              <Typography
                variant="h4"
                color="#E11D48"
                fontWeight={700}
                mt={0.8}
              >
                {summary.weakestTopic || "N/A"}
              </Typography>
              <Typography variant="caption" color="#64748B">
                Strongest: {summary.strongestTopic || "N/A"}
              </Typography>
            </PaperBg>
          </Grid>

          <Grid item xs={12} sm={6} lg={3}>
            <PaperBg customWidth="100%" sx={{ p: 2.5 }}>
              <Typography variant="body2" color="#64748B" fontWeight={600}>
                Avg Normalized Gain (g)
              </Typography>
              <Typography variant="h2" color="#10B981" fontWeight={700} mt={0.5}>
                {summary.avgNormalizedGain >= 0 ? "+" : ""}
                {Math.round((summary.avgNormalizedGain || 0) * 100)}%
              </Typography>
              <Typography variant="caption" color="#64748B">
                Post-remediation improvement
              </Typography>
            </PaperBg>
          </Grid>
        </Grid>
      )}

      {/* Cohort Skill-Gap Heatmap (Students x Topics) */}
      {topics.length > 0 && (cohortData?.matrix || []).length > 0 && (
        <Box mb={3}>
          <PaperBg customWidth="100%" sx={{ p: "24px" }}>
            <Box
              display="flex"
              justifyContent="space-between"
              alignItems="center"
              flexWrap="wrap"
              gap={1}
              mb={2}
            >
              <Box>
                <Typography variant="h4">
                  Cohort Skill-Gap Heatmap (Students × Topics)
                </Typography>
                <Typography variant="body2" color="#64748B">
                  Hover any cell to inspect Baseline → Current mastery delta,
                  tier, and response fluency.
                </Typography>
              </Box>
              <Box display="flex" gap={1}>
                <Chip
                  label="Strong ≥75%"
                  size="small"
                  sx={{ backgroundColor: "#D1FAE5", color: "#065F46" }}
                />
                <Chip
                  label="Developing 45–74%"
                  size="small"
                  sx={{ backgroundColor: "#FEF3C7", color: "#92400E" }}
                />
                <Chip
                  label="Weak <45%"
                  size="small"
                  sx={{ backgroundColor: "#FFE4E6", color: "#9F1239" }}
                />
              </Box>
            </Box>

            <TableContainer
              component={Paper}
              elevation={0}
              sx={{ border: "1px solid #E2E8F0", borderRadius: "12px" }}
            >
              <Table size="small" stickyHeader>
                <TableHead>
                  <TableRow>
                    <TableCell>Student</TableCell>
                    <TableCell>Risk</TableCell>
                    {topics.map((topic) => (
                      <TableCell key={topic} align="center">
                        {topic}
                      </TableCell>
                    ))}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {cohortData.matrix.map((studentRow) => (
                    <TableRow key={studentRow.studentId} hover>
                      <TableCell sx={{ fontWeight: 600, color: "#0F172A" }}>
                        {studentRow.indexNumber}
                      </TableCell>
                      <TableCell>
                        <Chip
                          size="small"
                          {...riskChipProps(studentRow.riskLevel)}
                        />
                      </TableCell>
                      {topics.map((topic) => {
                        const cell = studentRow.topicScores?.[topic];
                        const baselinePct =
                          cell?.baselineMastery !== null &&
                          cell?.baselineMastery !== undefined
                            ? Math.round(
                                Math.min(
                                  Math.max(cell.baselineMastery / 0.95, 0),
                                  1
                                ) * 100
                              )
                            : null;
                        return (
                          <Tooltip
                            key={topic}
                            title={
                              cell && cell.attempts > 0
                                ? `${topic}: ${cell.displayMastery}% (${cell.tier}, ${cell.fluencyFlag}) | Baseline: ${
                                    baselinePct ?? "N/A"
                                  }% | Gain: ${Math.round(
                                    cell.normalizedGain * 100
                                  )}%`
                                : `${topic}: Not Started`
                            }
                          >
                            <TableCell
                              align="center"
                              sx={{
                                ...heatmapCellStyle(cell),
                                borderLeft: "2px solid #FFFFFF",
                                borderBottom: "2px solid #FFFFFF",
                              }}
                            >
                              {cell && cell.attempts > 0
                                ? `${cell.displayMastery}%`
                                : "—"}
                            </TableCell>
                          </Tooltip>
                        );
                      })}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </PaperBg>
        </Box>
      )}

      {/* Student Ranking & Predictive Breakdown */}
      <PaperBg customWidth="100%" sx={{ p: "24px" }}>
        <Typography variant="h4" mb={2}>
          Ranking & Predictive Breakdown
        </Typography>
        <TableContainer
          component={Paper}
          elevation={0}
          sx={{ border: "1px solid #E2E8F0", borderRadius: "12px" }}
        >
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Rank</TableCell>
                <TableCell>Student ID</TableCell>
                <TableCell>Attempts</TableCell>
                <TableCell>Avg Marks</TableCell>
                <TableCell>Predicted</TableCell>
                <TableCell>Risk</TableCell>
                <TableCell>Strong Topics</TableCell>
                <TableCell>Weak Topics</TableCell>
                <TableCell>Gain (g)</TableCell>
                <TableCell>Action</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {attemptData.map((row) => {
                const stuMatrix = cohortMatrixByStudent.get(
                  String(row.studentId)
                );
                return (
                  <React.Fragment key={row.id}>
                    <TableRow hover>
                      <TableCell sx={{ fontWeight: 700 }}>#{row.rank}</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>
                        {row.indexNumber}
                      </TableCell>
                      <TableCell>{row.noOfAttempts}</TableCell>
                      <TableCell>
                        {calculateAverageMarks(row.marksPercentage)}% ({row.grade}
                        )
                      </TableCell>
                      <TableCell>
                        <strong>{row.predictedScorePct ?? 0}%</strong>
                      </TableCell>
                      <TableCell>
                        <Chip size="small" {...riskChipProps(row.riskLevel)} />
                      </TableCell>
                      <TableCell>
                        {(row.strongTopics || []).join(", ") || "—"}
                      </TableCell>
                      <TableCell>
                        {(row.weakTopics || []).join(", ") || "—"}
                      </TableCell>
                      <TableCell sx={{ fontWeight: 600, color: "#0D9488" }}>
                        {row.avgNormalizedGain >= 0 ? "+" : ""}
                        {Math.round((row.avgNormalizedGain || 0) * 100)}%
                      </TableCell>
                      <TableCell>
                        <Button
                          size="small"
                          variant="outlined"
                          onClick={() => handleViewClick(row.id)}
                        >
                          {expandedRow === row.id ? "Hide" : "Details"}
                        </Button>
                      </TableCell>
                    </TableRow>
                    {expandedRow === row.id && (
                      <TableRow>
                        <TableCell colSpan={10} sx={{ backgroundColor: "#F8FAFC" }}>
                          <Grid container spacing={3} sx={{ p: 2 }}>
                            <Grid item xs={12} md={6}>
                              <Typography variant="h6" mb={1}>
                                Attempt Score vs. Question Complexity
                              </Typography>
                              <Line
                                options={{ animation: false }}
                                data={{
                                  labels: Array.from(
                                    { length: row.attempts.length },
                                    (_, i) => `Attempt ${i + 1}`
                                  ),
                                  datasets: [
                                    {
                                      label: "Score (%)",
                                      data: row.marksPercentage,
                                      fill: false,
                                      borderColor: "#0D9488",
                                      tension: 0.2,
                                    },
                                    {
                                      label: "Avg Complexity (x20)",
                                      data: row.attempts.map((item) => {
                                        const qs = item.questions || [];
                                        if (qs.length === 0) return 0;
                                        const totalComplexity = qs.reduce(
                                          (acc, question) =>
                                            acc +
                                            (question?.complexity?.complexity ||
                                              1),
                                          0
                                        );
                                        return (
                                          (totalComplexity / qs.length) * 20
                                        );
                                      }),
                                      fill: false,
                                      borderColor: "#EF4444",
                                    },
                                  ],
                                }}
                              />
                            </Grid>
                            <Grid item xs={12} md={6}>
                              <Typography variant="h6" mb={1}>
                                Baseline vs. Current Topic Mastery
                              </Typography>
                              {topics.length > 0 && stuMatrix ? (
                                <Bar
                                  data={{
                                    labels: topics,
                                    datasets: [
                                      {
                                        label: "Baseline (%)",
                                        data: topics.map((t) => {
                                          const c = stuMatrix.topicScores?.[t];
                                          return c?.baselineMastery !== null &&
                                            c?.baselineMastery !== undefined
                                            ? Math.round(
                                                Math.min(
                                                  Math.max(
                                                    c.baselineMastery / 0.95,
                                                    0
                                                  ),
                                                  1
                                                ) * 100
                                              )
                                            : 0;
                                        }),
                                        backgroundColor: "#94A3B8",
                                        borderRadius: 4,
                                      },
                                      {
                                        label: "Current (%)",
                                        data: topics.map(
                                          (t) =>
                                            stuMatrix.topicScores?.[t]
                                              ?.displayMastery || 0
                                        ),
                                        backgroundColor: "#0D9488",
                                        borderRadius: 4,
                                      },
                                    ],
                                  }}
                                  options={{
                                    animation: false,
                                    scales: { y: { min: 0, max: 100 } },
                                  }}
                                />
                              ) : (
                                <Typography color="text.secondary">
                                  No topic mastery snapshots yet.
                                </Typography>
                              )}
                            </Grid>
                          </Grid>
                        </TableCell>
                      </TableRow>
                    )}
                  </React.Fragment>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      </PaperBg>
    </Box>
  );
};

export default Performance;
