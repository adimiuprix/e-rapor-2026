import { PrismaClient } from "@prisma/client";

declare global {
  var _prismaClient: PrismaClient | undefined;
}

export const prisma =
  global._prismaClient ??
  new PrismaClient({
    datasourceUrl: process.env["DATABASE_URL"],
  });

if (process.env.NODE_ENV !== "production") {
  global._prismaClient = prisma;
}

export const db = prisma;
