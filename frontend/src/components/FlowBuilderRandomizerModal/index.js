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
import {
  FiX,
  FiTrash2,
  FiCheck,
  FiShuffle,
  FiPlus,
  FiPercent
} from 'react-icons/fi';

import { i18n } from "../../translate/i18n";
import { getNodeColorByCategory } from '../../pages/FlowBuilderConfig/types';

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
  },
  modernButton: {
    borderRadius: '12px',
    textTransform: 'none',
    fontWeight: 600,
    padding: '10px 20px',
    fontSize: '14px',
    letterSpacing: '-0.01em',
    transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
    boxShadow: 'none',
    '&:hover': {
      transform: 'translateY(-1px)',
      boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
    },
  },
  deleteButton: {
    width: '32px',
    height: '32px',
    borderRadius: '8px',
    color: '#ef4444',
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    transition: 'all 0.2s ease',
    padding: '6px',
    minWidth: 'auto',
    '&:hover': {
      backgroundColor: 'rgba(239, 68, 68, 0.15)',
      transform: 'scale(1.05)',
    },
    '& svg': {
      width: '16px',
      height: '16px',
    },
  },
  percentageCard: {
    padding: '16px',
    borderRadius: '16px',
    border: `1px solid ${theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)'}`,
    backgroundColor: theme.palette.type === 'dark' 
      ? 'rgba(255, 255, 255, 0.04)' 
      : 'rgba(248, 250, 252, 0.8)',
    backdropFilter: 'blur(10px)',
    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
  },
  divisionCard: {
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
    padding: '16px',
    borderRadius: '12px',
    backgroundColor: theme.palette.type === 'dark' 
      ? 'rgba(255, 255, 255, 0.03)' 
      : 'rgba(255, 255, 255, 0.8)',
    border: `1px solid ${theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.06)' : 'rgba(0, 0, 0, 0.06)'}`,
    transition: 'all 0.2s ease',
    '&:hover': {
      borderColor: theme.palette.type === 'dark' 
        ? 'rgba(255, 255, 255, 0.12)' 
        : 'rgba(0, 0, 0, 0.12)',
      boxShadow: theme.palette.type === 'dark' 
        ? '0 2px 8px rgba(0, 0, 0, 0.2)' 
        : '0 2px 8px rgba(0, 0, 0, 0.04)',
    },
  },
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

  // Obter cor da categoria do node (randomizer está na categoria Lógica - laranja)
  const nodeCategoryColor = getNodeColorByCategory('randomizer');
  const darkMode = theme.palette.type === 'dark';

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
            borderRadius: '24px',
            overflow: 'hidden',
            boxShadow: darkMode 
              ? '0 20px 60px rgba(0, 0, 0, 0.5)' 
              : '0 20px 60px rgba(0, 0, 0, 0.15)',
            background: darkMode 
              ? 'linear-gradient(180deg, #1e1e1e 0%, #2c2c2c 100%)' 
              : 'linear-gradient(180deg, #ffffff 0%, #f8fafc 100%)',
            border: `1px solid ${darkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.08)'}`,
          }
        }}
      >
        <DialogTitle
          style={{
            background: darkMode 
              ? `linear-gradient(135deg, ${nodeCategoryColor}20 0%, ${nodeCategoryColor}10 100%)` 
              : `linear-gradient(135deg, ${nodeCategoryColor}15 0%, ${nodeCategoryColor}08 100%)`,
            borderBottom: `2px solid ${nodeCategoryColor}40`,
            padding: '20px 28px',
            margin: 0,
            position: 'relative',
            overflow: 'hidden',
            backdropFilter: 'blur(20px)',
          }}
        >
          {/* Efeito de brilho sutil */}
          <div style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: '3px',
            background: `linear-gradient(90deg, transparent 0%, ${nodeCategoryColor} 50%, transparent 100%)`,
            opacity: 0.6,
          }} />
          
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'relative', zIndex: 1 }}>
            <Typography 
              variant="h6" 
              style={{ 
                fontWeight: 700,
                fontSize: '20px',
                letterSpacing: '-0.02em',
                color: darkMode ? 'rgba(255, 255, 255, 0.95)' : '#1e293b',
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
              }}
            >
              <FiShuffle style={{ fontSize: '24px', color: nodeCategoryColor }} />
              {open === "edit" ? `${i18n.t("buttons.edit")} ${i18n.t("flowBuilder.randomizer.title")}` : `${i18n.t("buttons.add")} ${i18n.t("flowBuilder.randomizer.title")}`}
            </Typography>
            <IconButton 
              onClick={handleClose}
              size="small"
              style={{ 
                color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b',
                padding: '8px',
                borderRadius: '10px',
                transition: 'all 0.2s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = darkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.06)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = 'transparent';
              }}
            >
              <FiX style={{ fontSize: '20px' }} />
            </IconButton>
          </div>
        </DialogTitle>

        <DialogContent
          style={{
            padding: '28px',
            backgroundColor: darkMode ? 'rgba(30, 30, 30, 0.5)' : 'rgba(255, 255, 255, 0.5)',
            backdropFilter: 'blur(20px)',
          }}
        >
          <Stack spacing={3}>
            <div
              className={classes.percentageCard}
              style={{
                backgroundColor: getTotalPercentage() > 100 
                  ? (darkMode ? 'rgba(244, 67, 54, 0.15)' : 'rgba(244, 67, 54, 0.08)')
                  : (darkMode ? 'rgba(76, 175, 80, 0.15)' : 'rgba(76, 175, 80, 0.08)'),
                borderColor: getTotalPercentage() > 100 
                  ? (darkMode ? 'rgba(244, 67, 54, 0.4)' : 'rgba(244, 67, 54, 0.3)')
                  : (darkMode ? 'rgba(76, 175, 80, 0.4)' : 'rgba(76, 175, 80, 0.3)'),
              }}
            >
              <Typography 
                variant="h6" 
                style={{ 
                  textAlign: 'center',
                  fontWeight: 700,
                  fontSize: '18px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  color: getTotalPercentage() > 100 
                    ? (darkMode ? '#ff5252' : '#d32f2f')
                    : (darkMode ? '#4caf50' : '#2e7d32'),
                }}
              >
                <FiPercent style={{ fontSize: '20px' }} />
                {i18n.t("flowBuilder.randomizer.total")}: {getTotalPercentage()}%
              </Typography>
            </div>

            {percentages.map((percent, index) => (
              <div
                key={index}
                className={classes.divisionCard}
              >
                <Typography 
                  style={{ 
                    minWidth: '50px', 
                    fontWeight: 700,
                    fontSize: '16px',
                    color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b',
                    textAlign: 'center',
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
                    color: nodeCategoryColor,
                    height: 8,
                    '& .MuiSlider-thumb': {
                      height: 20,
                      width: 20,
                      backgroundColor: nodeCategoryColor,
                      boxShadow: `0 2px 8px ${nodeCategoryColor}40`,
                      '&:hover': {
                        boxShadow: `0 4px 12px ${nodeCategoryColor}60`,
                        transform: 'scale(1.1)',
                      },
                    },
                    '& .MuiSlider-track': {
                      height: 8,
                      borderRadius: 4,
                      backgroundColor: nodeCategoryColor,
                    },
                    '& .MuiSlider-rail': {
                      height: 8,
                      borderRadius: 4,
                      backgroundColor: darkMode ? 'rgba(255, 255, 255, 0.15)' : 'rgba(0, 0, 0, 0.08)',
                      opacity: 1,
                    },
                    '& .MuiSlider-valueLabel': {
                      backgroundColor: nodeCategoryColor,
                      borderRadius: '8px',
                      fontWeight: 600,
                    }
                  }}
                />
                {percentages.length > 1 && (
                  <IconButton 
                    size="small" 
                    onClick={() => removeDivision(index)}
                    className={classes.deleteButton}
                  >
                    <FiTrash2 />
                  </IconButton>
                )}
              </div>
            ))}
            
            <Button
              variant="outlined"
              onClick={addNewDivision}
              disabled={getTotalPercentage() >= 100}
              className={classes.modernButton}
              startIcon={<FiPlus style={{ fontSize: '18px' }} />}
              style={{
                backgroundColor: darkMode 
                  ? 'rgba(255, 255, 255, 0.06)' 
                  : 'rgba(241, 245, 249, 0.8)',
                color: darkMode ? 'rgba(255, 255, 255, 0.8)' : '#64748b',
                border: `1px solid ${darkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.08)'}`,
                opacity: getTotalPercentage() >= 100 ? 0.5 : 1,
              }}
              onMouseEnter={(e) => {
                if (getTotalPercentage() < 100) {
                  e.currentTarget.style.backgroundColor = darkMode 
                    ? 'rgba(255, 255, 255, 0.1)' 
                    : 'rgba(241, 245, 249, 1)';
                  e.currentTarget.style.borderColor = nodeCategoryColor;
                  e.currentTarget.style.color = nodeCategoryColor;
                }
              }}
              onMouseLeave={(e) => {
                if (getTotalPercentage() < 100) {
                  e.currentTarget.style.backgroundColor = darkMode 
                    ? 'rgba(255, 255, 255, 0.06)' 
                    : 'rgba(241, 245, 249, 0.8)';
                  e.currentTarget.style.borderColor = darkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.08)';
                  e.currentTarget.style.color = darkMode ? 'rgba(255, 255, 255, 0.8)' : '#64748b';
                }
              }}
            >
              {i18n.t("flowBuilder.randomizer.addNewDivision")}
            </Button>
          </Stack>
        </DialogContent>
        
        <DialogActions
          style={{
            padding: '20px 28px',
            borderTop: `1px solid ${darkMode ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)'}`,
            flexShrink: 0,
            background: darkMode 
              ? 'linear-gradient(135deg, rgba(255, 255, 255, 0.05) 0%, rgba(255, 255, 255, 0.02) 100%)' 
              : 'linear-gradient(135deg, rgba(248, 250, 252, 0.8) 0%, rgba(241, 245, 249, 0.6) 100%)',
            justifyContent: 'flex-end',
            gap: '12px',
            backdropFilter: 'blur(20px)',
          }}
        >
          <Button 
            onClick={handleClose} 
            variant="outlined"
            className={classes.modernButton}
            style={{
              color: '#ef4444',
              borderColor: 'rgba(239, 68, 68, 0.3)',
              backgroundColor: 'rgba(239, 68, 68, 0.05)',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-1px)';
              e.currentTarget.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.15)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = 'none';
            }}
          >
            {i18n.t("flowBuilder.randomizer.buttons.cancel")}
          </Button>
          <Button
            type="submit"
            variant="contained"
            onClick={handleSaveContact}
            className={classes.modernButton}
            style={{
              background: `linear-gradient(135deg, ${theme.palette.primary.main} 0%, ${theme.palette.primary.dark} 100%)`,
              color: '#fff',
              boxShadow: `0 4px 12px ${theme.palette.primary.main}30`,
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-1px)';
              e.currentTarget.style.boxShadow = `0 6px 20px ${theme.palette.primary.main}40`;
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = `0 4px 12px ${theme.palette.primary.main}30`;
            }}
            startIcon={<FiCheck />}
          >
            {open === "create" ? i18n.t("flowBuilder.randomizer.buttons.add") : i18n.t("flowBuilder.randomizer.buttons.save")}
          </Button>
        </DialogActions>
      </Dialog>
    </div>
  );
};

export default FlowBuilderRandomizerModal;