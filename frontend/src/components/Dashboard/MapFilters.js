import React from "react";
import { makeStyles } from "@material-ui/core/styles";
import {
  Grid,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Chip,
  Input,
} from "@material-ui/core";

const useStyles = makeStyles((theme) => ({
  filtersContainer: {
    marginBottom: theme.spacing(2),
  },
  formControl: {
    minWidth: 160,
    width: "100%",
  },
  chips: {
    display: "flex",
    flexWrap: "wrap",
    gap: 2,
  },
  chip: {
    margin: 2,
    height: 24,
    fontSize: "0.75rem",
  },
  select: {
    borderRadius: theme.borderRadius?.small || 8,
  },
}));

const MapFilters = ({
  neighborhoods = [],
  tags = [],
  pipelineStages = [],
  selectedNeighborhood,
  setSelectedNeighborhood,
  selectedTagIds,
  setSelectedTagIds,
  selectedStageId,
  setSelectedStageId,
}) => {
  const classes = useStyles();

  return (
    <Grid container spacing={2} className={classes.filtersContainer}>
      <Grid item xs={12} sm={4}>
        <FormControl variant="outlined" size="small" className={classes.formControl}>
          <InputLabel>Bairro</InputLabel>
          <Select
            value={selectedNeighborhood}
            onChange={(e) => setSelectedNeighborhood(e.target.value)}
            label="Bairro"
            className={classes.select}
          >
            <MenuItem value="">
              <em>Todos</em>
            </MenuItem>
            {neighborhoods.map((n) => (
              <MenuItem key={n} value={n}>
                {n}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      </Grid>

      <Grid item xs={12} sm={4}>
        <FormControl variant="outlined" size="small" className={classes.formControl}>
          <InputLabel>Tags</InputLabel>
          <Select
            multiple
            value={selectedTagIds}
            onChange={(e) => setSelectedTagIds(e.target.value)}
            input={<Input />}
            renderValue={(selected) => (
              <div className={classes.chips}>
                {selected.map((id) => {
                  const tag = tags.find((t) => t.id === id);
                  return (
                    <Chip
                      key={id}
                      label={tag ? tag.name : id}
                      className={classes.chip}
                      size="small"
                      style={
                        tag?.color
                          ? { backgroundColor: tag.color, color: "#fff" }
                          : {}
                      }
                    />
                  );
                })}
              </div>
            )}
          >
            {tags.map((tag) => (
              <MenuItem key={tag.id} value={tag.id}>
                {tag.name}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      </Grid>

      <Grid item xs={12} sm={4}>
        <FormControl variant="outlined" size="small" className={classes.formControl}>
          <InputLabel>Estágio Pipeline</InputLabel>
          <Select
            value={selectedStageId}
            onChange={(e) => setSelectedStageId(e.target.value)}
            label="Estágio Pipeline"
            className={classes.select}
          >
            <MenuItem value="">
              <em>Todos</em>
            </MenuItem>
            {pipelineStages.map((stage) => (
              <MenuItem key={stage.id} value={stage.id}>
                <Chip
                  size="small"
                  label={stage.name}
                  style={{
                    backgroundColor: stage.color || "#ccc",
                    color: "#fff",
                    height: 20,
                    fontSize: "0.7rem",
                    marginRight: 8,
                  }}
                />
                {stage.name}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      </Grid>
    </Grid>
  );
};

export default React.memo(MapFilters);
