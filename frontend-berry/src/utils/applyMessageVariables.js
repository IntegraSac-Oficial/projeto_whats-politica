const pad2 = (n) => String(n).padStart(2, '0');

const getGreeting = (date = new Date()) => {
  const hour = date.getHours();
  if (hour >= 6 && hour < 12) return 'Bom dia';
  if (hour >= 12 && hour < 18) return 'Boa tarde';
  if (hour >= 18) return 'Boa noite';
  return 'Boa madrugada';
};

const getFirstName = (fullName = '') => {
  const name = String(fullName || '').trim();
  if (!name) return '';
  return name.split(/\s+/)[0] || '';
};

export default function applyMessageVariables(text, { ticket, user } = {}) {
  if (!text || typeof text !== 'string') return text;
  if (!/{{\s*\w+\s*}}/.test(text)) return text;

  const now = new Date();
  const date = `${pad2(now.getDate())}-${pad2(now.getMonth() + 1)}-${now.getFullYear()}`;
  const hour = `${pad2(now.getHours())}:${pad2(now.getMinutes())}:${pad2(now.getSeconds())}`;

  const contactName = ticket?.contact?.name || '';

  const variables = {
    firstName: getFirstName(contactName),
    name: contactName,
    userName: ticket?.user?.name || user?.name || '',
    ms: getGreeting(now),
    protocol: ticket?.id ? String(ticket.id) : '',
    date,
    hour,
    ticket_id: ticket?.id ? String(ticket.id) : '',
    queue: ticket?.queue?.name || '',
    connection: ticket?.whatsapp?.name || '',
    data_hora: `${date} às ${hour}`,
    name_company: ticket?.company?.name || '',
  };

  return text.replace(/{{\s*(\w+)\s*}}/g, (match, key) => {
    if (Object.prototype.hasOwnProperty.call(variables, key)) {
      const value = variables[key];
      return value != null ? String(value) : '';
    }
    return match;
  });
}
