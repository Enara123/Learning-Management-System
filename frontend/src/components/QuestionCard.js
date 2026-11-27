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
    <Box>
      <PaperBg customWidth={1020} customMinHeight={420}>
        <Box sx={{ padding: "30px" }}>
          <Box
            display="flex"
            justifyContent="space-between"
            alignItems="center"
            flexWrap="wrap"
            gap={1}
            mb={1}
          >
            <Typography variant="h4">{`Question ${questionNumber}`}</Typography>
            <Box display="flex" gap={1} flexWrap="wrap">
              {topic && (
                <Chip
                  label={`Topic: ${topic}`}
                  size="small"
                  sx={{ backgroundColor: "#E0F7FA", fontWeight: "bold" }}
                />
              )}
              {complexity && (
                <Chip
                  label={`Complexity: ${complexity}/5`}
                  size="small"
                  variant="outlined"
                />
              )}
              {attemptMode && (
                <Chip
                  label={attemptMode.toUpperCase()}
                  size="small"
                  color={attemptMode === "remediate" ? "warning" : "info"}
                />
              )}
            </Box>
          </Box>
          <Typography variant="body1" mt="10px" sx={{ fontSize: "24px" }}>
            {question}
          </Typography>
          <Box flexDirection="row">
            <RadioGroup
              aria-labelledby="demo-radio-buttons-group-label"
              value={selectedAnswer}
              name="radio-buttons-group"
              onChange={handleRadioChange}
            >
              {answer.map((answerOne, index) => (
                <Box
                  key={index}
                  display="flex"
                  alignItems="center"
                  sx={{ padding: "18px 20px" }}
                >
                  <FormControlLabel value={String(index)} control={<Radio />} label="" />
                  <Typography variant="h5" sx={{ flex: "0 0 50px" }}>
                    {` ${String.fromCharCode(65 + index)} .`}
                  </Typography>
                  <Typography
                    variant="body1"
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      flexWrap: "wrap",
                      border:
                        selectedAnswer === String(index)
                          ? "2px solid #0BE2E2"
                          : "1px solid #A0AAB4",
                      backgroundColor:
                        selectedAnswer === String(index)
                          ? "rgba(11, 226, 226, 0.08)"
                          : "transparent",
                      borderRadius: "10px",
                      width: "100%",
                      minHeight: "55px",
                      padding: "10px 20px",
                      fontSize: "20px",
                    }}
                  >
                    {answerOne}
                  </Typography>
                </Box>
              ))}
            </RadioGroup>
          </Box>
        </Box>
      </PaperBg>
    </Box>
  );
};

export default QuestionCard;
