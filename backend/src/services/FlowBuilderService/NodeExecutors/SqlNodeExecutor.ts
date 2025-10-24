import { ISqlNode } from "@shared/types/FlowbuilderNodes";
import logger from "../../../utils/logger";
import { Pool, PoolConfig } from "pg";
import mysql from "mysql2/promise";

interface SqlExecutorResult {
  success: boolean;
  data?: any;
  error?: string;
  rowCount?: number;
}

/**
 * Execute SQL Node queries
 * Supports PostgreSQL and MySQL
 */
export class SqlNodeExecutor {
  /**
   * Execute SQL query based on node configuration
   */
  static async execute(
    node: ISqlNode,
    variables: Record<string, any>
  ): Promise<SqlExecutorResult> {
    try {
      const { type, host, port, database, user, password, query, setters, dbConfig, timeout } = (node.data as any);

      // Replace variables in query
      const processedQuery = this.replaceVariables(query, variables);

      // Resolve config from both legacy shape and new frontend shape
      const dbTypeRaw = type || database; // frontend uses "database" to store DB type
      const dbType = (dbTypeRaw || "").toString();

      const resolvedHost = host || dbConfig?.host;
      const resolvedPortStr = port || dbConfig?.port || (dbType.toLowerCase() === "mysql" || dbType.toLowerCase() === "mariadb" ? "3306" : "5432");
      const resolvedPort = parseInt(String(resolvedPortStr), 10);
      // If node.data.type exists, node.data.database is likely the DB name; otherwise use dbConfig.databaseName
      const resolvedDatabaseName = type ? database : (dbConfig?.databaseName || database);
      const resolvedUser = user || dbConfig?.username;
      const resolvedPassword = password || dbConfig?.password;

      logger.info(`[SQL] Executando consulta em ${dbType}: ${processedQuery.substring(0, 100)}...`);
      logger.info(`[SQL] Config resolvida -> type=${dbType}, host=${resolvedHost}, port=${resolvedPort}, database=${resolvedDatabaseName}, user=${resolvedUser}`);

      let result: any;

      const typeNorm = dbType.toLowerCase();
      if (typeNorm === "postgresql" || typeNorm === "postgres") {
        result = await this.executePostgreSQL({
          host: resolvedHost,
          port: resolvedPort,
          database: resolvedDatabaseName,
          user: resolvedUser,
          password: resolvedPassword,
          query: processedQuery
        });
      } else if (typeNorm === "mysql" || typeNorm === "mariadb") {
        result = await this.executeMySQL({
          host: resolvedHost,
          port: resolvedPort,
          database: resolvedDatabaseName,
          user: resolvedUser,
          password: resolvedPassword,
          query: processedQuery
        });
      } else {
        throw new Error(`Unsupported database type: ${dbType}`);
      }

      // Process setters - assign results to variables
      if (setters && result.data) {
        this.processSetters(setters, result.data, variables);
      }

      return {
        success: true,
        data: result.data,
        rowCount: result.rowCount
      };

    } catch (error: any) {
      logger.error(`Error executing SQL node: ${error.message}`);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Execute PostgreSQL query
   */
  private static async executePostgreSQL(config: {
    host: string;
    port: number;
    database: string;
    user: string;
    password: string;
    query: string;
  }): Promise<{ data: any; rowCount: number }> {
    const poolConfig: PoolConfig = {
      host: config.host,
      port: config.port,
      database: config.database,
      user: config.user,
      password: config.password,
      max: 1,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000,
    };

    const pool = new Pool(poolConfig);

    try {
      const result = await pool.query(config.query);
      await pool.end();

      return {
        data: result.rows,
        rowCount: result.rowCount || 0
      };
    } catch (error) {
      await pool.end();
      throw error;
    }
  }

  /**
   * Execute MySQL query
   */
  private static async executeMySQL(config: {
    host: string;
    port: number;
    database: string;
    user: string;
    password: string;
    query: string;
  }): Promise<{ data: any; rowCount: number }> {
    const connection = await mysql.createConnection({
      host: config.host,
      port: config.port,
      database: config.database,
      user: config.user,
      password: config.password,
    });

    try {
      const [rows] = await connection.execute(config.query);
      await connection.end();

      const data = Array.isArray(rows) ? rows : [rows];

      return {
        data,
        rowCount: data.length
      };
    } catch (error) {
      await connection.end();
      throw error;
    }
  }

  /**
   * Process setters - assign query results to variables
   * Example: { "userName": "rows[0].name", "userEmail": "rows[0].email" }
   */
  private static processSetters(
    setters: Record<string, string>,
    queryResult: any,
    variables: Record<string, any>
  ): void {
    Object.entries(setters).forEach(([variableName, path]) => {
      try {
        // Simple path evaluation (supports rows[0].field)
        const value = this.evaluatePath(queryResult, path);
        variables[variableName] = value;
        logger.info(`Set variable ${variableName} = ${value}`);
      } catch (error: any) {
        logger.error(`Error setting variable ${variableName}: ${error.message}`);
        variables[variableName] = null;
      }
    });
  }

  /**
   * Evaluate path in object (e.g., "rows[0].name", "response[0].name" or "data.items[0].id")
   */
  private static evaluatePath(obj: any, path: string): any {
    logger.info(`Evaluating SQL path: "${path}" on object: ${JSON.stringify(obj)}`);

    // Normalize incoming path: strip moustache {{ }} and whitespace
    const cleanPath = (path || "").replace(/^\{\{|\}\}$/g, "").trim();
    if (!cleanPath) {
      return obj;
    }

    // Remove chained top-level aliases repeatedly (response/resp/body/data/rows)
    // Supports alias followed by '.' or '[' or end-of-string
    const aliasRegex = /^(response|resp|body|data|rows)(?:\.|\[|$)/;
    let normalized = cleanPath;
    while (aliasRegex.test(normalized)) {
      normalized = normalized.replace(aliasRegex, "");
    }
    // Remove any leading dot left by alias stripping
    normalized = normalized.replace(/^\./, "");

    // If the whole path is just an alias (e.g., "response"), treat as root
    if (/^(response|resp|body|data|rows)$/.test(cleanPath)) {
      normalized = "";
    }

    logger.info(`SQL path normalized: "${normalized}"`);

    // Helper: split a segment into name + optional [index] parts
    const segmentize = (seg: string): (string | number)[] => {
      const parts: (string | number)[] = [];
      const re = /([^\[\]]+)|(\[(\d+)\])/g;
      let match: RegExpExecArray | null;
      while ((match = re.exec(seg)) !== null) {
        if (match[1]) parts.push(match[1]);
        if (match[3]) parts.push(Number(match[3]));
      }
      return parts.length ? parts : [seg];
    };

    const segments: (string | number)[] = normalized
      .split(".")
      .filter(Boolean)
      .flatMap(segmentize);

    // Traverse utility over object/array
    const traverse = (root: any, segs: (string | number)[]): any => {
      let current = root;
      for (const s of segs) {
        if (current === undefined || current === null) return undefined;
        if (typeof s === "number") {
          current = Array.isArray(current) ? current[s] : undefined;
        } else {
          current = current?.[s];
        }
      }
      return current;
    };

    // Try direct path from provided root (SQL result is typically an array of rows)
    let result = traverse(obj, segments);

    // If not found and obj is wrapped under "data" (some drivers), try under data
    if (result === undefined && obj && typeof obj === "object" && "data" in obj) {
      const fallbackSegments: (string | number)[] = ["data", ...segments];
      result = traverse(obj, fallbackSegments);
    }

    logger.info(`SQL path evaluation result: ${JSON.stringify(result)}`);
    return result;
  }

  /**
   * Replace variables in SQL query
   */
  private static replaceVariables(query: string, variables: Record<string, any>): string {
    let result = query;

    Object.entries(variables).forEach(([key, value]) => {
      const placeholder = `{{${key}}}`;
      // Escape single quotes for SQL
      const escapedValue = String(value).replace(/'/g, "''");
      result = result.split(placeholder).join(escapedValue);
    });

    return result;
  }
}

export default SqlNodeExecutor;

