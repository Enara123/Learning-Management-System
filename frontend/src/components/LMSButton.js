import { styled } from "@mui/material/styles";
import Button from "@mui/material/Button";

const LMSButton = styled(Button, {
  shouldForwardProp: (prop) =>
    !["customHeight", "customWidth", "customFontSize"].includes(prop),
})(({ customHeight, customWidth, customFontSize }) => ({
  color: "#FFFFFF",
  backgroundColor: "#0D9488",
  padding: "8px 18px",
  border: "none",
  borderRadius: "10px",
  cursor: "pointer",
  fontSize: customFontSize || "14px",
  fontWeight: 600,
  textTransform: "none",
  whiteSpace: "nowrap",
  lineHeight: 1.2,
  margin: 0,
  minHeight: customHeight || "40px",
  width: customWidth || "auto",
  fontFamily: "Inter, sans-serif",
  boxShadow: "0 1px 2px rgba(13, 148, 136, 0.25)",
  transition: "background-color 0.15s ease, transform 0.1s ease, box-shadow 0.15s ease",
  "&:hover": {
    backgroundColor: "#0F766E",
    boxShadow: "0 4px 10px rgba(13, 148, 136, 0.28)",
  },
}));

export default LMSButton;
