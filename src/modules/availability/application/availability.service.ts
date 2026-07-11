import { HttpStatus, Injectable } from '@nestjs/common';
import { ApiHttpException } from '../../../common/http/api-http.exception';
import { MarketplaceService } from '../../marketplace/application/marketplace.service';
import type {
  AvailabilityDayDto,
  AvailabilitySlotDto,
} from '../contracts/availability.dto';
import { AvailabilityRepository } from '../infrastructure/availability.repository';

const minimumLeadTimeMinutes = 180;
const maximumAdvanceDays = 30;

@Injectable()
export class AvailabilityService {
  constructor(
    private readonly repository: AvailabilityRepository,
    private readonly marketplace: MarketplaceService,
  ) {}

  async day(
    storeIdOrSlug: string,
    serviceId: string,
    barberId: string,
    date: string,
    nowOverride?: string,
  ): Promise<AvailabilityDayDto> {
    const resources = await this.marketplace.schedulingResources(
      storeIdOrSlug,
      serviceId,
      barberId,
    );
    const schedule = await this.repository.findSchedule(
      resources.storeId,
      resources.barberId,
    );
    if (!schedule)
      throw new ApiHttpException(
        HttpStatus.NOT_FOUND,
        'BARBER_SCHEDULE_NOT_FOUND',
        'No active schedule is configured for this barber.',
      );

    const now = this.resolveNow(nowOverride);
    this.assertDateRange(date, schedule.timeZone, now);
    const dayOfWeek = new Date(`${date}T00:00:00.000Z`).getUTCDay();
    const windows = schedule.workingWindows.filter(
      (window) => window.dayOfWeek === dayOfWeek,
    );
    const slots = windows.flatMap((window) =>
      this.generateWindow(
        date,
        window.startTime,
        window.endTime,
        schedule.timeZone,
        schedule.slotIntervalMinutes,
        resources.serviceDurationMinutes,
        now,
      ),
    );
    return {
      storeId: resources.storeId,
      serviceId: resources.serviceId,
      barberId: resources.barberId,
      date,
      timeZone: schedule.timeZone,
      serviceDurationMinutes: resources.serviceDurationMinutes,
      minimumLeadTimeMinutes,
      slots,
    };
  }

  async validateSlot(
    storeIdOrSlug: string,
    serviceId: string,
    barberId: string,
    startsAt: string,
    endsAt: string,
  ) {
    const resources = await this.marketplace.schedulingResources(
      storeIdOrSlug,
      serviceId,
      barberId,
    );
    const schedule = await this.repository.findSchedule(
      resources.storeId,
      resources.barberId,
    );
    if (!schedule)
      throw new ApiHttpException(
        HttpStatus.NOT_FOUND,
        'BARBER_SCHEDULE_NOT_FOUND',
        'No active schedule is configured for this barber.',
      );
    const date = formatDateInTimeZone(new Date(startsAt), schedule.timeZone);
    const availability = await this.day(
      storeIdOrSlug,
      serviceId,
      barberId,
      date,
    );
    if (
      !availability.slots.some(
        (slot) =>
          slot.startAt === new Date(startsAt).toISOString() &&
          slot.endAt === new Date(endsAt).toISOString(),
      )
    )
      throw new ApiHttpException(
        HttpStatus.CONFLICT,
        'SLOT_UNAVAILABLE',
        'The selected appointment time is no longer available.',
      );
    return resources;
  }

  private resolveNow(nowOverride?: string): Date {
    return nowOverride ? new Date(nowOverride) : new Date();
  }

  private assertDateRange(date: string, timeZone: string, now: Date): void {
    const requested = zonedDateTimeToUtc(date, '00:00', timeZone);
    const today = zonedDateTimeToUtc(
      formatDateInTimeZone(now, timeZone),
      '00:00',
      timeZone,
    );
    const days = Math.round(
      (requested.getTime() - today.getTime()) / 86_400_000,
    );
    if (days < 0)
      throw new ApiHttpException(
        HttpStatus.BAD_REQUEST,
        'AVAILABILITY_DATE_IN_PAST',
        'Availability cannot be requested for a past date.',
      );
    if (days > maximumAdvanceDays)
      throw new ApiHttpException(
        HttpStatus.BAD_REQUEST,
        'AVAILABILITY_DATE_TOO_FAR',
        `Availability can be requested up to ${maximumAdvanceDays} days ahead.`,
      );
  }

  private generateWindow(
    date: string,
    startTime: string,
    endTime: string,
    timeZone: string,
    intervalMinutes: number,
    durationMinutes: number,
    now: Date,
  ): AvailabilitySlotDto[] {
    const windowStart = zonedDateTimeToUtc(date, startTime, timeZone);
    const windowEnd = zonedDateTimeToUtc(date, endTime, timeZone);
    const earliest = now.getTime() + minimumLeadTimeMinutes * 60_000;
    const slots: AvailabilitySlotDto[] = [];
    for (
      let start = windowStart.getTime();
      start + durationMinutes * 60_000 <= windowEnd.getTime();
      start += intervalMinutes * 60_000
    ) {
      if (start < earliest) continue;
      const end = start + durationMinutes * 60_000;
      slots.push({
        startAt: new Date(start).toISOString(),
        endAt: new Date(end).toISOString(),
        localStartTime: formatTimeInTimeZone(new Date(start), timeZone),
        localEndTime: formatTimeInTimeZone(new Date(end), timeZone),
        available: true,
      });
    }
    return slots;
  }
}

function zonedDateTimeToUtc(
  date: string,
  time: string,
  timeZone: string,
): Date {
  const dateParts = date.split('-');
  const timeParts = time.split(':');
  const year = Number(dateParts[0]);
  const month = Number(dateParts[1]);
  const day = Number(dateParts[2]);
  const hour = Number(timeParts[0]);
  const minute = Number(timeParts[1]);
  const desired = Date.UTC(year, month - 1, day, hour, minute);
  let guess = desired;
  for (let iteration = 0; iteration < 2; iteration += 1)
    guess = desired - timeZoneOffset(new Date(guess), timeZone);
  return new Date(guess);
}

function timeZoneOffset(date: Date, timeZone: string): number {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);
  const values = Object.fromEntries(
    parts.map((part) => [part.type, part.value]),
  );
  return (
    Date.UTC(
      Number(values.year),
      Number(values.month) - 1,
      Number(values.day),
      Number(values.hour),
      Number(values.minute),
      Number(values.second),
    ) - date.getTime()
  );
}

function formatDateInTimeZone(date: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const value = Object.fromEntries(
    parts.map((part) => [part.type, part.value]),
  );
  return `${value.year}-${value.month}-${value.day}`;
}

function formatTimeInTimeZone(date: Date, timeZone: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(date);
}
