import { Module } from '@nestjs/common';
import { AutomatedWaitlistController } from '../controllers/automated-waitlist.controller';
import { AutomatedWaitlistService } from '../services/automated-waitlist.service';
import { EmailModule } from './email.module';
import { PermissionModule } from './permission.module';
import { PrismaModule } from './prisma.module';
import { SnapshotCreateModule } from './snapshot-create.module';

@Module({
  imports: [PrismaModule, PermissionModule, SnapshotCreateModule, EmailModule],
  controllers: [AutomatedWaitlistController],
  providers: [AutomatedWaitlistService],
  exports: [AutomatedWaitlistService],
})
export class AutomatedWaitlistModule {}
