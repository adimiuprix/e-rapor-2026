import fs from "node:fs";
import path from "node:path";
import dotenv from "dotenv";
import { PrismaClient } from "@prisma/client";
import { createMockPrismaClient } from "./mock-prisma.ts";

declare global {
  var _prismaClient: PrismaClient | undefined;
  var _prismaUrl: string | undefined;
  var _mockPrismaClient: PrismaClient | undefined;
  var _prismaMockWarned: boolean | undefined;
}

const ENV_URL_KEYS = [
  "DATABASE_URL",
  "SUPABASE_DB_URL",
  "POSTGRES_PRISMA_URL",
  "POSTGRES_URL",
] as const;

function readEnvFileDatabaseUrl(): string {
  try {
    const envPath = path.resolve(process.cwd(), ".env");
    if (fs.existsSync(envPath)) {
      const parsed = dotenv.parse(fs.readFileSync(envPath));
      for (const key of ENV_URL_KEYS) {
        const val = parsed[key]?.trim();
        if (val) return val;
      }
    }
  } catch {
    // Ignore .env read errors
  }
  return "";
}

function readProcessEnvDatabaseUrl(): string {
  for (const key of ENV_URL_KEYS) {
    const val = process.env[key]?.trim();
    if (val) return val;
  }
  return "";
}

export function resolveDatabaseUrl(): string {
  const isProd = process.env.NODE_ENV === "production";
  if (isProd) {
    const prodUrl = readProcessEnvDatabaseUrl() || readEnvFileDatabaseUrl();
    if (prodUrl) {
      process.env["DATABASE_URL"] = prodUrl;
      return prodUrl;
    }
    return "";
  }

  const devUrl = readEnvFileDatabaseUrl() || readProcessEnvDatabaseUrl();
  if (devUrl) {
    process.env["DATABASE_URL"] = devUrl;
    return devUrl;
  }
  return "";
}

export function isDatabaseConfigured(): boolean {
  return resolveDatabaseUrl().length > 0;
}

function getMockClient(): PrismaClient {
  if (!global._prismaMockWarned) {
    global._prismaMockWarned = true;
    console.warn(
      "[e-Raport] DATABASE_URL belum dikonfigurasi — menggunakan penyimpanan sementara lokal (dev only)."
    );
  }
  if (!global._mockPrismaClient) {
    global._mockPrismaClient = createMockPrismaClient();
  }
  return global._mockPrismaClient;
}

function getActiveClient(): PrismaClient {
  const url = resolveDatabaseUrl();

  if (!url) {
    if (process.env.NODE_ENV === "production") {
      throw new Error(
        "DATABASE_URL belum dikonfigurasi pada mode publish. Tambahkan variabel lingkungan DATABASE_URL Supabase agar mode publish menggunakan database cloud yang sama dengan mode dev."
      );
    }
    return getMockClient();
  }

  if (global._prismaUrl !== url) {
    global._prismaUrl = url;
    if (global._prismaClient) {
      void global._prismaClient.$disconnect().catch(() => undefined);
      global._prismaClient = undefined;
    }
  }

  if (!global._prismaClient) {
    global._prismaClient = new PrismaClient({ datasourceUrl: url });
  }

  return global._prismaClient;
}

export const prisma: PrismaClient = new Proxy({} as PrismaClient, {
  get(_, prop: string) {
    if (prop === "$transaction") {
      return async (fn: unknown) => {
        const client = getActiveClient();
        return (client.$transaction as (arg: unknown) => Promise<unknown>)(fn);
      };
    }

    if (prop === "$connect" || prop === "$disconnect") {
      return async () => {
        const url = resolveDatabaseUrl();
        if (!url) return undefined;
        const client = getActiveClient();
        return (client[prop] as () => Promise<void>)();
      };
    }

    return new Proxy(
      {},
      {
        get(_, method: string) {
          return async (...args: unknown[]) => {
            const client = getActiveClient();
            const delegate = (
              client as unknown as Record<
                string,
                Record<string, (...a: unknown[]) => Promise<unknown>>
              >
            )[prop];
            return delegate[method](...args);
          };
        },
      }
    );
  },
});

export const db = prisma;
