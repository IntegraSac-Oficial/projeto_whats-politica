import React from "react";
import ViewKanban from "@mui/icons-material/ViewKanbanOutlined";
import CustomChip from "../ui/CustomChip";
import { useTheme } from "@material-ui/core/styles";

const KanbanTag = ({ tag }) => {
  const theme = useTheme();

  return (
    <CustomChip
      label={tag.name}
      size="small"
      backgroundColor={tag.color}
      textColor="#FFF"
      borderColor={theme.palette.border.light}
      withTooltip
      tooltipTitle="Etapa Kanban"
      customStyles={{ margin: "0px 2px" }}
    />
  );
};

export default KanbanTag;
