import { ThemeProvider } from "@emotion/react";
import "./App.css";
import SideBar from "./components/SideBar";
import { CssBaseline } from "@mui/material";
import { Routes, Route, useLocation } from "react-router-dom";
import Login from "./scenes/Login";
import { createTheme } from "@mui/material/styles";
import LecDashboard from "./scenes/lecDashboard/LecDashboard";
import CreateQuiz from "./scenes/modules/CreateQuiz";
import ModuleInfo from "./scenes/modules/moduleInfo";
import Performance from "./scenes/modules/Performance";
import ModuleMenu from "./scenes/modules/moduleMenu";
import CreateModule from "./scenes/modules/createModule";
import CreateAssessment from "./scenes/modules/CreateAssessment";
import Courses from "./scenes/student/Courses";
import CourseInfo from "./scenes/student/CourseInfo";
import AttemptQuiz from "./scenes/student/AttemptQuiz";
import axios from "axios";
import { baseURL } from "./utils/constant";
import { useState } from "react";
import StuDashboard from "./scenes/student/StuDashboard";
import { useQueryClient, QueryClient, QueryClientProvider } from "react-query";
import { useEffect } from "react";
import { Navigate } from "react-router-dom";
import StudentSideBar from "./components/StudentSideBar";
import StudentReport from "./scenes/lecDashboard/StudentReport";

