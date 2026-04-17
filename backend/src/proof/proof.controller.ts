import {
  Controller,
  Get,
  Post,
  Param,
  Query,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  Body,
  Res,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiConsumes } from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { Response } from 'express';
import { ProofService } from './proof.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { UserRoleType } from '@prisma/client';

@ApiTags('Proof Evidence')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('proof')
export class ProofController {
  constructor(private proofService: ProofService) {}

  @Post('upload')
  @Roles(UserRoleType.SUPER_ADMIN, UserRoleType.ADMIN, UserRoleType.MANAGER, UserRoleType.FIELD_ENGINEER)
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Upload proof photo/file' })
  @UseInterceptors(FileInterceptor('file'))
  async upload(
    @UploadedFile() file: { buffer: Buffer; originalname: string; mimetype: string; size: number },
    @Body('ticketId') ticketId: string,
    @Body('siteVisitId') siteVisitId: string | undefined,
    @Body('proofType') proofType: string | undefined,
    @Body('description') description: string | undefined,
    @CurrentUser('id') userId: string,
  ) {
    return this.proofService.upload(
      file,
      ticketId,
      userId,
      siteVisitId,
      proofType,
      description,
    );
  }

  @Get('ticket/:ticketId')
  @ApiOperation({ summary: 'Get all proof for a ticket' })
  findByTicket(@Param('ticketId') ticketId: string) {
    return this.proofService.findByTicket(ticketId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get proof detail' })
  findOne(@Param('id') id: string) {
    return this.proofService.findOne(id);
  }

  @Get(':id/file')
  @ApiOperation({ summary: 'Download proof file' })
  async getFile(@Param('id') id: string, @Res({ passthrough: true }) res: Response) {
    const proof = await this.proofService.findOne(id);
    res.set({
      'Content-Type': proof.mimeType,
      'Content-Disposition': `attachment; filename="${proof.originalName}"`,
    });
    return this.proofService.getFile(id);
  }
}
