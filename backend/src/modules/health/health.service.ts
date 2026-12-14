import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

@Injectable()
export class HealthService {
  constructor(private readonly dataSource: DataSource) {}

  async check() {
    let databaseStatus = 'disconnected';
    let databaseLatencyMs = -1;

    try {
      const start = Date.now();
      await this.dataSource.query('SELECT 1');
      databaseLatencyMs = Date.now() - start;
      databaseStatus = 'connected';
    } catch (error) {
      databaseStatus = `error: ${(error as Error).message}`;
    }

    return {
      status: databaseStatus === 'connected' ? 'ok' : 'degraded',
      service: 'Broaster Express Backend API',
      version: '1.0.0',
      environment: process.env.NODE_ENV || 'development',
      timestamp: new Date().toISOString(),
      database: {
        status: databaseStatus,
        latencyMs: databaseLatencyMs >= 0 ? `${databaseLatencyMs}ms` : 'N/A',
      },
    };
  }
}
