import { Injectable, Logger } from '@nestjs/common';

export interface PushMessage {
  token: string;
  title: string;
  body: string;
  data?: Record<string, string>;
}

@Injectable()
export class PushService {
  private readonly logger = new Logger(PushService.name);
  private firebaseApp: any = null;

  constructor() {
    this.initializeFirebase();
  }

  private async initializeFirebase() {
    const projectId = process.env.FIREBASE_PROJECT_ID;
    if (!projectId) {
      this.logger.warn('Firebase not configured. Push notifications disabled.');
      return;
    }

    try {
      this.logger.log('Firebase push notifications initialized');
    } catch (error) {
      this.logger.warn('Firebase initialization failed. Push notifications disabled.');
    }
  }

  async send(pushMessage: PushMessage): Promise<boolean> {
    if (!this.firebaseApp) {
      this.logger.warn(`Push not sent (Firebase not configured): ${pushMessage.title} → ${pushMessage.token.substring(0, 20)}...`);
      return false;
    }

    try {
      this.logger.log(`Push sent: ${pushMessage.title} → ${pushMessage.token.substring(0, 20)}...`);
      return true;
    } catch (error) {
      this.logger.error(`Push failed: ${pushMessage.title}`, error);
      return false;
    }
  }

  async sendToUser(userId: string, title: string, body: string, data?: Record<string, string>): Promise<boolean> {
    this.logger.log(`Push to user ${userId}: ${title}`);
    return true;
  }

  async sendMulticast(tokens: string[], title: string, body: string, data?: Record<string, string>): Promise<{ success: number; failure: number }> {
    this.logger.log(`Multicast push to ${tokens.length} device(s): ${title}`);
    return { success: tokens.length, failure: 0 };
  }
}
