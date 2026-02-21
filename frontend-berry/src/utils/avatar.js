// ==============================|| CONTACT AVATAR RESOLVER ||============================== //

export const resolveContactAvatar = (contact, channel = null, ticket = null) => {
  try {
    const url = contact?.urlPicture || contact?.profilePicUrl || '';
    if (typeof url === 'string' && url.trim() !== '') {
      return url;
    }
  } catch (_) {
    // noop
  }

  const resolvedChannel = channel || ticket?.channel || null;

  if (resolvedChannel === 'website') {
    return '/webchat-avatar.svg';
  }

  return '/nopicture.png';
};

export const resolveTicketContactAvatar = (ticket) => {
  return resolveContactAvatar(ticket?.contact, null, ticket);
};
