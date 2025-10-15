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
      const { type, host, port, database, user, password, query, setters } = node.data;

      // Replace variables in query
      const processedQuery = this.replaceVariables(query, variables);

      logger.info(`Executing SQL query on ${type}: ${processedQuery.substring(0, 100)}...`);

      let result: any;

      if (type === "PostgreSQL") {
        result = await this.executePostgreSQL({
          host,
          port: parseInt(port, 10),
          database,
          user,
          password,
          query: processedQuery
        });
      } else if (type === "MySQL") {
        result = await this.executeMySQL({
          host,
          port: parseInt(port, 10),
          database,
          user,
          password,
          query: processedQuery
        });
      } else {
        throw new Error(`Unsupported database type: ${type}`);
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
   * Evaluate path in object (e.g., "rows[0].name")
   */
  private static evaluatePath(obj: any, path: string): any {
    // Replace "rows" with actual data
    const normalizedPath = path.replace(/^rows/, "");
    
    if (!normalizedPath || normalizedPath === "") {
      return obj;
    }

    // Simple implementation for common cases
    // Example: "[0].name" or "[0]['name']"
    const arrayMatch = normalizedPath.match(/^\[(\d+)\]\.(\w+)$/);
    if (arrayMatch) {
      const index = parseInt(arrayMatch[1], 10);
      const field = arrayMatch[2];
      return obj[index]?.[field];
    }

    // Fallback: try direct access
    try {
      return eval(`obj${normalizedPath}`);
    } catch {
      return null;
    }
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

