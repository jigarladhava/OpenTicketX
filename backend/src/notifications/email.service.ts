import { Injectable, Logger } from '@nestjs/common';

export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private transporter: any = null;

  constructor() {
    this.initializeTransporter();
  }

  private async initializeTransporter() {
    const host = process.env.SMTP_HOST;
    const port = parseInt(process.env.SMTP_PORT ?? '587', 10);
    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASS;

    if (!host || !user) {
      this.logger.warn('SMTP not configured. Email sending is disabled.');
      return;
    }

    try {
      const nodemailer = await import('nodemailer') as any;
      this.transporter = nodemailer.createTransport({
        host,
        port,
        secure: port === 465,
        auth: { user, pass },
      });
      this.logger.log('Email transporter initialized');
    } catch (error) {
      this.logger.warn('Nodemailer not available. Email sending disabled.');
    }
  }

  async send(message: EmailMessage): Promise<boolean> {
    if (!this.transporter) {
      this.logger.warn(`Email not sent (SMTP not configured): ${message.subject} → ${message.to}`);
      return false;
    }

    try {
      const result = await this.transporter.sendMail({
        from: process.env.SMTP_FROM ?? '"Maintenance Tickets" <noreply@ticketsystem.com>',
        to: message.to,
        subject: message.subject,
        html: message.html,
        text: message.text,
      });
      this.logger.log(`Email sent: ${message.subject} → ${message.to} (${result.messageId})`);
      return true;
    } catch (error) {
      this.logger.error(`Email failed: ${message.subject} → ${message.to}`, error);
      return false;
    }
  }

  async sendSlaBreachAlert(to: string, data: { ticketNumber: string; subject: string; dimension: string; elapsedHours: number; targetHours: number }) {
    return this.send({
      to,
      subject: `SLA Breached: ${data.ticketNumber} - ${data.dimension}`,
      html: `
        <h2 style="color: #cf1322;">SLA Breach Alert</h2>
        <p><strong>Ticket:</strong> ${data.ticketNumber}</p>
        <p><strong>Subject:</strong> ${data.subject}</p>
        <p><strong>Dimension:</strong> ${data.dimension}</p>
        <p><strong>Elapsed:</strong> ${data.elapsedHours.toFixed(1)} hours (target: ${data.targetHours} hours)</p>
        <hr />
        <p style="color: #666;">This is an automated alert from the Maintenance Ticketing System.</p>
      `,
      text: `SLA Breach Alert - Ticket ${data.ticketNumber}: ${data.dimension} breached at ${data.elapsedHours.toFixed(1)}h (target: ${data.targetHours}h)`,
    });
  }

  async sendSlaWarningAlert(to: string, data: { ticketNumber: string; subject: string; dimension: string; percent: number }) {
    return this.send({
      to,
      subject: `SLA Warning: ${data.ticketNumber} - ${data.dimension} at ${data.percent}%`,
      html: `
        <h2 style="color: #fa8c16;">SLA Warning</h2>
        <p><strong>Ticket:</strong> ${data.ticketNumber}</p>
        <p><strong>Subject:</strong> ${data.subject}</p>
        <p><strong>Dimension:</strong> ${data.dimension}</p>
        <p><strong>Progress:</strong> ${data.percent}% of target reached</p>
        <hr />
        <p style="color: #666;">This is an automated alert from the Maintenance Ticketing System.</p>
      `,
      text: `SLA Warning - Ticket ${data.ticketNumber}: ${data.dimension} at ${data.percent}%`,
    });
  }

  async sendTicketAssigned(to: string, data: { ticketNumber: string; subject: string; siteName: string; priority: string }) {
    return this.send({
      to,
      subject: `New Ticket Assigned: ${data.ticketNumber}`,
      html: `
        <h2>New Ticket Assigned</h2>
        <p><strong>Ticket:</strong> ${data.ticketNumber}</p>
        <p><strong>Subject:</strong> ${data.subject}</p>
        <p><strong>Site:</strong> ${data.siteName}</p>
        <p><strong>Priority:</strong> ${data.priority}</p>
        <hr />
        <p style="color: #666;">Please check the system for details and take action.</p>
      `,
      text: `Ticket ${data.ticketNumber} assigned: ${data.subject} at ${data.siteName} (${data.priority})`,
    });
  }

  async sendTicketStatusChange(to: string, data: { ticketNumber: string; subject: string; oldStatus: string; newStatus: string }) {
    return this.send({
      to,
      subject: `Ticket ${data.ticketNumber}: Status changed to ${data.newStatus}`,
      html: `
        <h2>Ticket Status Update</h2>
        <p><strong>Ticket:</strong> ${data.ticketNumber}</p>
        <p><strong>Subject:</strong> ${data.subject}</p>
        <p><strong>Status:</strong> ${data.oldStatus} → <strong>${data.newStatus}</strong></p>
        <hr />
        <p style="color: #666;">This is an automated notification from the Maintenance Ticketing System.</p>
      `,
      text: `Ticket ${data.ticketNumber}: ${data.oldStatus} → ${data.newStatus}`,
    });
  }

  async sendSlaDigest(to: string, data: { breached: number; warnings: number; totalActive: number }) {
    return this.send({
      to,
      subject: `Daily SLA Digest: ${data.breached} breached, ${data.warnings} warnings`,
      html: `
        <h2>Daily SLA Digest</h2>
        <p><strong>Active Tickets:</strong> ${data.totalActive}</p>
        <p style="color: #cf1322;"><strong>SLA Breached:</strong> ${data.breached}</p>
        <p style="color: #fa8c16;"><strong>SLA Warnings:</strong> ${data.warnings}</p>
        <hr />
        <p style="color: #666;">Login to the system for details.</p>
      `,
      text: `Daily SLA Digest: ${data.totalActive} active, ${data.breached} breached, ${data.warnings} warnings`,
    });
  }
}
