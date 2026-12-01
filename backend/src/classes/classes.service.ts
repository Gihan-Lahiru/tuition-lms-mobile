import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { v4 as uuid } from 'uuid';
import { Class } from '../database/entities/class.entity';
import { User } from '../database/entities/user.entity';
import { Announcement } from '../database/entities/announcement.entity';
import { Notification } from '../database/entities/notification.entity';
import { PushNotificationService } from '../content/push-notification.service';
import { normalizeGrade } from '../common/utils/grade.util';

@Injectable()
export class ClassesService {
  constructor(
    @InjectRepository(Class)
    private readonly classRepo: Repository<Class>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(Announcement)
    private readonly announcementRepo: Repository<Announcement>,
    @InjectRepository(Notification)
    private readonly notifRepo: Repository<Notification>,
    private readonly pushService: PushNotificationService,
  ) {}

  async findAll() {
    return this.classRepo.find({
      relations: ['teacher', 'students'],
      order: { createdAt: 'DESC' },
    });
  }

  async findMyClasses(user: { id: string; role: string; grade?: string }) {
    const all = await this.classRepo.find({
      relations: ['teacher', 'students'],
      order: { createdAt: 'DESC' },
    });

    if (user.role === 'teacher' || user.role === 'admin') {
      return all.map((c) => ({
        ...c,
        studentCount: c.students?.length || 0,
      }));
    }

    const userNormGrade = normalizeGrade(user.grade);
    const explicitlyEnrolled = all.filter((c) =>
      c.students?.some((s) => s.id === user.id),
    );
    const enrolled =
      explicitlyEnrolled.length > 0
        ? explicitlyEnrolled
        : all.filter((c) => userNormGrade && normalizeGrade(c.grade) === userNormGrade);

    return enrolled.map((c) => ({
      id: c.id,
      name: c.name,
      title: c.title || c.name,
      grade: c.grade,
      subject: c.subject,
      day: c.day,
      time: c.time,
      fee: c.fee,
      description: c.description,
      location: c.location,
      teacherName: c.teacher?.name || 'Teacher',
      studentCount: c.students?.length || 0,
    }));
  }

  async getClassRoster(classId: string) {
    const cls = await this.classRepo.findOne({
      where: { id: classId },
      relations: ['students'],
    });
    if (!cls) throw new NotFoundException('Class not found');
    const roster = (cls.students || []).filter((s) => s.role === 'student');
    if (roster.length > 0) {
      return roster.map((s) => ({
        id: s.id,
        name: s.name,
        email: s.email,
        grade: s.grade,
        paymentStatus: s.paymentStatus,
        approvalStatus: s.approvalStatus,
      }));
    }
    // Fallback by grade matching if no explicit join entries exist
    const norm = normalizeGrade(cls.grade);
    const students = await this.userRepo.find({ where: { role: 'student', approvalStatus: 'approved' } });
    return students
      .filter((s) => normalizeGrade(s.grade) === norm)
      .map((s) => ({
        id: s.id,
        name: s.name,
        email: s.email,
        grade: s.grade,
        paymentStatus: s.paymentStatus,
        approvalStatus: s.approvalStatus,
      }));
  }

  async createClass(
    dto: {
      name: string;
      grade: string;
      subject: string;
      day?: string;
      time?: string;
      fee?: number;
      description?: string;
      location?: string;
    },
    teacherId: string,
  ) {
    const entity = this.classRepo.create({
      id: uuid(),
      ...dto,
      title: dto.name,
      teacherId,
    });
    return this.classRepo.save(entity);
  }

  async getAnnouncements(
    classId?: string,
    user?: { id: string; role: string; grade?: string },
  ) {
    const allAnnouncements = await this.announcementRepo.find({
      order: { createdAt: 'DESC' },
    });
    const classes = await this.classRepo.find({ relations: ['students'] });
    const classMap = new Map(classes.map((c) => [c.id, c]));

    let list = classId
      ? allAnnouncements.filter((a) => a.classId === classId)
      : allAnnouncements;

    if (user && user.role === 'student') {
      const userNormGrade = normalizeGrade(user.grade);
      const enrolledIds = new Set(
        classes
          .filter((c) => c.students?.some((s) => s.id === user.id))
          .map((c) => c.id),
      );
      const matchingIds =
        enrolledIds.size > 0
          ? enrolledIds
          : new Set(
              classes
                .filter((c) => userNormGrade && normalizeGrade(c.grade) === userNormGrade)
                .map((c) => c.id),
            );
      list = list.filter((a) => matchingIds.has(a.classId));
    }

    return list.map((a) => {
      const cls = classMap.get(a.classId);
      return {
        ...a,
        className: cls?.name || null,
        subject: cls?.subject || null,
        grade: cls?.grade || null,
      };
    });
  }

  async createAnnouncement(
    classId: string,
    title: string,
    content: string,
    teacherId: string,
  ) {
    const cls = await this.classRepo.findOne({
      where: { id: classId },
      relations: ['students'],
    });
    if (!cls) throw new NotFoundException('Class not found');

    const cleanTitle = title.trim();
    const cleanContent = content.trim();

    const item = this.announcementRepo.create({
      id: uuid(),
      classId,
      title: cleanTitle,
      content: cleanContent,
      teacherId,
    });
    const saved = await this.announcementRepo.save(item);

    // Resolve all students enrolled in this class (or matching grade fallback)
    const enrolledIds = new Set(
      (cls.students || []).filter((s) => s.role === 'student').map((s) => s.id),
    );
    const normClsGrade = normalizeGrade(cls.grade);
    if (normClsGrade) {
      const gradeStudents = await this.userRepo.find({
        where: { role: 'student', approvalStatus: 'approved' },
      });
      for (const st of gradeStudents) {
        if (enrolledIds.size === 0 && normalizeGrade(st.grade) === normClsGrade) {
          enrolledIds.add(st.id);
        }
      }
    }

    const studentIds = Array.from(enrolledIds);
    if (studentIds.length > 0) {
      const notifRows = studentIds.map((sid) =>
        this.notifRepo.create({
          id: uuid(),
          userId: sid,
          title: `${cls.grade} Announcement: ${cleanTitle}`,
          message: cleanContent,
          type: 'announcement',
          isRead: false,
        }),
      );
      await this.notifRepo.save(notifRows);
    }

    // Dispatch background Web Push notification to phones (works even when app is closed)
    const pushResult = await this.pushService.sendToUsers(studentIds, {
      title: `${cls.grade} • ${cleanTitle}`,
      body: cleanContent,
      url: '/lms/classes',
      tag: `announcement-${saved.id}`,
      data: { type: 'announcement', classId: cls.id, announcementId: saved.id },
    });

    return {
      ...saved,
      className: cls.name,
      grade: cls.grade,
      subject: cls.subject,
      notifiedStudents: studentIds.length,
      pushSent: pushResult.success,
      pushFailed: pushResult.failed,
    };
  }
}

