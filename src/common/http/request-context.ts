import type { Request } from 'express';

export interface RequestContext extends Request {
  id: string;
  authUser?: {
    id: string;
    sessionId: string;
  };
  actor?: {
    userId: string;
  };
}
