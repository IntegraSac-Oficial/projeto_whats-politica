import React, { useEffect, useState } from "react";
import { makeStyles } from "@material-ui/core/styles";
import InputLabel from "@material-ui/core/InputLabel";
import MenuItem from "@material-ui/core/MenuItem";
import FormControl from "@material-ui/core/FormControl";
import Select from "@material-ui/core/Select";
import Chip from "@material-ui/core/Chip";
import { Box } from "@material-ui/core";
import toastError from "../../errors/toastError";
import api from "../../services/api";
import { i18n } from "../../translate/i18n";

const useStyles = makeStyles((theme) => ({
  chips: {
    display: "flex",
    flexWrap: "wrap",
    gap: 2,
  },
  chip: {
    margin: 0,
    height: 20,
    fontSize: "0.7rem",
    "& .MuiChip-label": {
      padding: "0 6px",
    },
  },
  select: {
    height: 32,
    minHeight: 32,
    backgroundColor: theme.palette.fancyBackground,
    borderRadius: "8px",
    "& .MuiOutlinedInput-notchedOutline": {
      borderRadius: "8px",
    },
    "&.MuiOutlinedInput-root": {
      fontSize: "0.8rem",
      "& fieldset": {
        borderColor: theme.palette.divider,
      },
      "&:hover fieldset": {
        borderColor: theme.palette.primary.light,
      },
      "&.Mui-focused fieldset": {
        borderColor: theme.palette.primary.main,
      },
    },
  },
  menuItem: {
    fontSize: "0.8rem",
    height: 32,
    minHeight: 32,
    paddingTop: 4,
    paddingBottom: 4,
  },
  inputLabel: {
    fontSize: "0.8rem",
    transform: "translate(14px, 9px) scale(1)",
    "&.MuiInputLabel-shrink": {
      transform: "translate(14px, -6px) scale(0.75)",
    },
  },
}));

const QueueSelectCustom = ({ selectedQueueIds, onChange }) => {
  const classes = useStyles();
  const [queues, setQueues] = useState([]);

  useEffect(() => {
    const fetchQueues = async () => {
      try {
        const { data } = await api.get("/queue/user");
        setQueues(data);
      } catch (err) {
        toastError("Erro ao carregar as filas. Por favor, tente novamente.");
      }
    };

    fetchQueues();
  }, []);

  const handleChange = (e) => {
    onChange(e.target.value);
  };

  return (
    <Box>
      <FormControl
        fullWidth
        margin="dense"
        variant="outlined"
        size="small"
        style={{ marginTop: 2, marginBottom: 2 }}
      >
        <InputLabel className={classes.inputLabel}>
          {i18n.t("queueSelect.inputLabel")}
        </InputLabel>
        <Select
          multiple
          labelWidth={60}
          value={selectedQueueIds}
          onChange={handleChange}
          className={classes.select}
          MenuProps={{
            anchorOrigin: {
              vertical: "bottom",
              horizontal: "left",
            },
            transformOrigin: {
              vertical: "top",
              horizontal: "left",
            },
            getContentAnchorEl: null,
            PaperProps: {
              style: {
                marginTop: 4,
              },
            },
          }}
          renderValue={(selected) => {
            const selectedQueues =
              selected?.length > 0 ? selected.slice(0, 1) : [];
            const remainingCount =
              selected?.length > 0
                ? selected.length - selectedQueues.length
                : 0;

            return (
              <div className={classes.chips}>
                {selectedQueues.map((id) => {
                  if (id === "0") {
                    return (
                      <Chip
                        key={id}
                        size="small"
                        label={i18n.t("queueSelect.withoutQueue")}
                        className={classes.chip}
                        variant="outlined"
                      />
                    );
                  }

                  const queue = queues.find((q) => q.id === id);

                  if (!queue) {
                    return null;
                  }

                  return (
                    <Chip
                      key={id}
                      style={{ backgroundColor: queue.color }}
                      variant="outlined"
                      label={queue.name}
                      size="small"
                      className={classes.chip}
                    />
                  );
                })}
                {remainingCount > 0 && (
                  <Chip
                    key="more"
                    variant="outlined"
                    label={`+${remainingCount}`}
                    size="small"
                    className={classes.chip}
                  />
                )}
              </div>
            );
          }}
        >
          <MenuItem value="0" className={classes.menuItem}>
            {i18n.t("queueSelect.withoutQueue")}
          </MenuItem>
          {queues.map((queue) => (
            <MenuItem
              key={queue.id}
              value={queue.id}
              className={classes.menuItem}
            >
              {queue.name}
            </MenuItem>
          ))}
        </Select>
      </FormControl>
    </Box>
  );
};

export default QueueSelectCustom;
