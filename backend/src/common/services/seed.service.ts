import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import * as path from 'path';
import { User } from '../../database/entities/user.entity';
import { Class } from '../../database/entities/class.entity';
import { Assignment } from '../../database/entities/assignment.entity';
import { Submission } from '../../database/entities/submission.entity';
import { Paper } from '../../database/entities/paper.entity';
import { Note } from '../../database/entities/note.entity';
import { Video } from '../../database/entities/video.entity';
import { Payment } from '../../database/entities/payment.entity';
import { Notification } from '../../database/entities/notification.entity';
import { Announcement } from '../../database/entities/announcement.entity';
import { Message } from '../../database/entities/message.entity';
import {
  Question,
  Quiz,
  QuizAttempt,
  QuizAnswer,
  QuizOption,
} from '../../database/entities/quiz.entity';
import { AcademicTerm, ExamResult } from '../../database/entities/result.entity';
import {
  AttendanceRecord,
  AttendanceSession,
} from '../../database/entities/attendance.entity';
import { PdfWatermarkService } from './pdf-watermark.service';

@Injectable()
export class SeedService implements OnApplicationBootstrap {
  private readonly logger = new Logger(SeedService.name);

  constructor(
    @InjectRepository(User) private readonly userRepo: Repository<User>,
    @InjectRepository(Class) private readonly classRepo: Repository<Class>,
    @InjectRepository(Assignment)
    private readonly assignmentRepo: Repository<Assignment>,
    @InjectRepository(Submission)
    private readonly submissionRepo: Repository<Submission>,
    @InjectRepository(Paper) private readonly paperRepo: Repository<Paper>,
    @InjectRepository(Note) private readonly noteRepo: Repository<Note>,
    @InjectRepository(Video) private readonly videoRepo: Repository<Video>,
    @InjectRepository(Payment) private readonly paymentRepo: Repository<Payment>,
    @InjectRepository(Notification)
    private readonly notifRepo: Repository<Notification>,
    @InjectRepository(Announcement)
    private readonly annRepo: Repository<Announcement>,
    @InjectRepository(Message) private readonly messageRepo: Repository<Message>,
    @InjectRepository(Quiz) private readonly quizRepo: Repository<Quiz>,
    @InjectRepository(Question)
    private readonly questionRepo: Repository<Question>,
    @InjectRepository(QuizOption)
    private readonly optionRepo: Repository<QuizOption>,
    @InjectRepository(QuizAttempt)
    private readonly attemptRepo: Repository<QuizAttempt>,
    @InjectRepository(QuizAnswer)
    private readonly answerRepo: Repository<QuizAnswer>,
    @InjectRepository(AcademicTerm)
    private readonly termRepo: Repository<AcademicTerm>,
    @InjectRepository(ExamResult)
    private readonly resultRepo: Repository<ExamResult>,
    @InjectRepository(AttendanceSession)
    private readonly sessionRepo: Repository<AttendanceSession>,
    @InjectRepository(AttendanceRecord)
    private readonly recordRepo: Repository<AttendanceRecord>,
    private readonly watermarkService: PdfWatermarkService,
  ) {}

  async onApplicationBootstrap() {
    if (process.env.DISABLE_AUTO_SEED === 'true') return;
    await this.seedIfEmpty();
  }