function App() {
  const queryClient = new QueryClient();
  const location = useLocation();
  const isLoginPage = location.pathname === "/";
  const [isUserType, setIsUserType] = useState();
  const [lecturerId, setLecturerId] = useState("");
  const [studentId, setStudentId] = useState("");
  const [lecOrStu, setLecOrStu] = useState(false);

  const generateSessionId = () => {
    return Math.random().toString(36).substring(2, 15);
  };
  const [sessionId, setSessionId] = useState(() => {
    // Use localStorage if available, fallback to a generated session ID
    return localStorage.getItem("sessionId") || generateSessionId();
  });

  useEffect(() => {
    // Save the session ID to localStorage
    setLecOrStu(localStorage.getItem("lecOrStu"));
    localStorage.setItem("sessionId", sessionId);
  }, [sessionId]);

  async function submit({
    e,
    username,
    password,
    notify,
    history,
    setUsername,
    setPassword,
    isBooleanValue,
    setIsBooleanValue,
  }) {
    e.preventDefault();
    if (username === "") {
      notify("Please Enter Username");
    } else if (password === "") {
      notify("Please Enter Password");
    } else {
      if (username.trim().charAt(0).toUpperCase() === "L") {
        try {
          const res = await axios.post(`${baseURL}/lecturer/login`, {
            lecturerUsername: username,
            lecturerPassword: password,
          });

          if (res.data.split(".")[0] === "Success") {
            const newSessionId = generateSessionId();
            setSessionId(newSessionId);
            sessionStorage.setItem("sessionId", newSessionId);
            setIsBooleanValue(!isBooleanValue);
            setIsUserType(!isUserType);
            setLecturerId(res.data.split(".")[1]);
            history("lecturer/dashboard", { state: { id: username } });
            localStorage.setItem("lecOrStu", true);
            setLecOrStu(true);
            setUsername("");
            setPassword("");
          } else if (res.data === "not exist") {
            notify("Username or Password is incorrect");
          }
        } catch (e) {
          notify("Username or Password is incorrect");
          console.error(e);
        }
      } else {
        try {
          const res = await axios.post(`${baseURL}/student/login`, {
            studentId: username,
            studentPassword: password,
          });

          if (res.data.split(".")[0] === "Success") {
            const newSessionId = generateSessionId();
            setSessionId(newSessionId);
            sessionStorage.setItem("sessionId", newSessionId);
            localStorage.setItem("studentId", res.data.split(".")[1]);
            setIsBooleanValue(isBooleanValue);
            setIsUserType(isUserType);
            history("/student", { state: { id: username } });
            setStudentId(res.data.split(".")[1]);
            console.log(studentId);
            localStorage.setItem("lecOrStu", false);
            setLecOrStu(false);
            setUsername("");
            setPassword("");
          } else if (res.data === "not exist") {
            notify("Username or Password is incorrect");
          }
        } catch (e) {
          notify("Username or Password is incorrect");
          console.error(e);
        }
      }
    }
  }

  const theme = () =>
    createTheme({
      palette: {
        primary: {
          main: "#0D9488",
          dark: "#0F766E",
          contrastText: "#FFFFFF",
        },
        secondary: {
          main: "#4F46E5",
        },
        background: {
          default: "#F8FAFC",
          paper: "#FFFFFF",
        },
        text: {
          primary: "#0F172A",
          secondary: "#64748B",
        },
        success: {
          main: "#10B981",
        },
        warning: {
          main: "#F59E0B",
        },
        error: {
          main: "#EF4444",
        },
      },
      shape: {
        borderRadius: 12,
      },
      typography: {
        fontFamily: ["Inter", "sans-serif"].join(","),
        fontSize: 13,
        h1: {
          fontFamily: ["Plus Jakarta Sans", "Inter", "sans-serif"].join(","),
          fontWeight: 700,
          fontSize: 34,
          letterSpacing: "-0.02em",
        },
        h2: {
          fontFamily: ["Plus Jakarta Sans", "Inter", "sans-serif"].join(","),
          fontWeight: 700,
          fontSize: 26,
          letterSpacing: "-0.02em",
        },
        h3: {
          fontFamily: ["Plus Jakarta Sans", "Inter", "sans-serif"].join(","),
          fontWeight: 700,
          fontSize: 20,
          letterSpacing: "-0.01em",
        },
        h4: {
          fontFamily: ["Plus Jakarta Sans", "Inter", "sans-serif"].join(","),
          fontWeight: 600,
          fontSize: 17,
        },
        h5: {
          fontFamily: ["Plus Jakarta Sans", "Inter", "sans-serif"].join(","),
          fontWeight: 600,
          fontSize: 15,
        },
        h6: {
          fontFamily: ["Inter", "sans-serif"].join(","),
          fontWeight: 600,
          fontSize: 13.5,
        },
        body1: {
          fontFamily: ["Inter", "sans-serif"].join(","),
          fontSize: 14,
        },
        body2: {
          fontFamily: ["Inter", "sans-serif"].join(","),
          fontSize: 13,
        },
      },
      components: {
        MuiButton: {
          styleOverrides: {
            root: {
              textTransform: "none",
              fontWeight: 600,
              borderRadius: 10,
            },
          },
        },
        MuiChip: {
          styleOverrides: {
            root: {
              fontWeight: 600,
              borderRadius: 8,
            },
          },
        },
        MuiTableCell: {
          styleOverrides: {
            head: {
              backgroundColor: "#F8FAFC",
              color: "#475569",
              fontWeight: 600,
              fontSize: "12.5px",
              textTransform: "uppercase",
              letterSpacing: "0.04em",
            },
          },
        },
      },
    });

  const PrivateRoute = ({ element, userType }) => {
    if (!sessionId) {
      // Redirect to login if session ID is not available
      return <Navigate to="/" />;
    }
    return element;
  };

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <div className="App">
        {!isLoginPage &&
          (localStorage.getItem("lecOrStu") === "true" ? (
            <SideBar />
          ) : (
            <StudentSideBar />
          ))}
        <Routes>
          <Route path="/" element={<Login submit={submit} />} />
          <Route
            path="/lecturer/dashboard"
            element={
              <PrivateRoute
                element={
                  <main className="content">
                    <LecDashboard />
                  </main>
                }
              />
            }
          />
          <Route
            path="/lecturer/dashboard/studentreport"
            element={
              <PrivateRoute
                element={
                  <main className="content">
                    <StudentReport />
                  </main>
                }
              />
            }
          />
          <Route
            path="/lecturer/moduleInfo/:moduleId"
            element={
              <PrivateRoute
                element={
                  <main className="content">
                    <ModuleInfo />
                  </main>
                }
              />
            }
          />
          <Route
            path="/lecturer/moduleMenu"
            element={
              <PrivateRoute
                element={
                  <main className="content">
                    <ModuleMenu />
                  </main>
                }
              />
            }
          />
          <Route
            path="/lecturer/module/performance/:moduleId"
            element={
              <PrivateRoute
                element={
                  <main className="content">
                    <Performance />
                  </main>
                }
              />
            }
          />
          <Route
            path="/lecturer/createModule"
            element={
              <PrivateRoute
                element={
                  <main className="content">
                    <CreateModule />
                  </main>
                }
              />
            }
          />
          <Route
            path="/lecturer/create-quiz/:moduleId"
            element={
              <PrivateRoute
                element={
                  <main className="content">
                    <CreateQuiz />
                  </main>
                }
              />
            }
          />
          <Route
            path="/lecturer/create-assessment"
            element={
              <PrivateRoute
                element={
                  <main className="content">
                    <CreateAssessment />
                  </main>
                }
              />
            }
          />

          {/* Student Paths */}
          <Route
            path="/student"
            element={
              <main className="content">
                <StuDashboard />
              </main>
            }
          />
          <Route
            path="/student/courses"
            element={
              <PrivateRoute
                element={
                  <main className="content">
                    <Courses />
                  </main>
                }
              />
            }
          />
          <Route
            path="/student/course-info/:moduleId"
            element={
              <PrivateRoute
                element={
                  <main className="content">
                    <CourseInfo />
                  </main>
                }
              />
            }
          />
          <Route
            path="/student/courses/attempt-quiz/:moduleId"
            element={
              <PrivateRoute
                element={
                  <main className="content">
                    <AttemptQuiz />
                  </main>
                }
              />
            }
          />
        </Routes>
      </div>
    </ThemeProvider>
  );
}

export default App;
