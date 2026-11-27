import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';

export enum Role {
  Customer = 'Customer',
  Staff = 'Staff',
  Admin = 'Admin',
}

export enum Status {
  Pending = 'Pending',
  InProgress = 'In Progress',
  Resolved = 'Resolved',
}

@Entity('users')
export class User {
  @PrimaryGeneratedColumn() userId!: number;
  @Column({ length: 100 }) fullName!: string;
  @Column({ length: 254, unique: true }) email!: string;
  @Column({ type: 'varchar', length: 16, nullable: true, unique: true }) phoneNumber!: string | null;
  @Column({ length: 161, select: false }) passwordHash!: string;
  @Column({ type: 'enum', enum: Role, default: Role.Customer }) role!: Role;
}

@Entity('issue_categories')
export class Category {
  @PrimaryGeneratedColumn() categoryId!: number;
  @Column({ length: 100, unique: true }) categoryName!: string;
}

@Entity('support_tickets')
export class Ticket {
  @PrimaryGeneratedColumn() ticketId!: number;
  @Column({ type: 'int', nullable: true }) userId!: number | null;
  @Column({ type: 'varchar', length: 16, nullable: true }) guestPhone!: string | null;
  @Column({ type: 'int', nullable: true }) categoryId!: number | null;
  @Column({ type: 'int', nullable: true }) assignedStaffId!: number | null;
  @Column({ length: 120 }) subject!: string;
  @Column({ type: 'text' }) description!: string;
  @Column({ type: 'enum', enum: Status, default: Status.Pending }) status!: Status;
  @CreateDateColumn({ type: 'datetime', precision: 0 }) createdAt!: Date;

  @ManyToOne(() => User, { nullable: true, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'userId' })
  customer!: User | null;

  @ManyToOne(() => Category, { nullable: true, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'categoryId' })
  category!: Category | null;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'assignedStaffId' })
  assignedStaff!: User | null;
}

@Entity('guest_followups')
export class GuestFollowUp {
  @PrimaryGeneratedColumn() guestFollowUpId!: number;
  @Column() ticketId!: number;
  @Column({ type: 'text' }) message!: string;
  @CreateDateColumn({ type: 'datetime', precision: 0 }) createdAt!: Date;

  @ManyToOne(() => Ticket, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'ticketId' })
  ticket!: Ticket;
}

@Entity('staff_responses')
export class Reply {
  @PrimaryGeneratedColumn() responseId!: number;
  @Column() ticketId!: number;
  @Column() staffId!: number;
  @Column({ type: 'text' }) message!: string;
  @CreateDateColumn({ type: 'datetime', precision: 0 }) respondedAt!: Date;

  @ManyToOne(() => Ticket, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'ticketId' })
  ticket!: Ticket;

  @ManyToOne(() => User, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'staffId' })
  author!: User;
}

export const entities = [User, Category, Ticket, GuestFollowUp, Reply];

