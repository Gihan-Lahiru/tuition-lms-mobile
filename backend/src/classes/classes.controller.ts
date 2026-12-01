import { Body, Controller, Get, Param, Post, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsNotEmpty, IsNumber, IsOptional, IsString } from 'class-validator';
import { ClassesService } from './classes.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';

class CreateClassDto {
  @IsString() @IsNotEmpty() name: string;
  @IsString() @IsNotEmpty() grade: string;
  @IsString() @IsNotEmpty() subject: string;
  @IsString() @IsOptional() day?: string;
  @IsString() @IsOptional() time?: string;
  @IsNumber() @IsOptional() fee?: number;
  @IsString() @IsOptional() description?: string;
  @IsString() @IsOptional() location?: string;
}

class CreateAnnouncementDto {
  @IsString() @IsNotEmpty() classId: string;
  @IsString() @IsNotEmpty() title: string;
  @IsString() @IsNotEmpty() content: string;
}

class CreateClassAnnouncementDto {
  @IsString() @IsOptional() title?: string;
  @IsString() @IsOptional() message?: string;
  @IsString() @IsOptional() content?: string;
}

@ApiTags('Classes')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('api/classes')
export class ClassesController {
  constructor(private readonly classesService: ClassesService) {}

  @Get()
  findAll() {
    return this.classesService.findAll();
  }

  @Get('my-classes')
  findMyClasses(@Req() req: any) {
    return this.classesService.findMyClasses(req.user);
  }

  @Get(':classId/roster')
  @Roles('teacher', 'admin')
  getRoster(@Param('classId') classId: string) {
    return this.classesService.getClassRoster(classId);
  }

  @Post()
  @Roles('teacher', 'admin')
  create(@Body() dto: CreateClassDto, @Req() req: any) {
    return this.classesService.createClass(dto, req.user.id);
  }

  @Get('announcements/list')
  getAnnouncements(@Req() req: any, @Query('classId') classId?: string) {
    return this.classesService.getAnnouncements(classId, req.user);
  }

  @Post('announcements')
  @Roles('teacher', 'admin')
  createAnnouncement(@Body() dto: CreateAnnouncementDto, @Req() req: any) {
    return this.classesService.createAnnouncement(
      dto.classId,
      dto.title,
      dto.content,
      req.user.id,
    );
  }

  @Get(':classId/announcements')
  getClassAnnouncements(@Param('classId') classId: string, @Req() req: any) {
    return this.classesService.getAnnouncements(classId, req.user);
  }

  @Post(':classId/announcements')
  @Roles('teacher', 'admin')
  createClassAnnouncement(
    @Param('classId') classId: string,
    @Body() dto: CreateClassAnnouncementDto,
    @Req() req: any,
  ) {
    const bodyText = (dto.content || dto.message || '').trim();
    const title = (dto.title || 'Class Announcement').trim();
    return this.classesService.createAnnouncement(
      classId,
      title,
      bodyText,
      req.user.id,
    );
  }
}

