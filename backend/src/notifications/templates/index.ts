export const SLA_BREACH_TEMPLATE = (data: { ticketNumber: string; subject: string; dimension: string; elapsedHours: number; targetHours: number }) => ({
  subject: `SLA Breached: ${data.ticketNumber} - ${data.dimension}`,
  html: `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <div style="background: #cf1322; color: white; padding: 20px; text-align: center;">
        <h1 style="margin: 0;">SLA Breach Alert</h1>
      </div>
      <div style="padding: 20px; border: 1px solid #ddd;">
        <table style="width: 100%; border-collapse: collapse;">
          <tr><td style="padding: 8px; font-weight: bold; width: 120px;">Ticket:</td><td style="padding: 8px;">${data.ticketNumber}</td></tr>
          <tr style="background: #f5f5f5;"><td style="padding: 8px; font-weight: bold;">Subject:</td><td style="padding: 8px;">${data.subject}</td></tr>
          <tr><td style="padding: 8px; font-weight: bold;">Dimension:</td><td style="padding: 8px;">${data.dimension}</td></tr>
          <tr style="background: #f5f5f5;"><td style="padding: 8px; font-weight: bold;">Elapsed:</td><td style="padding: 8px; color: #cf1322; font-weight: bold;">${data.elapsedHours.toFixed(1)} hours</td></tr>
          <tr><td style="padding: 8px; font-weight: bold;">Target:</td><td style="padding: 8px;">${data.targetHours} hours</td></tr>
        </table>
      </div>
      <div style="padding: 10px; text-align: center; color: #999; font-size: 12px;">
        Maintenance Ticketing & SLA System - Automated Alert
      </div>
    </div>
  `,
});

export const SLA_WARNING_TEMPLATE = (data: { ticketNumber: string; subject: string; dimension: string; percent: number }) => ({
  subject: `SLA Warning: ${data.ticketNumber} - ${data.dimension} at ${data.percent}%`,
  html: `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <div style="background: #fa8c16; color: white; padding: 20px; text-align: center;">
        <h1 style="margin: 0;">SLA Warning</h1>
      </div>
      <div style="padding: 20px; border: 1px solid #ddd;">
        <p><strong>Ticket:</strong> ${data.ticketNumber}</p>
        <p><strong>Subject:</strong> ${data.subject}</p>
        <p><strong>Dimension:</strong> ${data.dimension}</p>
        <p><strong>Progress:</strong> ${data.percent}% of target reached</p>
        <div style="background: #fffbe6; border: 1px solid #ffe58f; padding: 12px; margin-top: 16px;">
          <strong>Action required:</strong> This ticket is approaching SLA breach. Please prioritize resolution.
        </div>
      </div>
      <div style="padding: 10px; text-align: center; color: #999; font-size: 12px;">
        Maintenance Ticketing & SLA System - Automated Alert
      </div>
    </div>
  `,
});

export const TICKET_ASSIGNED_TEMPLATE = (data: { ticketNumber: string; subject: string; siteName: string; priority: string; contractName: string }) => ({
  subject: `New Ticket Assigned: ${data.ticketNumber}`,
  html: `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <div style="background: #1A365D; color: white; padding: 20px; text-align: center;">
        <h1 style="margin: 0;">New Ticket Assigned</h1>
      </div>
      <div style="padding: 20px; border: 1px solid #ddd;">
        <table style="width: 100%; border-collapse: collapse;">
          <tr><td style="padding: 8px; font-weight: bold; width: 120px;">Ticket:</td><td style="padding: 8px;">${data.ticketNumber}</td></tr>
          <tr style="background: #f5f5f5;"><td style="padding: 8px; font-weight: bold;">Subject:</td><td style="padding: 8px;">${data.subject}</td></tr>
          <tr><td style="padding: 8px; font-weight: bold;">Site:</td><td style="padding: 8px;">${data.siteName}</td></tr>
          <tr style="background: #f5f5f5;"><td style="padding: 8px; font-weight: bold;">Priority:</td><td style="padding: 8px;">${data.priority}</td></tr>
          <tr><td style="padding: 8px; font-weight: bold;">Contract:</td><td style="padding: 8px;">${data.contractName}</td></tr>
        </table>
      </div>
      <div style="padding: 10px; text-align: center; color: #999; font-size: 12px;">
        Maintenance Ticketing & SLA System
      </div>
    </div>
  `,
});

export const DAILY_DIGEST_TEMPLATE = (data: { breached: number; warnings: number; active: number; resolved: number }) => ({
  subject: `Daily SLA Digest: ${data.breached} breached, ${data.warnings} warnings`,
  html: `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <div style="background: #1A365D; color: white; padding: 20px; text-align: center;">
        <h1 style="margin: 0;">Daily SLA Digest</h1>
      </div>
      <div style="padding: 20px; border: 1px solid #ddd;">
        <div style="display: flex; justify-content: space-around; text-align: center; margin-bottom: 20px;">
          <div><h2 style="color: #1A365D; margin: 0;">${data.active}</h2><p>Active</p></div>
          <div><h2 style="color: #cf1322; margin: 0;">${data.breached}</h2><p>Breached</p></div>
          <div><h2 style="color: #fa8c16; margin: 0;">${data.warnings}</h2><p>Warnings</p></div>
          <div><h2 style="color: #389e0d; margin: 0;">${data.resolved}</h2><p>Resolved</p></div>
        </div>
      </div>
      <div style="padding: 10px; text-align: center; color: #999; font-size: 12px;">
        Maintenance Ticketing & SLA System - Daily Digest
      </div>
    </div>
  `,
});
