import React from "react";

import WhatsAppIcon from "@material-ui/icons/WhatsApp";
import InstagramIcon from "@material-ui/icons/Instagram";
import FacebookIcon from "@material-ui/icons/Facebook";
import LanguageIcon from "@material-ui/icons/Language";

const ConnectionIcon = ({ connectionType, style, color }) => {
  const iconStyle = {
    ...style,
    marginLeft: 0,
    marginRight: 0,
  };

  // Se tiver cor personalizada, usar ela, senão usar cores padrão por canal
  const getIconColor = () => {
    if (color) return color;
    
    if (connectionType === "whatsapp") return "#25D366";
    if (connectionType === "instagram") return "#e1306c";
    if (connectionType === "facebook") return "#3b5998";
    if (connectionType === "website") return "#5B9BD5";
    return "#7D7D7D"; // Default
  };

  const iconColor = getIconColor();

  return (
    <React.Fragment>
      {connectionType === "whatsapp" && (
        <WhatsAppIcon style={{ ...iconStyle, color: iconColor }} />
      )}
      {connectionType === "instagram" && (
        <InstagramIcon style={{ ...iconStyle, color: iconColor }} />
      )}
      {connectionType === "facebook" && (
        <FacebookIcon style={{ ...iconStyle, color: iconColor }} />
      )}
      {connectionType === "website" && (
        <LanguageIcon style={{ ...iconStyle, color: iconColor }} />
      )}
    </React.Fragment>
  );
};

export default ConnectionIcon;
