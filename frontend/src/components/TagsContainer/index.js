import React, { useEffect, useRef, useState } from "react";
import {
  Chip,
  TextField,
  IconButton,
  Popover,
  makeStyles,
  useTheme,
  Box,
  Typography,
} from "@material-ui/core";
import { TagIcon } from "@heroicons/react/24/solid";
import Autocomplete from "@material-ui/lab/Autocomplete";
import { isArray, isString } from "lodash";
import toastError from "../../errors/toastError";
import api from "../../services/api";

const useStyles = makeStyles((theme) => ({
  tagButton: {
    color: theme.palette.primary.main,
    width: 26,
    height: 26,
  },
  popoverPaper: {
    width: 350,
    borderRadius: 8,
  },
  popoverTitle: {
    marginBottom: theme.spacing(1),
    fontWeight: 500,
  },
  tagsContainer: {
    display: "flex",
    flexWrap: "wrap",
    gap: theme.spacing(0.5),
  },
  chip: {
    margin: theme.spacing(0.3),
    borderRadius: 8,
  },
  tagsRow: {
    display: "flex",
    alignItems: "center",
    flexWrap: "nowrap",
    overflow: "visible",
    width: "100%",
  },
  tagChip: {
    height: 20,
    margin: "0 2px",
    fontSize: "0.7rem",
    color: "#FFF",
    border: "2px solid",
    fontWeight: 500,
    textShadow: "1px 1px 1px rgba(0,0,0,0.4)",
    borderRadius: 8,
    "& .MuiChip-label": {
      padding: "0 6px",
    },
  },
  tagsScroll: {
    display: "flex",
    overflowX: "auto",
    ...theme.scrollbarStyles,
  },
  textField: {
    "& .MuiOutlinedInput-root": {
      borderRadius: 8,
    },
  },
  tagOption: {
    display: "flex",
    alignItems: "center",
    width: "100%",
  },
  colorIndicator: {
    width: 16,
    height: 16,
    borderRadius: 4,
    marginRight: theme.spacing(1),
    border: "1px solid rgba(0,0,0,0.1)",
  },
  optionLabel: {
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
}));

export function TagsContainer({ contact, selecteds, setSelecteds }) {
  const classes = useStyles();
  const theme = useTheme();
  const [tags, setTags] = useState([]);
  const isMounted = useRef(true);
  const [anchorEl, setAnchorEl] = useState(null);
  const [selectedTags, setSelectedTags] = useState([]);

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  useEffect(() => {
    if (isMounted.current) {
      loadTags().then(() => {
        if (contact && contact.tags && Array.isArray(contact.tags)) {
          setSelecteds(contact.tags);
          setSelectedTags(contact.tags);
        } else {
          setSelecteds([]);
          setSelectedTags([]);
        }
      });
    }
  }, [contact, setSelecteds]);

  const handleClick = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const open = Boolean(anchorEl);

  const createTag = async (data) => {
    try {
      const { data: responseData } = await api.post(`/tags`, data);
      return responseData;
    } catch (err) {
      if (isMounted.current) {
        toastError(err);
      }
    }
  };

  const loadTags = async () => {
    try {
      const { data } = await api.get(`/tags/list`, { params: { kanban: 0 } });
      if (isMounted.current) {
        setTags(data);
      }
    } catch (err) {
      if (isMounted.current) {
        toastError(err);
      }
    }
  };

  const syncTags = async (data) => {
    try {
      const { data: responseData } = await api.post(`/tags/sync`, data);
      return responseData;
    } catch (err) {
      if (isMounted.current) {
        toastError(err);
      }
    }
  };

  const onChange = async (value, reason, details) => {
    if (reason === "remove-option") {
      const updatedTags = selectedTags.filter(
        (tag) => tag.id !== details.option.id
      );
      setSelecteds(updatedTags);
      setSelectedTags(updatedTags);

      if (contact && contact.id && isMounted.current) {
        await syncTags({ contactId: contact.id, tags: updatedTags });
      }
      return;
    }

    if (reason === "select-option" && details.option) {
      const selectedTag = details.option;

      const tagExists = selectedTags.some((tag) => tag.id === selectedTag.id);

      if (tagExists) {
        const updatedTags = selectedTags.filter(
          (tag) => tag.id !== selectedTag.id
        );
        setSelecteds(updatedTags);
        setSelectedTags(updatedTags);

        if (contact && contact.id && isMounted.current) {
          await syncTags({ contactId: contact.id, tags: updatedTags });
        }
        return;
      }
    }

    const uniqueTagsMap = {};
    const uniqueTags = [];

    if (Array.isArray(value)) {
      value.forEach((tag) => {
        if (isString(tag)) {
          uniqueTags.push(tag);
        } else if (tag.id && !uniqueTagsMap[tag.id]) {
          uniqueTagsMap[tag.id] = true;
          uniqueTags.push(tag);
        }
      });
    }

    let optionsChanged = uniqueTags;

    if (reason === "create-option") {
      const newOptions = [];
      if (isArray(uniqueTags)) {
        for (let item of uniqueTags) {
          if (isString(item)) {
            if (item.length < 3) {
              toastError("Tag muito curta!");
              return;
            }
            const newTag = await createTag({
              name: item,
              kanban: 0,
              color: getRandomHexColor(),
            });
            newOptions.push(newTag);
          } else {
            newOptions.push(item);
          }
        }
      }
      optionsChanged = newOptions;
      await loadTags();
    }

    setSelecteds(optionsChanged);
    setSelectedTags(optionsChanged);

    if (contact && contact.id && isMounted.current) {
      await syncTags({ contactId: contact.id, tags: optionsChanged });
    }
  };

  function getRandomHexColor() {
    const red = Math.floor(Math.random() * 256);
    const green = Math.floor(Math.random() * 256);
    const blue = Math.floor(Math.random() * 256);
    const hexColor = `#${red.toString(16).padStart(2, "0")}${green
      .toString(16)
      .padStart(2, "0")}${blue.toString(16).padStart(2, "0")}`;
    return hexColor;
  }

  const lightenColor = (color, percent) => {
    if (!color) return "#666";

    let hex = color.replace("#", "");

    let r = parseInt(hex.substring(0, 2), 16);
    let g = parseInt(hex.substring(2, 4), 16);
    let b = parseInt(hex.substring(4, 6), 16);

    r = Math.min(255, Math.floor(r + (255 - r) * percent));
    g = Math.min(255, Math.floor(g + (255 - g) * percent));
    b = Math.min(255, Math.floor(b + (255 - b) * percent));

    return `#${r.toString(16).padStart(2, "0")}${g
      .toString(16)
      .padStart(2, "0")}${b.toString(16).padStart(2, "0")}`;
  };

  const renderSelectedTags = () => {
    if (!selectedTags || selectedTags.length === 0) return null;

    const displayItems = selectedTags.slice(0, 1);
    const remainingCount = selectedTags.length - displayItems.length;

    return (
      <Box className={classes.tagsScroll}>
        {displayItems.map((tag) => {
          const originalColor = tag.color || "#666";
          const backgroundColor = lightenColor(originalColor, 0.5);

          return (
            <Chip
              key={tag.id}
              size="small"
              label={tag.name}
              className={classes.tagChip}
              style={{
                backgroundColor: backgroundColor,
                borderColor: originalColor,
              }}
            />
          );
        })}
        {remainingCount > 0 && (
          <Chip
            key="more"
            variant="outlined"
            label={`+${remainingCount}`}
            size="small"
            className={classes.tagChip}
            style={{
              backgroundColor: theme.palette.grey[100],
              borderColor: theme.palette.grey[400],
              color: "#666",
            }}
          />
        )}
      </Box>
    );
  };

  const isOptionEqualToValue = (option, value) => {
    if (!option || !option.id) return false;
    return option.id === value.id;
  };

  return (
    <div className={classes.tagsRow}>
      <IconButton
        className={classes.tagButton}
        onClick={handleClick}
        size="small"
        aria-label="adicionar tags"
        title="Gerenciar Tags"
      >
        <TagIcon fontSize="small" />
      </IconButton>

      {renderSelectedTags()}

      <Popover
        open={open}
        anchorEl={anchorEl}
        onClose={handleClose}
        anchorOrigin={{
          vertical: "bottom",
          horizontal: "left",
        }}
        transformOrigin={{
          vertical: "top",
          horizontal: "left",
        }}
        PaperProps={{
          className: classes.popoverPaper,
        }}
      >
        <Autocomplete
          multiple
          size="small"
          options={tags}
          value={selectedTags}
          freeSolo
          onChange={(event, value, reason, details) =>
            onChange(value, reason, details)
          }
          getOptionSelected={isOptionEqualToValue}
          getOptionLabel={(option) => option.name || ""}
          renderOption={(option) => {
            const isSelected = selectedTags.some((tag) => tag.id === option.id);

            return (
              <div
                className={classes.tagOption}
                style={{
                  backgroundColor: isSelected
                    ? "rgba(0, 0, 0, 0.08)"
                    : "transparent",
                }}
              >
                <div
                  className={classes.colorIndicator}
                  style={{ backgroundColor: option.color || "#666" }}
                />
                <Typography className={classes.optionLabel}>
                  {option.name}
                </Typography>
              </div>
            );
          }}
          renderTags={(value, getTagProps) =>
            value.map((option, index) => {
              const originalColor = option.color || "#666";
              const backgroundColor = lightenColor(originalColor, 0.5);

              return (
                <Chip
                  variant="outlined"
                  style={{
                    backgroundColor: backgroundColor,
                    borderColor: originalColor,
                    color: "#FFF",
                    fontWeight: 500,
                    textShadow: "1px 1px 1px rgba(0,0,0,0.4)",
                    fontSize: "0.8em",
                    borderRadius: 8,
                  }}
                  label={option.name}
                  {...getTagProps({ index })}
                  size="small"
                  className={classes.chip}
                />
              );
            })
          }
          renderInput={(params) => (
            <TextField
              {...params}
              variant="outlined"
              placeholder="Adicionar ou criar tags"
              fullWidth
              className={classes.textField}
            />
          )}
        />
      </Popover>
    </div>
  );
}
