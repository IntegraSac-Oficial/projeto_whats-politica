import { styled } from "@material-ui/core/styles";
import Paper from "@material-ui/core/Paper";

const TicketAdvancedLayout = styled(Paper)({
  height: "90vh",
  maxHeight: "90vh",
  display: "grid",
  gridTemplateRows: "56px 1fr",
  overflow: "hidden",
  backgroundColor: "transparent",
  boxShadow: "none",
});

export default TicketAdvancedLayout;
