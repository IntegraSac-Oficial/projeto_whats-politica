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
      logger.info(`HTTP query params: ${JSON.stringify(params)}`);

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
      if (setters) {
        logger.info(`Processing setters: ${JSON.stringify(setters)}`);
        
        // Create a complete response object for setters
        const responseObject = {
          data: response.data,
          status: response.status,
          headers: response.headers,
          statusText: response.statusText,
          // Add alias to support paths starting with "response."
          response: {
            data: response.data,
            status: response.status,
            headers: response.headers,
            statusText: response.statusText
          }
        };
        
        logger.info(`Complete response object: ${JSON.stringify(responseObject)}`);
        this.processSetters(setters, responseObject, variables);
        logger.info(`Variables after processing setters: ${JSON.stringify(variables)}`);
      } else {
        logger.warn(`No setters defined for this HTTP request`);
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
    logger.info(`Processing ${Object.keys(setters).length} setters`);
    Object.entries(setters).forEach(([variableName, path]) => {
      try {
        logger.info(`Processing setter: ${variableName} = ${path}`);
        const value = this.evaluatePath(responseData, path);
        variables[variableName] = value;
        logger.info(`Set variable ${variableName} = ${JSON.stringify(value)} (type: ${typeof value})`);
      } catch (error: any) {
        logger.error(`Error setting variable ${variableName} with path ${path}: ${error.message}`);
        variables[variableName] = null;
      }
    });
  }

  /**
   * Evaluate path in object (e.g., "data.user.name" or "response.data.items[0].id")
   */
  private static evaluatePath(obj: any, path: string): any {
    logger.info(`Evaluating path: "${path}" on object: ${JSON.stringify(obj)}`);
    
    // Normalize incoming path
    const cleanPath = (path || '').replace(/^\{\{|\}\}$/g, '').trim();
    let normalized = cleanPath;

    // Remove common top-level aliases that users might include
    // e.g. "response." (from UI helper), "body." etc.
    normalized = normalized.replace(/^(response|resp|body)\./, '');

    // Break segments and support bracket indices like items[0]
    const segmentize = (seg: string): (string|number)[] => {
      const parts: (string|number)[] = [];
      const re = /([^\[\]]+)|(\[(\d+)\])/g; // capture name or [index]
      let m: RegExpExecArray | null;
      while ((m = re.exec(seg)) !== null) {
        if (m[1]) parts.push(m[1]);
        else if (m[3]) parts.push(Number(m[3]));
      }
      return parts;
    };

    const segments: (string|number)[] = normalized
      .split('.')
      .filter(Boolean)
      .flatMap(segmentize);

    // Helper to traverse
    const traverse = (root: any, segs: (string|number)[]): any => {
      let current = root;
      for (const s of segs) {
        if (current === undefined || current === null) return undefined;
        if (typeof s === 'number') {
          current = Array.isArray(current) ? current[s] : undefined;
        } else {
          current = current?.[s];
        }
      }
      return current;
    };

    // Try direct path
    let result = traverse(obj, segments);

    // Fallback: if not found and there is a data object, try under data.
    if (result === undefined && obj && typeof obj === 'object' && 'data' in obj) {
      const fallbackSegments: (string|number)[] = ['data', ...segments];
      result = traverse(obj, fallbackSegments);
    }

    logger.info(`Path evaluation result: ${JSON.stringify(result)}`);
    return result;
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

