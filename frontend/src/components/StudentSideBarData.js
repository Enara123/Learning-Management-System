import React from "react";
import DashboardRoundedIcon from "@mui/icons-material/DashboardRounded";
import MenuBookRoundedIcon from "@mui/icons-material/MenuBookRounded";
import { useLocation, useNavigate } from "react-router-dom";

const navItems = [
  {
    title: "Dashboard",
    icon: <DashboardRoundedIcon fontSize="small" />,
    link: "/student",
    match: (path) => path === "/student",
  },
  {
    title: "Courses",
    icon: <MenuBookRoundedIcon fontSize="small" />,
    link: "/student/courses",
    match: (path) => path.startsWith("/student/course"),
  },
];

const StudentSideBarData = () => {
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

export default StudentSideBarData;
