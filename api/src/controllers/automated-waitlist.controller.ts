import {
  Body,
  Controller,
  Put,
  Request,
  UseGuards,
  UseInterceptors,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request as ExpressRequest } from 'express';
import { ActivityLogMetadata } from '../decorators/activity-log-metadata.decorator';
import { PermissionTypeDecorator } from '../decorators/permission-type.decorator';
import { AutomatedWaitlistBulkUpdateDTO } from '../dtos/applications/automated-waitlist-bulk-update.dto';
import { AutomatedWaitlistDTO } from '../dtos/applications/automated-waitlist.dto';
import { SuccessDTO } from '../dtos/shared/success.dto';
import { User } from '../dtos/users/user.dto';
import { ApiKeyGuard } from '../guards/api-key.guard';
import { JwtAuthGuard } from '../guards/jwt.guard';
import { ActivityLogInterceptor } from '../interceptors/activity-log.interceptor';
import { AutomatedWaitlistService } from '../services/automated-waitlist.service';
import { defaultValidationPipeOptions } from '../utilities/default-validation-pipe-options';
import { mapTo } from '../utilities/mapTo';

@Controller('automatedWaitlist')
@ApiTags('automatedWaitlist')
@UsePipes(new ValidationPipe(defaultValidationPipeOptions))
@PermissionTypeDecorator('application')
@UseGuards(ApiKeyGuard, JwtAuthGuard)
@UseInterceptors(ActivityLogInterceptor)
export class AutomatedWaitlistController {
  constructor(
    private readonly automatedWaitlistService: AutomatedWaitlistService,
  ) {}

  @Put('waitlistApplications')
  @ApiOperation({
    summary:
      "Move a listing's remaining submitted applications to the waitlist",
    operationId: 'waitlistApplications',
  })
  @ApiOkResponse({ type: SuccessDTO })
  @ActivityLogMetadata([
    { targetPropertyName: 'listingId', propertyPath: 'listingId' },
    { targetPropertyName: 'applicationIds', propertyPath: 'applicationIds' },
  ])
  async waitlistApplications(
    @Request() req: ExpressRequest,
    @Body() dto: AutomatedWaitlistDTO,
  ): Promise<SuccessDTO> {
    return await this.automatedWaitlistService.waitlistApplications(
      dto,
      mapTo(User, req['user']),
    );
  }

  @Put('bulkUpdateStatus')
  @ApiOperation({
    summary:
      'Update the status of many applications on a listing and renumber the waitlist',
    operationId: 'bulkUpdateStatus',
  })
  @ApiOkResponse({ type: SuccessDTO })
  @ActivityLogMetadata([
    { targetPropertyName: 'listingId', propertyPath: 'listingId' },
    { targetPropertyName: 'status', propertyPath: 'status' },
  ])
  async bulkUpdateStatus(
    @Request() req: ExpressRequest,
    @Body() dto: AutomatedWaitlistBulkUpdateDTO,
  ): Promise<SuccessDTO> {
    return await this.automatedWaitlistService.bulkUpdateStatus(
      dto,
      mapTo(User, req['user']),
    );
  }
}
