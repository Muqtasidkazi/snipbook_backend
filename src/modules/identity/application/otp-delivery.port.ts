import type { OtpChannel, OtpPurpose } from '../contracts';

export const OTP_DELIVERY_PORT = Symbol('OTP_DELIVERY_PORT');

export interface OtpDeliveryPort {
  send(input: {
    destination: string;
    channel: OtpChannel;
    purpose: OtpPurpose;
    code: string;
    expiresAt: Date;
  }): Promise<void>;
}

export class MockOtpDeliveryAdapter implements OtpDeliveryPort {
  async send(): Promise<void> {
    // Intentionally silent: OTP values must not enter HTTP responses or logs.
  }
}
