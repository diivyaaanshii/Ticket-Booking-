import { EmailTemplate, EmailTemplateVariable } from '../../frontend/src/types.js';

export const DEFAULT_EMAIL_TEMPLATES: Record<string, EmailTemplate> = {
  booking_confirmation: {
    id: 'booking_confirmation',
    name: 'Booking Confirmation & Digital Pass',
    type: 'booking_confirmation',
    category: 'booking',
    subject: '🎟️ Confirmed: {{eventTitle}} (Pass: {{bookingRef}})',
    description: 'Triggered immediately when customer completes seat checkout and payment.',
    variables: [
      { key: 'customerName', label: 'Customer Name', sampleValue: 'Divyanshi Sharma', description: 'Full name of the ticket purchaser' },
      { key: 'customerEmail', label: 'Customer Email', sampleValue: 'divyanshi@showtime.vip', description: 'Email address where pass is delivered' },
      { key: 'eventTitle', label: 'Event Title', sampleValue: 'Interstellar Live Symphony & Orchestra', description: 'Full title of the show or movie' },
      { key: 'eventType', label: 'Event Category', sampleValue: 'Concert', description: 'Type: Movie, Concert, Standup, Sports' },
      { key: 'venueName', label: 'Venue & City', sampleValue: 'Metro Palladium Theatre, Mumbai', description: 'Venue name and location' },
      { key: 'eventDate', label: 'Show Date', sampleValue: '2026-09-25', description: 'Event date formatted' },
      { key: 'eventTime', label: 'Show Time', sampleValue: '19:00', description: 'Event start time' },
      { key: 'bookingRef', label: 'Booking Reference', sampleValue: 'BK-8942-XF', description: 'Unique alphanumeric reservation code' },
      { key: 'seats', label: 'Allocated Seats', sampleValue: 'Seat A4 (VIP), Seat A5 (VIP)', description: 'Comma-separated seat labels and tiers' },
      { key: 'seatCount', label: 'Total Seat Count', sampleValue: '2', description: 'Number of seats reserved' },
      { key: 'totalAmount', label: 'Total Paid (INR)', sampleValue: '1,800', description: 'Total payment amount including tax' },
      { key: 'qrCodeImg', label: 'QR Code Image Tag', sampleValue: '<img src="https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=BK-8942-XF" alt="QR Code" style="width:170px; height:170px; display:inline-block; border-radius:8px; border:1px solid #cbd5e1;" />', description: 'Pre-rendered HTML img tag for the turnstile scanner' },
      { key: 'verificationToken', label: 'Gate Token Signature', sampleValue: 'SIG-VER-8942-SHA256', description: 'Cryptographic hash signature for gate check-in' },
      { key: 'companyName', label: 'Company / Brand', sampleValue: 'ShowTime Elite VIP Concierge', description: 'App / Ticketing portal name' },
      { key: 'supportEmail', label: 'Support Email', sampleValue: 'concierge@showtime.vip', description: 'Organizer support contact email' }
    ],
    bodyHtml: `<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.06);">
  <!-- Header Banner -->
  <div style="background: linear-gradient(135deg, #0f172a 0%, #1e1b4b 100%); padding: 32px 28px; text-align: left; border-bottom: 3px solid #c5a059;">
    <table style="width: 100%; border-collapse: collapse;">
      <tr>
        <td>
          <span style="display: inline-block; background-color: rgba(197, 160, 89, 0.2); color: #e6c987; border: 1px solid rgba(197, 160, 89, 0.4); font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 1.5px; padding: 4px 10px; border-radius: 9999px;">Confirmed Reservation</span>
        </td>
        <td style="text-align: right;">
          <span style="font-family: monospace; font-size: 13px; font-weight: bold; color: #94a3b8; background: rgba(255,255,255,0.08); padding: 4px 8px; border-radius: 6px;">{{bookingRef}}</span>
        </td>
      </tr>
    </table>
    <h1 style="color: #ffffff; font-size: 24px; font-weight: 700; margin: 16px 0 6px 0; line-height: 1.25;">{{eventTitle}}</h1>
    <p style="color: #cbd5e1; font-size: 14px; margin: 0;">{{venueName}} &bull; {{eventDate}} at {{eventTime}}</p>
  </div>

  <!-- Body Content -->
  <div style="padding: 28px;">
    <p style="font-size: 15px; color: #334155; margin-top: 0; line-height: 1.5;">
      Hello <strong>{{customerName}}</strong>,<br/>
      Your tickets have been issued and confirmed. Please find your digital admission pass below.
    </p>

    <!-- Reservation Summary Card -->
    <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px; margin: 24px 0;">
      <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
        <tr>
          <td style="padding: 6px 0; color: #64748b; width: 42%;">Show Category:</td>
          <td style="padding: 6px 0; color: #0f172a; font-weight: 600;">{{eventType}}</td>
        </tr>
        <tr>
          <td style="padding: 6px 0; color: #64748b;">Assigned Seats:</td>
          <td style="padding: 6px 0; color: #0f172a; font-weight: 700; color: #b45309;">{{seats}}</td>
        </tr>
        <tr>
          <td style="padding: 6px 0; color: #64748b;">Quantity:</td>
          <td style="padding: 6px 0; color: #0f172a; font-weight: 600;">{{seatCount}} Ticket(s)</td>
        </tr>
        <tr>
          <td style="padding: 8px 0 0 0; border-top: 1px solid #e2e8f0; color: #64748b;">Total Paid:</td>
          <td style="padding: 8px 0 0 0; border-top: 1px solid #e2e8f0; font-size: 16px; font-weight: 700; color: #059669;">₹{{totalAmount}} INR</td>
        </tr>
      </table>
    </div>

    <!-- QR Code Section -->
    <div style="text-align: center; background-color: #fafafa; border: 2px dashed #cbd5e1; border-radius: 12px; padding: 24px; margin: 24px 0;">
      <p style="margin: 0 0 12px 0; font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; color: #475569;">
        Turnstile Gate QR Pass
      </p>
      <div>
        {{qrCodeImg}}
      </div>
      <p style="margin: 12px 0 0 0; font-family: monospace; font-size: 14px; font-weight: 700; color: #0f172a; letter-spacing: 1.5px;">
        {{bookingRef}}
      </p>
      <p style="margin: 4px 0 0 0; font-size: 11px; color: #94a3b8; font-family: monospace;">
        Cryptographic Gate Token: {{verificationToken}}
      </p>
    </div>

    <!-- Venue Entry Guidelines -->
    <div style="background-color: #eff6ff; border-left: 4px solid #3b82f6; border-radius: 4px; padding: 12px 16px; font-size: 13px; color: #1e40af; margin-bottom: 24px;">
      <strong>Venue Entry Note:</strong> Turnstiles open 45 minutes before scheduled start time. Present this digital pass on your smartphone or printout for instant contactless scanning.
    </div>

    <!-- Footer -->
    <div style="border-top: 1px solid #e2e8f0; padding-top: 16px; font-size: 12px; color: #94a3b8; text-align: center; line-height: 1.5;">
      <p style="margin: 0;">Sent by {{companyName}} &bull; Need help? Contact <a href="mailto:{{supportEmail}}" style="color: #4338ca; text-decoration: none;">{{supportEmail}}</a></p>
    </div>
  </div>
</div>`
  },

  waitlist_offer: {
    id: 'waitlist_offer',
    name: 'Waitlist Priority Seat Offer',
    type: 'waitlist_offer',
    category: 'waitlist',
    subject: '🎉 Seat Available for You: {{eventTitle}} (Tier: {{categoryCode}})',
    description: 'Sent automatically to the next queued customer when a seat is cancelled or unlocked.',
    variables: [
      { key: 'customerName', label: 'Candidate Name', sampleValue: 'Aarav Patel', description: 'Queued customer name' },
      { key: 'customerEmail', label: 'Candidate Email', sampleValue: 'aarav.patel@example.com', description: 'Recipient email' },
      { key: 'eventTitle', label: 'Show Title', sampleValue: 'Taylor Swift: The Eras Symphony', description: 'Event name' },
      { key: 'venueName', label: 'Venue Location', sampleValue: 'Wankhede Arena, Mumbai', description: 'Venue location' },
      { key: 'categoryCode', label: 'Seat Tier', sampleValue: 'VIP', description: 'VIP, Premium, Standard, or Accessible' },
      { key: 'seatLabel', label: 'Seat Number', sampleValue: 'Seat A1', description: 'Specific seat label offered' },
      { key: 'seatPrice', label: 'Seat Price (INR)', sampleValue: '1,200', description: 'Price of the offered seat' },
      { key: 'offerExpiresIn', label: 'Expiration Window', sampleValue: '5 minutes', description: 'Time before cascading to next in line' },
      { key: 'claimUrl', label: 'Claim Action URL', sampleValue: '/claim-offer?token=CLAIM-8942-VIP', description: 'Link to direct checkout claim' },
      { key: 'claimToken', label: 'Claim Token Code', sampleValue: 'CLAIM-8942-VIP', description: 'One-time secure token' },
      { key: 'companyName', label: 'Company / Platform', sampleValue: 'ShowTime Elite Queue Engine', description: 'Platform identifier' },
      { key: 'supportEmail', label: 'Support Email', sampleValue: 'concierge@showtime.vip', description: 'Organizer contact' }
    ],
    bodyHtml: `<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; background-color: #ffffff; border: 2px solid #8b5cf6; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 20px rgba(139, 92, 246, 0.15);">
  <!-- Urgent Header -->
  <div style="background: linear-gradient(135deg, #581c87 0%, #3b0764 100%); padding: 32px 28px; text-align: center; color: #ffffff;">
    <span style="display: inline-block; background-color: rgba(234, 179, 8, 0.2); color: #fde047; border: 1px solid rgba(234, 179, 8, 0.4); font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 1.5px; padding: 4px 12px; border-radius: 9999px; margin-bottom: 12px;">⚡ Priority Waitlist Allocation</span>
    <h1 style="color: #ffffff; font-size: 24px; font-weight: 700; margin: 0 0 6px 0;">A Seat Just Opened Up For You!</h1>
    <p style="color: #e9d5ff; font-size: 14px; margin: 0;">{{eventTitle}} &bull; {{venueName}}</p>
  </div>

  <!-- Body Content -->
  <div style="padding: 28px;">
    <p style="font-size: 15px; color: #334155; margin-top: 0; line-height: 1.5;">
      Hi <strong>{{customerName}}</strong>,<br/>
      Great news! A reservation was just cancelled for <strong>{{eventTitle}}</strong>. Because you were next in line on our priority waitlist for category <strong>{{categoryCode}}</strong>, this seat has been reserved exclusively for you.
    </p>

    <!-- Offer Spec Card -->
    <div style="background-color: #faf5ff; border: 1px solid #e9d5ff; border-radius: 12px; padding: 20px; margin: 24px 0;">
      <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
        <tr>
          <td style="padding: 6px 0; color: #6b21a8; width: 45%;">Allocated Seat:</td>
          <td style="padding: 6px 0; color: #1e1b4b; font-weight: 700; font-size: 15px;">{{seatLabel}} ({{categoryCode}})</td>
        </tr>
        <tr>
          <td style="padding: 6px 0; color: #6b21a8;">Ticket Price:</td>
          <td style="padding: 6px 0; color: #059669; font-weight: 700; font-size: 15px;">₹{{seatPrice}} INR</td>
        </tr>
        <tr>
          <td style="padding: 6px 0; color: #b91c1c; font-weight: 600;">Time to Claim:</td>
          <td style="padding: 6px 0; color: #b91c1c; font-weight: 700;">{{offerExpiresIn}}</td>
        </tr>
      </table>
    </div>

    <!-- CTA Button -->
    <div style="text-align: center; margin: 28px 0;">
      <a href="{{claimUrl}}" style="background: linear-gradient(135deg, #7c3aed 0%, #6d28d9 100%); color: #ffffff; text-decoration: none; padding: 14px 32px; border-radius: 10px; font-weight: 700; font-size: 15px; display: inline-block; box-shadow: 0 4px 12px rgba(124, 58, 237, 0.35); letter-spacing: 0.5px;">
        Claim & Complete My Booking &rarr;
      </a>
      <p style="font-size: 12px; color: #64748b; margin: 10px 0 0 0;">
        Direct Claim Token: <code style="background: #f1f5f9; padding: 2px 6px; border-radius: 4px; font-family: monospace;">{{claimToken}}</code>
      </p>
    </div>

    <!-- Expiration Warning Notice -->
    <div style="background-color: #fff7ed; border-left: 4px solid #ea580c; border-radius: 4px; padding: 12px 16px; font-size: 13px; color: #9a3412;">
      <strong>⚠️ Automated Cascade Notice:</strong> If not claimed within {{offerExpiresIn}}, this temporary lock expires and the seat will automatically be offered to the next waitlisted customer.
    </div>

    <!-- Footer -->
    <div style="border-top: 1px solid #e2e8f0; padding-top: 16px; margin-top: 24px; font-size: 12px; color: #94a3b8; text-align: center;">
      <p style="margin: 0;">Automated notification from {{companyName}} &bull; <a href="mailto:{{supportEmail}}" style="color: #7c3aed; text-decoration: none;">Support Concierge</a></p>
    </div>
  </div>
</div>`
  },

  cancellation_confirmed: {
    id: 'cancellation_confirmed',
    name: 'Cancellation & Refund Receipt',
    type: 'cancellation_confirmed',
    category: 'cancellation',
    subject: '↩️ Cancellation & 100% Refund: {{eventTitle}} ({{bookingRef}})',
    description: 'Sent when a user cancels their reservation and triggers waitlist auto-reallocation.',
    variables: [
      { key: 'customerName', label: 'Customer Name', sampleValue: 'Divyanshi Sharma', description: 'Purchaser name' },
      { key: 'customerEmail', label: 'Customer Email', sampleValue: 'divyanshi@showtime.vip', description: 'Customer email' },
      { key: 'eventTitle', label: 'Event Title', sampleValue: 'Interstellar Live Symphony', description: 'Show title' },
      { key: 'venueName', label: 'Venue Location', sampleValue: 'Metro Palladium Theatre, Mumbai', description: 'Venue name' },
      { key: 'eventDate', label: 'Event Date', sampleValue: '2026-09-25', description: 'Event date' },
      { key: 'eventTime', label: 'Event Time', sampleValue: '19:00', description: 'Event time' },
      { key: 'bookingRef', label: 'Booking Reference', sampleValue: 'BK-8942-XF', description: 'Cancelled reference code' },
      { key: 'releasedSeats', label: 'Released Seats', sampleValue: 'Seat A4 (VIP), Seat A5 (VIP)', description: 'Seats released back to pool' },
      { key: 'refundAmount', label: 'Refund Total (INR)', sampleValue: '1,800', description: '100% refunded amount' },
      { key: 'companyName', label: 'Platform Name', sampleValue: 'ShowTime Elite Ticketing', description: 'Company name' },
      { key: 'supportEmail', label: 'Support Email', sampleValue: 'concierge@showtime.vip', description: 'Support email' }
    ],
    bodyHtml: `<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.06);">
  <div style="background: linear-gradient(135deg, #450a0a 0%, #1e1b4b 100%); padding: 32px 28px; text-align: left; border-bottom: 3px solid #ef4444;">
    <span style="display: inline-block; background-color: rgba(239, 68, 68, 0.2); color: #fca5a5; border: 1px solid rgba(239, 68, 68, 0.4); font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 1.5px; padding: 4px 10px; border-radius: 9999px; margin-bottom: 12px;">Cancelled & Refunded</span>
    <h1 style="color: #ffffff; font-size: 22px; font-weight: 700; margin: 0 0 4px 0;">Cancellation Confirmed</h1>
    <p style="color: #cbd5e1; font-size: 14px; margin: 0;">{{eventTitle}} &bull; Ref: {{bookingRef}}</p>
  </div>

  <div style="padding: 28px;">
    <p style="font-size: 15px; color: #334155; margin-top: 0; line-height: 1.5;">
      Hello <strong>{{customerName}}</strong>,<br/>
      Your reservation has been cancelled. A <strong>100% full refund</strong> has been processed to your original payment method.
    </p>

    <div style="background-color: #fef2f2; border: 1px solid #fee2e2; border-radius: 12px; padding: 20px; margin: 24px 0;">
      <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
        <tr>
          <td style="padding: 6px 0; color: #991b1b; width: 45%;">Booking Reference:</td>
          <td style="padding: 6px 0; font-family: monospace; font-weight: 700; color: #7f1d1d;">{{bookingRef}}</td>
        </tr>
        <tr>
          <td style="padding: 6px 0; color: #991b1b;">Released Seats:</td>
          <td style="padding: 6px 0; color: #7f1d1d; font-weight: 600;">{{releasedSeats}}</td>
        </tr>
        <tr>
          <td style="padding: 8px 0 0 0; border-top: 1px solid #fecaca; color: #991b1b;">Refund Amount (100%):</td>
          <td style="padding: 8px 0 0 0; border-top: 1px solid #fecaca; font-size: 16px; font-weight: 700; color: #059669;">₹{{refundAmount}} INR</td>
        </tr>
      </table>
    </div>

    <div style="background-color: #f8fafc; border: 1px dashed #cbd5e1; border-radius: 8px; padding: 12px 16px; font-size: 12px; color: #64748b;">
      <strong>Automated Queue Notice:</strong> Your released seats have been instantly offered to queued waitlist candidates or returned to the live seat inventory.
    </div>

    <div style="border-top: 1px solid #e2e8f0; padding-top: 16px; margin-top: 24px; font-size: 12px; color: #94a3b8; text-align: center;">
      <p style="margin: 0;">{{companyName}} &bull; Support: <a href="mailto:{{supportEmail}}" style="color: #4338ca; text-decoration: none;">{{supportEmail}}</a></p>
    </div>
  </div>
</div>`
  },

  hold_expired: {
    id: 'hold_expired',
    name: 'Seat Hold Expiration Notice',
    type: 'hold_expired',
    category: 'system',
    subject: '⏰ Seat Hold Expired: {{seatLabel}} for {{eventTitle}}',
    description: 'Sent when a customer temporary checkout hold runs out of TTL time.',
    variables: [
      { key: 'customerName', label: 'User Name', sampleValue: 'Aarav Sharma', description: 'Customer name' },
      { key: 'eventTitle', label: 'Show Title', sampleValue: 'Interstellar Live Symphony', description: 'Event name' },
      { key: 'seatLabel', label: 'Expired Seat', sampleValue: 'Seat A4', description: 'Seat label released' },
      { key: 'companyName', label: 'Platform Name', sampleValue: 'ShowTime Elite', description: 'Company name' },
      { key: 'supportEmail', label: 'Support Email', sampleValue: 'concierge@showtime.vip', description: 'Support email' }
    ],
    bodyHtml: `<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.06);">
  <div style="background: #1e293b; padding: 24px 28px; text-align: left; border-bottom: 3px solid #f59e0b;">
    <span style="display: inline-block; background-color: rgba(245, 158, 11, 0.2); color: #fde68a; border: 1px solid rgba(245, 158, 11, 0.4); font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; padding: 4px 10px; border-radius: 9999px; margin-bottom: 8px;">Hold Expired</span>
    <h1 style="color: #ffffff; font-size: 20px; font-weight: 700; margin: 0;">Temporary Seat Hold Expired</h1>
  </div>
  <div style="padding: 28px;">
    <p style="font-size: 14px; color: #334155; margin-top: 0; line-height: 1.5;">
      Hi <strong>{{customerName}}</strong>,<br/>
      Your temporary checkout hold for <strong>{{seatLabel}}</strong> at <strong>{{eventTitle}}</strong> has expired due to inactivity. The seat has been returned to the public seat pool.
    </p>
    <p style="font-size: 13px; color: #64748b;">
      If you still wish to attend, you may return to the seat map and select an open seat.
    </p>
    <div style="border-top: 1px solid #e2e8f0; padding-top: 16px; margin-top: 24px; font-size: 12px; color: #94a3b8; text-align: center;">
      <p style="margin: 0;">{{companyName}} &bull; Support: {{supportEmail}}</p>
    </div>
  </div>
</div>`
  }
};

