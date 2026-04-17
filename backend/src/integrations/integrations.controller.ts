import { Controller, Post, Body, Headers, UseGuards, Logger } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { IntegrationsService } from './integrations.service';
import { ScadaWebhookDto } from './dto/scada-webhook.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';

@ApiTags('Integrations')
@Controller('integrations')
export class IntegrationsController {
  private readonly logger = new Logger(IntegrationsController.name);

  constructor(private integrationsService: IntegrationsService) {}

  @Post('scada/webhook')
  @ApiOperation({ summary: 'SCADA webhook for auto-ticket creation' })
  async handleScadaWebhook(
    @Body() dto: ScadaWebhookDto,
    @Headers('x-scada-secret') secret: string,
  ) {
    const configuredSecret = process.env.SCADA_WEBHOOK_SECRET;
    if (configuredSecret && secret !== configuredSecret) {
      this.logger.warn('SCADA webhook called with invalid secret');
      return { success: false, message: 'Invalid webhook secret' };
    }

    this.logger.log(`SCADA webhook received: ${dto.subject} at ${dto.siteCode}`);
    return this.integrationsService.createAutoTicket(dto, 'SCADA');
  }

  @Post('scada/bulk')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Bulk SCADA event processing' })
  async handleBulkScada(@Body() events: ScadaWebhookDto[]) {
    const results = [];
    for (const event of events) {
      try {
        const result = await this.integrationsService.createAutoTicket(event, 'SCADA_BULK');
        results.push({ success: true, ticketId: result.id });
      } catch (error) {
        results.push({ success: false, subject: event.subject, error: error.message });
      }
    }
    return { processed: results.length, results };
  }
}
