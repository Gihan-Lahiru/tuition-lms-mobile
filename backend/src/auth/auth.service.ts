import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import * as path from 'path';
import * as fs from 'fs';
import { v4 as uuid } from 'uuid';
import { User } from '../database/entities/user.entity';
import { Class } from '../database/entities/class.entity';
import { ChangePasswordDto, LoginDto, RegisterDto } from './dto/auth.dto';
import {
  getFeeForGrade,
  getSubjectForGrade,
  normalizeGrade,
} from '../common/utils/grade.util';
import {
  ensureUploadSubdir,
  sanitizeFilename,
  validateUploadedFile,
} from '../common/utils/file-validation.util';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private readonly usersRepo: Repository<User>,
    @InjectRepository(Class)
    private readonly classRepo: Repository<Class>,
    private readonly jwtService: JwtService,
  ) {}

  sanitizeUser(user: User) {
    const { password: _pwd, ...safe } = user;
    const now = new Date();
    const graceExpired =
      safe.role === 'student' &&
      (!safe.dashboardAccess ||
        (safe.paymentDueDate &&
          safe.paymentStatus !== 'paid' &&
          now > new Date(safe.paymentDueDate)));

    return {
      ...safe,
      isGraceLocked: Boolean(graceExpired),
      normalizedGrade: normalizeGrade(safe.grade),
      subjectArea: getSubjectForGrade(safe.grade),
      expectedFee: getFeeForGrade(safe.grade),
    };
  }

  /**
   * Automatically links a student to the classes matching their grade/subject
   * so notes, papers, videos, assignments, quizzes, and announcements remain
   * strictly aligned to the student's enrolled subject area.
   */
  async syncStudentEnrollments(user: User): Promise<void> {
    if (user.role !== 'student') return;
    const targetNorm = normalizeGrade(user.grade);
    if (!targetNorm) return;

    const classes = await this.classRepo.find({ relations: ['students'] });
    for (const cls of classes) {
      const clsNorm = normalizeGrade(cls.grade);
      const isMatch = clsNorm === targetNorm;
      const alreadyEnrolled = (cls.students || []).some((s) => s.id === user.id);

      if (isMatch && !alreadyEnrolled) {
        cls.students = [...(cls.students || []), user];
        await this.classRepo.save(cls);
      } else if (!isMatch && alreadyEnrolled) {
        cls.students = (cls.students || []).filter((s) => s.id !== user.id);
        await this.classRepo.save(cls);
      }
    }
  }

  async login(dto: LoginDto) {
    const email = dto.email.trim().toLowerCase();
    const user = await this.usersRepo.findOne({ where: { email } });
    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const ok = await bcrypt.compare(dto.password, user.password);
    if (!ok) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const sessionId = uuid();
    user.currentSessionId = sessionId;
    await this.usersRepo.save(user);

    const token = await this.jwtService.signAsync({
      sub: user.id,
      role: user.role,
      sid: sessionId,
    });

    return {
      access_token: token,
      token,
      user: this.sanitizeUser(user),
    };
  }

  async register(dto: RegisterDto) {
    const email = dto.email.trim().toLowerCase();
    const existing = await this.usersRepo.findOne({ where: { email } });
    if (existing) {
      throw new ConflictException('Email is already registered');
    }

    const hashedPassword = await bcrypt.hash(dto.password, 10);
    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + 14); // Standard 14-day grace period

    const grade = dto.grade?.trim() || 'Grade 10';
    const subjectArea = getSubjectForGrade(grade);
    const defaultTuitionClass =
      grade.toLowerCase().includes('a/l')
        ? grade
        : `${grade} ${subjectArea === 'O/L Science' ? 'Science' : subjectArea}`;

    const user = this.usersRepo.create({
      id: uuid(),
      email,
      name: dto.name.trim(),
      password: hashedPassword,
      role: 'student',
      grade,
      phone: dto.phone?.trim(),
      tuitionClass: dto.tuitionClass?.trim() || defaultTuitionClass,
      emailVerified: true,
      approvalStatus: 'pending',
      status: 'active',
      paymentStatus: 'unpaid',
      paymentDueDate: dueDate,
      dashboardAccess: true,
    });

    await this.usersRepo.save(user);
    await this.syncStudentEnrollments(user);

    const sessionId = uuid();
    user.currentSessionId = sessionId;
    await this.usersRepo.save(user);

    const token = await this.jwtService.signAsync({
      sub: user.id,
      role: user.role,
      sid: sessionId,
    });

    return {
      message: 'Registration successful. Awaiting teacher approval.',
      access_token: token,
      token,
      user: this.sanitizeUser(user),
    };
  }

  async getMe(userId: string) {
    const user = await this.usersRepo.findOne({ where: { id: userId } });
    if (!user) {
      throw new UnauthorizedException('User not found');
    }
    return this.sanitizeUser(user);
  }

  async logout(userId: string) {
    await this.usersRepo.update({ id: userId }, { currentSessionId: null });
    return { message: 'Signed out from active session' };
  }

  async changePassword(userId: string, dto: ChangePasswordDto) {
    const user = await this.usersRepo.findOne({ where: { id: userId } });
    if (!user) {
      throw new UnauthorizedException('User not found');
    }
    const valid = await bcrypt.compare(dto.currentPassword, user.password);
    if (!valid) {
      throw new BadRequestException('Current password is incorrect');
    }
    user.password = await bcrypt.hash(dto.newPassword, 10);
    user.currentSessionId = uuid();
    await this.usersRepo.save(user);
    return { message: 'Password updated successfully' };
  }

  async updateProfile(
    userId: string,
    data: {
      name?: string;
      phone?: string;
      institute?: string;
      grade?: string;
      tuitionClass?: string;
    },
  ) {
    const user = await this.usersRepo.findOne({ where: { id: userId } });
    if (!user) {
      throw new UnauthorizedException('User not found');
    }
    const gradeChanged =
      data.grade !== undefined && data.grade.trim() !== user.grade;

    if (data.name?.trim()) user.name = data.name.trim();
    if (data.phone !== undefined) user.phone = data.phone.trim();
    if (data.institute !== undefined) user.institute = data.institute.trim();
    if (data.grade !== undefined && data.grade.trim()) {
      user.grade = data.grade.trim();
      const subj = getSubjectForGrade(user.grade);
      user.tuitionClass = user.grade.toLowerCase().includes('a/l')
        ? user.grade
        : `${user.grade} ${subj === 'O/L Science' ? 'Science' : subj}`;
    }
    if (data.tuitionClass !== undefined && data.tuitionClass.trim()) {
      user.tuitionClass = data.tuitionClass.trim();
    }

    await this.usersRepo.save(user);
    if (gradeChanged) {
      await this.syncStudentEnrollments(user);
    }
    return this.sanitizeUser(user);
  }

  async updateProfilePicture(userId: string, file: Express.Multer.File) {
    validateUploadedFile(file, ['image/jpeg', 'image/png', 'image/webp']);
    const user = await this.usersRepo.findOne({ where: { id: userId } });
    if (!user) {
      throw new UnauthorizedException('User not found');
    }
    const dir = ensureUploadSubdir('profiles');
    const filename = `${userId}_${Date.now()}_${sanitizeFilename(file.originalname)}`;
    fs.writeFileSync(path.join(dir, filename), file.buffer);
    user.profilePicture = `/uploads/profiles/${filename}`;
    await this.usersRepo.save(user);
    return this.sanitizeUser(user);
  }
}
