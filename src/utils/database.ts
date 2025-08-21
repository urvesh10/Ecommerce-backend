import * as mysql from 'mysql';
import pool from '../config/database';

export interface QueryResult<T = any> {
  data: T;
  error?: mysql.MysqlError;
}

export const executeQuery = <T = any>(query: string, params?: any[]): Promise<QueryResult<T>> => {
  return new Promise((resolve) => {
    pool.query(query, params, (error: mysql.MysqlError | null, results: T) => {
      if (error) {
        resolve({ data: null as T, error });
      } else {
        resolve({ data: results });
      }
    });
  });
};

export const executeTransaction = (queries: Array<{ query: string; params?: any[] }>): Promise<QueryResult> => {
  return new Promise((resolve) => {
    pool.getConnection((err: mysql.MysqlError | null, connection: mysql.PoolConnection) => {
      if (err) {
        resolve({ data: null, error: err });
        return;
      }

      connection.beginTransaction((err: mysql.MysqlError | null) => {
        if (err) {
          connection.release();
          resolve({ data: null, error: err });
          return;
        }

        let completed = 0;
        const total = queries.length;
        const results: any[] = [];

        queries.forEach(({ query, params }, index) => {
          connection.query(query, params, (err: mysql.MysqlError | null, result: any) => {
            if (err) {
              connection.rollback(() => {
                connection.release();
                resolve({ data: null, error: err });
              });
              return;
            }

            results[index] = result;
            completed++;

            if (completed === total) {
              connection.commit((err: mysql.MysqlError | null) => {
                if (err) {
                  connection.rollback(() => {
                    connection.release();
                    resolve({ data: null, error: err });
                  });
                  return;
                }

                connection.release();
                resolve({ data: results });
              });
            }
          });
        });
      });
    });
  });
};

export const getConnection = (): Promise<mysql.PoolConnection> => {
  return new Promise((resolve, reject) => {
    pool.getConnection((err: mysql.MysqlError | null, connection: mysql.PoolConnection) => {
      if (err) {
        reject(err);
      } else {
        resolve(connection);
      }
    });
  });
};
