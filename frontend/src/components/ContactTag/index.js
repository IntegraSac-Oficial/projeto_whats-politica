import React from "react";
import { Box, Chip, Tooltip } from "@mui/material";
import ViewKanban from '@mui/icons-material/ViewKanbanOutlined';

const ContactTag = ({ tag }) => {

  return (
    <Box>
      <Tooltip title={"Etapa Kanban"}>
        <Chip
          label={
            <span style={{ position: "relative", alignItems: "center", justifyContent: "center",color: "#FFF" }}>
              {tag.name.toUpperCase()}
            </span>
          }
          icon={
            <ViewKanban
              style={{
                fontSize: "14px",
                color: "#FFF",
              }}
            />
          }
          style={{
            backgroundColor: tag.color,
            boxShadow: "none",
            height: "14px",
            minWidth: "14px",
            fontSize: "0.55rem",
            fontWeight: "bold",
            alignItems: "center",
            justifyContent: "center",
          }}
        />
      </Tooltip>
    </Box>
  )
}

export default ContactTag;