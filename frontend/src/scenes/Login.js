import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import {
  Box,
  Paper,
  TextField,
  Typography,
  InputAdornment,
  IconButton,
} from "@mui/material";
import Visibility from "@mui/icons-material/Visibility";
import VisibilityOff from "@mui/icons-material/VisibilityOff";
import SchoolRoundedIcon from "@mui/icons-material/SchoolRounded";
import LMSButton from "../components/LMSButton";

function Login({ submit }) {
  const history = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isBooleanValue, setIsBooleanValue] = useState(false);

  const notify = (text) =>
    toast.error(text, {
      position: "top-right",
      autoClose: 4000,
      hideProgressBar: false,
      closeOnClick: true,
      pauseOnHover: true,
      draggable: true,
      theme: "light",
    });

  const handleSubmit = (e) => {
    submit({
      e,
      username,
      password,
      notify,
      history,
      setUsername,
      setPassword,
      isBooleanValue,
      setIsBooleanValue,
    });
  };

  return (
    <Box
      className="loginPage"
      sx={{
        background:
          "linear-gradient(135deg, #0F172A 0%, #1E293B 55%, #134E4A 100%)",
        padding: 3,
      }}
    >
      <Paper
        elevation={0}
        sx={{
          width: "100%",
          maxWidth: 420,
          borderRadius: "20px",
          padding: "36px",
          border: "1px solid rgba(255, 255, 255, 0.14)",
          boxShadow: "0 20px 50px rgba(15, 23, 42, 0.35)",
          backgroundColor: "#FFFFFF",
        }}
      >
        <Box
          display="flex"
          flexDirection="column"
          alignItems="center"
          textAlign="center"
          mb={3}
        >
          <Box
            sx={{
              width: 48,
              height: 48,
              borderRadius: "14px",
              background: "linear-gradient(135deg, #0D9488 0%, #0284C7 100%)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#FFFFFF",
              mb: 1.5,
              boxShadow: "0 8px 20px rgba(13, 148, 136, 0.3)",
            }}
          >
            <SchoolRoundedIcon />
          </Box>
          <Typography variant="h2" fontSize="24px" color="#0F172A">
            Welcome to LearnPulse
          </Typography>
          <Typography variant="body2" color="#64748B" mt={0.5}>
            Sign in with your Lecturer or Student ID
          </Typography>
        </Box>

        <form onSubmit={handleSubmit}>
          <Box display="flex" flexDirection="column" gap={2.2}>
            <TextField
              label="Username / Student ID"
              placeholder="e.g. L_admin or DSE23.3F-001"
              variant="outlined"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              fullWidth
              required
            />

            <TextField
              label="Password"
              variant="outlined"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              fullWidth
              required
              InputProps={{
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      aria-label="toggle password visibility"
                      onClick={() => setShowPassword((prev) => !prev)}
                      onMouseDown={(e) => e.preventDefault()}
                      edge="end"
                    >
                      {showPassword ? <VisibilityOff /> : <Visibility />}
                    </IconButton>
                  </InputAdornment>
                ),
              }}
            />

            <LMSButton
              type="submit"
              variant="contained"
              customWidth="100%"
              customHeight="44px"
              customFontSize="15px"
              sx={{ mt: 0.5 }}
            >
              Sign In
            </LMSButton>
          </Box>
        </form>
      </Paper>
      <ToastContainer />
    </Box>
  );
}

export default Login;
