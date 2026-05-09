import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JobsController } from './jobs.controller';
import { JobsService } from './jobs.service';
import { SqsModule } from '../sqs/sqs.module';
import { Job } from './job.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Job]),
    SqsModule,
  ],
  controllers: [JobsController],
  providers: [JobsService],
  exports: [TypeOrmModule], // Export so Job repository can be used by other modules (like WorkerModule)
})
export class JobsModule { }
