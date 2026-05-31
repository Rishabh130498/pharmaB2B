import { PrismaClient } from '@prisma/client';

declare global {
  var prisma: PrismaClient | undefined;
}

export const prisma =
  global.prisma ||
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['query', 'info', 'warn', 'error'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') {
  global.prisma = prisma;
}

// Graceful shutdown on process exit
const disconnectDb = async () => {
  try {
    await prisma.$disconnect();
    console.log('Disconnected Prisma Client successfully.');
  } catch (error) {
    console.error('Error disconnecting Prisma Client:', error);
  }
};

process.on('SIGINT', async () => {
  await disconnectDb();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  await disconnectDb();
  process.exit(0);
});

process.on('beforeExit', async () => {
  await disconnectDb();
});