  async seedIfEmpty() {
    const count = await this.userRepo.count();
    if (count > 0) return;

    this.logger.log('Seeding MW Learn Science, A/L Chemistry & Biology LMS data...');
    const passwordHash = await bcrypt.hash('Demo@1234', 10);
    const now = new Date();
    const in30Days = new Date(now.getTime() + 30 * 86400000);
    const expiredGrace = new Date(now.getTime() - 2 * 86400000);
    const currentMonthName = now.toLocaleString('en-US', { month: 'long' });
    const currentYear = String(now.getFullYear());
    const monthPrefix = now.toISOString().slice(0, 7);

    // 1. Real Teacher Profile (Maleesha Wickramasinghe)
    const teacher = await this.userRepo.save(
      this.userRepo.create({
        id: 'user-teacher-1',
        email: 'teacher@mwtuition.lk',
        password: passwordHash,
        name: 'Maleesha Wickramasinghe',
        role: 'teacher',
        grade: 'All',
        tuitionClass: 'Grade 6–11 Science, A/L Chemistry & Biology',
        phone: '0771234567',
        institute: 'Prebhashi Hettipola & Focus Hadungamuwa',
        emailVerified: true,
        approvalStatus: 'approved',
        status: 'active',
        paymentStatus: 'paid',
        dashboardAccess: true,
      }),
    );

    // 2. Real Student Accounts Across Subject Areas & Grades
    const studentG10Paid = await this.userRepo.save(
      this.userRepo.create({
        id: 'user-student-1',
        email: 'student@mwtuition.lk',
        password: passwordHash,
        name: 'Kavindu Perera',
        role: 'student',
        grade: 'Grade 10',
        tuitionClass: 'Grade 10 Science',
        institute: 'Prebhashi Hettipola',
        phone: '0719876543',
        emailVerified: true,
        approvalStatus: 'approved',
        status: 'active',
        paymentStatus: 'paid',
        paymentDueDate: in30Days,
        dashboardAccess: true,
      }),
    );

    const studentG10Second = await this.userRepo.save(
      this.userRepo.create({
        id: 'user-student-2',
        email: 'nethmi@mwtuition.lk',
        password: passwordHash,
        name: 'Nethmi Silva',
        role: 'student',
        grade: 'Grade 10',
        tuitionClass: 'Grade 10 Science',
        institute: 'Focus Hadungamuwa',
        phone: '0765554321',
        emailVerified: true,
        approvalStatus: 'approved',
        status: 'active',
        paymentStatus: 'paid',
        paymentDueDate: in30Days,
        dashboardAccess: true,
      }),
    );

    const studentG10Overdue = await this.userRepo.save(
      this.userRepo.create({
        id: 'user-student-overdue',
        email: 'overdue@mwtuition.lk',
        password: passwordHash,
        name: 'Kasun Bandara',
        role: 'student',
        grade: 'Grade 10',
        tuitionClass: 'Grade 10 Science',
        institute: 'Prebhashi Hettipola',
        phone: '0714433221',
        emailVerified: true,
        approvalStatus: 'approved',
        status: 'active',
        paymentStatus: 'unpaid',
        paymentDueDate: expiredGrace,
        dashboardAccess: true,
      }),
    );

    const studentG11 = await this.userRepo.save(
      this.userRepo.create({
        id: 'user-student-g11',
        email: 'senuri@mwtuition.lk',
        password: passwordHash,
        name: 'Senuri Jayawardena',
        role: 'student',
        grade: 'Grade 11',
        tuitionClass: 'Grade 11 Science',
        institute: 'Focus Hadungamuwa',
        phone: '0778822114',
        emailVerified: true,
        approvalStatus: 'approved',
        status: 'active',
        paymentStatus: 'paid',
        paymentDueDate: in30Days,
        dashboardAccess: true,
      }),
    );

    const studentAlChem = await this.userRepo.save(
      this.userRepo.create({
        id: 'user-student-al-chem',
        email: 'tharindu@mwtuition.lk',
        password: passwordHash,
        name: 'Tharindu Bandara',
        role: 'student',
        grade: 'A/L Chemistry',
        tuitionClass: 'A/L Chemistry',
        institute: 'Prebhashi Hettipola',
        phone: '0703344556',
        emailVerified: true,
        approvalStatus: 'approved',
        status: 'active',
        paymentStatus: 'paid',
        paymentDueDate: in30Days,
        dashboardAccess: true,
      }),
    );

    const studentAlBio = await this.userRepo.save(
      this.userRepo.create({
        id: 'user-student-al-bio',
        email: 'dilmi@mwtuition.lk',
        password: passwordHash,
        name: 'Dilmi Fernando',
        role: 'student',
        grade: 'A/L Biology',
        tuitionClass: 'A/L Biology',
        institute: 'Focus Hadungamuwa',
        phone: '0759988771',
        emailVerified: true,
        approvalStatus: 'approved',
        status: 'active',
        paymentStatus: 'paid',
        paymentDueDate: in30Days,
        dashboardAccess: true,
      }),
    );

    const studentG8 = await this.userRepo.save(
      this.userRepo.create({
        id: 'user-student-g8',
        email: 'sahan@mwtuition.lk',
        password: passwordHash,
        name: 'Sahan Rathnayake',
        role: 'student',
        grade: 'Grade 8',
        tuitionClass: 'Grade 8 Science',
        institute: 'Prebhashi Hettipola',
        phone: '0712299334',
        emailVerified: true,
        approvalStatus: 'approved',
        status: 'active',
        paymentStatus: 'paid',
        paymentDueDate: in30Days,
        dashboardAccess: true,
      }),
    );

    // 3. Classes Matching Tuition Syllabus & Pricing Tiers
    const g6Sci = await this.classRepo.save(
      this.classRepo.create({
        id: 'class-g6-sci',
        name: 'Grade 6 Science — Foundation Batch',
        title: 'Grade 6 Science — Foundation Batch',
        grade: 'Grade 6',
        subject: 'Science',
        day: 'Saturday',
        time: '08:00 AM - 10:00 AM',
        fee: 1000,
        location: 'Prebhashi Hettipola / Online Hybrid',
        description: 'Plant & animal diversity, light, sound, heat, energy sources & forces.',
        teacherId: teacher.id,
        students: [],
      }),
    );

    const g7Sci = await this.classRepo.save(
      this.classRepo.create({
        id: 'class-g7-sci',
        name: 'Grade 7 Science — Theory & Experiments',
        title: 'Grade 7 Science — Theory & Experiments',
        grade: 'Grade 7',
        subject: 'Science',
        day: 'Saturday',
        time: '10:30 AM - 12:30 PM',
        fee: 1000,
        location: 'Focus Hadungamuwa / Online Hybrid',
        description: 'Static electricity, acids & bases, microscope usage, atmosphere & heat.',
        teacherId: teacher.id,
        students: [],
      }),
    );

    const g8Sci = await this.classRepo.save(
      this.classRepo.create({
        id: 'class-g8-sci',
        name: 'Grade 8 Science — Intermediate Batch',
        title: 'Grade 8 Science — Intermediate Batch',
        grade: 'Grade 8',
        subject: 'Science',
        day: 'Saturday',
        time: '01:30 PM - 03:30 PM',
        fee: 1000,
        location: 'Prebhashi Hettipola / Online Hybrid',
        description: 'Microorganisms, properties of matter, magnetism, current electricity & solar system.',
        teacherId: teacher.id,
        students: [studentG8],
      }),
    );

    const g9Sci = await this.classRepo.save(
      this.classRepo.create({
        id: 'class-g9-sci',
        name: 'Grade 9 Science — Pre-O/L Batch',
        title: 'Grade 9 Science — Pre-O/L Batch',
        grade: 'Grade 9',
        subject: 'Science',
        day: 'Sunday',
        time: '08:00 AM - 10:30 AM',
        fee: 1000,
        location: 'Focus Hadungamuwa / Online Hybrid',
        description: 'Eye & ear, blood circulation, electrolysis, wave reflection & simple machines.',
        teacherId: teacher.id,
        students: [],
      }),
    );

    const g10Sci = await this.classRepo.save(
      this.classRepo.create({
        id: 'class-g10-sci',
        name: 'Grade 10 Science — O/L Theory & Practicals',
        title: 'Grade 10 Science — O/L Theory & Practicals',
        grade: 'Grade 10',
        subject: 'O/L Science',
        day: 'Saturday',
        time: '04:00 PM - 06:30 PM',
        fee: 1500,
        location: 'Prebhashi Hettipola / Online Hybrid',
        description: 'Newton’s laws, linear motion, chemical bonding, chemical basis of life & current electricity.',
        teacherId: teacher.id,
        students: [studentG10Paid, studentG10Second, studentG10Overdue],
      }),
    );

    const g11Sci = await this.classRepo.save(
      this.classRepo.create({
        id: 'class-g11-sci',
        name: 'Grade 11 Science — O/L Paper & Revision',
        title: 'Grade 11 Science — O/L Paper & Revision',
        grade: 'Grade 11',
        subject: 'O/L Science',
        day: 'Sunday',
        time: '11:00 AM - 01:30 PM',
        fee: 1500,
        location: 'Focus Hadungamuwa / Online Hybrid',
        description: 'Reaction rates, electromagnetic induction, genetics, environment & O/L past paper clinics.',
        teacherId: teacher.id,
        students: [studentG11],
      }),
    );

    const alChem = await this.classRepo.save(
      this.classRepo.create({
        id: 'class-al-chem',
        name: 'A/L Chemistry — Physical, Organic & Inorganic',
        title: 'A/L Chemistry — Physical, Organic & Inorganic',
        grade: 'A/L Chemistry',
        subject: 'A/L Chemistry',
        day: 'Sunday',
        time: '02:30 PM - 05:30 PM',
        fee: 2300,
        location: 'Prebhashi Hettipola / Online Hybrid',
        description: 'Atomic structure, chemical equilibrium, kinetics, s/p/d-block, hydrocarbons & electrochemistry.',
        teacherId: teacher.id,
        students: [studentAlChem],
      }),
    );

    const alBio = await this.classRepo.save(
      this.classRepo.create({
        id: 'class-al-bio',
        name: 'A/L Biology — Cell, Genetics & Physiology',
        title: 'A/L Biology — Cell, Genetics & Physiology',
        grade: 'A/L Biology',
        subject: 'A/L Biology',
        day: 'Saturday',
        time: '06:30 PM - 09:00 PM',
        fee: 2300,
        location: 'Focus Hadungamuwa / Online Hybrid',
        description: 'Cell biology, biochemistry, molecular genetics, plant & human physiology & ecology.',
        teacherId: teacher.id,
        students: [studentAlBio],
      }),
    );

    // 4. Class-Scoped Announcements
    await this.annRepo.save([
      this.annRepo.create({
        id: 'ann-g10-1',
        classId: g10Sci.id,
        title: 'Grade 10 O/L Science Timed Quiz Open',
        content:
          'Complete the Newton’s Laws & Chemical Bonding MCQ Check before Friday 8:00 PM.',
        teacherId: teacher.id,
      }),
      this.annRepo.create({
        id: 'ann-g10-2',
        classId: g10Sci.id,
        title: 'Western Province Past Paper Discussion',
        content:
          'Download the 2024 Grade 10 Science Term Paper from Study Library before Saturday class.',
        teacherId: teacher.id,
      }),
      this.annRepo.create({
        id: 'ann-g11-1',
        classId: g11Sci.id,
        title: 'O/L Science Paper Clinic — Reaction Rates & Induction',
        content: 'Bring completed O/L Model Paper Part B essay answers this Sunday at Focus Hadungamuwa.',
        teacherId: teacher.id,
      }),
      this.annRepo.create({
        id: 'ann-al-chem-1',
        classId: alChem.id,
        title: 'A/L Organic Chemistry Reaction Map Uploaded',
        content: 'New Hydrocarbon & Alcohol summary PDF note added to Study Library.',
        teacherId: teacher.id,
      }),
      this.annRepo.create({
        id: 'ann-al-bio-1',
        classId: alBio.id,
        title: 'A/L Biology Cell & Enzyme Lab Briefing',
        content: 'Complete the Enzyme Kinetics & Cell Ultrastructure MCQ quiz before next session.',
        teacherId: teacher.id,
      }),
      this.annRepo.create({
        id: 'ann-g8-1',
        classId: g8Sci.id,
        title: 'Grade 8 Microorganisms Microscope Practical',
        content: 'Review the Microorganisms & Sound short note before Saturday morning lab.',
        teacherId: teacher.id,
      }),
    ]);

    // 5. Assignments & Student Submissions (per Subject & Grade)
    const in4Days = new Date(now.getTime() + 4 * 86400000);
    const in8Days = new Date(now.getTime() + 8 * 86400000);
    const in10Days = new Date(now.getTime() + 10 * 86400000);

    const assignG10Motion = await this.assignmentRepo.save(
      this.assignmentRepo.create({
        id: 'assign-g10-1',
        classId: g10Sci.id,
        title: 'Newton’s Laws & Force Diagrams Worksheet',
        description:
          'Explain Newton’s 2nd law (F = ma) with two real-world calculations and draw free-body force diagrams.',
        dueDate: in4Days,
        maxMarks: 40,
        allowLateSubmission: true,
        createdById: teacher.id,
      }),
    );

    const assignG10Chem = await this.assignmentRepo.save(
      this.assignmentRepo.create({
        id: 'assign-g10-2',
        classId: g10Sci.id,
        title: 'Ionic vs Covalent Chemical Bonding Structured Sheet',
        description:
          'Draw dot-and-cross diagrams for NaCl, MgO, H2O, and CH4 and compare melting points.',
        dueDate: in10Days,
        maxMarks: 50,
        allowLateSubmission: true,
        createdById: teacher.id,
      }),
    );

    const assignG11 = await this.assignmentRepo.save(
      this.assignmentRepo.create({
        id: 'assign-g11-1',
        classId: g11Sci.id,
        title: 'Electromagnetic Induction & Reaction Rate Essay',
        description:
          'Describe Faraday’s law applications in bicycle dynamos and factors affecting chemical reaction rate.',
        dueDate: in8Days,
        maxMarks: 50,
        allowLateSubmission: true,
        createdById: teacher.id,
      }),
    );

    const assignAlChem = await this.assignmentRepo.save(
      this.assignmentRepo.create({
        id: 'assign-al-chem-1',
        classId: alChem.id,
        title: 'Chemical Equilibrium (Kc / Kp) Structured Problems',
        description:
          'Calculate Kc, Kp and explain Le Chatelier’s Principle shifts for Haber & Contact processes.',
        dueDate: in4Days,
        maxMarks: 60,
        allowLateSubmission: true,
        createdById: teacher.id,
      }),
    );

    const assignAlBio = await this.assignmentRepo.save(
      this.assignmentRepo.create({
        id: 'assign-al-bio-1',
        classId: alBio.id,
        title: 'ATP Synthesis, Calvin Cycle & Cellular Respiration Chart',
        description:
          'Compare substrate-level vs oxidative phosphorylation and outline light-dependent reactions.',
        dueDate: in8Days,
        maxMarks: 50,
        allowLateSubmission: true,
        createdById: teacher.id,
      }),
    );

    const assignG8 = await this.assignmentRepo.save(
      this.assignmentRepo.create({
        id: 'assign-g8-1',
        classId: g8Sci.id,
        title: 'Beneficial & Harmful Microorganisms Report',
        description:
          'List 3 industrial uses of bacteria/yeast and 2 food preservation methods with scientific reasons.',
        dueDate: in10Days,
        maxMarks: 30,
        allowLateSubmission: true,
        createdById: teacher.id,
      }),
    );

    await this.submissionRepo.save([
      this.submissionRepo.create({
        id: 'sub-g10-kavindu',
        assignmentId: assignG10Motion.id,
        studentId: studentG10Paid.id,
        answerText:
          'F = m * a. When a net force of 20 N acts on a 4 kg trolley, acceleration a = 20 / 4 = 5 m/s^2.',
        status: 'graded',
        isLate: false,
        marks: 37,
        remarks: 'Excellent SI units and clear force vector explanation.',
        gradedBy: teacher.id,
        gradedAt: now,
      }),
      this.submissionRepo.create({
        id: 'sub-g11-senuri',
        assignmentId: assignG11.id,
        studentId: studentG11.id,
        answerText:
          'Increasing surface area, temperature, or adding a suitable catalyst increases successful particle collisions per second.',
        status: 'graded',
        isLate: false,
        marks: 45,
        remarks: 'Very accurate collision theory explanation.',
        gradedBy: teacher.id,
        gradedAt: now,
      }),
      this.submissionRepo.create({
        id: 'sub-al-chem-tharindu',
        assignmentId: assignAlChem.id,
        studentId: studentAlChem.id,
        answerText:
          'For N2 + 3H2 <-> 2NH3 (exothermic), high pressure shifts equilibrium right; Kp = Kc(RT)^(-2).',
        status: 'submitted',
        isLate: false,
      }),
    ]);

    // 6. Real Watermark-Ready PDFs for Papers & Notes across Science, Chemistry & Biology
    const uploadBase = process.env.UPLOAD_DIR || path.join(process.cwd(), 'uploads');
    const pdfDefs = [
      {
        file: path.join(uploadBase, 'papers', 'g10_science_2025_model.pdf'),
        title: 'Grade 10 Science — O/L Foundation Model Paper 2025',
        subtitle: 'Physics, Chemistry & Biology | MW Tuition Classes (Time: 2 Hours)',
        lines: [
          'Part A — Multiple Choice & Short Questions (40 Marks)',
          '1. State Newton’s Second Law of Motion and calculate F when m = 5 kg and a = 3 m/s^2.',
          '2. Identify the ionic and covalent bonds present in MgCl2 and NH3.',
          '3. Name two organelles found in plant cells that are absent in animal cells.',
          'Part B — Structured Essay Questions (60 Marks)',
          '4. Plot a velocity-time graph for a vehicle accelerating uniformly from rest to 20 m/s in 10 s.',
          '5. Explain the chemical composition of carbohydrates, proteins, and lipids in living matter.',
        ],
      },
      {
        file: path.join(uploadBase, 'papers', 'g10_science_2024_western.pdf'),
        title: 'Grade 10 Science — Western Province Term Test Paper',
        subtitle: 'Motion, Chemical Bonding & Cell Biology | 2024',
        lines: [
          'Section 1 — Mechanics & Linear Motion',
          '1. Define displacement and distinguish between speed and velocity.',
          '2. A car accelerates uniformly from 5 m/s to 25 m/s in 4 seconds. Find its acceleration.',
          'Section 2 — Chemical Bonding & Formulae',
          '3. Draw the dot-and-cross diagram for Sodium Chloride (NaCl) and Water (H2O).',
        ],
      },
      {
        file: path.join(uploadBase, 'papers', 'g11_science_ol_2025_revision.pdf'),
        title: 'Grade 11 Science — G.C.E. O/L Revision Paper 01',
        subtitle: 'Reaction Rates, Induction & Genetics | Maleesha Wickramasinghe',
        lines: [
          'Part I — Structured Science Drills',
          '1. Explain how temperature and catalyst surface area alter the rate of CaCO3 + HCl reaction.',
          '2. State Fleming’s Right-Hand Rule and explain alternating current generation.',
          '3. Illustrate a monohybrid cross between two heterozygous tall pea plants (Tt x Tt).',
        ],
      },
      {
        file: path.join(uploadBase, 'papers', 'al_chemistry_2025_structured.pdf'),
        title: 'A/L Chemistry — Physical & Organic Structured Paper',
        subtitle: 'G.C.E. A/L Chemistry | Prebhashi & Focus Classes',
        lines: [
          'Section A — Physical Chemistry & Energetics',
          '1. Calculate enthalpy change of neutralization using Hess’s Law cycle.',
          '2. Derive Kp expression for dissociation of PCl5(g) <-> PCl3(g) + Cl2(g) at 500 K.',
          'Section B — Organic Chemistry Conversions',
          '3. Convert Benzene to Benzoic Acid and Propan-1-ol to Propanone in minimum steps.',
        ],
      },
      {
        file: path.join(uploadBase, 'papers', 'al_biology_2025_essay.pdf'),
        title: 'A/L Biology — Cell Biology & Molecular Genetics Paper',
        subtitle: 'G.C.E. A/L Biology | MW Tuition Classes',
        lines: [
          'Part A — Structured Questions',
          '1. Explain fluid mosaic model of the plasma membrane and active transport via Na+/K+ pump.',
          '2. Trace the steps of DNA replication highlighting DNA helicase, primase, and DNA polymerase III.',
          'Part B — Essay',
          '3. Describe the structure and regulatory mechanisms of human nephron osmoregulation.',
        ],
      },
      {
        file: path.join(uploadBase, 'papers', 'g8_science_term_paper.pdf'),
        title: 'Grade 8 Science — Microorganisms & Matter Term Paper',
        subtitle: 'Junior Secondary Science | MW Tuition Classes',
        lines: [
          '1. Classify microorganisms into Bacteria, Fungi, Protozoa, Algae, and Viruses.',
          '2. Distinguish physical changes from chemical changes with everyday examples.',
          '3. Draw magnetic field lines around a bar magnet and explain compass deflection.',
        ],
      },
      {
        file: path.join(uploadBase, 'notes', 'g10_science_motion_bonding_notes.pdf'),
        title: 'Grade 10 Science — Motion & Chemical Bonding Short Note',
        subtitle: 'MW Learn Study Pack | Maleesha Wickramasinghe',
        lines: [
          'Unit 1: Linear Motion & Newton’s Laws',
          '- Equations of uniform acceleration: v = u + at, s = ut + 1/2 at^2, v^2 = u^2 + 2as',
          '- Newton’s 2nd Law: F = ma (Force in Newtons N, mass in kg, acceleration in m/s^2)',
          'Unit 2: Chemical Bonding',
          '- Ionic bond: Complete transfer of electrons between metal & non-metal (e.g. NaCl, MgO).',
          '- Covalent bond: Mutual sharing of electron pairs between non-metals (e.g. CH4, CO2).',
        ],
      },
      {
        file: path.join(uploadBase, 'notes', 'g11_science_kinetics_induction_notes.pdf'),
        title: 'Grade 11 Science — Reaction Rates & Electrochemistry Note',
        subtitle: 'G.C.E. O/L Science Fast Revision | MW Learn',
        lines: [
          'Factors Affecting Reaction Rate:',
          '1. Surface area of solid reactants (powdered reacts faster than lumps)',
          '2. Concentration / Pressure of reactants',
          '3. Temperature (higher kinetic energy -> more effective collisions)',
          '4. Presence of a catalyst (lowers activation energy pathway)',
        ],
      },
      {
        file: path.join(uploadBase, 'notes', 'al_chemistry_organic_conversions.pdf'),
        title: 'A/L Chemistry — Organic Functional Groups & Equilibrium Note',
        subtitle: 'G.C.E. A/L Chemistry Master Summary | MW Learn',
        lines: [
          'Key Organic Reactions:',
          '- Alkene + HBr -> Bromoalkane (Electrophilic addition, Markovnikov rule)',
          '- Primary Alcohol + K2Cr2O7 / H+ (distill) -> Aldehyde -> (reflux) Carboxylic Acid',
          '- Benzene + HNO3 / conc. H2SO4 (55 C) -> Nitrobenzene (Electrophilic substitution)',
          'Equilibrium Constant: Kp = Kc (RT)^delta_n',
        ],
      },
      {
        file: path.join(uploadBase, 'notes', 'al_biology_cell_genetics_notes.pdf'),
        title: 'A/L Biology — Cell Organelles & Enzyme Kinetics Note',
        subtitle: 'G.C.E. A/L Biology Master Summary | MW Learn',
        lines: [
          'Eukaryotic Cell Organelles:',
          '- Mitochondria: Aerobic respiration & ATP synthesis (cristae & matrix)',
          '- Chloroplast: Light reaction on thylakoids; Calvin cycle in stroma',
          '- Rough ER & Golgi Apparatus: Protein synthesis, modification & vesicular secretion',
          'Enzyme Inhibition: Competitive inhibitors bind active site; non-competitive bind allosteric site.',
        ],
      },
      {
        file: path.join(uploadBase, 'notes', 'g8_science_microorganisms_notes.pdf'),
        title: 'Grade 8 Science — Microorganisms & Sound Short Note',
        subtitle: 'Junior Secondary Science Pack | MW Learn',
        lines: [
          'Microorganisms in Daily Life:',
          '- Lactobacillus in curd & yogurt production',
          '- Saccharomyces cerevisiae (Yeast) in bread fermentation',
          '- Antibiotic production (Penicillium notatum -> Penicillin)',
          'Sound Waves: Produced by vibrations; requires a material medium to propagate.',
        ],
      },
    ];

    for (const item of pdfDefs) {
      await this.watermarkService.createSamplePdfFile(
        item.file,
        item.title,
        item.subtitle,
        item.lines,
      );
    }

    await this.paperRepo.save([
      this.paperRepo.create({
        id: 'paper-g10-1',
        title: '2025 Grade 10 Science O/L Model Paper 01',
        grade: 'Grade 10',
        type: 'Model Paper',
        topic: 'Mechanics & Chemical Bonding',
        year: '2025',
        classId: g10Sci.id,
        fileUrl: '/uploads/papers/g10_science_2025_model.pdf',
        originalName: 'g10_science_2025_model.pdf',
        teacherId: teacher.id,
        downloads: 28,
      }),
      this.paperRepo.create({
        id: 'paper-g10-2',
        title: '2024 Western Province Science Term Paper',
        grade: 'Grade 10',
        type: 'Past Paper',
        topic: 'Linear Motion & Cell Biology',
        year: '2024',
        classId: g10Sci.id,
        fileUrl: '/uploads/papers/g10_science_2024_western.pdf',
        originalName: 'g10_science_2024_western.pdf',
        teacherId: teacher.id,
        downloads: 19,
      }),
      this.paperRepo.create({
        id: 'paper-g11-1',
        title: '2025 O/L Science Revision Paper — Term 2',
        grade: 'Grade 11',
        type: 'Term Test',
        topic: 'Reaction Rates & Induction',
        year: '2025',
        classId: g11Sci.id,
        fileUrl: '/uploads/papers/g11_science_ol_2025_revision.pdf',
        originalName: 'g11_science_ol_2025_revision.pdf',
        teacherId: teacher.id,
        downloads: 34,
      }),
      this.paperRepo.create({
        id: 'paper-al-chem-1',
        title: 'A/L Chemistry — Physical & Organic Structured Paper',
        grade: 'A/L Chemistry',
        type: 'Model Paper',
        topic: 'Energetics, Equilibrium & Organic',
        year: '2025',
        classId: alChem.id,
        fileUrl: '/uploads/papers/al_chemistry_2025_structured.pdf',
        originalName: 'al_chemistry_2025_structured.pdf',
        teacherId: teacher.id,
        downloads: 41,
      }),
      this.paperRepo.create({
        id: 'paper-al-bio-1',
        title: 'A/L Biology — Cell Biology & Molecular Genetics Paper',
        grade: 'A/L Biology',
        type: 'Past Paper',
        topic: 'Cell Membrane & DNA Replication',
        year: '2025',
        classId: alBio.id,
        fileUrl: '/uploads/papers/al_biology_2025_essay.pdf',
        originalName: 'al_biology_2025_essay.pdf',
        teacherId: teacher.id,
        downloads: 31,
      }),
      this.paperRepo.create({
        id: 'paper-g8-1',
        title: 'Grade 8 Science — Microorganisms & Matter Term Paper',
        grade: 'Grade 8',
        type: 'Term Test',
        topic: 'Microorganisms & Magnetism',
        year: '2025',
        classId: g8Sci.id,
        fileUrl: '/uploads/papers/g8_science_term_paper.pdf',
        originalName: 'g8_science_term_paper.pdf',
        teacherId: teacher.id,
        downloads: 15,
      }),
    ]);

    await this.noteRepo.save([
      this.noteRepo.create({
        id: 'note-g10-1',
        title: 'Linear Motion & Chemical Bonding Short Note',
        grade: 'Grade 10',
        topic: 'Motion & Bonding',
        classId: g10Sci.id,
        fileUrl: '/uploads/notes/g10_science_motion_bonding_notes.pdf',
        originalName: 'g10_science_motion_bonding_notes.pdf',
        teacherId: teacher.id,
        downloads: 42,
      }),
      this.noteRepo.create({
        id: 'note-g11-1',
        title: 'Reaction Rates & Electrochemistry Revision Note',
        grade: 'Grade 11',
        topic: 'Chemical Kinetics',
        classId: g11Sci.id,
        fileUrl: '/uploads/notes/g11_science_kinetics_induction_notes.pdf',
        originalName: 'g11_science_kinetics_induction_notes.pdf',
        teacherId: teacher.id,
        downloads: 36,
      }),
      this.noteRepo.create({
        id: 'note-al-chem-1',
        title: 'Organic Conversions & Kp/Kc Equilibrium Master Note',
        grade: 'A/L Chemistry',
        topic: 'Organic & Equilibrium',
        classId: alChem.id,
        fileUrl: '/uploads/notes/al_chemistry_organic_conversions.pdf',
        originalName: 'al_chemistry_organic_conversions.pdf',
        teacherId: teacher.id,
        downloads: 54,
      }),
      this.noteRepo.create({
        id: 'note-al-bio-1',
        title: 'Cell Organelles & Enzyme Kinetics Summary Note',
        grade: 'A/L Biology',
        topic: 'Cell Biology',
        classId: alBio.id,
        fileUrl: '/uploads/notes/al_biology_cell_genetics_notes.pdf',
        originalName: 'al_biology_cell_genetics_notes.pdf',
        teacherId: teacher.id,
        downloads: 39,
      }),
      this.noteRepo.create({
        id: 'note-g8-1',
        title: 'Microorganisms & Sound Waves Short Note',
        grade: 'Grade 8',
        topic: 'Microorganisms',
        classId: g8Sci.id,
        fileUrl: '/uploads/notes/g8_science_microorganisms_notes.pdf',
        originalName: 'g8_science_microorganisms_notes.pdf',
        teacherId: teacher.id,
        downloads: 22,
      }),
    ]);

    // 7. Subject-Aligned Video Lessons per Grade & Stream
    await this.videoRepo.save([
      this.videoRepo.create({
        id: 'video-g10-1',
        title: 'Newton’s Laws & Acceleration Numericals (Grade 10 Science)',
        description: 'Worked O/L past-paper numerical examples on force, mass, and velocity-time graphs.',
        videoUrl: 'https://www.youtube.com/watch?v=kKKM8Y-u7ds',
        grade: 'Grade 10',
        topic: 'Mechanics',
        duration: '19 mins',
        classId: g10Sci.id,
        teacherId: teacher.id,
      }),
      this.videoRepo.create({
        id: 'video-g10-2',
        title: 'Ionic & Covalent Chemical Bonding Explained',
        description: 'Electron dot-cross structures, valency rules, and molecular polarity for O/L Science.',
        videoUrl: 'https://www.youtube.com/watch?v=QXT4OVM4vXI',
        grade: 'Grade 10',
        topic: 'Chemical Bonding',
        duration: '16 mins',
        classId: g10Sci.id,
        teacherId: teacher.id,
      }),
      this.videoRepo.create({
        id: 'video-g11-1',
        title: 'Factors Affecting Chemical Reaction Rates',
        description: 'Collision theory, catalysts, and practical rate graphs for Grade 11 O/L Science.',
        videoUrl: 'https://www.youtube.com/watch?v=ExHV_cFWYSM',
        grade: 'Grade 11',
        topic: 'Chemical Kinetics',
        duration: '22 mins',
        classId: g11Sci.id,
        teacherId: teacher.id,
      }),
      this.videoRepo.create({
        id: 'video-al-chem-1',
        title: 'Chemical Equilibrium & Le Chatelier’s Principle (A/L Chemistry)',
        description: 'Kc and Kp derivations, industrial ammonia synthesis, and MCQ shortcuts.',
        videoUrl: 'https://www.youtube.com/watch?v=1iFedh2dK0Q',
        grade: 'A/L Chemistry',
        topic: 'Chemical Equilibrium',
        duration: '28 mins',
        classId: alChem.id,
        teacherId: teacher.id,
      }),
      this.videoRepo.create({
        id: 'video-al-bio-1',
        title: 'Eukaryotic Cell Structure & Organelles (A/L Biology)',
        description: 'Detailed walkthrough of mitochondria, chloroplasts, Golgi body & membrane transport.',
        videoUrl: 'https://www.youtube.com/watch?v=URUJD5NEXC8',
        grade: 'A/L Biology',
        topic: 'Cell Biology',
        duration: '24 mins',
        classId: alBio.id,
        teacherId: teacher.id,
      }),
      this.videoRepo.create({
        id: 'video-g8-1',
        title: 'Microorganisms & Practical Microscopy (Grade 8 Science)',
        description: 'Bacteria, fungi, protozoa, and beneficial vs harmful microbial activities.',
        videoUrl: 'https://www.youtube.com/watch?v=9bWywF5g0cY',
        grade: 'Grade 8',
        topic: 'Microorganisms',
        duration: '15 mins',
        classId: g8Sci.id,
        teacherId: teacher.id,
      }),
    ]);

    // 8. Subject-Specific Interactive MCQ Quizzes
    const createQuizWithQuestions = async (
      quizDef: {
        id: string;
        title: string;
        description: string;
        cls: Class;
        durationMinutes: number;
      },
      questions: Array<{
        id: string;
        prompt: string;
        explanation: string;
        marks: number;
        options: Array<{ label: string; isCorrect: boolean }>;
      }>,
    ) => {
      const savedQuiz = await this.quizRepo.save(
        this.quizRepo.create({
          id: quizDef.id,
          title: quizDef.title,
          description: quizDef.description,
          classId: quizDef.cls.id,
          grade: quizDef.cls.grade,
          durationMinutes: quizDef.durationMinutes,
          isPublished: true,
          shuffleQuestions: false,
          releaseAnswersAfterSubmit: true,
          maxAttempts: 2,
          createdById: teacher.id,
        }),
      );

      const savedOptionsByQ: Record<string, QuizOption[]> = {};
      for (let i = 0; i < questions.length; i++) {
        const q = questions[i];
        await this.questionRepo.save(
          this.questionRepo.create({
            id: q.id,
            quizId: savedQuiz.id,
            prompt: q.prompt,
            explanation: q.explanation,
            marks: q.marks,
            orderIndex: i,
          }),
        );
        savedOptionsByQ[q.id] = [];
        for (let j = 0; j < q.options.length; j++) {
          const opt = await this.optionRepo.save(
            this.optionRepo.create({
              id: `${q.id}-opt-${j + 1}`,
              questionId: q.id,
              label: q.options[j].label,
              isCorrect: q.options[j].isCorrect,
              orderIndex: j,
            }),
          );
          savedOptionsByQ[q.id].push(opt);
        }
      }
      return { savedQuiz, savedOptionsByQ };
    };

    const g10Quiz1 = await createQuizWithQuestions(
      {
        id: 'quiz-g10-sci-1',
        title: 'Newton’s Laws & Linear Motion Check',
        description: '4 Grade 10 O/L Science MCQs • Server-enforced 10-minute timer.',
        cls: g10Sci,
        durationMinutes: 10,
      },
      [
        {
          id: 'q-g10-1',
          prompt: 'What is the SI unit of force according to Newton’s Second Law (F = ma)?',
          explanation: '1 Newton (N) equals 1 kg·m/s².',
          marks: 2,
          options: [
            { label: 'Joule (J)', isCorrect: false },
            { label: 'Newton (N)', isCorrect: true },
            { label: 'Watt (W)', isCorrect: false },
            { label: 'Pascal (Pa)', isCorrect: false },
          ],
        },
        {
          id: 'q-g10-2',
          prompt: 'A 4 kg object accelerates at 3 m/s². What is the unbalanced force acting on it?',
          explanation: 'F = m × a = 4 kg × 3 m/s² = 12 N.',
          marks: 2,
          options: [
            { label: '1.33 N', isCorrect: false },
            { label: '7 N', isCorrect: false },
            { label: '12 N', isCorrect: true },
            { label: '24 N', isCorrect: false },
          ],
        },
        {
          id: 'q-g10-3',
          prompt: 'Which organelle is responsible for aerobic cellular respiration and ATP production?',
          explanation: 'Mitochondria release energy via aerobic respiration.',
          marks: 2,
          options: [
            { label: 'Ribosome', isCorrect: false },
            { label: 'Mitochondrion', isCorrect: true },
            { label: 'Golgi body', isCorrect: false },
            { label: 'Vacuole', isCorrect: false },
          ],
        },
        {
          id: 'q-g10-4',
          prompt: 'Which type of chemical bond is formed by complete transfer of electrons from Na to Cl?',
          explanation: 'Sodium donates an electron to Chlorine forming Na+ and Cl- ions (Ionic bond).',
          marks: 2,
          options: [
            { label: 'Covalent bond', isCorrect: false },
            { label: 'Hydrogen bond', isCorrect: false },
            { label: 'Metallic bond', isCorrect: false },
            { label: 'Ionic bond', isCorrect: true },
          ],
        },
      ],
    );

    await createQuizWithQuestions(
      {
        id: 'quiz-g11-sci-1',
        title: 'Reaction Rates & Electromagnetism Check',
        description: 'Grade 11 O/L Science paper preparation MCQs • 10 minutes.',
        cls: g11Sci,
        durationMinutes: 10,
      },
      [
        {
          id: 'q-g11-1',
          prompt: 'How does a positive catalyst increase the rate of a chemical reaction?',
          explanation: 'A catalyst provides an alternative pathway with lower activation energy.',
          marks: 2,
          options: [
            { label: 'By lowering activation energy', isCorrect: true },
            { label: 'By increasing product enthalpy', isCorrect: false },
            { label: 'By decreasing reactant concentration', isCorrect: false },
            { label: 'By cooling the mixture', isCorrect: false },
          ],
        },
        {
          id: 'q-g11-2',
          prompt: 'Which law gives the direction of induced current in a straight conductor moving in a magnetic field?',
          explanation: 'Fleming’s Right-Hand Rule determines the direction of induced current.',
          marks: 2,
          options: [
            { label: 'Ohm’s Law', isCorrect: false },
            { label: 'Fleming’s Right-Hand Rule', isCorrect: true },
            { label: 'Newton’s First Law', isCorrect: false },
            { label: 'Pascal’s Principle', isCorrect: false },
          ],
        },
      ],
    );

    await createQuizWithQuestions(
      {
        id: 'quiz-al-chem-1',
        title: 'Atomic Structure & Chemical Equilibrium Drill',
        description: 'A/L Chemistry Unit 1 & Unit 10 Timed Check • 12 minutes.',
        cls: alChem,
        durationMinutes: 12,
      },
      [
        {
          id: 'q-al-chem-1',
          prompt: 'What is the maximum number of electrons that can occupy a 3d subshell?',
          explanation: 'A d subshell has 5 orbitals; each holds up to 2 electrons = 10 electrons.',
          marks: 2,
          options: [
            { label: '6', isCorrect: false },
            { label: '10', isCorrect: true },
            { label: '14', isCorrect: false },
            { label: '8', isCorrect: false },
          ],
        },
        {
          id: 'q-al-chem-2',
          prompt: 'For N2(g) + 3H2(g) ⇌ 2NH3(g) (ΔH < 0), increasing pressure shifts equilibrium:',
          explanation: 'There are 4 gas moles on the left and 2 on the right, so higher pressure favours the forward reaction.',
          marks: 2,
          options: [
            { label: 'Towards the products (NH3)', isCorrect: true },
            { label: 'Towards the reactants (N2 & H2)', isCorrect: false },
            { label: 'No change in equilibrium position', isCorrect: false },
            { label: 'Decreases Kc value', isCorrect: false },
          ],
        },
      ],
    );

    await createQuizWithQuestions(
      {
        id: 'quiz-al-bio-1',
        title: 'Cell Ultrastructure & Enzyme Action Quiz',
        description: 'A/L Biology Unit 2 Timed Check • 12 minutes.',
        cls: alBio,
        durationMinutes: 12,
      },
      [
        {
          id: 'q-al-bio-1',
          prompt: 'Where does the light-independent (Calvin) cycle of photosynthesis take place?',
          explanation: 'The Calvin cycle occurs in the chloroplast stroma.',
          marks: 2,
          options: [
            { label: 'Thylakoid lumen', isCorrect: false },
            { label: 'Chloroplast stroma', isCorrect: true },
            { label: 'Mitochondrial matrix', isCorrect: false },
            { label: 'Cytosol', isCorrect: false },
          ],
        },
        {
          id: 'q-al-bio-2',
          prompt: 'A competitive enzyme inhibitor slows catalysis by:',
          explanation: 'Competitive inhibitors have a shape similar to the substrate and bind reversibly to the active site.',
          marks: 2,
          options: [
            { label: 'Denaturing the peptide backbone permanently', isCorrect: false },
            { label: 'Competing with substrate for the active site', isCorrect: true },
            { label: 'Binding only to the enzyme-substrate complex', isCorrect: false },
            { label: 'Raising reaction temperature', isCorrect: false },
          ],
        },
      ],
    );

    await createQuizWithQuestions(
      {
        id: 'quiz-g8-sci-1',
        title: 'Microorganisms & Properties of Matter Check',
        description: 'Grade 8 Science Revision Quiz • 8 minutes.',
        cls: g8Sci,
        durationMinutes: 8,
      },
      [
        {
          id: 'q-g8-1',
          prompt: 'Which microorganism is used in baking bread to produce carbon dioxide gas?',
          explanation: 'Yeast (Saccharomyces) respires anaerobically producing CO2 bubbles that make dough rise.',
          marks: 2,
          options: [
            { label: 'Amoeba', isCorrect: false },
            { label: 'Yeast (Fungi)', isCorrect: true },
            { label: 'Tobacco Mosaic Virus', isCorrect: false },
            { label: 'Paramecium', isCorrect: false },
          ],
        },
      ],
    );

    // Seed 1 realistic completed quiz attempt for Kavindu (Grade 10)
    const kavinduAttempt = await this.attemptRepo.save(
      this.attemptRepo.create({
        id: 'attempt-g10-kavindu-1',
        quizId: g10Quiz1.savedQuiz.id,
        studentId: studentG10Paid.id,
        status: 'submitted',
        randomSeed: 42,
        startedAt: new Date(now.getTime() - 2 * 86400000),
        expiresAt: new Date(now.getTime() - 2 * 86400000 + 600000),
        submittedAt: new Date(now.getTime() - 2 * 86400000 + 420000),
        score: 8,
        maxScore: 8,
        percentage: 100,
        tabSwitchCount: 0,
      }),
    );

    for (const qId of ['q-g10-1', 'q-g10-2', 'q-g10-3', 'q-g10-4']) {
      const correctOpt = (g10Quiz1.savedOptionsByQ[qId] || []).find((o) => o.isCorrect);
      if (correctOpt) {
        await this.answerRepo.save(
          this.answerRepo.create({
            id: `ans-${kavinduAttempt.id}-${qId}`,
            attemptId: kavinduAttempt.id,
            questionId: qId,
            selectedOptionId: correctOpt.id,
            selectedOptionIds: JSON.stringify([correctOpt.id]),
            isCorrect: true,
            awardedMarks: 2,
          }),
        );
      }
    }

    // 9. Academic Terms & Published Subject Results
    const term1 = await this.termRepo.save(
      this.termRepo.create({
        id: 'term-2026-1',
        name: 'Term 1 Evaluation',
        year: currentYear,
        grade: 'All',
        isActive: true,
      }),
    );

    const term2 = await this.termRepo.save(
      this.termRepo.create({
        id: 'term-2026-2',
        name: 'Term 2 Mid-Year Assessment',
        year: currentYear,
        grade: 'All',
        isActive: true,
      }),
    );

    await this.resultRepo.save([
      this.resultRepo.create({
        id: 'res-g10-kavindu-t1',
        termId: term1.id,
        classId: g10Sci.id,
        studentId: studentG10Paid.id,
        marks: 86,
        maxMarks: 100,
        status: 'graded',
        gradeLetter: 'A',
        remarks: 'Strong grasp of Newton’s Laws and chemical bonding dot-cross diagrams.',
        isPublished: true,
        updatedBy: teacher.id,
      }),
      this.resultRepo.create({
        id: 'res-g10-kavindu-t2',
        termId: term2.id,
        classId: g10Sci.id,
        studentId: studentG10Paid.id,
        marks: 91,
        maxMarks: 100,
        status: 'graded',
        gradeLetter: 'A',
        remarks: 'Excellent improvement in Physics structured essays.',
        isPublished: true,
        updatedBy: teacher.id,
      }),
      this.resultRepo.create({
        id: 'res-g10-nethmi-t1',
        termId: term1.id,
        classId: g10Sci.id,
        studentId: studentG10Second.id,
        marks: 78,
        maxMarks: 100,
        status: 'graded',
        gradeLetter: 'A',
        remarks: 'Consistent work in Biology and Physics units.',
        isPublished: true,
        updatedBy: teacher.id,
      }),
      this.resultRepo.create({
        id: 'res-g11-senuri-t1',
        termId: term1.id,
        classId: g11Sci.id,
        studentId: studentG11.id,
        marks: 84,
        maxMarks: 100,
        status: 'graded',
        gradeLetter: 'A',
        remarks: 'Well-structured O/L past paper answers.',
        isPublished: true,
        updatedBy: teacher.id,
      }),
      this.resultRepo.create({
        id: 'res-al-chem-tharindu-t1',
        termId: term1.id,
        classId: alChem.id,
        studentId: studentAlChem.id,
        marks: 82,
        maxMarks: 100,
        status: 'graded',
        gradeLetter: 'A',
        remarks: 'Accurate Kp/Kc calculations and organic reaction mechanisms.',
        isPublished: true,
        updatedBy: teacher.id,
      }),
      this.resultRepo.create({
        id: 'res-al-bio-dilmi-t1',
        termId: term1.id,
        classId: alBio.id,
        studentId: studentAlBio.id,
        marks: 79,
        maxMarks: 100,
        status: 'graded',
        gradeLetter: 'A',
        remarks: 'Strong diagram labeling and biochemical pathway answers.',
        isPublished: true,
        updatedBy: teacher.id,
      }),
      this.resultRepo.create({
        id: 'res-g8-sahan-t1',
        termId: term1.id,
        classId: g8Sci.id,
        studentId: studentG8.id,
        marks: 88,
        maxMarks: 100,
        status: 'graded',
        gradeLetter: 'A',
        remarks: 'Active participation in microscope practicals.',
        isPublished: true,
        updatedBy: teacher.id,
      }),
    ]);

    // 10. Attendance Sessions & Per-Student Records
    const g10Sessions = [
      { id: 'att-g10-1', date: `${monthPrefix}-02`, topic: 'Linear Motion & Velocity-Time Graphs', kavindu: 'present', nethmi: 'present' },
      { id: 'att-g10-2', date: `${monthPrefix}-05`, topic: 'Newton’s Laws & Momentum', kavindu: 'present', nethmi: 'present' },
      { id: 'att-g10-3', date: `${monthPrefix}-09`, topic: 'Ionic & Covalent Chemical Bonding', kavindu: 'late', nethmi: 'present' },
      { id: 'att-g10-4', date: `${monthPrefix}-12`, topic: 'Chemical Basis of Living Cells', kavindu: 'present', nethmi: 'present' },
    ];
    for (const s of g10Sessions) {
      await this.sessionRepo.save(
        this.sessionRepo.create({
          id: s.id,
          classId: g10Sci.id,
          sessionDate: s.date,
          topic: s.topic,
          countExcusedInDenominator: true,
          createdById: teacher.id,
        }),
      );
      await this.recordRepo.save([
        this.recordRepo.create({
          id: `rec-${s.id}-1`,
          sessionId: s.id,
          studentId: studentG10Paid.id,
          status: s.kavindu,
          markedBy: teacher.id,
        }),
        this.recordRepo.create({
          id: `rec-${s.id}-2`,
          sessionId: s.id,
          studentId: studentG10Second.id,
          status: s.nethmi,
          markedBy: teacher.id,
        }),
      ]);
    }

    const otherSessions = [
      { id: 'att-g11-1', cls: g11Sci.id, date: `${monthPrefix}-03`, topic: 'Reaction Rates Practical', studentId: studentG11.id, status: 'present' },
      { id: 'att-g11-2', cls: g11Sci.id, date: `${monthPrefix}-10`, topic: 'Electromagnetic Induction', studentId: studentG11.id, status: 'present' },
      { id: 'att-al-chem-1', cls: alChem.id, date: `${monthPrefix}-03`, topic: 'Chemical Equilibrium Kc & Kp', studentId: studentAlChem.id, status: 'present' },
      { id: 'att-al-chem-2', cls: alChem.id, date: `${monthPrefix}-10`, topic: 'Organic Hydrocarbons Mechanisms', studentId: studentAlChem.id, status: 'present' },
      { id: 'att-al-bio-1', cls: alBio.id, date: `${monthPrefix}-02`, topic: 'Cell Ultrastructure & Membrane', studentId: studentAlBio.id, status: 'present' },
      { id: 'att-g8-1', cls: g8Sci.id, date: `${monthPrefix}-02`, topic: 'Microorganisms Lab Session', studentId: studentG8.id, status: 'present' },
    ];
    for (const os of otherSessions) {
      await this.sessionRepo.save(
        this.sessionRepo.create({
          id: os.id,
          classId: os.cls,
          sessionDate: os.date,
          topic: os.topic,
          countExcusedInDenominator: true,
          createdById: teacher.id,
        }),
      );
      await this.recordRepo.save(
        this.recordRepo.create({
          id: `rec-${os.id}`,
          sessionId: os.id,
          studentId: os.studentId,
          status: os.status,
          markedBy: teacher.id,
        }),
      );
    }

    // 11. Payments (Matched to Real Institute Class Fees)
    await this.paymentRepo.save([
      this.paymentRepo.create({
        id: 'pay-g10-kavindu',
        userId: studentG10Paid.id,
        classId: g10Sci.id,
        amount: 1500,
        status: 'completed',
        method: 'bank_transfer',
        approvalStatus: 'approved',
        month: currentMonthName,
        year: currentYear,
        reviewNotes: 'Confirmed Prebhashi bank slip (Grade 10 O/L Science)',
      }),
      this.paymentRepo.create({
        id: 'pay-g10-nethmi',
        userId: studentG10Second.id,
        classId: g10Sci.id,
        amount: 1500,
        status: 'completed',
        method: 'bank_transfer',
        approvalStatus: 'approved',
        month: currentMonthName,
        year: currentYear,
        reviewNotes: 'Confirmed Focus Hadungamuwa fee slip',
      }),
      this.paymentRepo.create({
        id: 'pay-g11-senuri',
        userId: studentG11.id,
        classId: g11Sci.id,
        amount: 1500,
        status: 'completed',
        method: 'bank_transfer',
        approvalStatus: 'approved',
        month: currentMonthName,
        year: currentYear,
        reviewNotes: 'Approved Grade 11 O/L Science monthly fee',
      }),
      this.paymentRepo.create({
        id: 'pay-al-chem-tharindu',
        userId: studentAlChem.id,
        classId: alChem.id,
        amount: 2300,
        status: 'completed',
        method: 'bank_transfer',
        approvalStatus: 'approved',
        month: currentMonthName,
        year: currentYear,
        reviewNotes: 'Approved A/L Chemistry monthly fee',
      }),
      this.paymentRepo.create({
        id: 'pay-al-bio-dilmi',
        userId: studentAlBio.id,
        classId: alBio.id,
        amount: 2300,
        status: 'completed',
        method: 'bank_transfer',
        approvalStatus: 'approved',
        month: currentMonthName,
        year: currentYear,
        reviewNotes: 'Approved A/L Biology monthly fee',
      }),
      this.paymentRepo.create({
        id: 'pay-g8-sahan',
        userId: studentG8.id,
        classId: g8Sci.id,
        amount: 1000,
        status: 'completed',
        method: 'bank_transfer',
        approvalStatus: 'approved',
        month: currentMonthName,
        year: currentYear,
        reviewNotes: 'Approved Grade 8 Science monthly fee',
      }),
    ]);

    // 12. User-Scoped Notifications & Messages
    await this.notifRepo.save([
      this.notifRepo.create({
        id: 'notif-g10-1',
        userId: studentG10Paid.id,
        title: 'New Grade 10 Science Quiz Published',
        message: 'Newton’s Laws & Linear Motion Check (10 mins) is live.',
        type: 'quiz',
      }),
      this.notifRepo.create({
        id: 'notif-g10-2',
        userId: studentG10Paid.id,
        title: 'Assignment Graded',
        message: 'Newton’s Laws & Force Diagrams Worksheet graded: 37/40.',
        type: 'assignment',
      }),
      this.notifRepo.create({
        id: 'notif-al-chem-1',
        userId: studentAlChem.id,
        title: 'A/L Chemistry Study Note Added',
        message: 'Organic Conversions & Kp/Kc Equilibrium Master Note is ready.',
        type: 'info',
      }),
      this.notifRepo.create({
        id: 'notif-al-bio-1',
        userId: studentAlBio.id,
        title: 'A/L Biology Quiz Published',
        message: 'Cell Ultrastructure & Enzyme Action Quiz is open now.',
        type: 'quiz',
      }),
    ]);

    await this.messageRepo.save([
      this.messageRepo.create({
        id: 'msg-g10-1',
        studentId: studentG10Paid.id,
        message: 'Sir, should we use g = 10 m/s² or 9.8 m/s² for the Newton’s Laws worksheet?',
        adminReply: 'Use g = 10 m/s² for O/L Science structured questions unless 9.8 is stated in the paper.',
        status: 'replied',
      }),
      this.messageRepo.create({
        id: 'msg-al-chem-1',
        studentId: studentAlChem.id,
        message: 'Sir, will we revise d-block complex ion colours this Sunday?',
        adminReply: 'Yes! Bring the Inorganic Colour Chart sheet to Sunday A/L Chemistry class.',
        status: 'replied',
      }),
    ]);

    this.logger.log(
      `Seed complete! Teacher: ${teacher.email} | Students seeded across Grade 8, Grade 10, Grade 11, A/L Chemistry & A/L Biology`,
    );
  }
}
