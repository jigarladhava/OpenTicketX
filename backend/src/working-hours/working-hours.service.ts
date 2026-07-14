import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../config/prisma.service';
import { CreateWorkingHoursProfileDto } from './dto/create-working-hours-profile.dto';
import { UpdateWorkingHoursProfileDto } from './dto/update-working-hours-profile.dto';
import { PaginationDto } from '../common/dto/pagination.dto';
import { DayOfWeek } from '@prisma/client';

@Injectable()
export class WorkingHoursService {
  constructor(private prisma: PrismaService) {}

  async create(dto: CreateWorkingHoursProfileDto) {
    const existing = await this.prisma.workingHoursProfile.findFirst({
      where: { profileName: dto.profileName },
    });
    if (existing) {
      throw new ConflictException(`Working Hours Profile "${dto.profileName}" already exists`);
    }

    const { schedules, ...profileData } = dto;

    let schedulesData = schedules;
    if (!schedules || schedules.length === 0) {
      const defaultDays: DayOfWeek[] = [
        DayOfWeek.MONDAY, DayOfWeek.TUESDAY, DayOfWeek.WEDNESDAY,
        DayOfWeek.THURSDAY, DayOfWeek.FRIDAY, DayOfWeek.SATURDAY, DayOfWeek.SUNDAY,
      ];
      schedulesData = defaultDays.map((day, index) => ({
        dayOfWeek: day,
        isWorkingDay: index < 5,
        startTime: index < 5 ? '09:00' : '00:00',
        endTime: index < 5 ? '18:00' : '00:00',
      }));
    }

    return this.prisma.workingHoursProfile.create({
      data: {
        ...profileData,
        schedules: { create: schedulesData },
      },
      include: { schedules: true },
    });
  }

  async findAll(pagination: PaginationDto) {
    const page = pagination.page ?? 1;
    const limit = pagination.limit ?? 20;
    const sortBy = pagination.sortBy ?? 'createdAt';
    const sortOrder = (pagination.sortOrder ?? 'desc').toLowerCase() as 'asc' | 'desc';
    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      this.prisma.workingHoursProfile.findMany({
        skip,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
        include: {
          schedules: true,
          _count: { select: { schedules: true } },
        },
      }),
      this.prisma.workingHoursProfile.count(),
    ]);

    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async findOne(id: string) {
    const profile = await this.prisma.workingHoursProfile.findUnique({
      where: { id },
      include: { schedules: true },
    });
    if (!profile) {
      throw new NotFoundException(`Working Hours Profile with ID ${id} not found`);
    }
    return profile;
  }

  async update(id: string, dto: UpdateWorkingHoursProfileDto) {
    const profile = await this.prisma.workingHoursProfile.findUnique({ where: { id } });
    if (!profile) {
      throw new NotFoundException(`Working Hours Profile with ID ${id} not found`);
    }
    return this.prisma.workingHoursProfile.update({
      where: { id },
      data: dto,
      include: { schedules: true },
    });
  }

  async remove(id: string) {
    const profile = await this.prisma.workingHoursProfile.findUnique({ where: { id } });
    if (!profile) {
      throw new NotFoundException(`Working Hours Profile with ID ${id} not found`);
    }
    await this.prisma.workingHoursProfile.delete({ where: { id } });
    return { message: 'Working Hours Profile deleted' };
  }

  async updateSchedule(profileId: string, scheduleId: string, dto: any) {
    const schedule = await this.prisma.dailySchedule.findFirst({
      where: { id: scheduleId, workingHoursProfileId: profileId },
    });
    if (!schedule) {
      throw new NotFoundException('Schedule not found');
    }
    return this.prisma.dailySchedule.update({
      where: { id: scheduleId },
      data: dto,
    });
  }

  async calculateWorkingHours(
    profileId: string,
    startDateTime: Date,
    endDateTime: Date,
  ): Promise<number> {
    const profile = await this.prisma.workingHoursProfile.findUnique({
      where: { id: profileId },
      include: { schedules: true },
    });
    if (!profile) return 0;

    const scheduleMap = new Map(
      profile.schedules.map((s) => [s.dayOfWeek, s]),
    );

    let totalHours = 0;
    const current = new Date(startDateTime);

    while (current < endDateTime) {
      const dayOfWeek = this.getDayOfWeek(current);
      const schedule = scheduleMap.get(dayOfWeek);

      if (schedule && schedule.isWorkingDay) {
        const dayStart = this.setTime(current, schedule.startTime);
        const dayEnd = this.setTime(current, schedule.endTime);

        let workStart = current < dayStart ? dayStart : new Date(current);
        let workEnd = endDateTime < dayEnd ? endDateTime : dayEnd;

        if (workStart < workEnd) {
          let hours = (workEnd.getTime() - workStart.getTime()) / (1000 * 60 * 60);

          if (schedule.breakStartTime && schedule.breakEndTime) {
            const breakStart = this.setTime(current, schedule.breakStartTime);
            const breakEnd = this.setTime(current, schedule.breakEndTime);
            if (workStart < breakEnd && workEnd > breakStart) {
              const breakOverlapStart = workStart > breakStart ? workStart : breakStart;
              const breakOverlapEnd = workEnd < breakEnd ? workEnd : breakEnd;
              if (breakOverlapEnd > breakOverlapStart) {
                hours -= (breakOverlapEnd.getTime() - breakOverlapStart.getTime()) / (1000 * 60 * 60);
              }
            }
          }

          totalHours += Math.max(0, hours);
        }
      }

      current.setDate(current.getDate() + 1);
      current.setHours(0, 0, 0, 0);
    }

    return Math.round(totalHours * 100) / 100;
  }

  private getDayOfWeek(date: Date): DayOfWeek {
    const days: DayOfWeek[] = [
      DayOfWeek.SUNDAY, DayOfWeek.MONDAY, DayOfWeek.TUESDAY,
      DayOfWeek.WEDNESDAY, DayOfWeek.THURSDAY, DayOfWeek.FRIDAY,
      DayOfWeek.SATURDAY,
    ];
    return days[date.getDay()];
  }

  private setTime(date: Date, time: string): Date {
    const [hours, minutes] = time.split(':').map(Number);
    const result = new Date(date);
    result.setHours(hours, minutes, 0, 0);
    return result;
  }
}
