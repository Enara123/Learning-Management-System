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
        display: "flex",
        flexWrap: "wrap",
        "& > :not(style)": {
          marginRight: "20px",
          width: customWidth || 500,
          height: customHeight || "auto",
          minHeight: customMinHeight || undefined,
          borderRadius: "20px",
          boxShadow: "3px 8px 10px 2px rgba(0, 0, 0, 0.15)",
          ...sx,
        },
      }}
    >
      <Paper>{children}</Paper>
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
