import { Transform } from 'class-transformer';
import { IsEmail, IsEnum, IsInt, IsString, Length, Min, ValidateIf } from 'class-validator';
import { Role, Status } from './entities';

const Trim = () => Transform(({ value }) => typeof value === 'string' ? value.trim() : value);
const Optional = () => ValidateIf((_object, value) => value !== undefined);

export class LoginDto {
  @Trim() @IsEmail() @Length(3, 254) email!: string;
  @IsString() @Length(8, 128) password!: string;
}

export class AccountDto extends LoginDto {
  @Trim() @IsString() @Length(1, 100) fullName!: string;
  @Optional() @IsEnum(Role) role?: Role;
}

export class CategoryDto {
  @Trim() @IsString() @Length(1, 100) categoryName!: string;
}

export class TicketDto {
  @IsInt() @Min(1) categoryId!: number;
  @Trim() @IsString() @Length(1, 120) subject!: string;
  @Trim() @IsString() @Length(1, 2000) description!: string;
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

