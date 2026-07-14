import { Controller, Get, Post, Put, Patch, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { ContractsService } from './contracts.service';
import { CreateContractDto } from './dto/create-contract.dto';
import { UpdateContractDto } from './dto/update-contract.dto';
import { CreatePenaltyRuleDto } from './dto/create-penalty-rule.dto';
import { AssignUserToContractDto } from './dto/assign-user-to-contract.dto';
import { PaginationDto } from '../common/dto/pagination.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRoleType, ContractStatus } from '@prisma/client';

@ApiTags('Contracts')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('contracts')
export class ContractsController {
  constructor(private contractsService: ContractsService) {}

  @Post()
  @Roles(UserRoleType.SUPER_ADMIN, UserRoleType.ADMIN, UserRoleType.MANAGER)
  @ApiOperation({ summary: 'Create a contract' })
  create(@Body() dto: CreateContractDto) {
    return this.contractsService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'List contracts (paginated)' })
  findAll(@Query() pagination: PaginationDto, @Query() filters: any) {
    return this.contractsService.findAll(pagination, filters);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get contract by ID with full details' })
  findOne(@Param('id') id: string) {
    return this.contractsService.findOne(id);
  }

  @Put(':id')
  @Roles(UserRoleType.SUPER_ADMIN, UserRoleType.ADMIN, UserRoleType.MANAGER)
  @ApiOperation({ summary: 'Update contract' })
  update(@Param('id') id: string, @Body() dto: UpdateContractDto) {
    return this.contractsService.update(id, dto);
  }

  @Patch(':id/status')
  @Roles(UserRoleType.SUPER_ADMIN, UserRoleType.ADMIN)
  @ApiOperation({ summary: 'Update contract status' })
  updateStatus(@Param('id') id: string, @Body('status') status: ContractStatus) {
    return this.contractsService.updateStatus(id, status);
  }

  @Post(':id/penalty-rules')
  @Roles(UserRoleType.SUPER_ADMIN, UserRoleType.ADMIN)
  @ApiOperation({ summary: 'Add penalty rule to contract' })
  addPenaltyRule(@Param('id') id: string, @Body() dto: CreatePenaltyRuleDto) {
    return this.contractsService.addPenaltyRule(id, dto);
  }

  @Put(':id/penalty-rules/:ruleId')
  @Roles(UserRoleType.SUPER_ADMIN, UserRoleType.ADMIN)
  @ApiOperation({ summary: 'Update penalty rule' })
  updatePenaltyRule(@Param('id') id: string, @Param('ruleId') ruleId: string, @Body() dto: CreatePenaltyRuleDto) {
    return this.contractsService.updatePenaltyRule(id, ruleId, dto);
  }

  @Delete(':id/penalty-rules/:ruleId')
  @Roles(UserRoleType.SUPER_ADMIN, UserRoleType.ADMIN)
  @ApiOperation({ summary: 'Delete penalty rule' })
  deletePenaltyRule(@Param('id') id: string, @Param('ruleId') ruleId: string) {
    return this.contractsService.deletePenaltyRule(id, ruleId);
  }

  @Get(':id/penalties')
  @ApiOperation({ summary: 'Get penalties for a contract' })
  getPenalties(@Param('id') id: string) {
    return this.contractsService.getPenalties(id);
  }

  @Get(':id/users')
  @ApiOperation({ summary: 'Get organization engineers assigned to contract' })
  getContractUsers(@Param('id') id: string) {
    return this.contractsService.getContractUsers(id);
  }

  @Post(':id/users')
  @Roles(UserRoleType.SUPER_ADMIN, UserRoleType.ADMIN, UserRoleType.MANAGER)
  @ApiOperation({ summary: 'Assign organization engineer to contract' })
  assignUserToContract(@Param('id') id: string, @Body() dto: AssignUserToContractDto) {
    return this.contractsService.assignUserToContract(id, dto);
  }

  @Delete(':id/users/:userId')
  @Roles(UserRoleType.SUPER_ADMIN, UserRoleType.ADMIN, UserRoleType.MANAGER)
  @ApiOperation({ summary: 'Remove organization engineer from contract' })
  removeUserFromContract(@Param('id') id: string, @Param('userId') userId: string) {
    return this.contractsService.removeUserFromContract(id, userId);
  }

  @Get(':id/vendor-shares')
  @ApiOperation({ summary: 'Get vendor shares for a contract' })
  getVendorShares(@Param('id') id: string) {
    return this.contractsService.getVendorShares(id);
  }

  @Post(':id/vendor-shares')
  @Roles(UserRoleType.SUPER_ADMIN, UserRoleType.ADMIN, UserRoleType.MANAGER)
  @ApiOperation({ summary: 'Add a vendor share to a contract' })
  addVendorShare(@Param('id') id: string, @Body() dto: { vendorId: string; sharePercent: number; isPrimary?: boolean }) {
    return this.contractsService.addVendorShare(id, dto);
  }

  @Put(':id/vendor-shares/:shareId')
  @Roles(UserRoleType.SUPER_ADMIN, UserRoleType.ADMIN, UserRoleType.MANAGER)
  @ApiOperation({ summary: 'Update a vendor share' })
  updateVendorShare(
    @Param('id') id: string,
    @Param('shareId') shareId: string,
    @Body() dto: { sharePercent?: number; isPrimary?: boolean },
  ) {
    return this.contractsService.updateVendorShare(id, shareId, dto);
  }

  @Delete(':id/vendor-shares/:shareId')
  @Roles(UserRoleType.SUPER_ADMIN, UserRoleType.ADMIN, UserRoleType.MANAGER)
  @ApiOperation({ summary: 'Remove a vendor share' })
  removeVendorShare(@Param('id') id: string, @Param('shareId') shareId: string) {
    return this.contractsService.removeVendorShare(id, shareId);
  }
}