// In-Memory Storage for Templates
export const emailTemplates: Map<string, EmailTemplate> = new Map();

// Initialize templates
export function initEmailTemplates() {
  for (const [id, template] of Object.entries(DEFAULT_EMAIL_TEMPLATES)) {
    if (!emailTemplates.has(id)) {
      emailTemplates.set(id, { ...template });
    }
  }
}

// Initial call
initEmailTemplates();

// Template Renderer Engine (Replaces {{key}} with values)
export function renderTemplateString(rawString: string, variables: Record<string, string | number>): string {
  let result = rawString;
  for (const [key, val] of Object.entries(variables)) {
    const regex = new RegExp(`{{\\s*${key}\\s*}}`, 'g');
    result = result.replace(regex, String(val ?? ''));
  }
  return result;
}

export function renderEmail(
  templateId: string,
  variables: Record<string, string | number>
): { subject: string; contentHtml: string } {
  const template = emailTemplates.get(templateId) || DEFAULT_EMAIL_TEMPLATES[templateId] || DEFAULT_EMAIL_TEMPLATES.booking_confirmation;

  // Defaults
  const mergedVars: Record<string, string | number> = {
    companyName: 'ShowTime Elite VIP Ticketing',
    supportEmail: 'concierge@showtime.vip',
    ...variables
  };

  const subject = renderTemplateString(template.subject, mergedVars);
  const contentHtml = renderTemplateString(template.bodyHtml, mergedVars);

  return { subject, contentHtml };
}

