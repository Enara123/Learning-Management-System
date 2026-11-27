import React from "react";
import "../App.css";
import SideBarData from "./SideBarData";
import avatarImage from "../icons/avatar.png";
import SchoolRoundedIcon from "@mui/icons-material/SchoolRounded";
import LogoutRoundedIcon from "@mui/icons-material/LogoutRounded";
import { Typography, Box } from "@mui/material";
import { useNavigate } from "react-router-dom";

function SideBar({ userType }) {
  const navigate = useNavigate();

  const onLogout = () => {
    localStorage.removeItem("lecOrStu");
    navigate("/");
  };

  return (
    <aside className="SideBar">
      <div className="SideBarBrand">
        <div className="SideBarBrandIcon">
          <SchoolRoundedIcon fontSize="small" />
        </div>
        <Box>
          <Typography
            sx={{
              color: "#FFFFFF",
              fontFamily: "Plus Jakarta Sans, sans-serif",
              fontWeight: 700,
              fontSize: "16px",
              lineHeight: 1.2,
            }}
          >
            LearnPulse
          </Typography>
          <Typography
            sx={{
              color: "#2DD4BF",
              fontSize: "11px",
              fontWeight: 600,
              textTransform: "uppercase",
              letterSpacing: "0.06em",
            }}
          >
            Lecturer Portal
          </Typography>
        </Box>
      </div>

      <SideBarData userType={userType} />

      <div className="SideBarFooter">
        <div className="SideBarProfile">
          <img src={avatarImage} alt="Lecturer Avatar" className="SideBarAvatar" />
          <Box sx={{ minWidth: 0 }}>
            <Typography
              sx={{
                color: "#F8FAFC",
                fontSize: "13.5px",
                fontWeight: 600,
                lineHeight: 1.2,
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              Mary Johnson
            </Typography>
            <Typography sx={{ color: "#64748B", fontSize: "11.5px" }}>
              Senior Lecturer
            </Typography>
          </Box>
        </div>

        <button className="LogoutButton" onClick={onLogout}>
          <LogoutRoundedIcon fontSize="small" />
          <span>Log Out</span>
        </button>
      </div>
    </aside>
  );
}

export default SideBar;
