import { Controller, Get, Post, Put, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { TenderTypesService } from './tender-types.service';
import { CreateTenderTypeDto } from './dto/create-tender-type.dto';
import { UpdateTenderTypeDto } from './dto/update-tender-type.dto';
import { PaginationDto } from '../common/dto/pagination.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRoleType } from '@prisma/client';

@ApiTags('Tender Types')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('tender-types')
export class TenderTypesController {
  constructor(private tenderTypesService: TenderTypesService) {}

  @Post()
  @Roles(UserRoleType.SUPER_ADMIN, UserRoleType.ADMIN)
  @ApiOperation({ summary: 'Create a tender type' })
  create(@Body() dto: CreateTenderTypeDto) {
    return this.tenderTypesService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'List tender types' })
  findAll(@Query() pagination: PaginationDto) {
    return this.tenderTypesService.findAll(pagination);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get tender type by ID' })
  findOne(@Param('id') id: string) {
    return this.tenderTypesService.findOne(id);
  }

  @Put(':id')
  @Roles(UserRoleType.SUPER_ADMIN, UserRoleType.ADMIN)
  @ApiOperation({ summary: 'Update tender type' })
  update(@Param('id') id: string, @Body() dto: UpdateTenderTypeDto) {
    return this.tenderTypesService.update(id, dto);
  }
}
