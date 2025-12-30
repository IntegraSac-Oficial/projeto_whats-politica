class TranscriberError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "TranscriberError";
  }
}

export default TranscriberError;


