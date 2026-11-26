/**
 * Enhanced error handling utilities for GYO-AGENTS
 */

export class RelayError extends Error {
    constructor(
        message: string,
        public readonly code: string,
        public readonly details?: Record<string, unknown>,
        public readonly recoverable: boolean = false
    ) {
        super(message);
        this.name = 'RelayError';
    }

    toJSON() {
        return {
            name: this.name,
            message: this.message,
            code: this.code,
            details: this.details,
            recoverable: this.recoverable,
        };
    }
}

export const ErrorCodes = {
    // Handoff errors
    HANDOFF_NOT_FOUND: 'HANDOFF_NOT_FOUND',
    HANDOFF_ALREADY_EXISTS: 'HANDOFF_ALREADY_EXISTS',

    // Lease errors
    LEASE_EXPIRED: 'LEASE_EXPIRED',
    LEASE_OWNED_BY_OTHER: 'LEASE_OWNED_BY_OTHER',
    LEASE_NOT_FOUND: 'LEASE_NOT_FOUND',

    // State errors
    STORE_LOCKED: 'STORE_LOCKED',
    STORE_CORRUPTED: 'STORE_CORRUPTED',
    INVALID_STATE_TRANSITION: 'INVALID_STATE_TRANSITION',

    // Verification errors
    VERIFICATION_RUNNING: 'VERIFICATION_RUNNING',
    VERIFICATION_FAILED: 'VERIFICATION_FAILED',
    SNAPSHOT_TOO_LARGE: 'SNAPSHOT_TOO_LARGE',

    // Git errors
    GIT_NOT_REPOSITORY: 'GIT_NOT_REPOSITORY',
    GIT_DIRTY_WORKING_TREE: 'GIT_DIRTY_WORKING_TREE',
    GIT_OPERATION_FAILED: 'GIT_OPERATION_FAILED',

    // Story errors
    STORY_NOT_FOUND: 'STORY_NOT_FOUND',
    STORY_CYCLE_DETECTED: 'STORY_CYCLE_DETECTED',
    STORY_DEPENDENCIES_NOT_MET: 'STORY_DEPENDENCIES_NOT_MET',

    // Check errors
    CHECK_TIMEOUT: 'CHECK_TIMEOUT',
    CHECK_FAILED: 'CHECK_FAILED',
    CHECK_INVALID_CONFIG: 'CHECK_INVALID_CONFIG',

    // General errors
    INVALID_INPUT: 'INVALID_INPUT',
    PERMISSION_DENIED: 'PERMISSION_DENIED',
    RESOURCE_EXHAUSTED: 'RESOURCE_EXHAUSTED',
} as const;

export type ErrorCode = typeof ErrorCodes[keyof typeof ErrorCodes];

/**
 * Retry with exponential backoff
 */
export async function retryWithBackoff<T>(
    fn: () => Promise<T>,
    options: {
        maxRetries?: number;
        initialDelayMs?: number;
        maxDelayMs?: number;
        backoffMultiplier?: number;
        shouldRetry?: (error: Error) => boolean;
    } = {}
): Promise<T> {
    const {
        maxRetries = 3,
        initialDelayMs = 100,
        maxDelayMs = 5000,
        backoffMultiplier = 2,
        shouldRetry = () => true,
    } = options;

    let lastError: Error;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
        try {
            return await fn();
        } catch (error) {
            lastError = error instanceof Error ? error : new Error(String(error));

            if (attempt === maxRetries || !shouldRetry(lastError)) {
                throw lastError;
            }

            const delay = Math.min(
                initialDelayMs * Math.pow(backoffMultiplier, attempt),
                maxDelayMs
            );

            await new Promise(resolve => setTimeout(resolve, delay));
        }
    }

    throw lastError!;
}

/**
 * Check if error is retryable (transient failure)
 */
export function isRetryableError(error: Error): boolean {
    if (error instanceof RelayError) {
        return error.recoverable;
    }

    const message = error.message.toLowerCase();

    // Network/IO errors are typically retryable
    const retryablePatterns = [
        'econnreset',
        'econnrefused',
        'etimedout',
        'enotfound',
        'network',
        'lock',
        'busy',
        'temporary',
    ];

    return retryablePatterns.some(pattern => message.includes(pattern));
}

/**
 * Redact sensitive information from text
 */
