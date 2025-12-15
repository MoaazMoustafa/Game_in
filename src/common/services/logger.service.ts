import { Injectable, LoggerService as NestLoggerService } from '@nestjs/common';

@Injectable()
export class LoggerService implements NestLoggerService {
  log(message: string, context?: string) {
    const timestamp = new Date().toISOString();
    console.log(`[${timestamp}] [INFO] [${context || 'Application'}] ${message}`);
  }

  error(message: string, trace?: string, context?: string) {
    const timestamp = new Date().toISOString();
    console.error(
      `[${timestamp}] [ERROR] [${context || 'Application'}] ${message}`,
    );
    if (trace) {
      console.error(`[${timestamp}] [TRACE] ${trace}`);
    }
  }

  warn(message: string, context?: string) {
    const timestamp = new Date().toISOString();
    console.warn(`[${timestamp}] [WARN] [${context || 'Application'}] ${message}`);
  }

  debug(message: string, context?: string) {
    if (process.env.NODE_ENV === 'development') {
      const timestamp = new Date().toISOString();
      console.debug(
        `[${timestamp}] [DEBUG] [${context || 'Application'}] ${message}`,
      );
    }
  }

  verbose(message: string, context?: string) {
    if (process.env.NODE_ENV === 'development') {
      const timestamp = new Date().toISOString();
      console.log(
        `[${timestamp}] [VERBOSE] [${context || 'Application'}] ${message}`,
      );
    }
  }
}

