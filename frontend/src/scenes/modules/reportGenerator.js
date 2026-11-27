import jsPDF from "jspdf";
import "jspdf-autotable";
import { format } from "date-fns";

const calculateAverageMarks = (marksPercentage) => {
  if (!Array.isArray(marksPercentage) || marksPercentage.length === 0) {
    return "0.00";
  }
  const sum = marksPercentage.reduce((acc, mark) => acc + mark, 0);
  return (sum / marksPercentage.length).toFixed(2);
};

const generatePDF = (students) => {
  const doc = new jsPDF({ orientation: "landscape" });
  const tableColumns = [
    "Rank",
    "Student ID",
    "Attempts",
    "Avg Marks (%)",
    "Predicted (%)",
    "Risk",
    "Strong Topics",
    "Weak Topics",
    "Gain (g)",
  ];
  const tableRows = [];

  (students || []).forEach((student) => {
    const rowData = [
      student.rank,
      student.indexNumber,
      student.noOfAttempts,
      `${calculateAverageMarks(student.marksPercentage)}% (${student.grade})`,
      `${student.predictedScorePct ?? 0}%`,
      (student.riskLevel || "medium").toUpperCase(),
      (student.strongTopics || []).join(", ") || "—",
      (student.weakTopics || []).join(", ") || "—",
      `${student.avgNormalizedGain >= 0 ? "+" : ""}${Math.round(
        (student.avgNormalizedGain || 0) * 100
      )}%`,
    ];

    tableRows.push(rowData);
  });

  const date = new Date();
  const dateStr = format(date, "yyyy-MM-dd");

  doc.text(
    `Students Predictive Performance Report - Up to ${dateStr}`,
    14,
    15
  );

  doc.autoTable(tableColumns, tableRows, { startY: 25 });
  doc.save(`performance_report_${dateStr}.pdf`);
};

export default generatePDF;
