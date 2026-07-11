import {
  Body,
  Controller,
  Get,
  Headers,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { AccessTokenGuard } from '../identity/application/access-token.guard';
import {
  CurrentUser,
  type AuthenticatedUser,
} from '../identity/application/current-user.decorator';
import { BookingService } from './application/booking.service';
import {
  BookingDto,
  CancelBookingDto,
  CreateBookingDto,
  RejectBookingDto,
} from './contracts/booking.dto';

@ApiTags('bookings')
@ApiBearerAuth()
@UseGuards(AccessTokenGuard)
@Controller('bookings')
export class BookingController {
  constructor(private readonly bookings: BookingService) {}

  @Get('me')
  @ApiOperation({
    operationId: 'listMyBookings',
    summary: 'List bookings for the authenticated customer',
  })
  @ApiOkResponse({ type: BookingDto, isArray: true })
  mine(@CurrentUser() user: AuthenticatedUser) {
    return this.bookings.listMine(user.id);
  }

  @Post()
  @ApiOperation({
    operationId: 'createBooking',
    summary: 'Create a customer booking request pending salon approval',
  })
  @ApiCreatedResponse({ type: BookingDto })
  @ApiConflictResponse({
    description: 'The selected slot is no longer available.',
  })
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Headers('idempotency-key') idempotencyKey: string | undefined,
    @Body() input: CreateBookingDto,
  ) {
    return this.bookings.create(user.id, input, idempotencyKey ?? '');
  }

  @Post(':bookingId/approve')
  @ApiOperation({
    operationId: 'approveBooking',
    summary: 'Approve a pending booking request',
  })
  @ApiOkResponse({ type: BookingDto })
  @ApiConflictResponse({
    description: 'The booking is not pending salon approval.',
  })
  approve(
    @CurrentUser() user: AuthenticatedUser,
    @Param('bookingId') bookingId: string,
  ) {
    return this.bookings.approve(bookingId, user.id);
  }

  @Post(':bookingId/reject')
  @ApiOperation({
    operationId: 'rejectBooking',
    summary: 'Reject a pending booking request and release its slot claim',
  })
  @ApiOkResponse({ type: BookingDto })
  @ApiConflictResponse({
    description: 'The booking is not pending salon approval.',
  })
  reject(
    @CurrentUser() user: AuthenticatedUser,
    @Param('bookingId') bookingId: string,
    @Body() input: RejectBookingDto,
  ) {
    return this.bookings.reject(bookingId, user.id, input);
  }

  @Post(':bookingId/cancel')
  @ApiOperation({
    operationId: 'cancelBooking',
    summary: 'Cancel an own pending or confirmed booking request',
  })
  @ApiOkResponse({ type: BookingDto })
  @ApiConflictResponse({
    description:
      'The booking cannot be cancelled or the cancellation window closed.',
  })
  cancel(
    @CurrentUser() user: AuthenticatedUser,
    @Param('bookingId') bookingId: string,
    @Body() input: CancelBookingDto,
  ) {
    return this.bookings.cancel(bookingId, user.id, input);
  }
}
