import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export interface ApiSuccess<T> {
  success: true;
  data: T;
  meta?: Record<string, unknown>;
  requestId: string;
}

export interface ApiError {
  code: string;
  message: string;
  details?: unknown;
}

export interface ApiFailure {
  success: false;
  error: ApiError;
  requestId: string;
}

export interface PaginationMeta {
  nextCursor?: string;
  previousCursor?: string;
  total?: number;
}

export class ApiErrorDto implements ApiError {
  @ApiProperty({ example: 'VALIDATION_ERROR' })
  code!: string;

  @ApiProperty({ example: 'The request could not be validated.' })
  message!: string;

  @ApiPropertyOptional({ type: Object })
  details?: unknown;
}

export class ApiFailureDto implements ApiFailure {
  @ApiProperty({ example: false })
  success!: false;

  @ApiProperty({ type: ApiErrorDto })
  error!: ApiErrorDto;

  @ApiProperty({ example: '67db6dd7-00a2-4353-99ca-11f2cc235d5f' })
  requestId!: string;
}
