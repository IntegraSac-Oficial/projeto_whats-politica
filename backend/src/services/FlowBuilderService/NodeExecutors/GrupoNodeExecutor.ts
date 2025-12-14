import { IGrupoNode, TGrupoOperation } from "@shared/types/FlowbuilderNodes";
import logger from "../../../utils/logger";
import { HttpNodeExecutor } from "./HttpNodeExecutor";

interface GrupoExecutorResult {
  success: boolean;
  data?: any;
  status?: number;
  headers?: any;
  error?: string;
}

/**
 * Execute Grupo Node requests
 * Wrapper around HttpNodeExecutor with predefined endpoints for WhatsApp Groups API
 */
export class GrupoNodeExecutor {
  /**
   * Execute grupo request based on node configuration
   */
  static async execute(
    node: IGrupoNode,
    variables: Record<string, any>
  ): Promise<GrupoExecutorResult> {
    try {
      const { apiUrl, apiToken, operation, parameters, setters } = node.data;

      logger.info('🔍 [GRUPO EXECUTOR] Dados do nó:', {
        apiUrl,
        apiToken: apiToken ? '***' : 'undefined',
        operation,
        parameters,
        variables
      });

      // Get operation configuration
      const operationConfig = this.getOperationConfig(operation);
      if (!operationConfig) {
        throw new Error(`Operação não suportada: ${operation}`);
      }

      // Build full URL
      const fullUrl = this.buildUrl(apiUrl, operationConfig.endpoint, parameters, operation);

      // Build headers with authentication (Bearer token)
      const headers = [
        { key: 'Authorization', value: `Bearer ${apiToken}` },
        { key: 'Content-Type', value: 'application/json' },
        { key: 'Accept', value: 'application/json' }
      ];

      // Build query params or body based on method
      let queryParams: Array<{ key: string; value: string }> = [];
      let body = '';

      if (operationConfig.method === 'GET') {
        // For GET requests, add parameters as query params
        queryParams = this.buildQueryParams(parameters, operationConfig.parameters, variables, operation);
      } else {
        // For POST/PUT/DELETE, add parameters as body
        body = this.buildBody(parameters, operationConfig.parameters, variables, operation);
      }

      // Create HTTP node data structure
      const httpNodeData = {
        method: operationConfig.method,
        url: fullUrl,
        headers,
        queryParams,
        body,
        setters,
        variablesTestValues: {}
      };

      // Create temporary HTTP node
      const httpNode = {
        ...node,
        type: 'http' as const,
        data: httpNodeData
      };

      logger.info(`Executing grupo operation: ${operation} -> ${operationConfig.method} ${fullUrl}`);

      // Execute usando HttpNodeExecutor
      const result = await HttpNodeExecutor.execute(httpNode, variables);

      return {
        success: result.success,
        data: result.data,
        status: result.status,
        headers: result.headers,
        error: result.error
      };

    } catch (error: any) {
      logger.error(`Error executing grupo node: ${error.message}`);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Get operation configuration based on operation type
   */
  private static getOperationConfig(operation: TGrupoOperation) {
    const operations = {
      'criar_grupo': {
        method: 'POST' as const,
        endpoint: '/api/groups',
        parameters: ['subject', 'participants', 'description']
      },
      'listar_grupos': {
        method: 'GET' as const,
        endpoint: '/api/groups',
        parameters: ['limit', 'offset']
      },
      'obter_grupo': {
        method: 'GET' as const,
        endpoint: '/api/groups/{groupId}',
        parameters: ['groupId']
      },
      'obter_membros': {
        method: 'GET' as const,
        endpoint: '/api/groups/{groupId}/members',
        parameters: ['groupId']
      },
      'adicionar_membros': {
        method: 'PUT' as const,
        endpoint: '/api/groups/{groupId}/members',
        parameters: ['groupId', 'action', 'participants']
      },
      'remover_membros': {
        method: 'PUT' as const,
        endpoint: '/api/groups/{groupId}/members',
        parameters: ['groupId', 'action', 'participants']
      },
      'promover_admin': {
        method: 'PUT' as const,
        endpoint: '/api/groups/{groupId}/members',
        parameters: ['groupId', 'action', 'participants']
      },
      'rebaixar_admin': {
        method: 'PUT' as const,
        endpoint: '/api/groups/{groupId}/members',
        parameters: ['groupId', 'action', 'participants']
      },
      'atualizar_nome': {
        method: 'PUT' as const,
        endpoint: '/api/groups/{groupId}/subject',
        parameters: ['groupId', 'subject']
      },
      'atualizar_descricao': {
        method: 'PUT' as const,
        endpoint: '/api/groups/{groupId}/description',
        parameters: ['groupId', 'description']
      },
      'obter_codigo_convite': {
        method: 'GET' as const,
        endpoint: '/api/groups/{groupId}/invite-code',
        parameters: ['groupId']
      },
      'revogar_codigo_convite': {
        method: 'POST' as const,
        endpoint: '/api/groups/{groupId}/revoke-invite',
        parameters: ['groupId']
      },
      'sair_grupo': {
        method: 'DELETE' as const,
        endpoint: '/api/groups/{groupId}/leave',
        parameters: ['groupId']
      },
      'buscar_por_convite': {
        method: 'GET' as const,
        endpoint: '/api/groups/find-by-invite/{inviteCode}',
        parameters: ['inviteCode']
      }
    };

    return operations[operation];
  }

  /**
   * Build full URL with endpoint and parameter substitution
   */
  private static buildUrl(
    apiUrl: string, 
    endpoint: string, 
    parameters: Record<string, any>,
    operation: TGrupoOperation
  ): string {
    let processedEndpoint = endpoint;

    // Replace path parameters like {groupId}, {inviteCode}
    processedEndpoint = processedEndpoint.replace(/\{([^}]+)\}/g, (_match, p1) => {
      const key = String(p1);
      
      // Map path parameters to parameter keys
      let sourceKey = key;
      if (key === 'groupId') {
        sourceKey = 'groupId';
      } else if (key === 'inviteCode') {
        sourceKey = 'inviteCode';
      }
      
      const value = parameters?.[sourceKey];
      if (value !== undefined && value !== null && value !== '') {
        return String(value);
      }
      
      // If not found, try to replace variables
      const varValue = this.replaceVariables(`{{${sourceKey}}}`, {});
      if (varValue !== `{{${sourceKey}}}`) {
        return varValue;
      }
      
      return `{${key}}`;
    });

    // Normalize API base URL
    const normalizeApiUrl = (url: string): string => {
      if (!url || url.trim() === '') {
        // Se não tiver apiUrl, usar URL base do backend (API interna)
        const backendUrl = process.env.BACKEND_URL || process.env.API_URL || 'http://localhost:8080';
        return backendUrl.trim().replace(/\/+$/, '');
      }
      
      let normalized = url.trim();
      // Remove trailing slashes
      normalized = normalized.replace(/\/+$/, '');
      return normalized;
    };

    const cleanApiUrl = normalizeApiUrl(apiUrl);
    const cleanEndpoint = processedEndpoint.startsWith('/') ? processedEndpoint : `/${processedEndpoint}`;

    return `${cleanApiUrl}${cleanEndpoint}`;
  }

  /**
   * Build query parameters for GET requests
   */
  private static buildQueryParams(
    parameters: Record<string, any>,
    allowedParams: string[],
    variables: Record<string, any> = {},
    operation: TGrupoOperation
  ): Array<{ key: string; value: string }> {
    const queryParams: Array<{ key: string; value: string }> = [];

    for (const param of allowedParams) {
      // Skip path parameters (they're in the URL)
      if (param === 'groupId' || param === 'inviteCode') {
        continue;
      }

      const candidateValue = parameters[param];

      if (candidateValue !== undefined && candidateValue !== null && candidateValue !== '') {
        // Replace variables in parameter value
        const rawValue = String(candidateValue);
        const processedValue = this.replaceVariables(rawValue, variables);

        queryParams.push({
          key: param,
          value: processedValue
        });
      }
    }

    return queryParams;
  }

  /**
   * Build request body for POST/PUT requests
   */
  private static buildBody(
    parameters: Record<string, any>,
    allowedParams: string[],
    variables: Record<string, any> = {},
    operation: TGrupoOperation
  ): string {
    const bodyData: Record<string, any> = {};

    // Special handling for member operations
    if (['adicionar_membros', 'remover_membros', 'promover_admin', 'rebaixar_admin'].includes(operation)) {
      // Map operation to action
      const actionMap: Record<string, string> = {
        'adicionar_membros': 'add',
        'remover_membros': 'remove',
        'promover_admin': 'promote',
        'rebaixar_admin': 'demote'
      };
      
      bodyData.action = actionMap[operation];
      
      // Handle participants - can be string (comma-separated) or array
      const participantsValue = parameters.participants;
      if (participantsValue !== undefined && participantsValue !== null && participantsValue !== '') {
        let participants: string[] = [];
        
        if (typeof participantsValue === 'string') {
          // Try to parse as JSON array first
          try {
            const parsed = JSON.parse(participantsValue);
            if (Array.isArray(parsed)) {
              participants = parsed;
            } else {
              // Treat as comma-separated string
              participants = participantsValue.split(',').map(p => p.trim()).filter(p => p);
            }
          } catch {
            // Not JSON, treat as comma-separated string
            participants = participantsValue.split(',').map(p => p.trim()).filter(p => p);
          }
        } else if (Array.isArray(participantsValue)) {
          participants = participantsValue;
        }
        
        // Replace variables in each participant
        participants = participants.map(p => this.replaceVariables(String(p), variables));
        bodyData.participants = participants;
      }
    }

    // Handle other parameters
    for (const param of allowedParams) {
      // Skip path parameters and already handled parameters
      if (param === 'groupId' || param === 'inviteCode' || param === 'action' || param === 'participants') {
        continue;
      }

      const candidateValue = parameters[param];

      if (candidateValue !== undefined && candidateValue !== null && candidateValue !== '') {
        // Replace variables in parameter value
        const processedValue = this.replaceVariables(String(candidateValue), variables);
        
        // Try to parse as JSON if it looks like JSON
        try {
          const parsed = JSON.parse(processedValue);
          bodyData[param] = parsed;
        } catch {
          // Not JSON, use as string
          bodyData[param] = processedValue;
        }
      }
    }

    return JSON.stringify(bodyData);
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

  /**
   * Test grupo operation (used by test endpoint)
   */
  static async test(
    node: IGrupoNode,
    variables: Record<string, any> = {}
  ): Promise<GrupoExecutorResult> {
    // Execute with test variables
    return await this.execute(node, variables);
  }
}

export default GrupoNodeExecutor;

