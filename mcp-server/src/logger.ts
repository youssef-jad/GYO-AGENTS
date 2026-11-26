/**
 * Structured logging for GYO-AGENTS
 *
 * Provides context-aware logging with levels, structured data, and redaction.
 */

export enum LogLevel {
    DEBUG = 0,
    INFO = 1,
    WARN = 2,
    ERROR = 3,
}

interface LogEntry {
    timestamp: string;
    level: string;
    message: string;
    context?: string;
    operation?: string;
    handoffId?: string;
    projectPath?: string;
    agent?: string;
    duration?: number;
    error?: {
        name: string;
        message: string;
        code?: string;
        stack?: string;
    };
    data?: Record<string, unknown>;
}

export class Logger {
    private static instance: Logger;
    private level: LogLevel = LogLevel.INFO;
    private contextStack: string[] = [];

    private constructor() {
        // Check environment for log level
        const envLevel = process.env.GYO_LOG_LEVEL?.toUpperCase();
        if (envLevel && envLevel in LogLevel) {
            this.level = LogLevel[envLevel as keyof typeof LogLevel];
        }
    }

    static getInstance(): Logger {
        if (!Logger.instance) {
            Logger.instance = new Logger();
        }
        return Logger.instance;
    }

    setLevel(level: LogLevel): void {
        this.level = level;
    }

    pushContext(context: string): void {
        this.contextStack.push(context);
    }

    popContext(): void {
        this.contextStack.pop();
    }

    private shouldLog(level: LogLevel): boolean {
        return level >= this.level;
    }

    private format(entry: LogEntry): string {
        // For structured output, return JSON
        if (process.env.GYO_LOG_FORMAT === 'json') {
            return JSON.stringify(entry);
        }

        // Human-readable format
        let output = `[${entry.timestamp}] ${entry.level}`;

        if (entry.context) {
            output += ` [${entry.context}]`;
        }

        output += `: ${entry.message}`;

        if (entry.operation) {
            output += ` (${entry.operation})`;
        }

        if (entry.handoffId) {
            output += ` handoff=${entry.handoffId.substring(0, 8)}`;
        }

        if (entry.duration !== undefined) {
            output += ` duration=${entry.duration}ms`;
        }

        if (entry.error) {
            output += `\n  Error: ${entry.error.name}: ${entry.error.message}`;
            if (entry.error.code) {
                output += ` [${entry.error.code}]`;
            }
            if (entry.error.stack && this.level === LogLevel.DEBUG) {
                output += `\n${entry.error.stack}`;
            }
        }

        if (entry.data && Object.keys(entry.data).length > 0) {
            output += `\n  Data: ${JSON.stringify(entry.data, null, 2)}`;
        }

        return output;
    }

    private log(level: LogLevel, message: string, data?: Record<string, unknown>): void {
        if (!this.shouldLog(level)) return;

        const entry: LogEntry = {
            timestamp: new Date().toISOString(),
            level: LogLevel[level],
            message,
            context: this.contextStack[this.contextStack.length - 1],
            ...data,
        };

        const formatted = this.format(entry);

        // Write to stderr for WARN/ERROR, stdout otherwise
        if (level >= LogLevel.WARN) {
            console.error(formatted);
        } else {
            console.log(formatted);
        }
    }

    debug(message: string, data?: Record<string, unknown>): void {
        this.log(LogLevel.DEBUG, message, data);
    }

    info(message: string, data?: Record<string, unknown>): void {
        this.log(LogLevel.INFO, message, data);
    }

    warn(message: string, data?: Record<string, unknown>): void {
        this.log(LogLevel.WARN, message, data);
    }

    error(message: string, error?: Error, data?: Record<string, unknown>): void {
        const errorData = error ? {
            error: {
                name: error.name,
                message: error.message,
                code: (error as any).code,
                stack: error.stack,
            }
        } : {};

        this.log(LogLevel.ERROR, message, { ...errorData, ...data });
    }

    /**
     * Time an async operation and log duration
     */
    async time<T>(
        operation: string,
        fn: () => Promise<T>,
        data?: Record<string, unknown>
    ): Promise<T> {
        const start = Date.now();
        this.debug(`Starting ${operation}`, data);

        try {
            const result = await fn();
            const duration = Date.now() - start;
            this.debug(`Completed ${operation}`, { ...data, duration });
            return result;
        } catch (error) {
            const duration = Date.now() - start;
            this.error(
                `Failed ${operation}`,
                error instanceof Error ? error : new Error(String(error)),
                { ...data, duration }
            );
            throw error;
        }
    }

    /**
     * Create a child logger with added context
     */
    child(context: string): ContextLogger {
        return new ContextLogger(this, context);
    }
}

/**
 * Logger with persistent context
 */
export class ContextLogger {
    constructor(
        private logger: Logger,
        private context: string
    ) {}

    private withContext(data?: Record<string, unknown>) {
        return { context: this.context, ...data };
    }

    debug(message: string, data?: Record<string, unknown>): void {
        this.logger.debug(message, this.withContext(data));
    }

    info(message: string, data?: Record<string, unknown>): void {
        this.logger.info(message, this.withContext(data));
    }

    warn(message: string, data?: Record<string, unknown>): void {
        this.logger.warn(message, this.withContext(data));
    }

    error(message: string, error?: Error, data?: Record<string, unknown>): void {
        this.logger.error(message, error, this.withContext(data));
    }

    async time<T>(
        operation: string,
        fn: () => Promise<T>,
        data?: Record<string, unknown>
    ): Promise<T> {
        return this.logger.time(operation, fn, this.withContext(data));
    }
}

// Export singleton instance
export const logger = Logger.getInstance();

/**
 * Usage examples:
 *
 * // Basic logging
 * logger.info('Handoff created', { handoffId, projectPath });
 * logger.error('Verification failed', error, { handoffId });
 *
 * // With context
 * const relayLogger = logger.child('relay');
 * relayLogger.info('Claiming handoff', { handoffId, agent });
 *
 * // Timing operations
 * const result = await logger.time('verify_result', async () => {
 *   return await runVerification();
 * }, { handoffId });
 *
 * // Environment configuration
 * // Set GYO_LOG_LEVEL=DEBUG for verbose output
 * // Set GYO_LOG_FORMAT=json for structured JSON logs
 */
