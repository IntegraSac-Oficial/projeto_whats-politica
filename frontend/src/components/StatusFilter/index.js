import { makeStyles } from "@material-ui/core/styles";
import InputLabel from "@material-ui/core/InputLabel";
import MenuItem from "@material-ui/core/MenuItem";
import FormControl from "@material-ui/core/FormControl";
import Select from "@material-ui/core/Select";
import Chip from "@material-ui/core/Chip";
import { Box } from "@material-ui/core";
import { i18n } from "../../translate/i18n";
import React, { useState } from "react";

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
    color: "#FFF",
    textShadow: "1px 1px 1px rgba(0,0,0,0.3)",
    "& .MuiChip-label": {
      padding: "0 6px",
    },
  },
  select: {
    height: 32,
    minHeight: 32,
    backgroundColor: theme.palette.background.paper,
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

export function StatusFilter({ onFiltered }) {
  const classes = useStyles();
  const [selectedStatuses, setSelectedStatuses] = useState([]);

  const statuses = [
    {
      status: "open",
      name: i18n.t("tickets.search.filterConectionsOptions.open"),
      color: "#4CAF50",
    },
    {
      status: "closed",
      name: i18n.t("tickets.search.filterConectionsOptions.closed"),
      color: "#F44336",
    },
    {
      status: "pending",
      name: i18n.t("tickets.search.filterConectionsOptions.pending"),
      color: "#FF9800",
    },
  ];

  const handleChange = (e) => {
    const selectedValues = e.target.value;
    const selectedItems = statuses.filter((status) =>
      selectedValues.includes(status.status)
    );
    setSelectedStatuses(selectedItems);
    onFiltered(selectedItems);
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
          Filtrar por Status
        </InputLabel>
        <Select
          multiple
          labelWidth={100}
          value={selectedStatuses.map((status) => status.status)}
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
            const selectedItems = statuses.filter((status) =>
              selected.includes(status.status)
            );
            const displayItems = selectedItems.slice(0, 1);
            const remainingCount = selectedItems.length - displayItems.length;

            return (
              <div className={classes.chips}>
                {displayItems.map((item) => (
                  <Chip
                    key={item.status}
                    style={{ backgroundColor: item.color }}
                    variant="outlined"
                    label={item.name}
                    size="small"
                    className={classes.chip}
                  />
                ))}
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
          {statuses.map((status) => (
            <MenuItem
              key={status.status}
              value={status.status}
              className={classes.menuItem}
            >
              <div style={{ display: "flex", alignItems: "center" }}>
                <div
                  style={{
                    width: 14,
                    height: 14,
                    borderRadius: 4,
                    backgroundColor: status.color,
                    marginRight: 8,
                  }}
                />
                {status.name}
              </div>
            </MenuItem>
          ))}
        </Select>
      </FormControl>
    </Box>
  );
}
