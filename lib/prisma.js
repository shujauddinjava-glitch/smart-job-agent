
import { PrismaClient } from "../src/generated/prisma";

const globalforprisma = globalThis;

export const prisma =
    globalforprisma.prisma || new PrismaClient();

if (process.env.NODE_ENV !== 'production') {
    globalforprisma.prisma = prisma;
}