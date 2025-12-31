import axios, { AxiosInstance } from "axios";

export interface IBaseTextCorrector {
  correct(text: string, model: string): Promise<string>;
}

interface IBaseTextCorrectorAxiosInstanceOptions {
  putAuthHeader?: boolean;
}

export abstract class BaseTextCorrector<T extends string>
  implements IBaseTextCorrector
{
  private readonly baseUrl: string;
  protected readonly apiKey: string;
  axiosInstance: AxiosInstance;

  constructor(
    baseUrl: string,
    apiKey: string,
    options?: IBaseTextCorrectorAxiosInstanceOptions
  ) {
    this.baseUrl = baseUrl;
    this.apiKey = apiKey;

    this.axiosInstance = this.createAxiosInstance(options);
  }

  private createAxiosInstance(
    options?: IBaseTextCorrectorAxiosInstanceOptions
  ): AxiosInstance {
    return axios.create({
      baseURL: this.baseUrl,
      headers:
        !options || options?.putAuthHeader
          ? {
              Authorization: `Bearer ${this.apiKey}`,
              "Content-Type": "application/json"
            }
          : undefined
    });
  }

  createPrompt(text: string): string {
    return `
Corrija o texto dentro das tags <texto></texto>.
Mantenha o mesmo idioma.
Não altere a estrutura do texto, apenas corrija os erros gramaticais e de digitação.
Não adicione qualquer comentário adicional como "Este é o texto corrigido" ou "Este é o texto original" ou "<texto></texto>", você deve responder SOMENTE o texto corrigido.

<texto>${text}</texto>
`.trim();
  }

  abstract correct(text: string, model: T): Promise<string>;
}

