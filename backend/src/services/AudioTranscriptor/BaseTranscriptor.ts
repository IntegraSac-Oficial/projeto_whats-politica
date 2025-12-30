import axios, { AxiosInstance } from "axios";

export interface IBaseTranscriptor {
  transcribe(audioPath: string, model: string): Promise<string>;
}

export abstract class BaseTranscriptor<T extends string>
  implements IBaseTranscriptor
{
  private readonly baseUrl: string;
  protected readonly apiKey: string;
  axiosInstance: AxiosInstance;

  constructor(baseUrl: string, apiKey: string) {
    this.baseUrl = baseUrl;
    this.apiKey = apiKey;

    this.axiosInstance = this.createAxiosInstance();
  }

  private createAxiosInstance(): AxiosInstance {
    return axios.create({
      baseURL: this.baseUrl,
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        "Content-Type": "multipart/form-data"
      }
    });
  }

  abstract transcribe(audioPath: string, model: T): Promise<string>;
}

