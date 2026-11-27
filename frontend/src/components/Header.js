import { Typography, Box } from "@mui/material";

const Header = ({ title, subtitle, action }) => {
  return (
    <Box
      mb="24px"
      display="flex"
      justifyContent="space-between"
      alignItems="flex-end"
      flexWrap="wrap"
      gap={2}
      width="100%"
    >
      <Box>
        <Typography
          variant="h2"
          sx={{
            color: "#0F172A",
            fontWeight: 700,
            fontSize: "26px",
            letterSpacing: "-0.02em",
            mb: subtitle ? "4px" : 0,
          }}
        >
          {title}
        </Typography>
        {subtitle && (
          <Typography
            variant="body1"
            sx={{
              color: "#64748B",
              fontSize: "14px",
              fontWeight: 500,
            }}
          >
            {subtitle}
          </Typography>
        )}
      </Box>
      {action && <Box>{action}</Box>}
    </Box>
  );
};

export default Header;
