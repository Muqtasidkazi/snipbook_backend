import type { Request } from 'express';

export interface RequestContext extends Request {
  id: string;
  actor?: {
    userId: string;
  };
}
