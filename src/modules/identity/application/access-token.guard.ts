import {
  CanActivate,
  ExecutionContext,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { ApiHttpException } from '../../../common/http/api-http.exception';
import type { RequestContext } from '../../../common/http/request-context';
import type { AppEnvironment } from '../../../config/environment';
import { IdentityService } from './identity.service';

interface AccessClaims {
  sub: string;
  sid: string;
  av: number;
  type: 'access';
}

@Injectable()
export class AccessTokenGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly config: ConfigService<AppEnvironment, true>,
    private readonly identity: IdentityService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<RequestContext>();
    const authorization = request.headers.authorization;
    const token = authorization?.startsWith('Bearer ')
      ? authorization.slice(7)
      : undefined;
    if (!token) this.unauthorized();

    try {
      const claims = await this.jwt.verifyAsync<AccessClaims>(token, {
        secret: this.config.get('JWT_ACCESS_SECRET', { infer: true }),
      });
      if (claims.type !== 'access') this.unauthorized();
      await this.identity.validateAccessToken(claims);
      request.authUser = { id: claims.sub, sessionId: claims.sid };
      return true;
    } catch (error) {
      if (error instanceof ApiHttpException) throw error;
      this.unauthorized();
    }
  }

  private unauthorized(): never {
    throw new ApiHttpException(
      HttpStatus.UNAUTHORIZED,
      'AUTH_SESSION_REVOKED',
      'A valid session is required.',
    );
  }
}
