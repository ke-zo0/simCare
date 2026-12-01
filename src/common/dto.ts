import { Transform } from 'class-transformer';
import { IsEmail,IsEnum,IsInt,IsString,Length,Matches,Min,ValidateIf } from 'class-validator';
import { Role,Status } from '../database/entities';

const Trim = () => Transform(({ value }) => typeof value === 'string' ? value.trim() : value);
const Optional = () => ValidateIf((_object, value) => value !== undefined);

export function normalizePhilippinePhone(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  const phone = value.trim().replace(/[\s().-]/g, '');
  return phone.startsWith('09') ? '+63' + phone.slice(1) : phone;
}

const NormalizePhone = () => Transform(({ value }) => normalizePhilippinePhone(value));

const PhilippineMobile = () => Matches(/^\+639\d{9}$/, {
  message: 'Enter a Philippine mobile number in 09XXXXXXXXX or +639XXXXXXXXX format',
});

class PasswordDto {
  @IsString() @Length(8, 128) password!: string;
}

export class LoginDto extends PasswordDto {
  @Optional() @Trim() @IsEmail() @Length(3, 254) email?: string;
  @Optional() @NormalizePhone() @IsString() @PhilippineMobile() phoneNumber?: string;
}

export class MobileNumberDto {
  @NormalizePhone() @IsString() @PhilippineMobile() phoneNumber!: string;
}

export class AccountDto extends PasswordDto {
  @Trim() @IsEmail() @Length(3, 254) email!: string;
  @Trim() @IsString() @Length(1, 100) fullName!: string;
  @Optional() @IsEnum(Role) role?: Role;
}

export class CategoryDto {
  @Trim() @IsString() @Length(1, 100) categoryName!: string;
}

class TicketContentDto {
  @Trim() @IsString() @Length(1, 120) subject!: string;
  @Trim() @IsString() @Length(1, 2000) description!: string;
}

export class TicketDto extends TicketContentDto {
  @IsInt() @Min(1) categoryId!: number;
}

export class GuestTicketDto extends TicketContentDto {
  @Optional() @IsInt() @Min(1) categoryId?: number;

  @NormalizePhone() @IsString()
  @PhilippineMobile()
  phoneNumber!: string;
}

export class FollowUpDto {
  @Trim() @IsString() @Length(1, 2000) message!: string;
}

export class GuestFollowUpDto extends FollowUpDto {
  @NormalizePhone() @IsString()
  @PhilippineMobile()
  phoneNumber!: string;
}

export class TicketUpdateDto {
  @Optional() @IsInt() @Min(1) categoryId?: number;
  @Optional() @Trim() @IsString() @Length(1, 120) subject?: string;
  @Optional() @Trim() @IsString() @Length(1, 2000) description?: string;
  @Optional() @IsEnum(Status) status?: Status;
  @ValidateIf((_object, value) => value !== undefined && value !== null)
  @IsInt() @Min(1) assignedStaffId?: number | null;
}

export class ReplyUpdateDto {
  @Trim() @IsString() @Length(1, 2000) message!: string;
}

export class ReplyDto extends ReplyUpdateDto {
  @IsInt() @Min(1) ticketId!: number;
}
