const pad2 = (n) => String(n).padStart(2, "0");

const getGreeting = (date = new Date()) => {
  const hour = date.getHours();
  if (hour < 12) return "Bom dia";
  if (hour < 18) return "Boa tarde";
  return "Boa noite";
};

const getFirstName = (fullName = "") => {
  const name = String(fullName || "").trim();
  if (!name) return "";
  const parts = name.split(/\s+/);
  return parts[0] || "";
};

const getTicketId = (message) => {
  return (
    message?.ticketId || message?.ticket?.id || message?.ticket?.ticketId || ""
  );
};

const getProtocol = (message) => {
  return (
    message?.ticket?.protocolNumber ||
    message?.ticket?.protocol ||
    message?.protocol ||
    getTicketId(message) ||
    ""
  );
};

const getQueueName = (message) => {
  return (
    message?.queue?.name ||
    message?.ticket?.queue?.name ||
    message?.ticket?.queueName ||
    ""
  );
};

const getConnectionName = (message) => {
  return (
    message?.whatsapp?.name ||
    message?.ticket?.whatsapp?.name ||
    message?.ticket?.connectionName ||
    ""
  );
};

const getContactName = (message) => {
  return message?.contact?.name || message?.ticket?.contact?.name || "";
};

const getUserName = (message, user) => {
  return message?.user?.name || message?.userName || user?.name || "";
};

export default function applyMessageVariables(text, { message, user } = {}) {
  if (!text || typeof text !== "string") return text;

  if (!/{{\s*\w+\s*}}/.test(text)) return text;

  const now = new Date();
  const date = `${pad2(now.getDate())}/${pad2(
    now.getMonth() + 1
  )}/${now.getFullYear()}`;
  const hour = `${pad2(now.getHours())}:${pad2(now.getMinutes())}`;

  const contactName = getContactName(message);

  const variables = {
    firstName: getFirstName(contactName),
    name: contactName || "",
    userName: getUserName(message, user),
    ms: getGreeting(now),
    protocol: getProtocol(message),
    date,
    hour,
    ticket_id: String(getTicketId(message) || ""),
    queue: getQueueName(message),
    connection: getConnectionName(message),
  };

  return text.replace(/{{\s*(\w+)\s*}}/g, (match, p1) => {
    const key = String(p1);
    if (Object.prototype.hasOwnProperty.call(variables, key)) {
      const value = variables[key];
      return value != null ? String(value) : "";
    }
    return match;
  });
}
