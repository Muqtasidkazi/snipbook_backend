import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiAcceptedResponse,
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import {
  AuthSessionDto,
  CustomerRegistrationRequestDto,
  ForgotPasswordRequestDto,
  LoginRequestDto,
  LogoutRequestDto,
  OtpChallengeDto,
  OtpSessionRequestDto,
  OtpVerificationDto,
  OwnerOnboardingReceiptDto,
  OwnerOnboardingRequestDto,
  RefreshSessionRequestDto,
  RequestOtpDto,
  ResetPasswordRequestDto,
  SessionMetadataDto,
  VerifyOtpRequestDto,
  OtpPurpose,
  IdentityType,
  OtpChannel,
} from './contracts';
import { AccessTokenGuard } from './application/access-token.guard';
import {
  CurrentUser,
  type AuthenticatedUser,
} from './application/current-user.decorator';
import { IdentityService } from './application/identity.service';

@ApiTags('authentication')
@Controller('auth')
export class IdentityController {
  constructor(private readonly identity: IdentityService) {}

  @Post('customers/register')
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({
    operationId: 'registerCustomer',
    summary: 'Register a customer',
  })
  @ApiAcceptedResponse({ type: OtpChallengeDto })
  register(@Body() input: CustomerRegistrationRequestDto) {
    return this.identity.registerCustomer(input);
  }

  @Post('otp/request')
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({
    operationId: 'requestOtp',
    summary: 'Request an OTP challenge',
  })
  @ApiAcceptedResponse({ type: OtpChallengeDto })
  requestOtp(@Body() input: RequestOtpDto) {
    return this.identity.requestOtp(input);
  }

  @Post('otp/verify')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiOperation({
    operationId: 'verifyOtp',
    summary: 'Verify an OTP challenge',
  })
  @ApiOkResponse({ type: OtpVerificationDto })
  verifyOtp(@Body() input: VerifyOtpRequestDto) {
    return this.identity.verifyOtp(input);
  }

  @Post('sessions/password')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiOperation({
    operationId: 'createPasswordSession',
    summary: 'Log in with password',
  })
  @ApiOkResponse({ type: AuthSessionDto })
  passwordSession(@Body() input: LoginRequestDto) {
    return this.identity.passwordSession(input);
  }

  @Post('sessions/otp')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiOperation({
    operationId: 'createOtpSession',
    summary: 'Exchange verified OTP',
  })
  @ApiOkResponse({ type: AuthSessionDto })
  otpSession(@Body() input: OtpSessionRequestDto) {
    return this.identity.otpSession(input);
  }

  @Post('sessions/refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    operationId: 'refreshSession',
    summary: 'Rotate a refresh token',
  })
  @ApiOkResponse({ type: AuthSessionDto })
  refresh(@Body() input: RefreshSessionRequestDto) {
    return this.identity.refreshSession(input);
  }

  @Delete('sessions/current')
  @UseGuards(AccessTokenGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    operationId: 'logout',
    summary: 'Revoke current or all sessions',
  })
  @ApiNoContentResponse()
  async logout(
    @CurrentUser() user: AuthenticatedUser,
    @Body() input: LogoutRequestDto,
  ): Promise<void> {
    await this.identity.logout(user.id, input);
  }

  @Get('me')
  @UseGuards(AccessTokenGuard)
  @ApiBearerAuth()
  @ApiOperation({
    operationId: 'getCurrentSession',
    summary: 'Get current user and roles',
  })
  @ApiOkResponse({ type: SessionMetadataDto })
  me(@CurrentUser() user: AuthenticatedUser) {
    return this.identity.sessionMetadata(user.id);
  }

  @Post('password/forgot')
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({
    operationId: 'forgotPassword',
    summary: 'Request password recovery',
  })
  @ApiAcceptedResponse({ type: OtpChallengeDto })
  forgot(@Body() input: ForgotPasswordRequestDto) {
    return this.identity.requestOtp({
      identity: input.identity,
      channel:
        input.identity.type === IdentityType.Email
          ? OtpChannel.Email
          : OtpChannel.Sms,
      purpose: OtpPurpose.PasswordReset,
    });
  }

  @Post('password/reset')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    operationId: 'resetPassword',
    summary: 'Reset a verified password',
  })
  @ApiNoContentResponse()
  async reset(@Body() input: ResetPasswordRequestDto): Promise<void> {
    await this.identity.resetPassword(input);
  }
}

@ApiTags('owner-onboarding')
@Controller('owner-onboarding')
export class OwnerOnboardingController {
  constructor(private readonly identity: IdentityService) {}

  @Post()
  @UseGuards(AccessTokenGuard)
  @ApiBearerAuth()
  @ApiOperation({
    operationId: 'createOwnerOnboarding',
    summary: 'Request owner onboarding',
  })
  @ApiCreatedResponse({ type: OwnerOnboardingReceiptDto })
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() input: OwnerOnboardingRequestDto,
  ) {
    return this.identity.ownerOnboarding(user.id, input);
  }
}
