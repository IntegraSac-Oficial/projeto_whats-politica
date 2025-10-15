interface MediaInfo {
  type: string;
  label: string;
  mimetype?: string;
  filename?: string;
  caption?: string;
}

const MEDIA_TYPE_MAP: Record<string, string> = {
  // Imagens
  "image/jpeg": "image",
  "image/jpg": "image",
  "image/png": "image",
  "image/gif": "image",
  "image/webp": "image",
  "image/svg+xml": "image",
  "image/bmp": "image",
  "image/tiff": "image",
  "image/ico": "image",
  "image/heic": "image",
  "image/heif": "image",

  // Vídeos
  "video/mp4": "video",
  "video/avi": "video",
  "video/mov": "video",
  "video/wmv": "video",
  "video/flv": "video",
  "video/webm": "video",
  "video/mkv": "video",
  "video/3gp": "video",
  "video/m4v": "video",
  "video/quicktime": "video",

  // Áudio
  "audio/mpeg": "audio",
  "audio/mp3": "audio",
  "audio/wav": "audio",
  "audio/ogg": "voice",
  "audio/aac": "audio",
  "audio/flac": "audio",
  "audio/wma": "audio",
  "audio/m4a": "audio",
  "audio/opus": "voice",
  "audio/webm": "voice",

  // Documentos
  "application/pdf": "document",
  "application/msword": "document",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
    "document",
  "text/plain": "document",
  "application/rtf": "document",

  // Planilhas
  "application/vnd.ms-excel": "spreadsheet",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet":
    "spreadsheet",
  "text/csv": "spreadsheet",

  // Apresentações
  "application/vnd.ms-powerpoint": "presentation",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation":
    "presentation",

  // Arquivos comprimidos
  "application/zip": "archive",
  "application/x-rar-compressed": "archive",
  "application/x-7z-compressed": "archive",
  "application/x-tar": "archive",
  "application/gzip": "archive"
};

const TYPE_LABELS: Record<string, string> = {
  image: "Imagem",
  video: "Vídeo",
  audio: "Áudio",
  voice: "Gravação de Voz",
  document: "Documento",
  spreadsheet: "Planilha",
  presentation: "Apresentação",
  archive: "Arquivo Comprimido",
  file: "Arquivo"
};

export const getMediaTypeFromMimetype = (mimetype: string): string => {
  if (!mimetype) return "file";

  const lowerMimetype = mimetype.toLowerCase();

  if (
    lowerMimetype.includes("ogg") &&
    (lowerMimetype.includes("opus") || lowerMimetype.includes("audio"))
  ) {
    return "voice";
  }

  if (MEDIA_TYPE_MAP[lowerMimetype]) {
    return MEDIA_TYPE_MAP[lowerMimetype];
  }

  const category = lowerMimetype.split("/")[0];
  return MEDIA_TYPE_MAP[category] || "file";
};

export const getMediaTypeFromFilename = (filename: string): string => {
  if (!filename) return "file";

  const extension = filename.toLowerCase().split(".").pop() || "";

  const extensionMap: Record<string, string> = {
    // Imagens
    jpg: "image",
    jpeg: "image",
    png: "image",
    gif: "image",
    webp: "image",
    svg: "image",
    bmp: "image",
    tiff: "image",
    ico: "image",
    heic: "image",

    // Vídeos
    mp4: "video",
    avi: "video",
    mov: "video",
    wmv: "video",
    flv: "video",
    webm: "video",
    mkv: "video",
    "3gp": "video",
    m4v: "video",

    // Áudio
    mp3: "audio",
    wav: "audio",
    ogg: "voice",
    aac: "audio",
    flac: "audio",
    wma: "audio",
    m4a: "audio",
    opus: "voice",

    // Documentos
    pdf: "document",
    doc: "document",
    docx: "document",
    txt: "document",
    rtf: "document",

    // Planilhas
    xls: "spreadsheet",
    xlsx: "spreadsheet",
    csv: "spreadsheet",

    // Apresentações
    ppt: "presentation",
    pptx: "presentation",

    // Arquivos comprimidos
    zip: "archive",
    rar: "archive",
    "7z": "archive",
    tar: "archive",
    gz: "archive"
  };

  return extensionMap[extension] || "file";
};

export const formatMediaLastMessage = (
  mimetype: string,
  filename?: string,
  caption?: string
): string => {
  if (caption === "Áudio" || mimetype?.includes("audio")) {
    return "media:audio||";
  }

  let type = getMediaTypeFromMimetype(mimetype);
  if (type === "file" && filename) {
    type = getMediaTypeFromFilename(filename);
  }

  const parts = [type];

  if (filename && caption && caption.trim() && caption !== "Áudio") {
    const isGeneratedFilename =
      /^\d{13,}\.(mp3|ogg|wav|m4a|opus|webm|jpg|jpeg|png|gif|mp4|avi|pdf|doc|docx)$/i.test(
        filename
      );
    if (!isGeneratedFilename) {
      parts.push(filename);
    }
  }

  if (caption && caption.trim() && caption !== "Áudio") {
    parts.push(caption.trim());
  }

  return `media:${parts.join("|")}`;
};

export const getMediaInfo = (
  mimetype: string,
  filename?: string
): MediaInfo => {
  const type =
    getMediaTypeFromMimetype(mimetype) ||
    getMediaTypeFromFilename(filename || "");
  const label = TYPE_LABELS[type] || TYPE_LABELS.file;

  return {
    type,
    label,
    mimetype,
    filename
  };
};

export default {
  getMediaTypeFromMimetype,
  getMediaTypeFromFilename,
  formatMediaLastMessage,
  getMediaInfo,
  MEDIA_TYPE_MAP,
  TYPE_LABELS
};
