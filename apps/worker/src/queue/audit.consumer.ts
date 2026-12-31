import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Inject, Injectable } from '@nestjs/common';
import type { Job } from 'bullmq';
import { LedgerService } from '../ledger/ledger.service';

@Processor('audit-logs')
@Injectable()
export class AuditConsumer extends WorkerHost {

  constructor(
    @Inject(LedgerService) private readonly ledgerService: LedgerService,
  ) {
    super();
  }

  /**
   * Delegates the enqueued job to LedgerService for verification and database insertion.
   */
  async process(job: Job<any, any, string>): Promise<any> {
    const { organisationId, apiKeyId, body } = job.data;
    const started = Date.now();
    const attempt = (job.attemptsMade ?? 0) + 1;
    try {
      const result = await this.ledgerService.appendLog(
        organisationId,
        body,
        apiKeyId,
      );
      if (attempt > 1) {
        console.info(JSON.stringify({
          timestamp: new Date().toISOString(), module: '[QUEUE]', level: 'info',
          message: 'The worker confirmed the audit event after a retry.',
          workspaceId: organisationId, sequence: result.sequence, attempt,
          durationMs: Date.now() - started,
        }));
      }
      return result;
    } catch (error) {
      const exhausted = attempt >= (job.opts?.attempts ?? 1);
      const level = exhausted ? 'error' : 'warn';
      console[level](JSON.stringify({
        timestamp: new Date().toISOString(), module: '[QUEUE]', level,
        message: exhausted ? 'The worker exhausted its audit write attempts.' : 'The audit write failed and will be retried.',
        workspaceId: organisationId, attempt, durationMs: Date.now() - started,
      }));
      throw error;
    }
  }
}
