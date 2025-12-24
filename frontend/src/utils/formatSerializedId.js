import { FormatMask } from './FormatMask';

const formatSerializedId = (serializedId) => {
  if (!serializedId) {
    return null;
  }
  
  const formatMask = new FormatMask();
  const number = serializedId.replace('@c.us', '');

  if (!number || number.length < 12) {
    return serializedId;
  }

  const formatted = formatMask.setPhoneFormatMask(number);
  return formatted ? formatted.replace('+55', '🇧🇷') : serializedId;
};

export default formatSerializedId;
