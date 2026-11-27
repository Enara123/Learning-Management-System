import React from "react";
import Paper from "@mui/material/Paper";
import Box from "@mui/material/Box";
import PropTypes from "prop-types";

const PaperBg = ({
  customWidth,
  customHeight,
  customMinHeight,
  sx = {},
  children,
}) => {
  return (
    <Box
      sx={{
        width: customWidth || "100%",
      }}
    >
      <Paper
        elevation={0}
        sx={{
          width: "100%",
          height: customHeight || "auto",
          minHeight: customMinHeight || undefined,
          backgroundColor: "#FFFFFF",
          border: "1px solid #E2E8F0",
          borderRadius: "16px",
          boxShadow:
            "0 1px 3px rgba(15, 23, 42, 0.05), 0 4px 12px rgba(15, 23, 42, 0.03)",
          boxSizing: "border-box",
          ...sx,
        }}
      >
        {children}
      </Paper>
    </Box>
  );
};

PaperBg.propTypes = {
  customWidth: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  customHeight: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  customMinHeight: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  sx: PropTypes.object,
  children: PropTypes.node,
};

export default PaperBg;
