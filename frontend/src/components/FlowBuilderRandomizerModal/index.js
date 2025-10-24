import React, { useEffect, useRef, useState } from "react";
import { toast } from "react-toastify";

import Button from "@material-ui/core/Button";
import { green } from "@material-ui/core/colors";
import Dialog from "@material-ui/core/Dialog";
import DialogActions from "@material-ui/core/DialogActions";
import DialogContent from "@material-ui/core/DialogContent";
import DialogTitle from "@material-ui/core/DialogTitle";
import IconButton from "@material-ui/core/IconButton";
import { makeStyles, useTheme } from "@material-ui/core/styles";
import Typography from "@material-ui/core/Typography";
import DeleteOutlineIcon from "@material-ui/icons/DeleteOutline";
import CloseIcon from "@material-ui/icons/Close";

import { i18n } from "../../translate/i18n";

import { Slider, Stack } from "@mui/material";

const useStyles = makeStyles(theme => ({
  root: {
    display: "flex",
    flexWrap: "wrap"
  },
  textField: {
    marginRight: theme.spacing(1),
    flex: 1
  },

  extraAttr: {
    display: "flex",
    justifyContent: "center",
    alignItems: "center"
  },

  btnWrapper: {
    position: "relative"
  },

  buttonProgress: {
    color: green[500],
    position: "absolute",
    top: "50%",
    left: "50%",
    marginTop: -12,
    marginLeft: -12
  }
}));

