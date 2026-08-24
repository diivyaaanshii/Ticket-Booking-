import QRCode from 'qrcode';

export interface QRVerificationPayload {
  bookingRef: string;
  eventId: string;
  customerId: string;
  seatCount: number;
  issuedAt: number;
  signature: string;
}

export function generateVerificationSignature(bookingRef: string, eventId: string, customerId: string): string {
  // Deterministic lightweight signature for ticket validation
  const raw = `${bookingRef}:${eventId}:${customerId}:TICKET_SYSTEM_SECURE_SALT_2026`;
  let hash = 0;
  for (let i = 0; i < raw.length; i++) {
    const char = raw.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash |= 0; // Convert to 32bit integer
  }
  return `SIG-${Math.abs(hash).toString(36).toUpperCase()}-${Buffer.from(bookingRef).toString('base64').slice(0, 6)}`;
}

export async function generateTicketQRCode(payload: QRVerificationPayload): Promise<string> {
  const qrString = JSON.stringify({
    ref: payload.bookingRef,
    event: payload.eventId,
    customer: payload.customerId,
    seats: payload.seatCount,
    issued: payload.issuedAt,
    sig: payload.signature,
    checkInUrl: `/api/bookings/verify-qr?ref=${payload.bookingRef}&sig=${payload.signature}`
  });

  return await QRCode.toDataURL(qrString, {
    errorCorrectionLevel: 'H',
    margin: 2,
    color: {
      dark: '#0f172a',
      light: '#ffffff'
    },
    width: 320
  });
}
