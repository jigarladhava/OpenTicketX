import { Module } from '@nestjs/common';
import { TicketsService } from './tickets.service';
import { TicketsController } from './tickets.controller';
import { TicketWorkflowService } from './ticket-workflow.service';
import { PrismaService } from '../config/prisma.service';

@Module({
  controllers: [TicketsController],
  providers: [TicketsService, TicketWorkflowService, PrismaService],
  exports: [TicketsService, TicketWorkflowService],
})
export class TicketsModule {}
