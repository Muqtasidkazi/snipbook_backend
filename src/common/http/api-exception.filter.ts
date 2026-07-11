import {
  ArgumentsHost,
  Catch,
  HttpException,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import type { Response } from 'express';
import type { ApiFailure } from './api-contracts';
import type { RequestContext } from './request-context';

const errorCodes: Partial<Record<number, string>> = {
  [HttpStatus.BAD_REQUEST]: 'VALIDATION_ERROR',
  [HttpStatus.UNAUTHORIZED]: 'UNAUTHORIZED',
  [HttpStatus.FORBIDDEN]: 'FORBIDDEN',
  [HttpStatus.NOT_FOUND]: 'NOT_FOUND',
  [HttpStatus.CONFLICT]: 'CONFLICT',
  [HttpStatus.TOO_MANY_REQUESTS]: 'RATE_LIMITED',
};

@Injectable()
@Catch()
export class ApiExceptionFilter {
  constructor(private readonly adapterHost: HttpAdapterHost) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const context = host.switchToHttp();
    const request = context.getRequest<RequestContext>();
    const response = context.getResponse<Response>();
    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;
    const exceptionResponse =
      exception instanceof HttpException ? exception.getResponse() : undefined;
    const structured =
      typeof exceptionResponse === 'object' && exceptionResponse !== null
        ? (exceptionResponse as Record<string, unknown>)
        : undefined;
    const customCode =
      typeof structured?.code === 'string' ? structured.code : undefined;
    const customMessage =
      typeof structured?.message === 'string' ? structured.message : undefined;
    const details = customCode ? structured?.details : structured;

    const body: ApiFailure = {
      success: false,
      error: {
        code: customCode ?? errorCodes[status] ?? 'INTERNAL_ERROR',
        message:
          customMessage ??
          (status === 500
            ? 'An unexpected error occurred.'
            : 'The request could not be completed.'),
        ...(details ? { details } : {}),
      },
      requestId: request.id,
    };

    this.adapterHost.httpAdapter.reply(response, body, status);
  }
}
