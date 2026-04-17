import { Module } from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { NotificationsController } from './notifications.controller';
import { EmailService } from './email.service';
import { PushService } from './push.service';
import { PrismaService } from '../config/prisma.service';

@Module({
  controllers: [NotificationsController],
  providers: [NotificationsService, EmailService, PushService, PrismaService],
  exports: [NotificationsService, EmailService, PushService],
})
export class NotificationsModule {}
