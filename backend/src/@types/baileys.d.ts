declare module "baileys/WAProto" {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace proto {
    interface IMessageKey {
      // camelCase
      senderLid?: string;
      senderPn?: string;
      participantLid?: string;
      participantPn?: string;
      peerRecipientPn?: string;

      // snake_case
      sender_lid?: string;
      sender_pn?: string;
      participant_lid?: string;
      participant_pn?: string;
      peer_recipient_pn?: string;
    }
  }
}
