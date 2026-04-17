import { Controller, Get, Post, Put, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { SlaProfilesService } from './sla-profiles.service';
import { CreateSLAProfileDto, SLADimensionDto } from './dto/create-sla-profile.dto';
import { UpdateSLAProfileDto } from './dto/update-sla-profile.dto';
import { PaginationDto } from '../common/dto/pagination.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRoleType } from '@prisma/client';

@ApiTags('SLA Profiles')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('sla-profiles')
export class SlaProfilesController {
  constructor(private slaProfilesService: SlaProfilesService) {}

  @Post()
  @Roles(UserRoleType.SUPER_ADMIN, UserRoleType.ADMIN, UserRoleType.MANAGER)
  @ApiOperation({ summary: 'Create an SLA profile' })
  create(@Body() dto: CreateSLAProfileDto) {
    return this.slaProfilesService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'List SLA profiles' })
  findAll(@Query() pagination: PaginationDto) {
    return this.slaProfilesService.findAll(pagination);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get SLA profile by ID' })
  findOne(@Param('id') id: string) {
    return this.slaProfilesService.findOne(id);
  }

  @Put(':id')
  @Roles(UserRoleType.SUPER_ADMIN, UserRoleType.ADMIN, UserRoleType.MANAGER)
  @ApiOperation({ summary: 'Update SLA profile' })
  update(@Param('id') id: string, @Body() dto: UpdateSLAProfileDto) {
    return this.slaProfilesService.update(id, dto);
  }

  @Post(':id/dimensions')
  @Roles(UserRoleType.SUPER_ADMIN, UserRoleType.ADMIN, UserRoleType.MANAGER)
  @ApiOperation({ summary: 'Add dimension to SLA profile' })
  addDimension(@Param('id') id: string, @Body() dto: SLADimensionDto) {
    return this.slaProfilesService.addDimension(id, dto);
  }

  @Put('dimensions/:dimensionId')
  @Roles(UserRoleType.SUPER_ADMIN, UserRoleType.ADMIN)
  @ApiOperation({ summary: 'Update SLA dimension' })
  updateDimension(@Param('dimensionId') dimensionId: string, @Body() dto: any) {
    return this.slaProfilesService.updateDimension(dimensionId, dto);
  }

  @Delete('dimensions/:dimensionId')
  @Roles(UserRoleType.SUPER_ADMIN, UserRoleType.ADMIN)
  @ApiOperation({ summary: 'Remove SLA dimension' })
  removeDimension(@Param('dimensionId') dimensionId: string) {
    return this.slaProfilesService.removeDimension(dimensionId);
  }
}
