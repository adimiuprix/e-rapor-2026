import fs from "node:fs";
import path from "node:path";
import dotenv from "dotenv";
import { Prisma, PrismaClient } from "@prisma/client";
import { createMockPrismaClient } from "./mock-prisma.ts";

declare global {
  var _prismaClient: PrismaClient | undefined;
  var _prismaUrl: string | undefined;
  var _mockPrismaClient: PrismaClient | undefined;
  var _prismaUseMock: boolean | undefined;
  var _prismaFallbackWarned: boolean | undefined;
}

function resolveDatabaseUrl(): string {
  try {
    const envPath = path.resolve(process.cwd(), ".env");
    if (fs.existsSync(envPath)) {
      const parsed = dotenv.parse(fs.readFileSync(envPath));
      const fileUrl = parsed.DATABASE_URL?.trim();
      if (fileUrl) {
        process.env["DATABASE_URL"] = fileUrl;
        return fileUrl;
      }
    }
  } catch {
    // Ignore .env read errors and fall back to process.env
  }
  return process.env["DATABASE_URL"]?.trim() ?? "";
}

function getMockClient(): PrismaClient {
  if (!global._mockPrismaClient) {
    global._mockPrismaClient = createMockPrismaClient();
  }
  return global._mockPrismaClient;
}

function getRealClient(): PrismaClient | null {
  const url = resolveDatabaseUrl();
  if (!url) {
    global._prismaUseMock = true;
    return null;
  }

  if (global._prismaUrl !== url) {
    global._prismaUrl = url;
    global._prismaUseMock = false;
    global._prismaFallbackWarned = false;
    if (global._prismaClient) {
      void global._prismaClient.$disconnect().catch(() => undefined);
      global._prismaClient = undefined;
    }
  }

  if (global._prismaUseMock) return null;

  if (!global._prismaClient) {
    try {
      global._prismaClient = new PrismaClient({ datasourceUrl: url });
    } catch (error) {
      warnFallback(error);
      global._prismaUseMock = true;
      return null;
    }
  }
  return global._prismaClient;
}

function isConnectionOrInitError(error: unknown): boolean {
  if (
    error instanceof Prisma.PrismaClientInitializationError ||
    error instanceof Prisma.PrismaClientRustPanicError
  ) {
    return true;
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    return /^P1\d{3}$/.test(error.code);
  }
  if (error instanceof Error) {
    return /PrismaClientInitializationError|Authentication failed against database|Can't reach database server|Environment variable not found: DATABASE_URL/i.test(
      error.message
    );
  }
  return false;
}

function warnFallback(error: unknown) {
  if (global._prismaFallbackWarned) return;
  global._prismaFallbackWarned = true;
  const reason =
    error instanceof Error ? error.message.split("\n")[0] : String(error);
  console.warn(
    `[AI Studio] PostgreSQL unavailable (${reason}) — using in-memory store`
  );
}

function createResilientDelegate(prop: string) {
  return new Proxy(
    {},
    {
      get(_, method: string) {
        return async (...args: unknown[]) => {
          const real = getRealClient();
          const mock = getMockClient();
          if (!real) {
            const mockDelegate = (
              mock as unknown as Record<
                string,
                Record<string, (...a: unknown[]) => Promise<unknown>>
              >
            )[prop];
            return mockDelegate[method](...args);
          }
          try {
            const realDelegate = (
              real as unknown as Record<
                string,
                Record<string, (...a: unknown[]) => Promise<unknown>>
              >
            )[prop];
            return await realDelegate[method](...args);
          } catch (error) {
            if (isConnectionOrInitError(error)) {
              warnFallback(error);
              global._prismaUseMock = true;
              const mockDelegate = (
                mock as unknown as Record<
                  string,
                  Record<string, (...a: unknown[]) => Promise<unknown>>
                >
              )[prop];
              return mockDelegate[method](...args);
            }
            throw error;
          }
        };
      },
    }
  );
}

export const prisma: PrismaClient = new Proxy({} as PrismaClient, {
  get(_, prop: string) {
    if (prop === "$transaction") {
      return async (fn: unknown) => {
        const real = getRealClient();
        const mock = getMockClient();
        if (!real) {
          return (mock.$transaction as (arg: unknown) => Promise<unknown>)(fn);
        }
        try {
          return await (real.$transaction as (arg: unknown) => Promise<unknown>)(
            fn
          );
        } catch (error) {
          if (isConnectionOrInitError(error)) {
            warnFallback(error);
            global._prismaUseMock = true;
            return (mock.$transaction as (arg: unknown) => Promise<unknown>)(
              fn
            );
          }
          throw error;
        }
      };
    }

    if (prop === "$connect" || prop === "$disconnect") {
      return async () => {
        const real = getRealClient();
        if (!real) return undefined;
        try {
          return await (real[prop] as () => Promise<void>)();
        } catch (error) {
          if (isConnectionOrInitError(error)) {
            warnFallback(error);
            global._prismaUseMock = true;
            return undefined;
          }
          throw error;
        }
      };
    }

    return createResilientDelegate(prop);
  },
});

export const db = prisma;
