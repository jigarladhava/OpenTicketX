import {
  Controller,
  Get,
  Post,
  Put,
  Patch,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { TicketsService } from './tickets.service';
import { TicketWorkflowService } from './ticket-workflow.service';
import { CreateTicketDto } from './dto/create-ticket.dto';
import { UpdateTicketDto } from './dto/update-ticket.dto';
import { StatusTransitionDto } from './dto/status-transition.dto';
import { SlaPauseDto, SlaResumeDto } from './dto/sla-pause-resume.dto';
import { PaginationDto } from '../common/dto/pagination.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { UserRoleType } from '@prisma/client';

@ApiTags('Tickets')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('tickets')
export class TicketsController {
  constructor(
    private ticketsService: TicketsService,
    private workflowService: TicketWorkflowService,
  ) {}

  @Post()
  @Roles(UserRoleType.SUPER_ADMIN, UserRoleType.ADMIN, UserRoleType.MANAGER)
  @ApiOperation({ summary: 'Create a ticket' })
  create(@Body() dto: CreateTicketDto, @CurrentUser('id') userId: string) {
    return this.ticketsService.create(dto, userId);
  }

  @Get()
  @ApiOperation({ summary: 'List tickets (paginated, filterable)' })
  findAll(@Query() pagination: PaginationDto, @Query() filters: any) {
    return this.ticketsService.findAll(pagination, filters);
  }

  @Get('dashboard')
  @ApiOperation({ summary: 'Dashboard aggregated stats' })
  getDashboard() {
    return this.ticketsService.getDashboardStats();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get ticket by ID with full details' })
  findOne(@Param('id') id: string) {
    return this.ticketsService.findOne(id);
  }

  @Put(':id')
  @Roles(UserRoleType.SUPER_ADMIN, UserRoleType.ADMIN, UserRoleType.MANAGER)
  @ApiOperation({ summary: 'Update ticket' })
  update(@Param('id') id: string, @Body() dto: UpdateTicketDto) {
    return this.ticketsService.update(id, dto);
  }

  @Patch(':id/status')
  @ApiOperation({ summary: 'Transition ticket status' })
  transitionStatus(
    @Param('id') id: string,
    @Body() dto: StatusTransitionDto,
    @CurrentUser('id') userId: string,
  ) {
    return this.workflowService.transition(
      id,
      dto.status,
      userId,
      dto.reason,
      dto.assignedFieldEngineerId,
    );
  }

  @Post(':id/pause-sla')
  @Roles(UserRoleType.SUPER_ADMIN, UserRoleType.ADMIN, UserRoleType.MANAGER)
  @ApiOperation({ summary: 'Pause SLA timers for a ticket' })
  pauseSla(
    @Param('id') id: string,
    @Body() dto: SlaPauseDto,
    @CurrentUser('id') userId: string,
  ) {
    return this.workflowService.pauseSla(id, userId, dto.pauseReason);
  }

  @Post(':id/resume-sla')
  @Roles(UserRoleType.SUPER_ADMIN, UserRoleType.ADMIN, UserRoleType.MANAGER)
  @ApiOperation({ summary: 'Resume SLA timers for a ticket' })
  resumeSla(
    @Param('id') id: string,
    @Body() dto: SlaResumeDto,
    @CurrentUser('id') userId: string,
  ) {
    return this.workflowService.resumeSla(id, userId, dto.resumeReason);
  }

  @Get(':id/sla-timers')
  @ApiOperation({ summary: 'Get SLA timer state for a ticket' })
  getSlaTimers(@Param('id') id: string) {
    return this.ticketsService.getSlaTimers(id);
  }

  @Get(':id/sla-events')
  @ApiOperation({ summary: 'Get SLA event log for a ticket' })
  getSlaEvents(@Param('id') id: string, @Query() pagination: PaginationDto) {
    return this.ticketsService.getSlaEvents(id, pagination);
  }

  @Get(':id/assignment-history')
  @ApiOperation({ summary: 'Get assignment history for a ticket' })
  getAssignmentHistory(@Param('id') id: string) {
    return this.ticketsService.getAssignmentHistory(id);
  }
}
