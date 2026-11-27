import { Box, Typography } from "@mui/material";
import LMSButton from "./LMSButton";
import { useNavigate } from "react-router-dom";

const StuAssessmentField = ({
  title,
  questions,
  duration,
  assessmentId,
  quizId,
  mode = "standard",
  topics = [],
  buttonLabel = "Attempt",
  highlight = false,
}) => {
  const navigate = useNavigate();
  const handleAttempt = () => {
    if (quizId) {
      const params = new URLSearchParams();
      if (mode) params.set("mode", mode);
      if (Array.isArray(topics) && topics.length > 0) {
        params.set("topics", topics.join(","));
      }
      navigate(`/student/courses/attempt-quiz/${quizId}?${params.toString()}`);
    } else if (assessmentId) {
      console.log("this is assessment id");
    }
  };

  return (
    <Box
      sx={{
        border: highlight ? "1.5px solid #0D9488" : "1px solid #E2E8F0",
        backgroundColor: highlight ? "rgba(13, 148, 136, 0.04)" : "#FFFFFF",
        borderRadius: "12px",
        padding: "16px 20px",
        marginTop: "14px",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        gap: 2,
        flexWrap: "wrap",
        transition: "border-color 0.15s ease, box-shadow 0.15s ease",
        "&:hover": {
          borderColor: "#0D9488",
          boxShadow: "0 2px 8px rgba(15, 23, 42, 0.05)",
        },
      }}
    >
      <Box sx={{ flex: "1 1 320px" }}>
        <Typography variant="h5" fontWeight={600} color="#0F172A" mb={0.5}>
          {title}
        </Typography>
        <Box display="flex" flexWrap="wrap" gap="14px">
          <Typography variant="body2" color="#475569">
            {questions}
          </Typography>
          <Typography variant="body2" color="#64748B">
            • {duration}
          </Typography>
        </Box>
      </Box>
      <LMSButton
        customWidth="auto"
        customHeight="38px"
        customFontSize="13.5px"
        onClick={handleAttempt}
      >
        {buttonLabel}
      </LMSButton>
    </Box>
  );
};

export default StuAssessmentField;
