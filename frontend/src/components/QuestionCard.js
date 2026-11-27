import React from "react";
import { Box, Typography, Radio, Chip } from "@mui/material";
import PaperBg from "./PaperBg";
import RadioGroup from "@mui/material/RadioGroup";
import FormControlLabel from "@mui/material/FormControlLabel";

const QuestionCard = ({
  questionNumber,
  question,
  answer = [],
  topic,
  complexity,
  attemptMode,
  selectedAnswer,
  handleRadioChange,
}) => {
  return (
    <PaperBg customWidth="100%" customMinHeight={400} sx={{ p: "28px" }}>
      <Box
        display="flex"
        justifyContent="space-between"
        alignItems="center"
        flexWrap="wrap"
        gap={1}
        mb={2}
      >
        <Typography variant="h4" color="#0F172A">
          {`Question ${questionNumber}`}
        </Typography>
        <Box display="flex" gap={1} flexWrap="wrap">
          {topic && (
            <Chip
              label={`Topic: ${topic}`}
              size="small"
              sx={{
                backgroundColor: "#CCFBF1",
                color: "#0F766E",
                fontWeight: 600,
              }}
            />
          )}
          {complexity && (
            <Chip
              label={`Complexity ${complexity}/5`}
              size="small"
              variant="outlined"
              sx={{ borderColor: "#CBD5E1", color: "#475569" }}
            />
          )}
          {attemptMode && (
            <Chip
              label={attemptMode.toUpperCase()}
              size="small"
              color={attemptMode === "remediate" ? "warning" : "primary"}
            />
          )}
        </Box>
      </Box>

      <Typography
        variant="body1"
        sx={{
          fontSize: "19px",
          fontWeight: 600,
          color: "#0F172A",
          lineHeight: 1.5,
          mb: 2.5,
        }}
      >
        {question}
      </Typography>

      <RadioGroup
        aria-labelledby="quiz-options-group"
        value={selectedAnswer}
        name="radio-buttons-group"
        onChange={handleRadioChange}
      >
        <Box display="flex" flexDirection="column" gap={1.5}>
          {answer.map((answerOne, index) => {
            const isSelected = selectedAnswer === String(index);
            return (
              <Box
                key={index}
                onClick={() =>
                  handleRadioChange({ target: { value: String(index) } })
                }
                display="flex"
                alignItems="center"
                gap={1.5}
                sx={{
                  border: isSelected
                    ? "1.5px solid #0D9488"
                    : "1px solid #E2E8F0",
                  backgroundColor: isSelected
                    ? "rgba(13, 148, 136, 0.06)"
                    : "#FFFFFF",
                  borderRadius: "12px",
                  padding: "10px 16px",
                  cursor: "pointer",
                  transition: "border-color 0.15s ease, background-color 0.15s ease",
                  "&:hover": {
                    borderColor: "#0D9488",
                    backgroundColor: isSelected
                      ? "rgba(13, 148, 136, 0.08)"
                      : "#F8FAFC",
                  },
                }}
              >
                <FormControlLabel
                  value={String(index)}
                  control={<Radio size="small" />}
                  label=""
                  sx={{ m: 0 }}
                />
                <Typography
                  variant="h6"
                  sx={{
                    width: "28px",
                    height: "28px",
                    borderRadius: "8px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    backgroundColor: isSelected ? "#0D9488" : "#F1F5F9",
                    color: isSelected ? "#FFFFFF" : "#475569",
                    flexShrink: 0,
                  }}
                >
                  {String.fromCharCode(65 + index)}
                </Typography>
                <Typography
                  variant="body1"
                  sx={{
                    fontSize: "15.5px",
                    color: "#0F172A",
                    fontWeight: isSelected ? 600 : 400,
                  }}
                >
                  {answerOne}
                </Typography>
              </Box>
            );
          })}
        </Box>
      </RadioGroup>
    </PaperBg>
  );
};

export default QuestionCard;
