/**
 * Error logging utility with structured error reporting and analytics integration
 */

import { trackError } from "./analytics";
import { recordError as recordCrashlyticsError } from "@/services/crashlytics";

type ErrorContext = {
  operation: string;
  component?: string;
  data?: Record<string, unknown>;
};

type LogLevel = 'error' | 'warn' | 'info';

/**
 * Logs an error with context information
 * @param error - The error to log
 * @param context - Additional context about the error
 */
export function logError(error: unknown, context: ErrorContext): void {
  const errorMessage = error instanceof Error ? error.message : String(error);
  const errorStack = error instanceof Error ? error.stack : undefined;

  const logEntry = {
    timestamp: new Date().toISOString(),
    level: 'error' as LogLevel,
    message: errorMessage,
    operation: context.operation,
    component: context.component,
    data: context.data,
    stack: errorStack,
  };

  // Log to console with structured format
  console.error(`[ERROR] ${context.operation}:`, {
    message: errorMessage,
    component: context.component,
    data: context.data,
    stack: errorStack,
  });

  // Track error in analytics for monitoring
  trackError(error instanceof Error ? error : new Error(errorMessage), {
    operation: context.operation,
    component: context.component,
    ...context.data,
  });

  // Record error to Crashlytics
  const errorObj = error instanceof Error ? error : new Error(errorMessage);
  recordCrashlyticsError(errorObj, {
    operation: context.operation,
    component: context.component || "Unknown",
  });
}

/**
 * Logs a warning with context information
 * @param message - The warning message
 * @param context - Additional context about the warning
 */
export function logWarning(message: string, context: ErrorContext): void {
  console.warn(`[WARN] ${context.operation}:`, {
    message,
    component: context.component,
    data: context.data,
  });

  // In production, you could send this to a logging service
  // Example: sendToLoggingService({
  //   timestamp: new Date().toISOString(),
  //   level: 'warn',
  //   message,
  //   operation: context.operation,
  //   component: context.component,
  //   data: context.data,
  // });
}

/**
 * Logs informational message with context
 * @param message - The info message
 * @param context - Additional context
 */
export function logInfo(message: string, context: ErrorContext): void {
  console.info(`[INFO] ${context.operation}:`, {
    message,
    component: context.component,
    data: context.data,
  });

  // In production, you could send this to a logging service
  // Example: sendToLoggingService({
  //   timestamp: new Date().toISOString(),
  //   level: 'info',
  //   message,
  //   operation: context.operation,
  //   component: context.component,
  //   data: context.data,
  // });
}
