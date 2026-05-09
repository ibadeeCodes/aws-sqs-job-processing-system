import { Module } from '@nestjs/common';
import { WorkerService } from './worker.service';
import { SqsModule } from '../sqs/sqs.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Job } from '../jobs/job.entity';

@Module({
  imports: [SqsModule, TypeOrmModule.forFeature([Job])],
  providers: [WorkerService],
})
export class WorkerModule { }
