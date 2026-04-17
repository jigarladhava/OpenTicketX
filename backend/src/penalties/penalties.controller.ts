import { Controller, Get, Post, Param, Query, Body, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { PenaltiesService } from './penalties.service';
import { ReviewPenaltyDto, WaivePenaltyDto } from './dto/penalty.dto';
import { PaginationDto } from '../common/dto/pagination.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { UserRoleType } from '@prisma/client';

@ApiTags('Penalties')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('penalties')
export class PenaltiesController {
  constructor(private penaltiesService: PenaltiesService) {}

  @Get()
  @ApiOperation({ summary: 'List penalties (filterable)' })
  findAll(@Query() pagination: PaginationDto, @Query() filters: any) {
    return this.penaltiesService.findAll(pagination, filters);
  }

  @Get('aggregate')
  @ApiOperation({ summary: 'Billing cycle aggregation' })
  getAggregate(@Query() filters: any) {
    return this.penaltiesService.getAggregate(filters);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get penalty detail with items' })
  findOne(@Param('id') id: string) {
    return this.penaltiesService.findOne(id);
  }

  @Post(':id/review')
  @Roles(UserRoleType.SUPER_ADMIN, UserRoleType.ADMIN, UserRoleType.MANAGER)
  @ApiOperation({ summary: 'Review penalty (approve/reject)' })
  review(@Param('id') id: string, @Body() dto: ReviewPenaltyDto, @CurrentUser('id') userId: string) {
    return this.penaltiesService.review(id, dto, userId);
  }

  @Post(':id/waive')
  @Roles(UserRoleType.SUPER_ADMIN, UserRoleType.ADMIN)
  @ApiOperation({ summary: 'Apply waiver to penalty' })
  waive(@Param('id') id: string, @Body() dto: WaivePenaltyDto, @CurrentUser('id') userId: string) {
    return this.penaltiesService.waive(id, dto, userId);
  }

  @Post('calculate/:ticketId')
  @Roles(UserRoleType.SUPER_ADMIN, UserRoleType.ADMIN, UserRoleType.MANAGER)
  @ApiOperation({ summary: 'Trigger penalty calculation for a ticket' })
  calculate(@Param('ticketId') ticketId: string) {
    return this.penaltiesService.calculateForTicket(ticketId);
  }
}
