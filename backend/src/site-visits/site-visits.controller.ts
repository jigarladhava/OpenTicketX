import { Controller, Get, Post, Put, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { SiteVisitsService } from './site-visits.service';
import { CreateSiteVisitDto } from './dto/create-site-visit.dto';
import { UpdateSiteVisitDto } from './dto/update-site-visit.dto';
import { CheckInDto } from './dto/check-in.dto';
import { CheckOutDto } from './dto/check-out.dto';
import { PaginationDto } from '../common/dto/pagination.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { UserRoleType } from '@prisma/client';

@ApiTags('Site Visits')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('site-visits')
export class SiteVisitsController {
  constructor(private siteVisitsService: SiteVisitsService) {}

  @Post()
  @Roles(UserRoleType.SUPER_ADMIN, UserRoleType.ADMIN, UserRoleType.MANAGER, UserRoleType.FIELD_ENGINEER)
  @ApiOperation({ summary: 'Create a site visit' })
  create(@Body() dto: CreateSiteVisitDto, @CurrentUser('id') userId: string) {
    return this.siteVisitsService.create(dto, userId);
  }

  @Get()
  @ApiOperation({ summary: 'List site visits (filterable)' })
  findAll(@Query() pagination: PaginationDto, @Query() filters: any) {
    return this.siteVisitsService.findAll(pagination, filters);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get site visit by ID' })
  findOne(@Param('id') id: string) {
    return this.siteVisitsService.findOne(id);
  }

  @Put(':id')
  @Roles(UserRoleType.SUPER_ADMIN, UserRoleType.ADMIN, UserRoleType.MANAGER, UserRoleType.FIELD_ENGINEER)
  @ApiOperation({ summary: 'Update site visit' })
  update(@Param('id') id: string, @Body() dto: UpdateSiteVisitDto) {
    return this.siteVisitsService.update(id, dto);
  }

  @Post(':id/check-in')
  @Roles(UserRoleType.FIELD_ENGINEER, UserRoleType.SUPER_ADMIN, UserRoleType.ADMIN)
  @ApiOperation({ summary: 'GPS check-in with geo-fence validation' })
  checkIn(@Param('id') id: string, @Body() dto: CheckInDto, @CurrentUser('id') userId: string) {
    return this.siteVisitsService.checkIn(id, dto, userId);
  }

  @Post(':id/check-out')
  @Roles(UserRoleType.FIELD_ENGINEER, UserRoleType.SUPER_ADMIN, UserRoleType.ADMIN)
  @ApiOperation({ summary: 'GPS check-out' })
  checkOut(@Param('id') id: string, @Body() dto: CheckOutDto) {
    return this.siteVisitsService.checkOut(id, dto);
  }
}