const FlowBuilderRandomizerModal = ({
  open,
  onSave,
  data,
  onUpdate,
  close
}) => {
  const classes = useStyles();
  const theme = useTheme();
  const [percentages, setPercentages] = useState([50, 50]);
  const [activeModal, setActiveModal] = useState(false);

  useEffect(() => {
    console.log('🎲 [RandomizerModal] useEffect triggered with data:', data);
    
    // Quando editando, data é o nó completo (selectedNode)
    // Os dados do randomizer estão em data.data.percentages
    if (data && data.data && data.data.percentages) {
      console.log('🎲 [RandomizerModal] Loading percentages from data.data.percentages:', data.data.percentages);
      setPercentages(data.data.percentages);
    } else if (data && data.percentages) {
      // Fallback para estrutura direta (caso de criação)
      console.log('🎲 [RandomizerModal] Loading percentages from data.percentages:', data.percentages);
      setPercentages(data.percentages);
    } else {
      console.log('🎲 [RandomizerModal] No percentages found, using default [50, 50]');
      setPercentages([50, 50]);
    }
  }, [data]);

  const handleValue = (index, value) => {
    const newPercentages = [...percentages];
    newPercentages[index] = value;
    setPercentages(newPercentages);
  };

  const addNewDivision = () => {
    const currentTotal = getTotalPercentage();
    const remainingPercentage = 100 - currentTotal;
    const newPercentage = Math.max(1, Math.min(remainingPercentage, 10));
    setPercentages([...percentages, newPercentage]);
  };

  const removeDivision = (index) => {
    if (percentages.length > 1) {
      const newPercentages = percentages.filter((_, i) => i !== index);
      setPercentages(newPercentages);
    }
  };

  const getTotalPercentage = () => {
    return percentages.reduce((sum, percent) => sum + percent, 0);
  };

  const handleSaveContact = async () => {
    const total = getTotalPercentage();
    
    if (percentages.some(p => p <= 0)) {
      toast.error("Todas as porcentagens devem ser maiores que zero");
      return;
    }
    
    if (total > 100) {
      toast.error("A soma das porcentagens não pode exceder 100%");
      return;
    }

    const contactData = {
      percentages: percentages
    };

    try {
      if (open === "edit") {
        await onUpdate(contactData);
      } else {
        await onSave(contactData);
      }
      handleClose();
    } catch (err) {
      console.error(err);
    }
  };

  const handleClose = () => {
    close();
    setActiveModal(false);
  };

  return (
    <div className={classes.root}>
      <Dialog
        open={open !== ""}
        onClose={handleClose}
        maxWidth="sm"
        fullWidth
        scroll="paper"
        PaperProps={{
          style: {
            borderRadius: '16px',
            backgroundColor: theme.palette.type === 'dark' ? '#1e1e1e' : '#ffffff',
            boxShadow: theme.palette.type === 'dark' 
              ? '0 8px 32px rgba(0, 0, 0, 0.6)' 
              : '0 8px 32px rgba(0, 0, 0, 0.12)',
          }
        }}
      >
        <DialogTitle
          style={{
            padding: '20px 24px 16px',
            borderBottom: `1px solid ${theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)'}`,
            backgroundColor: theme.palette.type === 'dark' ? '#2c2c2c' : '#f8f9fa',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <Typography 
            variant="h6" 
            style={{ 
              fontWeight: 'bold',
              color: theme.palette.type === 'dark' ? '#ffffff' : '#333333',
            }}
          >
            {open === "edit" ? `${i18n.t("buttons.edit")} ${i18n.t("flowBuilder.randomizer.title")}` : `${i18n.t("buttons.add")} ${i18n.t("flowBuilder.randomizer.title")}`}
          </Typography>
          <IconButton 
            onClick={handleClose}
            style={{
              color: theme.palette.type === 'dark' ? '#ffffff' : '#666666',
            }}
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>

        <DialogContent
          style={{
            padding: '24px',
            backgroundColor: theme.palette.type === 'dark' ? '#1e1e1e' : '#ffffff',
          }}
        >
          <Stack spacing={3}>
            <div
              style={{
                padding: '16px',
                backgroundColor: getTotalPercentage() > 100 
                  ? (theme.palette.type === 'dark' ? 'rgba(244, 67, 54, 0.1)' : 'rgba(244, 67, 54, 0.05)')
                  : (theme.palette.type === 'dark' ? 'rgba(76, 175, 80, 0.1)' : 'rgba(76, 175, 80, 0.05)'),
                borderRadius: '12px',
                border: `1px solid ${getTotalPercentage() > 100 
                  ? (theme.palette.type === 'dark' ? 'rgba(244, 67, 54, 0.3)' : 'rgba(244, 67, 54, 0.2)')
                  : (theme.palette.type === 'dark' ? 'rgba(76, 175, 80, 0.3)' : 'rgba(76, 175, 80, 0.2)')}`,
              }}
            >
              <Typography 
                variant="h6" 
                style={{ 
                  textAlign: 'center',
                  fontWeight: 'bold',
                  color: getTotalPercentage() > 100 
                    ? (theme.palette.type === 'dark' ? '#ff5252' : '#d32f2f')
                    : (theme.palette.type === 'dark' ? '#4caf50' : '#2e7d32'),
                }}
              >
{i18n.t("flowBuilder.randomizer.total")}: {getTotalPercentage()}%
              </Typography>
            </div>

            {percentages.map((percent, index) => (
              <div
                key={index}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '16px',
                  padding: '12px 16px',
                  backgroundColor: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.03)' : 'rgba(0, 0, 0, 0.02)',
                  borderRadius: '12px',
                }}
              >
                <Typography 
                  style={{ 
                    minWidth: '40px', 
                    fontWeight: 'bold',
                    color: theme.palette.type === 'dark' ? '#e0e0e0' : '#333',
                  }}
                >
                  {percent}%
                </Typography>
                <Slider
                  aria-label={`${i18n.t("flowBuilder.randomizer.division")} ${index + 1}`}
                  value={percent}
                  valueLabelDisplay="auto"
                  onChange={(_, newValue) => handleValue(index, newValue)}
                  step={1}
                  marks={false}
                  min={0}
                  max={100}
                  style={{ flex: 1 }}
                  sx={{
                    color: theme.palette.primary.main,
                    height: 8,
                    '& .MuiSlider-thumb': {
                      height: 20,
                      width: 20,
                      backgroundColor: theme.palette.primary.main,
                      boxShadow: '0 2px 4px rgba(0, 0, 0, 0.2)',
                      '&:hover': {
                        boxShadow: '0 3px 6px rgba(0, 0, 0, 0.3)',
                      },
                    },
                    '& .MuiSlider-track': {
                      height: 8,
                      borderRadius: 4,
                      backgroundColor: theme.palette.primary.main,
                    },
                    '& .MuiSlider-rail': {
                      height: 8,
                      borderRadius: 4,
                      backgroundColor: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.15)' : 'rgba(0, 0, 0, 0.08)',
                      opacity: 1,
                    },
                    '& .MuiSlider-valueLabel': {
                      backgroundColor: theme.palette.primary.main,
                    }
                  }}
                />
                {percentages.length > 1 && (
                  <IconButton 
                    size="small" 
                    onClick={() => removeDivision(index)}
                    style={{
                      color: theme.palette.type === 'dark' ? '#f44336' : '#d32f2f',
                      backgroundColor: theme.palette.type === 'dark' ? 'rgba(244, 67, 54, 0.08)' : 'rgba(244, 67, 54, 0.04)',
                    }}
                  >
                    <DeleteOutlineIcon fontSize="small" />
                  </IconButton>
                )}
              </div>
            ))}
            
            <Button
              variant="outlined"
              onClick={addNewDivision}
              disabled={getTotalPercentage() >= 100}
              style={{
                borderRadius: '8px',
                textTransform: 'none',
                padding: '10px 16px',
                marginTop: '8px',
                color: theme.palette.primary.main,
                borderColor: theme.palette.type === 'dark' 
                  ? `rgba(${parseInt(theme.palette.primary.main.slice(1, 3), 16)}, ${parseInt(theme.palette.primary.main.slice(3, 5), 16)}, ${parseInt(theme.palette.primary.main.slice(5, 7), 16)}, 0.5)` 
                  : `rgba(${parseInt(theme.palette.primary.main.slice(1, 3), 16)}, ${parseInt(theme.palette.primary.main.slice(3, 5), 16)}, ${parseInt(theme.palette.primary.main.slice(5, 7), 16)}, 0.5)`,
                backgroundColor: theme.palette.type === 'dark' 
                  ? `rgba(${parseInt(theme.palette.primary.main.slice(1, 3), 16)}, ${parseInt(theme.palette.primary.main.slice(3, 5), 16)}, ${parseInt(theme.palette.primary.main.slice(5, 7), 16)}, 0.08)` 
                  : `rgba(${parseInt(theme.palette.primary.main.slice(1, 3), 16)}, ${parseInt(theme.palette.primary.main.slice(3, 5), 16)}, ${parseInt(theme.palette.primary.main.slice(5, 7), 16)}, 0.04)`,
              }}
            >
{i18n.t("flowBuilder.randomizer.addNewDivision")}
            </Button>
          </Stack>
        </DialogContent>
        
        <DialogActions
          style={{
            padding: '16px 24px',
            borderTop: `1px solid ${theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)'}`,
            backgroundColor: theme.palette.type === 'dark' ? '#2c2c2c' : '#f5f5f5',
            justifyContent: 'flex-end',
            gap: '12px',
          }}
        >
          <Button 
            onClick={handleClose} 
            variant="outlined"
            style={{
              borderRadius: '8px',
              textTransform: 'none',
              padding: '8px 16px',
              color: theme.palette.type === 'dark' ? '#ff5252' : '#d32f2f',
              borderColor: theme.palette.type === 'dark' ? 'rgba(255, 82, 82, 0.5)' : 'rgba(211, 47, 47, 0.5)',
              backgroundColor: theme.palette.type === 'dark' ? 'rgba(255, 82, 82, 0.08)' : 'rgba(211, 47, 47, 0.04)',
            }}
          >
{i18n.t("flowBuilder.randomizer.buttons.cancel")}
          </Button>
          <Button
            type="submit"
            color="primary"
            variant="contained"
            onClick={handleSaveContact}
            style={{
              borderRadius: '8px',
              textTransform: 'none',
              padding: '8px 24px',
              boxShadow: theme.palette.type === 'dark' ? '0 2px 8px rgba(0, 0, 0, 0.3)' : '0 2px 8px rgba(0, 0, 0, 0.1)',
              backgroundColor: theme.palette.primary.main,
              color: theme.palette.primary.contrastText,
            }}
          >
            {open === "create" ? i18n.t("flowBuilder.randomizer.buttons.add") : i18n.t("flowBuilder.randomizer.buttons.save")}
          </Button>
        </DialogActions>
      </Dialog>
    </div>
  );
};

export default FlowBuilderRandomizerModal;