import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { RequestContext } from '../../../common/http/request-context';

export interface AuthenticatedUser {
  id: string;
  sessionId: string;
}

export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): AuthenticatedUser => {
    const request = context.switchToHttp().getRequest<RequestContext>();
    if (!request.authUser)
      throw new Error('Authenticated user is unavailable.');
    return request.authUser;
  },
);
