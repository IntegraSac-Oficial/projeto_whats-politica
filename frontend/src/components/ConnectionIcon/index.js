import React from "react";

import WhatsAppIcon from "@material-ui/icons/WhatsApp";
import InstagramIcon from "@material-ui/icons/Instagram";
import FacebookIcon from "@material-ui/icons/Facebook";

const ConnectionIcon = ({ connectionType, style }) => {
  const iconStyle = {
    ...style,
    marginLeft: 0,
    marginRight: 0,
  };

  return (
    <React.Fragment>
      {connectionType === "whatsapp" && (
        <WhatsAppIcon style={{ ...iconStyle, color: "#25D366" }} />
      )}
      {connectionType === "instagram" && (
        <InstagramIcon style={{ ...iconStyle, color: "#e1306c" }} />
      )}
      {connectionType === "facebook" && (
        <FacebookIcon style={{ ...iconStyle, color: "#3b5998" }} />
      )}
    </React.Fragment>
  );
};

export default ConnectionIcon;
