type LogLevel = 'DEBUG' | 'INFO' | 'WARN' | 'ERROR';

class Logger {
  private isDev = __DEV__;

  private formatMessage(level: LogLevel, message: string, meta?: any): string {
    const timestamp = new Date().toISOString();
    const metaStr = meta ? ` | Meta: ${this.safeStringify(meta)}` : '';
    return `[${timestamp}] [${level}] ${message}${metaStr}`;
  }

  private safeStringify(obj: any): string {
    try {
      if (typeof obj === 'string') return obj;
      if (obj instanceof Error) {
        return JSON.stringify({
          name: obj.name,
          message: obj.message,
          stack: obj.stack,
        });
      }
      // Simple custom replacer to prevent circular reference errors
      const seen = new WeakSet();
      return JSON.stringify(obj, (key, value) => {
        if (typeof value === 'object' && value !== null) {
          if (seen.has(value)) {
            return '[Circular]';
          }
          seen.add(value);
        }
        return value;
      });
    } catch (e) {
      return '[Serialization Error]';
    }
  }

  public debug(message: string, meta?: any): void {
    if (this.isDev) {
      console.log(this.formatMessage('DEBUG', message, meta));
    }
  }

  public info(message: string, meta?: any): void {
    if (this.isDev) {
      console.info(this.formatMessage('INFO', message, meta));
    }
  }

  public warn(message: string, meta?: any): void {
    // In production, warnings can be uploaded to remote telemetry
    console.warn(this.formatMessage('WARN', message, meta));
  }

  public error(message: string, error?: any, meta?: any): void {
    // In production, errors are uploaded to crash reporters (like Sentry/Crashlytics)
    // Simplify error logging to console to prevent LogBox regex stack overflow on Hermes
    let sanitizedError = error;
    if (error instanceof Error) {
      sanitizedError = {
        name: error.name,
        message: error.message,
        stack: error.stack ? error.stack.split('\n').slice(0, 10).join('\n') : undefined,
      };
    } else if (error && typeof error === 'object') {
      sanitizedError = {
        message: error.message || 'Unknown object error',
        code: error.code,
        status: error.status || error.response?.status,
      };
    }

    const combinedMeta = {
      ...(meta || {}),
      error: sanitizedError,
    };
    console.error(this.formatMessage('ERROR', message, combinedMeta));
  }
}

export const logger = new Logger();
