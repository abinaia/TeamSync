import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Response } from 'express';

interface ErrorResponse {
  statusCode: number;
  message: string;
  error?: string;
  timestamp?: string;
  path?: string;
}

/**
 * ARCHITECTURE DECISION: Global Exception Filter
 * 
 * All errors flow through this filter to ensure consistent response shape across the API.
 * This prevents different modules from returning different error formats and makes it
 * easier for clients (web, mobile) to handle errors uniformly.
 * 
 * Error Shape:
 * {
 *   statusCode: number,
 *   message: string,
 *   error?: string (for 4xx errors),
 *   timestamp: ISO string
 *   path: request path
 * }
 */
@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest();

    let errorResponse: ErrorResponse;
    let statusCode = HttpStatus.INTERNAL_SERVER_ERROR;

    if (exception instanceof HttpException) {
      statusCode = exception.getStatus();
      const exceptionResponse = exception.getResponse() as any;

      errorResponse = {
        statusCode,
        message: exceptionResponse.message || exception.message,
        error: exceptionResponse.error,
        timestamp: new Date().toISOString(),
        path: request.url,
      };
    } else if (exception instanceof Error) {
      this.logger.error(exception.message, exception.stack);

      errorResponse = {
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        message: 'Internal server error',
        timestamp: new Date().toISOString(),
        path: request.url,
      };
    } else {
      this.logger.error('Unknown error', exception);

      errorResponse = {
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        message: 'An unexpected error occurred',
        timestamp: new Date().toISOString(),
        path: request.url,
      };
    }

    response.status(statusCode).json(errorResponse);
  }
}
