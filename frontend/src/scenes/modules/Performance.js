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
import PaperBg from "../../components/PaperBg";
import Header from "../../components/Header";
import LMSButton from "../../components/LMSButton";
import { useParams } from "react-router-dom";
import axios from "axios";
import { Line, Bar } from "react-chartjs-2";
import "chart.js/auto";
import generatePDF from "./reportGenerator";
import { baseURL } from "../../utils/constant";

const riskChipColor = (riskLevel) => {
  if (riskLevel === "high") return "error";
  if (riskLevel === "medium") return "warning";
  return "success";
};

const heatmapCellStyle = (cell) => {
  if (!cell || cell.attempts === 0) {
    return { backgroundColor: "#EEEEEE", color: "#666666" };
  }
  if (cell.displayMastery >= 75) {
    return { backgroundColor: "#B2DFDB", color: "#004D40", fontWeight: "bold" };
  }
  if (cell.displayMastery >= 45) {
    return { backgroundColor: "#FFE082", color: "#5D4037", fontWeight: "bold" };
  }
  return { backgroundColor: "#FFCDD2", color: "#B71C1C", fontWeight: "bold" };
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
    <Box mt="20px" pb="40px">
      <Box display="flex" justifyContent="space-between" alignItems="center">
        <Header
          title="Module Performance & Predictive Analytics"
          subtitle="Strong vs. Weak Topics, At-Risk Forecasting & Improvement Tracking"
        />
      </Box>

      <Box mt="10px" mb="20px">
        <LMSButton
          customWidth="240px"
          customFontSize="16px"
          onClick={() => generatePDF(attemptData)}
        >
          Generate Predictive Report
        </LMSButton>
      </Box>

      {/* Cohort Predictive KPIs */}
      {summary && (
        <Grid container spacing={2} mb="24px">
          <Grid item xs={12} sm={6} md={3}>
            <PaperBg customWidth="100%" customMinHeight={120} sx={{ p: 2.5 }}>
              <Typography variant="h6" color="text.secondary">
                Avg Predicted Readiness
              </Typography>
              <Typography variant="h2" color="#0BE2E2" fontWeight="bold">
                {summary.avgPredictedScore}%
              </Typography>
              <Typography variant="body2">
                Across {summary.totalStudents} active student(s)
              </Typography>
            </PaperBg>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <PaperBg customWidth="100%" customMinHeight={120} sx={{ p: 2.5 }}>
              <Typography variant="h6" color="text.secondary">
                Student Risk Breakdown
              </Typography>
              <Box display="flex" gap={1} mt={1} flexWrap="wrap">
                <Chip
                  label={`High: ${summary.highRiskCount}`}
                  color="error"
                  size="small"
                />
                <Chip
                  label={`Med: ${summary.mediumRiskCount}`}
                  color="warning"
                  size="small"
                />
                <Chip
                  label={`Low: ${summary.lowRiskCount}`}
                  color="success"
                  size="small"
                />
              </Box>
            </PaperBg>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <PaperBg customWidth="100%" customMinHeight={120} sx={{ p: 2.5 }}>
              <Typography variant="h6" color="text.secondary">
                Class Weakest Topic
              </Typography>
              <Typography variant="h4" color="error.main" mt={0.5}>
                {summary.weakestTopic || "N/A"}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Strongest: {summary.strongestTopic || "N/A"}
              </Typography>
            </PaperBg>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <PaperBg customWidth="100%" customMinHeight={120} sx={{ p: 2.5 }}>
              <Typography variant="h6" color="text.secondary">
                Avg Normalized Gain (g)
              </Typography>
              <Typography variant="h2" color="#2E7D32" fontWeight="bold">
                {summary.avgNormalizedGain >= 0 ? "+" : ""}
                {Math.round((summary.avgNormalizedGain || 0) * 100)}%
              </Typography>
              <Typography variant="body2">
                Post-remediation improvement
              </Typography>
            </PaperBg>
          </Grid>
        </Grid>
      )}

      {/* Cohort Skill-Gap Heatmap (Students x Topics) */}
      {topics.length > 0 && (cohortData?.matrix || []).length > 0 && (
        <Box mb="24px">
          <PaperBg customWidth="100%" customMinHeight={220} sx={{ p: "24px" }}>
            <Typography variant="h3" mb="8px">
              Cohort Skill-Gap Heatmap (Students × Topics)
            </Typography>
            <Typography variant="body2" color="text.secondary" mb="16px">
              Hover any cell to inspect Baseline → Current mastery delta, tier,
              and response fluency.
            </Typography>
            <TableContainer component={Paper} sx={{ maxHeight: 380 }}>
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
                    <TableRow key={studentRow.studentId}>
                      <TableCell>
                        <strong>{studentRow.indexNumber}</strong>
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={studentRow.riskLevel.toUpperCase()}
                          size="small"
                          color={riskChipColor(studentRow.riskLevel)}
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
                              sx={heatmapCellStyle(cell)}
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
      <Box>
        <PaperBg customWidth="100%" customMinHeight={420} sx={{ p: "24px" }}>
          <Typography variant="h3" mb="20px">
            Ranking & Predictive Breakdown
          </Typography>
          <TableContainer component={Paper}>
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
                      <TableRow>
                        <TableCell>#{row.rank}</TableCell>
                        <TableCell>{row.indexNumber}</TableCell>
                        <TableCell>{row.noOfAttempts}</TableCell>
                        <TableCell>
                          {calculateAverageMarks(row.marksPercentage) +
                            "% (" +
                            row.grade +
                            ")"}
                        </TableCell>
                        <TableCell>
                          <strong>{row.predictedScorePct ?? 0}%</strong>
                        </TableCell>
                        <TableCell>
                          <Chip
                            label={(row.riskLevel || "medium").toUpperCase()}
                            size="small"
                            color={riskChipColor(row.riskLevel)}
                          />
                        </TableCell>
                        <TableCell>
                          {(row.strongTopics || []).join(", ") || "—"}
                        </TableCell>
                        <TableCell>
                          {(row.weakTopics || []).join(", ") || "—"}
                        </TableCell>
                        <TableCell>
                          {row.avgNormalizedGain >= 0 ? "+" : ""}
                          {Math.round((row.avgNormalizedGain || 0) * 100)}%
                        </TableCell>
                        <TableCell>
                          <Button onClick={() => handleViewClick(row.id)}>
                            {expandedRow === row.id ? "Hide" : "View"}
                          </Button>
                        </TableCell>
                      </TableRow>
                      {expandedRow === row.id && (
                        <TableRow>
                          <TableCell colSpan={10}>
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
                                        borderColor: "rgb(75, 192, 192)",
                                        tension: 0.1,
                                      },
                                      {
                                        label: "Avg Complexity (x20)",
                                        data: row.attempts.map((item) => {
                                          const qs = item.questions || [];
                                          if (qs.length === 0) return 0;
                                          const totalComplexity = qs.reduce(
                                            (acc, question) =>
                                              acc +
                                              (question?.complexity
                                                ?.complexity || 1),
                                            0
                                          );
                                          return (
                                            (totalComplexity / qs.length) * 20
                                          );
                                        }),
                                        fill: false,
                                        borderColor: "rgb(255, 99, 132)",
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
                                          backgroundColor:
                                            "rgba(160, 157, 157, 0.6)",
                                        },
                                        {
                                          label: "Current (%)",
                                          data: topics.map(
                                            (t) =>
                                              stuMatrix.topicScores?.[t]
                                                ?.displayMastery || 0
                                          ),
                                          backgroundColor:
                                            "rgba(11, 226, 226, 0.75)",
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
    </Box>
  );
};

export default Performance;