export function getEmailTemplate(id: string): EmailTemplate | undefined {
  return emailTemplates.get(id);
}

export function getAllEmailTemplates(): EmailTemplate[] {
  return Array.from(emailTemplates.values());
}

export function updateEmailTemplate(
  id: string,
  updates: { subject?: string; bodyHtml?: string },
  updatedBy: string = 'Organiser'
): EmailTemplate {
  const existing = emailTemplates.get(id) || DEFAULT_EMAIL_TEMPLATES[id];
  if (!existing) {
    throw new Error(`Template not found: ${id}`);
  }

  const updated: EmailTemplate = {
    ...existing,
    subject: updates.subject !== undefined ? updates.subject : existing.subject,
    bodyHtml: updates.bodyHtml !== undefined ? updates.bodyHtml : existing.bodyHtml,
    lastUpdated: Date.now(),
    updatedBy
  };

  emailTemplates.set(id, updated);
  return updated;
}

export function resetEmailTemplate(id: string): EmailTemplate {
  const defaultTpl = DEFAULT_EMAIL_TEMPLATES[id];
  if (!defaultTpl) {
    throw new Error(`Default template not found for ${id}`);
  }

  const resetTpl = { ...defaultTpl, lastUpdated: Date.now(), updatedBy: 'System Reset' };
  emailTemplates.set(id, resetTpl);
  return resetTpl;
}
