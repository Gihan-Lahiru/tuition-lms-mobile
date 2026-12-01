import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { Repository } from 'typeorm';
import { v4 as uuid } from 'uuid';
import { Video } from '../database/entities/video.entity';
import { Class } from '../database/entities/class.entity';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { DashboardAccessGuard } from '../common/guards/dashboard-access.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { getSubjectForGrade, normalizeGrade } from '../common/utils/grade.util';

class CreateVideoDto {
  @IsString() @IsNotEmpty() title: string;
  @IsString() @IsNotEmpty() videoUrl: string;
  @IsString() @IsNotEmpty() grade: string;
  @IsString() @IsOptional() description?: string;
  @IsString() @IsOptional() topic?: string;
  @IsString() @IsOptional() duration?: string;
  @IsString() @IsOptional() classId?: string;
}

@ApiTags('Videos')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, DashboardAccessGuard, RolesGuard)
@Controller('api/videos')
export class VideosController {
  constructor(
    @InjectRepository(Video) private readonly videoRepo: Repository<Video>,
    @InjectRepository(Class) private readonly classRepo: Repository<Class>,
  ) {}

  @Get()
  async list(@Req() req: any, @Query('grade') grade?: string) {
    const all = await this.videoRepo.find({ order: { createdAt: 'DESC' } });
    const classes = await this.classRepo.find({ relations: ['students'] });
    const classMap = new Map(classes.map((c) => [c.id, c]));

    const enrich = (v: Video) => {
      const cls = v.classId ? classMap.get(v.classId) : undefined;
      return {
        ...v,
        className: cls?.name || null,
        subject: cls?.subject || getSubjectForGrade(v.grade),
      };
    };

    if (req.user.role === 'teacher' || req.user.role === 'admin') {
      const list = grade
        ? all.filter((v) => normalizeGrade(v.grade) === normalizeGrade(grade))
        : all;
      return list.map(enrich);
    }

    const enrolledClassIds = new Set(
      classes
        .filter((c) => c.students?.some((s) => s.id === req.user.id))
        .map((c) => c.id),
    );
    const targetGrade = normalizeGrade(req.user.grade);

    return all
      .filter((v) => {
        if (enrolledClassIds.size > 0 && v.classId) {
          return enrolledClassIds.has(v.classId);
        }
        return targetGrade ? normalizeGrade(v.grade) === targetGrade : false;
      })
      .map(enrich);
  }

  @Post()
  @Roles('teacher', 'admin')
  async create(@Body() dto: CreateVideoDto, @Req() req: any) {
    let resolvedClassId = dto.classId?.trim() || undefined;
    if (!resolvedClassId) {
      const classes = await this.classRepo.find();
      const matched = classes.find(
        (c) => normalizeGrade(c.grade) === normalizeGrade(dto.grade),
      );
      if (matched) resolvedClassId = matched.id;
    }

    const video = this.videoRepo.create({
      id: uuid(),
      ...dto,
      classId: resolvedClassId,
      teacherId: req.user.id,
    });
    return this.videoRepo.save(video);
  }

  @Delete(':id')
  @Roles('teacher', 'admin')
  async remove(@Param('id') id: string) {
    await this.videoRepo.delete({ id });
    return { deleted: true };
  }
}
