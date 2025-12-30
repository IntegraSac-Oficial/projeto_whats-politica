import path from "path";
import Message from "../../models/Message";
import Ticket from "../../models/Ticket";
import { IBaseTranscriptor } from "../AudioTranscriptor/BaseTranscriptor";
import TranscriberError from "./TranscriberError";

interface ITranscribeAudioMessageServiceProps {
  messageId: number;
  transcriptor: IBaseTranscriptor;
  transcriptorModel: string;
}

function getFormatedMediaUrl(mediaUrl: string): string {
  // mediaUrl format: http://backendurl/public/company1/filename.ext
  // We need: /path/to/public/company1/filename.ext
  const parts = mediaUrl.split("/public/");
  if (parts.length < 2) {
    throw new TranscriberError("Invalid media URL format");
  }

  return path.join(
    __dirname,
    "../../../",
    "public",
    parts[1]
  );
}

export default async function TranscribeAudioMessageService({
  messageId,
  transcriptor,
  transcriptorModel
}: ITranscribeAudioMessageServiceProps): Promise<string> {
  const message = await Message.findByPk(messageId, {
    include: [
      {
        model: Ticket,
        as: "ticket"
      }
    ]
  });

  if (!message) {
    throw new TranscriberError("Message not found");
  }

  if (message.mediaType !== "audio" && message.mediaType !== "audioMessage") {
    throw new TranscriberError("Message is not an audio");
  }

  if (!message.mediaUrl) {
    throw new TranscriberError("Message has no media URL");
  }

  const mediaPath = getFormatedMediaUrl(message.mediaUrl);

  const transcription = await transcriptor.transcribe(
    mediaPath,
    transcriptorModel
  );

  return transcription;
}


