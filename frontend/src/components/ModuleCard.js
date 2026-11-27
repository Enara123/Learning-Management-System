import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import removeIcon from "../icons/remove.png";
import { confirmAlert } from "react-confirm-alert";
import "react-confirm-alert/src/react-confirm-alert.css";
import LMSButton from "./LMSButton";
import { Box } from "@mui/material";
import bgImage1 from "../icons/bg1.png";
import bgImage2 from "../icons/bg2.png";
import bgImage3 from "../icons/bg3.png";
import { baseURL } from "../utils/constant";

const ModuleCard = ({ moduleId }) => {
  const [moduleName, setModuleName] = useState("");
  const [description, setDescription] = useState("");
  const [bgImages, setBgImages] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    fetch(`${baseURL}/getmodule/${moduleId}`)
      .then((response) => response.json())
      .then((data) => {
        setModuleName(data.moduleName);
        setDescription(data.moduleDescription);
      })
      .catch((error) => {
        console.error("Error fetching module data:", error);
      });

    const shuffledBgImages = shuffle([bgImage1, bgImage2, bgImage3]);
    setBgImages(shuffledBgImages);
  }, [moduleId]);

  const shuffle = (array) => {
    const shuffledArray = [...array];
    for (let i = shuffledArray.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffledArray[i], shuffledArray[j]] = [
        shuffledArray[j],
        shuffledArray[i],
      ];
    }
    for (let i = 0; i < shuffledArray.length - 1; i++) {
      if (shuffledArray[i] === shuffledArray[i + 1]) {
        const temp = shuffledArray[i];
        shuffledArray[i] = shuffledArray[i + 1];
        shuffledArray[i + 1] = temp;
      }
    }
    return shuffledArray;
  };

  const handleDelete = () => {
    confirmAlert({
      title: "Confirm To Delete",
      message: "This will permanently delete the module. Are you sure?",
      buttons: [
        {
          label: "Yes",
          onClick: () => alert("Click Yes"),
        },
        {
          label: "No",
          onClick: () => alert("Click No"),
        },
      ],
    });
  };

  const handleView = () => {
    // Navigate to ModuleInfo page with moduleId
    navigate(`/lecturer/moduleInfo/${moduleId}`);
  };

  const deleteButtonStyle = {
    background: "transparent",
    border: "none",
    marginTop: "31px",
    marginLeft: "290px",
    flexShrink: "0",
    position: "absolute",
    cursor: "pointer",
  };

  const moduleNameStyle = {
    fontFamily: "Cascadia Code",
    fontStyle: "normal",
    fontWeight: "500",
    fontSize: "24px",
    lineHeight: "normal",
    color: "white",
    textAlign: "center",
    marginTop: "100px",
  };

  const moduleCardStyle = {
    backgroundImage: `url(${bgImages[0]})`,
    backgroundSize: "cover",
    backgroundPosition: "center",
    width: "390px",
    height: "439px",
    borderRadius: "20px",
    position: "relative",
    flexShrink: "0",
    boxShadow: "0px 0px 0px 0px rgba(0, 0, 0, 1)",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    overflow: "hidden", // Hide overflow content
  };

  const moduleDescriptionStyle = {
    fontFamily: "Cascadia Code",
    fontStyle: "normal",
    fontWeight: "400",
    fontSize: "20px",
    lineHeight: "normal",
    color: "white",
    textAlign: "center",
    marginTop: "31px",
    marginBottom: "30px",
    overflowY: "auto", // Make the description scrollable if it overflows
    maxHeight: "120px", // Set a maximum height for the description
    padding: "0 15px", // Add padding to create space between the text and the sides
  };

  return (
    <div className="module-card" style={moduleCardStyle}>
      <button
        className="delete-button"
        onClick={handleDelete}
        style={deleteButtonStyle}
      >
        <img src={removeIcon} alt="Remove Button" />
      </button>
      <h3 className="module-name" style={moduleNameStyle}>
        {moduleName}
      </h3>
      <Box
        sx={{
          marginLeft: "15px",
          marginRight: "15px",
          overflowY: "true",
        }}
      >
        <p className="module-description" style={moduleDescriptionStyle}>
          {description.split(".")[0]}
        </p>
      </Box>

      <LMSButton
        variant="contained"
        customHeight="50px"
        customWidth="190px"
        customFontSize="16px"
        onClick={handleView}
      >
        View
      </LMSButton>
    </div>
  );
};

export default ModuleCard;
