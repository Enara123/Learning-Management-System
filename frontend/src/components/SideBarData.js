import React from "react";
import DashboardRoundedIcon from "@mui/icons-material/DashboardRounded";
import MenuBookRoundedIcon from "@mui/icons-material/MenuBookRounded";
import AssessmentRoundedIcon from "@mui/icons-material/AssessmentRounded";
import { useLocation, useNavigate } from "react-router-dom";

const navItems = [
  {
    title: "Dashboard",
    icon: <DashboardRoundedIcon fontSize="small" />,
    link: "/lecturer/dashboard",
    match: (path) => path === "/lecturer/dashboard",
  },
  {
    title: "Modules",
    icon: <MenuBookRoundedIcon fontSize="small" />,
    link: "/lecturer/moduleMenu",
    match: (path) =>
      path.startsWith("/lecturer/module") ||
      path.startsWith("/lecturer/create"),
  },
  {
    title: "Reports",
    icon: <AssessmentRoundedIcon fontSize="small" />,
    link: "/lecturer/dashboard/studentreport",
    match: (path) => path === "/lecturer/dashboard/studentreport",
  },
];

const SideBarData = () => {
  const location = useLocation();
  const navigate = useNavigate();

  return (
    <ul className="SideBarList">
      {navItems.map((item) => {
        const isActive = item.match(location.pathname);
        return (
          <li
            key={item.link}
            className={`row${isActive ? " active" : ""}`}
            onClick={() => navigate(item.link)}
          >
            <span className="navIcon">{item.icon}</span>
            <span>{item.title}</span>
          </li>
        );
      })}
    </ul>
  );
};

export default SideBarData;
