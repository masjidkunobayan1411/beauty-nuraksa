import { NextRequest } from 'next/server';
import { callAppsScript } from '@/lib/api/appsScriptClient';
import { fromAppsScriptResponse, jsonError, parseJsonBody } from '@/lib/api/routeHelpers';
import { checkLocalRateLimit, getClientIp } from '@/lib/rateLimit';
import { ticketBookingSchema } from '@/lib/validation/schemas';
import type { TicketBookingCreatedResult } from '@/types';

export async function POST(request: NextRequest) {
  const clientIp = getClientIp(request);
  const rl = checkLocalRateLimit(`ticket:${clientIp}`, 12, 300_000);
  if (!rl.allowed) {
    return jsonError('Terlalu banyak percobaan pemesanan tiket. Silakan tunggu sebentar.', 'RATE_LIMITED', 429);
  }

  const parsed = await parseJsonBody(request, ticketBookingSchema);
  if (!parsed.ok) return parsed.response;

  const res = await callAppsScript<TicketBookingCreatedResult>(
    'createTicketBooking',
    parsed.data,
    { clientIp }
  );
  return fromAppsScriptResponse(res);
}
