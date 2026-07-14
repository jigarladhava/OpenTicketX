import { Controller, Get, Post, Put, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { WorkingHoursService } from './working-hours.service';
import { CreateWorkingHoursProfileDto } from './dto/create-working-hours-profile.dto';
import { UpdateWorkingHoursProfileDto } from './dto/update-working-hours-profile.dto';
import { PaginationDto } from '../common/dto/pagination.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRoleType } from '@prisma/client';

@ApiTags('Working Hours Profiles')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('working-hours-profiles')
export class WorkingHoursController {
  constructor(private workingHoursService: WorkingHoursService) {}

  @Post()
  @Roles(UserRoleType.SUPER_ADMIN, UserRoleType.ADMIN, UserRoleType.MANAGER)
  @ApiOperation({ summary: 'Create a working hours profile' })
  create(@Body() dto: CreateWorkingHoursProfileDto) {
    return this.workingHoursService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'List working hours profiles' })
  findAll(@Query() pagination: PaginationDto) {
    return this.workingHoursService.findAll(pagination);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get working hours profile by ID' })
  findOne(@Param('id') id: string) {
    return this.workingHoursService.findOne(id);
  }

  @Put(':id')
  @Roles(UserRoleType.SUPER_ADMIN, UserRoleType.ADMIN, UserRoleType.MANAGER)
  @ApiOperation({ summary: 'Update working hours profile' })
  update(@Param('id') id: string, @Body() dto: UpdateWorkingHoursProfileDto) {
    return this.workingHoursService.update(id, dto);
  }

  @Delete(':id')
  @Roles(UserRoleType.SUPER_ADMIN, UserRoleType.ADMIN)
  @ApiOperation({ summary: 'Delete a working hours profile' })
  remove(@Param('id') id: string) {
    return this.workingHoursService.remove(id);
  }

  @Put(':profileId/schedules/:scheduleId')
  @Roles(UserRoleType.SUPER_ADMIN, UserRoleType.ADMIN)
  @ApiOperation({ summary: 'Update a daily schedule' })
  updateSchedule(
    @Param('profileId') profileId: string,
    @Param('scheduleId') scheduleId: string,
    @Body() dto: any,
  ) {
    return this.workingHoursService.updateSchedule(profileId, scheduleId, dto);
  }
}
