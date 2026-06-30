import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { HealthCheck, HealthCheckService } from '@nestjs/terminus';
import { DatabaseHealthService } from './database-health.service';

@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(
    private readonly health: HealthCheckService,
    private readonly database: DatabaseHealthService,
  ) {}

  @Get('live')
  @ApiOperation({ operationId: 'healthLiveness', summary: 'Process liveness' })
  @ApiOkResponse({ description: 'The API process is running.' })
  live() {
    return { status: 'ok' as const };
  }

  @Get('ready')
  @HealthCheck()
  @ApiOperation({
    operationId: 'healthReadiness',
    summary: 'Service readiness',
  })
  @ApiOkResponse({ description: 'The API and MongoDB are ready.' })
  ready() {
    return this.health.check([() => this.database.check()]);
  }
}
