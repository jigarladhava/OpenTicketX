import { Controller, Get, Post, Put, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { InstrumentsService } from './instruments.service';
import { CreateInstrumentDto } from './dto/create-instrument.dto';
import { UpdateInstrumentDto } from './dto/update-instrument.dto';
import { PaginationDto } from '../common/dto/pagination.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRoleType } from '@prisma/client';

@ApiTags('Instruments')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('instruments')
export class InstrumentsController {
  constructor(private instrumentsService: InstrumentsService) {}

  @Post()
  @Roles(UserRoleType.SUPER_ADMIN, UserRoleType.ADMIN, UserRoleType.MANAGER)
  @ApiOperation({ summary: 'Create an instrument' })
  create(@Body() dto: CreateInstrumentDto) {
    return this.instrumentsService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'List instruments (paginated)' })
  findAll(@Query() pagination: PaginationDto, @Query() filters: any) {
    return this.instrumentsService.findAll(pagination, filters);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get instrument by ID' })
  findOne(@Param('id') id: string) {
    return this.instrumentsService.findOne(id);
  }

  @Get(':id/history')
  @ApiOperation({ summary: 'Get ticket history for instrument' })
  getHistory(@Param('id') id: string) {
    return this.instrumentsService.getHistory(id);
  }

  @Put(':id')
  @Roles(UserRoleType.SUPER_ADMIN, UserRoleType.ADMIN, UserRoleType.MANAGER)
  @ApiOperation({ summary: 'Update instrument' })
  update(@Param('id') id: string, @Body() dto: UpdateInstrumentDto) {
    return this.instrumentsService.update(id, dto);
  }
}
