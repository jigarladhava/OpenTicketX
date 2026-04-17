import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../config/prisma.service';
import { ScadaWebhookDto } from './dto/scada-webhook.dto';

@Injectable()
export class IntegrationsService {
  private readonly logger = new Logger(IntegrationsService.name);

  constructor(private prisma: PrismaService) {}

  async createAutoTicket(dto: ScadaWebhookDto, source: string) {
    const site = await this.prisma.siteLocation.findUnique({
      where: { siteCode: dto.siteCode },
    });
    if (!site) {
      throw new NotFoundException(`Site ${dto.siteCode} not found`);
    }

    let contractId = dto.contractId;
    let vendorId = dto.vendorId;

    if (!contractId) {
      const contractSite = await this.prisma.contractSite.findFirst({
        where: { siteId: site.id },
        include: { contract: true },
      });
      if (contractSite) {
        contractId = contractSite.contractId;
        vendorId = vendorId ?? contractSite.contract.vendorId;
      }
    }

    if (!contractId) {
      throw new NotFoundException(`No active contract found for site ${dto.siteCode}`);
    }

    const systemUser = await this.prisma.user.findFirst({
      where: { email: 'admin@ticketsystem.com' },
    });

    const instrumentIds: string[] = [];
    if (dto.instrumentCodes && dto.instrumentCodes.length > 0) {
      const instruments = await this.prisma.instrument.findMany({
        where: { instrumentCode: { in: dto.instrumentCodes } },
        select: { id: true },
      });
      instrumentIds.push(...instruments.map((i) => i.id));
    }

    const ticketNumber = await this.generateTicketNumber();

    const ticket = await this.prisma.ticket.create({
      data: {
        ticketNumber,
        subject: `[${source}] ${dto.subject}`,
        description: dto.description ?? `Automatically created by ${source} integration`,
        priority: dto.priority ?? 'HIGH',
        contractId,
        vendorId,
        siteLocationId: site.id,
        failureType: dto.failureType ?? 'DEVICE_FAILURE',
        failureTimestamp: new Date(),
        slaProfileId: (await this.prisma.contract.findUnique({ where: { id: contractId } }))?.slaProfileId,
        createdById: systemUser?.id ?? (await this.prisma.user.findFirst())?.id ?? '',
        instruments: instrumentIds.length > 0
          ? { create: instrumentIds.map((instrumentId) => ({ instrumentId })) }
          : undefined,
      },
      include: {
        contract: true,
        vendor: true,
        siteLocation: true,
        instruments: { include: { instrument: true } },
      },
    });

    this.logger.log(`Auto-ticket created: ${ticket.ticketNumber} from ${source}`);
    return ticket;
  }

  private async generateTicketNumber(): Promise<string> {
    const now = new Date();
    const year = now.getFullYear().toString().slice(-2);
    const month = (now.getMonth() + 1).toString().padStart(2, '0');
    const prefix = `TKT-${year}${month}-`;

    const lastTicket = await this.prisma.ticket.findFirst({
      where: { ticketNumber: { startsWith: prefix } },
      orderBy: { ticketNumber: 'desc' },
      select: { ticketNumber: true },
    });

    let seq = 1;
    if (lastTicket) {
      const lastSeq = parseInt(lastTicket.ticketNumber.split('-').pop() ?? '0', 10);
      seq = lastSeq + 1;
    }

    return `${prefix}${seq.toString().padStart(4, '0')}`;
  }
}
