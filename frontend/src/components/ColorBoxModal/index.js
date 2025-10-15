import React, { useState, useEffect } from "react";
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  makeStyles,
  Typography,
  Paper,
  Box,
  useTheme,
} from "@material-ui/core";
import { ChromePicker } from "react-color";

const presetColors = [
  "#1E3A8A",
  "#3498db",
  "#2ecc71",
  "#e74c3c",
  "#f39c12",
  "#9b59b6",
  "#1abc9c",
  "#34495e",
  "#d35400",
  "#c0392b",
  "#16a085",
  "#8e44ad",
  "#27ae60",
  "#2980b9",
  "#f1c40f",
  "#FA8072",
  "#4682B4",
  "#9370DB",
  "#00CED1",
  "#3CB371",
  "#CD5C5C",
  "#6495ED",
  "#DB7093",
  "#FFA07A",
  "#20B2AA",
];

const useStyles = makeStyles((theme) => ({
  dialogPaper: {
    minWidth: 320,
    maxWidth: 360,
    width: 340,
    borderRadius: 12,
  },
  dialogTitle: {
    backgroundColor:
      theme.palette.type === "dark"
        ? theme.palette.background.paper
        : theme.palette.primary.main,
    color:
      theme.palette.type === "dark"
        ? theme.palette.text.primary
        : theme.palette.primary.contrastText,
    padding: theme.spacing(1.5, 2),
  },
  dialogContent: {
    padding: theme.spacing(2),
    backgroundColor: theme.palette.background.paper,
    overflowY: "visible",
    overflowX: "hidden",
  },
  dialogActions: {
    backgroundColor: theme.palette.background.paper,
    padding: theme.spacing(1, 2),
    borderTop: `1px solid ${theme.palette.divider}`,
  },
  colorPreview: {
    width: "100%",
    height: 40,
    borderRadius: 8,
    marginBottom: theme.spacing(1),
    border: `1px solid ${theme.palette.divider}`,
    cursor: "pointer",
    position: "relative",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  colorPreviewText: {
    color: "#FFF",
    fontWeight: "bold",
    textShadow: "0px 0px 3px rgba(0,0,0,0.7)",
    letterSpacing: 1,
  },
  colorPicker: {
    width: "100% !important",
    marginTop: theme.spacing(1),
    boxShadow: "none !important",
    backgroundColor: `${theme.palette.background.paper} !important`,
    "& .chrome-picker": {
      width: "100% !important",
      backgroundColor: `${theme.palette.background.paper} !important`,
      boxShadow: "none !important",
    },
  },
  colorHex: {
    marginTop: theme.spacing(0.5),
    textAlign: "center",
    padding: theme.spacing(0.5),
    borderRadius: theme.shape.borderRadius,
    backgroundColor:
      theme.palette.type === "dark"
        ? "rgba(255, 255, 255, 0.08)"
        : "rgba(0, 0, 0, 0.08)",
  },
  colorGrid: {
    marginTop: theme.spacing(2),
  },
  colorSwatch: {
    width: 24,
    height: 24,
    margin: theme.spacing(0.5),
    cursor: "pointer",
    borderRadius: 4,
    border: "1px solid rgba(0, 0, 0, 0.1)",
    boxShadow: theme.shadows[1],
    transition: "transform 0.2s",
    "&:hover": {
      transform: "scale(1.1)",
      boxShadow: theme.shadows[2],
    },
  },
  colorPickerContainer: {
    position: "relative",
    boxSizing: "content-box",
    width: "100%",
    height: 200,
    overflow: "hidden",
    "& > div": {
      width: "100% !important",
      boxShadow: "none !important",
      "& > div:last-child": {
        display: "none",
      },
    },
  },
  okButton: {
    backgroundColor: theme.palette.primary.main,
    color: theme.palette.primary.contrastText,
    borderRadius: 12,
    "&:hover": {
      backgroundColor: theme.palette.primary.dark,
    },
  },
  cancelButton: {
    borderRadius: 12,
  },
  swatchesContainer: {
    display: "flex",
    flexWrap: "wrap",
    justifyContent: "center",
    maxWidth: "100%",
    margin: "0 auto",
  },
}));

const getRandomColor = () => {
  return presetColors[Math.floor(Math.random() * presetColors.length)];
};

const ColorBoxModal = ({
  onChange,
  currentColor,
  handleClose,
  open,
  commitOnOk = false,
}) => {
  const classes = useStyles();
  const theme = useTheme();

  const [selectedColor, setSelectedColor] = useState(
    currentColor || getRandomColor()
  );
  const [pickerVisible, setPickerVisible] = useState(false);

  useEffect(() => {
    if (open) {
      if (!currentColor) {
        const randomColor = getRandomColor();
        setSelectedColor(randomColor);
        if (!commitOnOk) {
          if (typeof onChange === "function") {
            onChange({ hex: randomColor.replace("#", "") });
          }
        }
      } else {
        setSelectedColor(currentColor);
      }
    }
  }, [open, currentColor, onChange, commitOnOk]);

  const handleColorChangeComplete = (color) => {
    setSelectedColor(color.hex);
    try {
      if (!commitOnOk) {
        if (typeof onChange === "function" && color && color.hex) {
          onChange({ hex: color.hex.replace("#", "") });
        }
      }
    } catch (e) {
      // skip
    }
  };

  const handleOk = () => {
    try {
      if (typeof onChange === "function" && selectedColor) {
        const hex = selectedColor.replace("#", "");
        onChange({ hex });
      }
      handleClose();
    } catch (error) {
      console.error("Erro ao processar cor final:", error);
      handleClose();
    }
  };

  const togglePicker = () => {
    setPickerVisible(!pickerVisible);
  };

  const selectPresetColor = (color) => {
    setSelectedColor(color);
    try {
      if (!commitOnOk) {
        if (typeof onChange === "function" && color) {
          onChange({ hex: color.replace("#", "") });
        }
      }
    } catch (e) {
      // skip
    }
  };

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      classes={{ paper: classes.dialogPaper }}
      BackdropProps={{
        style: { backdropFilter: "blur(5px)" },
      }}
    >
      <DialogTitle className={classes.dialogTitle}>Escolha uma cor</DialogTitle>
      <DialogContent className={classes.dialogContent}>
        <Box>
          <Paper
            className={classes.colorPreview}
            style={{ backgroundColor: selectedColor }}
            onClick={togglePicker}
            elevation={2}
          >
            <Typography variant="body2" className={classes.colorPreviewText}>
              {pickerVisible ? "FECHAR CORES" : "ABRIR CORES"}
            </Typography>
          </Paper>
          <Typography variant="body2" className={classes.colorHex}>
            {selectedColor.toUpperCase()}
          </Typography>

          {pickerVisible && (
            <Box className={classes.colorPickerContainer}>
              <ChromePicker
                color={selectedColor}
                onChange={handleColorChangeComplete}
                disableAlpha={true}
                className={classes.colorPicker}
                styles={{
                  default: {
                    picker: {
                      backgroundColor: theme.palette.background.paper,
                      boxShadow: "none",
                    },
                    body: {
                      backgroundColor: theme.palette.background.paper,
                    },
                  },
                }}
              />
            </Box>
          )}

          <Box mt={2} className={classes.swatchesContainer}>
            {presetColors.map((color, index) => (
              <Box
                key={index}
                className={classes.colorSwatch}
                style={{ backgroundColor: color }}
                onClick={() => selectPresetColor(color)}
              />
            ))}
          </Box>
        </Box>
      </DialogContent>
      <DialogActions className={classes.dialogActions}>
        <Button
          onClick={handleClose}
          color="default"
          className={classes.cancelButton}
        >
          CANCELAR
        </Button>
        <Button
          onClick={handleOk}
          className={classes.okButton}
          variant="contained"
        >
          OK
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default ColorBoxModal;
