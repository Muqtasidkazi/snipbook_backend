import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import type { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import type { ApiSuccess } from './api-contracts';
import type { RequestContext } from './request-context';

@Injectable()
export class ApiResponseInterceptor<T> implements NestInterceptor<
  T,
  ApiSuccess<T>
> {
  intercept(
    context: ExecutionContext,
    next: CallHandler<T>,
  ): Observable<ApiSuccess<T>> {
    const request = context.switchToHttp().getRequest<RequestContext>();

    return next.handle().pipe(
      map((data) => ({
        success: true as const,
        data,
        requestId: request.id,
      })),
    );
  }
}
