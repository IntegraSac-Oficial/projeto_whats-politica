import { IHttpNode } from "@shared/types/FlowbuilderNodes";
import logger from "../../../utils/logger";
import axios, { AxiosRequestConfig, AxiosResponse } from "axios";

interface HttpExecutorResult {
  success: boolean;
  data?: any;
  status?: number;
  headers?: any;
  error?: string;
}

/**
 * Execute HTTP Node requests
 * Supports GET, POST, PUT, DELETE, PATCH
 */
export class HttpNodeExecutor {
  /**
   * Execute HTTP request based on node configuration
   */
  static async execute(
    node: IHttpNode,
    variables: Record<string, any>
  ): Promise<HttpExecutorResult> {
    try {
      const { method, url, headers, queryParams, body, setters } = node.data;

      // Replace variables in URL
      const processedUrl = this.replaceVariables(url, variables);

      // Process query params
      const params = this.processQueryParams(queryParams, variables);

      // Process headers
      const processedHeaders = this.processHeaders(headers, variables);

      // Process body (for POST/PUT/PATCH)
      let processedBody: any = undefined;
      if (body && ["POST", "PUT", "PATCH"].includes(method)) {
        processedBody = this.processBody(body, variables);
      }

      logger.info(`Executing HTTP ${method} request to: ${processedUrl}`);

      const config: AxiosRequestConfig = {
        method,
        url: processedUrl,
        params,
        headers: processedHeaders,
        data: processedBody,
        timeout: 30000, // 30 seconds timeout
        validateStatus: () => true // Don't throw on any status
      };

      const response: AxiosResponse = await axios(config);

      // Process setters - assign response data to variables
      if (setters && response.data) {
        this.processSetters(setters, response.data, variables);
      }

      return {
        success: response.status >= 200 && response.status < 300,
        data: response.data,
        status: response.status,
        headers: response.headers
      };

    } catch (error: any) {
      logger.error(`Error executing HTTP node: ${error.message}`);
      return {
        success: false,
        error: error.message,
        status: error.response?.status
      };
    }
  }

  /**
   * Process query parameters
   */
  private static processQueryParams(
    queryParams: Array<{ key: string; value: string }>,
    variables: Record<string, any>
  ): Record<string, string> {
    const params: Record<string, string> = {};

    queryParams?.forEach(({ key, value }) => {
      if (key && value) {
        params[key] = this.replaceVariables(value, variables);
      }
    });

    return params;
  }

  /**
   * Process headers
   */
  private static processHeaders(
    headers: Array<{ key: string; value: string }>,
    variables: Record<string, any>
  ): Record<string, string> {
    const processedHeaders: Record<string, string> = {
      "Content-Type": "application/json",
      "User-Agent": "FlowBuilder/1.0"
    };

    headers?.forEach(({ key, value }) => {
      if (key && value) {
        processedHeaders[key] = this.replaceVariables(value, variables);
      }
    });

    return processedHeaders;
  }

  /**
   * Process request body
   */
  private static processBody(
    body: string,
    variables: Record<string, any>
  ): any {
    try {
      // Replace variables in body string
      const processedBody = this.replaceVariables(body, variables);

      // Try to parse as JSON
      return JSON.parse(processedBody);
    } catch (error) {
      // If not valid JSON, return as string
      return body;
    }
  }

  /**
   * Process setters - assign response data to variables
   * Example: { "userId": "data.user.id", "userName": "data.user.name" }
   */
  private static processSetters(
    setters: Record<string, string>,
    responseData: any,
    variables: Record<string, any>
  ): void {
    Object.entries(setters).forEach(([variableName, path]) => {
      try {
        const value = this.evaluatePath(responseData, path);
        variables[variableName] = value;
        logger.info(`Set variable ${variableName} = ${value}`);
      } catch (error: any) {
        logger.error(`Error setting variable ${variableName}: ${error.message}`);
        variables[variableName] = null;
      }
    });
  }

  /**
   * Evaluate path in object (e.g., "data.user.name")
   */
  private static evaluatePath(obj: any, path: string): any {
    return path.split(".").reduce((current, key) => {
      return current?.[key];
    }, obj);
  }

  /**
   * Replace variables in string
   */
  private static replaceVariables(text: string, variables: Record<string, any>): string {
    let result = text;

    Object.entries(variables).forEach(([key, value]) => {
      const placeholder = `{{${key}}}`;
      result = result.split(placeholder).join(String(value || ""));
    });

    return result;
  }
}

export default HttpNodeExecutor;

