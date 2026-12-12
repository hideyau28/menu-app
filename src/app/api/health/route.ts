import { NextResponse } from 'next/server';
import { logger } from '@/lib/logger';
import { query } from '@/lib/db';

// Force dynamic rendering to prevent caching
export const dynamic = 'force-dynamic';

export async function GET() {
  const startTime = Date.now();
  // Retry logic: try up to 2 times
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      // Execute a simple query to wake up the database
      await query('SELECT 1');

      logger.info("Health check succeeded", { attempt, duration: Date.now() - startTime });
      return NextResponse.json({ status: "ok" });
    } catch (error) {
      const lastError = error instanceof Error ? error : new Error("Unknown error");
      logger.error("Health check failed", { attempt, duration: Date.now() - startTime, error });

      // If this was the first attempt and we got a connection error, wait and retry
      if (attempt === 1) {
        const isConnectionError =
          lastError.message.includes('ECONNRESET') ||
          lastError.message.includes('ETIMEDOUT') ||
          lastError.message.includes('ENOTFOUND') ||
          (error as NodeJS.ErrnoException)?.code === 'ECONNRESET' ||
          (error as NodeJS.ErrnoException)?.code === 'ETIMEDOUT';

        if (isConnectionError) {
          await new Promise(resolve => setTimeout(resolve, 2000));
          continue; // Retry
        }
      }

      // For non-connection errors on first attempt, don't retry
      break;
    }
  }

  return NextResponse.json({ status: "error" }, { status: 503 });
}
