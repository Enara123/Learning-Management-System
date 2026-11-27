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
  const handleAttempt = async () => {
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
        border: highlight ? "2px solid #0BE2E2" : "1px solid #A0AAB4",
        backgroundColor: highlight ? "rgba(11, 226, 226, 0.06)" : "transparent",
        borderRadius: "10px",
        padding: "12px 16px",
        marginTop: "16px",
      }}
    >
      <Typography variant="h4" fontWeight="bold">
        {title}
      </Typography>
      <Box display="flex" justifyContent="space-between" alignItems="center" mt="6px">
        <Box display="flex" flexWrap="wrap" gap="16px">
          <Typography>{questions}</Typography>
          <Typography>{duration}</Typography>
        </Box>
        <Box>
          <LMSButton
            sx={{ mt: "0", mb: "0", mr: "10px" }}
            customWidth="160px"
            customHeight="40px"
            customFontSize="14px"
            onClick={handleAttempt}
          >
            {buttonLabel}
          </LMSButton>
        </Box>
      </Box>
    </Box>
  );
};

export default StuAssessmentField;