export function redactSensitive(text: string): string {
    return text
        // JWT tokens
        .replace(/eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/g, '[REDACTED_JWT]')
        // API keys (common patterns)
        .replace(/\b[A-Za-z0-9]{32,}\b/g, match => {
            if (/^[A-Za-z0-9_-]{20,}$/.test(match)) {
                return '[REDACTED_KEY]';
            }
            return match;
        })
        // Passwords in URLs
        .replace(/(https?:\/\/[^:]+:)([^@]+)(@)/g, '$1[REDACTED]$3')
        // Environment variable assignments
        .replace(/(PASSWORD|SECRET|TOKEN|KEY|CREDENTIAL)=(['"]?)([^\s'"]+)\2/gi, '$1=$2[REDACTED]$2')
        // Email addresses (optional, may want to keep these)
        // .replace(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g, '[REDACTED_EMAIL]')
        ;
}

/**
 * Validate and clean user input
 */
export function sanitizeInput(input: unknown, maxLength: number = 8000): string {
    if (typeof input !== 'string') {
        throw new RelayError(
            'Input must be a string',
            ErrorCodes.INVALID_INPUT,
            { receivedType: typeof input }
        );
    }

    const trimmed = input.trim();

    if (trimmed.length === 0) {
        throw new RelayError(
            'Input cannot be empty',
            ErrorCodes.INVALID_INPUT
        );
    }

    if (trimmed.length > maxLength) {
        throw new RelayError(
            `Input exceeds maximum length of ${maxLength} characters`,
            ErrorCodes.INVALID_INPUT,
            { length: trimmed.length, maxLength }
        );
    }

    return trimmed;
}

/**
 * Create user-friendly error message with fix suggestions
 */
export function enhanceErrorMessage(error: Error, context?: string): string {
    let message = error.message;

    if (error instanceof RelayError) {
        const suggestions: string[] = [];

        switch (error.code) {
            case ErrorCodes.LEASE_EXPIRED:
                suggestions.push('Claim the handoff again to get a fresh lease.');
                break;
            case ErrorCodes.STORE_LOCKED:
                suggestions.push('Wait for other operations to complete, or check for abandoned lock files.');
                break;
            case ErrorCodes.VERIFICATION_RUNNING:
                suggestions.push('Wait for verification to finish, or check if the process is stuck.');
                break;
            case ErrorCodes.GIT_DIRTY_WORKING_TREE:
                suggestions.push('Commit or stash your changes before creating a handoff.');
                break;
            case ErrorCodes.STORY_DEPENDENCIES_NOT_MET:
                suggestions.push('Complete prerequisite stories before claiming this one.');
                break;
        }

        if (suggestions.length > 0) {
            message += '\n\nSuggestions:\n' + suggestions.map(s => `  - ${s}`).join('\n');
        }

        if (error.details) {
            message += '\n\nDetails: ' + JSON.stringify(error.details, null, 2);
        }
    }

    if (context) {
        message = `${context}: ${message}`;
    }

    return message;
}

/**
 * Circuit breaker for external operations
 */
export class CircuitBreaker {
    private failures = 0;
    private lastFailureTime = 0;
    private state: 'closed' | 'open' | 'half-open' = 'closed';

    constructor(
        private readonly threshold: number = 5,
        private readonly timeoutMs: number = 60000,
        private readonly resetTimeMs: number = 30000
    ) {}

    async execute<T>(fn: () => Promise<T>): Promise<T> {
        if (this.state === 'open') {
            if (Date.now() - this.lastFailureTime > this.resetTimeMs) {
                this.state = 'half-open';
            } else {
                throw new RelayError(
                    'Circuit breaker is open due to repeated failures',
                    ErrorCodes.RESOURCE_EXHAUSTED,
                    {
                        failures: this.failures,
                        resetIn: this.resetTimeMs - (Date.now() - this.lastFailureTime)
                    },
                    true
                );
            }
        }

        try {
            const result = await Promise.race([
                fn(),
                new Promise<never>((_, reject) =>
                    setTimeout(() => reject(new Error('Operation timeout')), this.timeoutMs)
                )
            ]);

            if (this.state === 'half-open') {
                this.reset();
            }

            return result;
        } catch (error) {
            this.recordFailure();
            throw error;
        }
    }

    private recordFailure() {
        this.failures++;
        this.lastFailureTime = Date.now();

        if (this.failures >= this.threshold) {
            this.state = 'open';
        }
    }

    private reset() {
        this.failures = 0;
        this.state = 'closed';
    }

    getState() {
        return {
            state: this.state,
            failures: this.failures,
            lastFailureTime: this.lastFailureTime,
        };
    }
}
