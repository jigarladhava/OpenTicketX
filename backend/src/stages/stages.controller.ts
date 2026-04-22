import { Controller, Get, Post, Put, Delete, Body, Param, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { StagesService } from './stages.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRoleType } from '@prisma/client';

@ApiTags('Stages')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('contracts/:contractId/stages')
export class StagesController {
  constructor(private stagesService: StagesService) {}

  @Get()
  @ApiOperation({ summary: 'Get all stage definitions for a contract' })
  getStageDefinitions(@Param('contractId') contractId: string) {
    return this.stagesService.getStageDefinitions(contractId);
  }

  @Post()
  @Roles(UserRoleType.SUPER_ADMIN, UserRoleType.ADMIN)
  @ApiOperation({ summary: 'Create a stage definition' })
  createStageDefinition(@Param('contractId') contractId: string, @Body() dto: any) {
    return this.stagesService.createStageDefinition(contractId, dto);
  }

  @Get('transitions')
  @ApiOperation({ summary: 'Get all stage transitions for a contract' })
  getStageTransitions(@Param('contractId') contractId: string) {
    return this.stagesService.getStageTransitions(contractId);
  }

  @Post('transitions')
  @Roles(UserRoleType.SUPER_ADMIN, UserRoleType.ADMIN)
  @ApiOperation({ summary: 'Create a stage transition' })
  createStageTransition(@Param('contractId') contractId: string, @Body() dto: any) {
    return this.stagesService.createStageTransition(contractId, dto);
  }

  @Get('tickets/:ticketId/available')
  @ApiOperation({ summary: 'Get available stage transitions for a ticket' })
  getAvailableTransitions(@Param('ticketId') ticketId: string) {
    return this.stagesService.getAvailableTransitions(ticketId);
  }

  @Post('tickets/:ticketId/start')
  @ApiOperation({ summary: 'Start a stage for a ticket' })
  startStage(@Param('ticketId') ticketId: string, @Body() dto: { transitionKey: string; stageKey: string; inputValue?: string }) {
    return this.stagesService.startStage(ticketId, dto);
  }

  @Get('tickets/:ticketId/stages')
  @ApiOperation({ summary: 'Get all stages for a ticket' })
  getTicketStages(@Param('ticketId') ticketId: string) {
    return this.stagesService.getTicketStages(ticketId);
  }
}