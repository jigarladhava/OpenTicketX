import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../config/prisma.service';

@Injectable()
export class StagesService {
  constructor(private prisma: PrismaService) {}

  async createStageDefinition(contractId: string, dto: any) {
    const contract = await this.prisma.contract.findUnique({ where: { id: contractId } });
    if (!contract) {
      throw new NotFoundException(`Contract ${contractId} not found`);
    }

    const existing = await this.prisma.stageDefinition.findFirst({
      where: { stageKey: dto.stageKey },
    });
    if (existing) {
      throw new ConflictException(`Stage with key "${dto.stageKey}" already exists`);
    }

    return this.prisma.stageDefinition.create({
      data: {
        contractId,
        stageName: dto.stageName,
        stageKey: dto.stageKey,
        description: dto.description,
        targetHours: dto.targetHours,
        calculationType: dto.calculationType || 'WORKING_HOURS',
        sortOrder: dto.sortOrder || 0,
        isActive: dto.isActive ?? true,
      },
    });
  }

  async getStageDefinitions(contractId: string) {
    return this.prisma.stageDefinition.findMany({
      where: { contractId, isActive: true },
      orderBy: { sortOrder: 'asc' },
      include: {
        transitionsFrom: {
          where: { isActive: true },
          include: { toStage: true },
        },
      },
    });
  }

  async createStageTransition(contractId: string, dto: any) {
    const contract = await this.prisma.contract.findUnique({ where: { id: contractId } });
    if (!contract) {
      throw new NotFoundException(`Contract ${contractId} not found`);
    }

    const fromStage = await this.prisma.stageDefinition.findUnique({ where: { id: dto.fromStageId } });
    const toStage = await this.prisma.stageDefinition.findUnique({ where: { id: dto.toStageId } });
    if (!fromStage || !toStage) {
      throw new NotFoundException('Stage not found');
    }

    return this.prisma.stageTransition.create({
      data: {
        contractId,
        fromStageId: dto.fromStageId,
        toStageId: dto.toStageId,
        transitionLabel: dto.transitionLabel,
        transitionKey: dto.transitionKey,
        requiresInput: dto.requiresInput ?? false,
        inputLabel: dto.inputLabel,
        isActive: dto.isActive ?? true,
      },
    });
  }

  async getStageTransitions(contractId: string) {
    return this.prisma.stageTransition.findMany({
      where: { contractId, isActive: true },
      include: {
        fromStage: true,
        toStage: true,
      },
    });
  }

  async getAvailableTransitions(ticketId: string) {
    const ticket = await this.prisma.ticket.findUnique({
      where: { id: ticketId },
      include: {
        contract: {
          include: {
            stageDefinitions: {
              where: { isActive: true },
              orderBy: { sortOrder: 'asc' },
            },
            stageTransitions: {
              where: { isActive: true },
              include: { fromStage: true, toStage: true },
            },
          },
        },
        ticketStages: {
          orderBy: { startedAt: 'desc' },
          take: 1,
        },
      },
    });

    if (!ticket) {
      throw new NotFoundException(`Ticket ${ticketId} not found`);
    }

    const currentStageId = ticket.ticketStages[0]?.stageId;
    const currentStageKey = ticket.ticketStages[0]?.stageKey;

    const availableTransitions = ticket.contract.stageTransitions.filter(t => {
      if (currentStageId) {
        return t.fromStageId === currentStageId;
      }
      return t.fromStage.stageKey === 'START';
    });

    return {
      ticketId,
      currentStage: currentStageKey,
      stageDefinitions: ticket.contract.stageDefinitions,
      transitions: availableTransitions.map(t => ({
        transitionKey: t.transitionKey,
        transitionLabel: t.transitionLabel,
        requiresInput: t.requiresInput,
        inputLabel: t.inputLabel,
        toStage: {
          id: t.toStage.id,
          stageKey: t.toStage.stageKey,
          stageName: t.toStage.stageName,
          targetHours: t.toStage.targetHours,
          calculationType: t.toStage.calculationType,
        },
      })),
    };
  }

  async startStage(ticketId: string, dto: { transitionKey: string; stageKey: string; inputValue?: string }) {
    const ticket = await this.prisma.ticket.findUnique({
      where: { id: ticketId },
      include: { contract: { include: { stageDefinitions: true } } },
    });
    if (!ticket) {
      throw new NotFoundException(`Ticket ${ticketId} not found`);
    }

    const stage = ticket.contract.stageDefinitions.find(s => s.stageKey === dto.stageKey);
    if (!stage) {
      throw new NotFoundException(`Stage "${dto.stageKey}" not found for this contract`);
    }

    await this.prisma.ticketStage.updateMany({
      where: { ticketId, status: 'ACTIVE' },
      data: { status: 'COMPLETED', completedAt: new Date() },
    });

    return this.prisma.ticketStage.create({
      data: {
        ticketId,
        stageId: stage.id,
        stageKey: stage.stageKey,
        startedAt: new Date(),
        targetHours: stage.targetHours,
        status: 'ACTIVE',
      },
      include: { stage: true },
    });
  }

  async completeStage(ticketId: string, stageId: string) {
    return this.prisma.ticketStage.updateMany({
      where: { ticketId, stageId, status: 'ACTIVE' },
      data: { status: 'COMPLETED', completedAt: new Date() },
    });
  }

  async getTicketStages(ticketId: string) {
    return this.prisma.ticketStage.findMany({
      where: { ticketId },
      orderBy: { startedAt: 'asc' },
      include: { stage: true },
    });
  }
}