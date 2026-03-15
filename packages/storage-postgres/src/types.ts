import type { StorageAdapter } from "emotional-ai";

export type Queryable = {
  query(text: string, params?: unknown[]): Promise<{ rows: unknown[] }>;
  end?(): Promise<void>;
};

export type CreatePostgresStorageOptions = {
  pool?: Queryable;
  connectionString?: string;
  tablePrefix?: string;
};

export type PostgresStorage = StorageAdapter & {
  close(): Promise<void>;
  getTablePrefix(): string;
  getQueryable(): Queryable;
};
