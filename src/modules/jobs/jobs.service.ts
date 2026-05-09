import { Injectable, InternalServerErrorException, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { SqsService } from '../sqs/sqs.service';
import { Job } from './job.entity';

@Injectable()
export class JobsService {
  private readonly logger = new Logger(JobsService.name);
  private readonly queueUrl: string | undefined;

  constructor(
    private readonly configService: ConfigService,
    private readonly sqsService: SqsService,
    @InjectRepository(Job)
    private readonly jobRepo: Repository<Job>,
  ) {
    this.queueUrl = this.configService.get<string>('SQS_QUEUE_URL');
    if (!this.queueUrl) {
      this.logger.error('SQS_QUEUE_URL is not defined in environment variables');
    }
  }

  async createJob(jobData: { type: string; userId: string; payload: any }): Promise<{ jobId: string }> {
    if (!this.queueUrl) {
      throw new InternalServerErrorException('SQS queue URL is not configured');
    }

    const jobId = uuidv4();

    try {
      // Step 1: Create job record in DB
      const job = this.jobRepo.create({
        id: jobId,
        type: jobData.type,
        userId: jobData.userId,
        payload: jobData.payload,
        status: 'queued',
        attempts: 0,
      });
      await this.jobRepo.save(job);
      this.logger.log(`Job record created in DB: ${jobId}`);

      // Step 2: Send message to SQS
      const jobMessage = {
        jobId,
        type: jobData.type,
        userId: jobData.userId,
        payload: jobData.payload,
        status: 'queued',
        createdAt: new Date().toISOString(),
      };

      this.logger.log(`Queueing job ${jobId} of type ${jobData.type} for user ${jobData.userId}`);
      await this.sqsService.sendMessage(this.queueUrl, jobMessage);
      
      return { jobId };
    } catch (error) {
      this.logger.error(`Failed to create or queue job ${jobId}: ${error.message}`, error.stack);
      throw new InternalServerErrorException('Could not process job creation', { cause: error });
    }
  }

  async getJobById(jobId: string): Promise<Job> {
    const job = await this.jobRepo.findOne({ where: { id: jobId } });
    if (!job) {
      throw new NotFoundException(`Job with ID ${jobId} not found`);
    }
    return job;
  }
}
