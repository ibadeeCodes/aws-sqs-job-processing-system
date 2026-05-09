import { Controller, Post, Body, HttpCode, HttpStatus, InternalServerErrorException, Get, Param } from '@nestjs/common';
import { JobsService } from './jobs.service';

@Controller('jobs')
export class JobsController {
  constructor(private readonly jobsService: JobsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async createJob(@Body() jobData: { type: string; userId: string; payload: any }) {
    // Basic validation
    if (!jobData.type || !jobData.userId) {
      throw new InternalServerErrorException('Missing required job fields: type or userId');
    }

    try {
      const result = await this.jobsService.createJob(jobData);
      return {
        success: true,
        message: 'Job queued successfully',
        jobId: result.jobId,
      };
    } catch (error) {
      throw new InternalServerErrorException('Failed to queue job', { cause: error });
    }
  }

  @Get(':id')
  async getJob(@Param('id') id: string) {
    const job = await this.jobsService.getJobById(id);
    return {
      success: true,
      data: job,
    };
  }
}
