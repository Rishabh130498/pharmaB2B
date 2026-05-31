import app from './app';

const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, () => {
  console.log(`===============================================`);
  console.log(`   Pharma B2B Backend API listening on port ${PORT}   `);
  console.log(`   Environment: ${process.env.NODE_ENV || 'development'}       `);
  console.log(`===============================================`);
});

// Handle uncaught exceptions and unhandled rejections
process.on('uncaughtException', (error) => {
  console.error('CRITICAL: Uncaught Exception thrown:', error);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('CRITICAL: Unhandled Promise Rejection at:', promise, 'reason:', reason);
});
