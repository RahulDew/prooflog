import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Inject, Injectable } from '@nestjs/common';
import { UnrecoverableError, type Job } from 'bullmq';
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
        console.info(
          JSON.stringify({
            timestamp: new Date().toISOString(),
            module: '[QUEUE]',
            level: 'info',
            message: 'The worker confirmed the audit event after a retry.',
            workspaceId: organisationId,
            sequence: result.sequence,
            attempt,
            durationMs: Date.now() - started,
          }),
        );
      }
      return result;
    } catch (error) {
      const pg = error as { cause?: { code?: string }; code?: string };
      const code = pg?.cause?.code ?? pg?.code ?? '';
      const permanent = /^(22[A-Z0-9]{3}|23502|23514)$/.test(code);
      const exhausted = permanent || attempt >= (job.opts?.attempts ?? 1);
      const level = exhausted ? 'error' : 'warn';
      console[level](
        JSON.stringify({
          timestamp: new Date().toISOString(),
          module: '[QUEUE]',
          level,
          jobId: /^audit-[a-f0-9]{64}$/.test(job.id ?? '') ? job.id : undefined,
          category: permanent ? 'invalid_data' : 'write_failure',
          message: permanent
            ? 'The worker rejected invalid event data.'
            : exhausted
              ? 'The worker exhausted its audit write attempts.'
              : 'The audit write failed and will be retried.',
          workspaceId: organisationId,
          attempt,
          durationMs: Date.now() - started,
        }),
      );
      if (permanent) throw new UnrecoverableError('Invalid event data');
      throw new Error('Audit write failed');
    }
  }
}
