import { ConflictException, NotFoundException } from '@nestjs/common';
import { QueryFailedError } from 'typeorm';

export async function databaseWrite<T>(write: Promise<T>): Promise<T> {
  try {
    return await write;
  } catch (error) {
    if (error instanceof QueryFailedError) {
      const code = error.driverError.code;
      if (code === 'ER_DUP_ENTRY') throw new ConflictException('Record already exists');
      if (code === 'ER_ROW_IS_REFERENCED_2') throw new ConflictException('Record is still in use');
      if (code === 'ER_NO_REFERENCED_ROW_2') throw new ConflictException('Related record no longer exists');
    }
    throw error;
  }
}

export function requireRecord<T>(record: T | null, label: string): T {
  if (!record) throw new NotFoundException(label + ' not found');
  return record;
}
