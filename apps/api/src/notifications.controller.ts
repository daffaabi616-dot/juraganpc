import { Controller, Get, Req, Res } from '@nestjs/common';
import type { Request, Response } from 'express';
import { requireStaff } from './session.ts';
import { StoreService } from './store.ts';

/**
 * Kirim jumlah pesanan menunggu secara langsung (Server-Sent Events).
 * Panel admin memakai ini agar lencana notifikasi berubah tanpa menunggu polling.
 */
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly store: StoreService) {}

  @Get('stream')
  stream(@Req() req: Request, @Res() res: Response): void {
    requireStaff(req);
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');

    let last = -1;
    const send = () => {
      const count = this.store.db.orders.filter((o) => o.status === 'menunggu' && !o.archived).length;
      if (count === last) return;
      last = count;
      res.write(`event: pending\ndata: ${JSON.stringify({ count })}\n\n`);
    };

    send();
    const unsubscribe = this.store.onChange(send);
    const heartbeat = setInterval(() => res.write(': ping\n\n'), 25_000);

    req.on('close', () => {
      clearInterval(heartbeat);
      unsubscribe();
      res.end();
    });
  }
}
