export const resolveContactAvatar = (contact, channel = null, ticket = null) => {
  try {
    const url = contact?.urlPicture || contact?.profilePicUrl || "";
    if (typeof url === "string" && url.trim() !== "") {
      return url;
    }
  } catch (e) {
    // noop
  }
  
  // Determinar o canal: prioridade: channel param > ticket.channel
  const resolvedChannel = channel || ticket?.channel || null;
  
  // Se for webchat e não tiver imagem, usar avatar padrão de webchat
  if (resolvedChannel === "website") {
    return "/webchat-avatar.svg";
  }
  
  // Para outros canais (WhatsApp, etc), usar imagem padrão normal
  return "/nopicture.png";
};

export const hasCustomAvatar = (contact, channel = null, ticket = null) => {
  const url = resolveContactAvatar(contact, channel, ticket);
  if (!url) return false;
  return !(url.includes("nopicture.png") || url.endsWith("/nopicture.png") || 
           url.includes("webchat-avatar.svg") || url.endsWith("/webchat-avatar.svg"));
};

export const resolveTicketContactAvatar = (ticket) => {
  return resolveContactAvatar(ticket?.contact, null, ticket);
};
