import {
  Entity,
  Column,
  PrimaryColumn,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity()
export class Job {
  @PrimaryColumn()
  id: string;

  @Column()
  type: string;

  @Column()
  userId: string;

  @Column()
  status: string; // queued | processing | completed | failed

  @Column('jsonb')
  payload: Record<string, any>;

  @Column({ default: 0 })
  attempts: number;

  @Column({ nullable: true })
  error?: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
