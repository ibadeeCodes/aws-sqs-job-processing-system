import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SqsService } from '../sqs/sqs.service';
import { Job } from '../jobs/job.entity';
import { Message } from '@aws-sdk/client-sqs';

@Injectable()
export class WorkerService implements OnModuleInit {
  private readonly logger = new Logger(WorkerService.name);
  private readonly queueUrl: string | undefined;

  constructor(
    private readonly configService: ConfigService,
    private readonly sqsService: SqsService,
    @InjectRepository(Job)
    private readonly jobRepo: Repository<Job>,
  ) {
    this.queueUrl = this.configService.get<string>('SQS_QUEUE_URL');
  }

  onModuleInit() {
    if (!this.queueUrl) {
      this.logger.error('SQS_QUEUE_URL is not defined. Worker will not start.');
      return;
    }
    this.logger.log('Worker initialized. Starting SQS polling...');
    this.poll();
  }

  async poll() {
    if (!this.queueUrl) return;
    this.logger.log('Polling...');
    try {
      const messages = await this.sqsService.receiveMessages(this.queueUrl);

      if (messages.length > 0) {
        for (const message of messages) {
          await this.processMessage(message);
        }
      }
    } catch (error) {
      this.logger.error('Polling error:', error.message);
    }

    // Schedule next poll
    setImmediate(() => this.poll());
  }

  private async processMessage(message: Message) {
    const messageId = message.MessageId;
    const attempts = Number(message.Attributes?.ApproximateReceiveCount || '1');

    this.logger.log(`Job received from SQS: ${messageId}`);
    this.logger.log(`SQS Attempt: ${attempts}`);

    try {
      const body = JSON.parse(message.Body || '{}');
      const jobId = body.jobId;

      if (!jobId) {
        this.logger.warn(`Message ${messageId} has no jobId. Deleting...`);
        if (this.queueUrl && message.ReceiptHandle) {
          await this.sqsService.deleteMessage(this.queueUrl, message.ReceiptHandle);
        }
        return;
      }

      // Step B: Fetch job from DB
      const job = await this.jobRepo.findOne({ where: { id: jobId } });

      // Step C: Idempotency check
      if (job?.status === 'completed') {
        this.logger.log(`Job ${jobId} already processed (completed). Skipping and deleting message.`);
        if (this.queueUrl && message.ReceiptHandle) {
          await this.sqsService.deleteMessage(this.queueUrl, message.ReceiptHandle);
        }
        return;
      }

      if (!job) {
        this.logger.warn(`Job ${jobId} not found in database. Processing anyway...`);
      }

      // Step D: Mark processing
      await this.jobRepo.update(jobId, {
        status: 'processing',
        attempts: (job?.attempts || 0) + 1,
      });
      this.logger.log(`Job ${jobId} status updated to 'processing' (Attempt ${attempts})`);

      this.logger.log(`Executing business logic for Job ${jobId}...`);
      // Simulate processing
      await new Promise((resolve) => setTimeout(resolve, 2000));

      // Simulate failure for testing (90% chance as per user edit)
      const isFailed = Math.random() < 0.9

      this.logger.log(`Is Failed: ${isFailed}`)

      if (isFailed) {
        throw new Error('Simulated processing failure');
      }

      // Step F: Success Handling
      await this.jobRepo.update(jobId, {
        status: 'completed',
      });
      this.logger.log(`Job ${jobId} status updated to 'completed'`);

      if (this.queueUrl && message.ReceiptHandle) {
        await this.sqsService.deleteMessage(this.queueUrl, message.ReceiptHandle);
        this.logger.log(`Job ${jobId} deleted from SQS`);
      }
    } catch (error) {
      const body = JSON.parse(message.Body || '{}');
      const jobId = body.jobId;

      this.logger.error(`Processing error for Job ${jobId || 'N/A'}: ${error.message}`);

      if (jobId) {
        // Step G: Failure Handling in DB
        await this.jobRepo.update(jobId, {
          status: 'failed',
          error: error.message,
        });
        this.logger.log(`Job ${jobId} status updated to 'failed' in DB`);
      }

      if (attempts >= 3) {
        this.logger.warn(`Max retries reached for Job ${jobId || 'N/A'}. Letting SQS move to DLQ.`);
      } else {
        this.logger.log(`SQS will retry automatically (Attempt ${attempts} failed)`);
      }
    }
  }
}
