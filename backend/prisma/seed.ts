import { PrismaClient, UserRoleType, VendorType, DayOfWeek } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@ticketsystem.com' },
    update: {},
    create: {
      email: 'admin@ticketsystem.com',
      passwordHash: await bcrypt.hash('Admin@123', 12),
      firstName: 'System',
      lastName: 'Admin',
      phone: '+91-9999999999',
      isActive: true,
      roles: {
        create: [{ role: UserRoleType.SUPER_ADMIN }],
      },
    },
    include: { roles: true },
  });

  const fieldEngineer = await prisma.user.upsert({
    where: { email: 'engineer@ticketsystem.com' },
    update: {},
    create: {
      email: 'engineer@ticketsystem.com',
      passwordHash: await bcrypt.hash('Engineer@123', 12),
      firstName: 'Rajesh',
      lastName: 'Kumar',
      phone: '+91-8888888888',
      isActive: true,
      roles: {
        create: [{ role: UserRoleType.FIELD_ENGINEER }],
      },
    },
  });

  const managerUser = await prisma.user.upsert({
    where: { email: 'manager@ticketsystem.com' },
    update: {},
    create: {
      email: 'manager@ticketsystem.com',
      passwordHash: await bcrypt.hash('Manager@123', 12),
      firstName: 'Priya',
      lastName: 'Sharma',
      phone: '+91-7777777777',
      isActive: true,
      roles: {
        create: [{ role: UserRoleType.MANAGER }],
      },
    },
  });

  const defaultSlaProfile = await prisma.sLAProfile.create({
    data: {
      profileName: 'Default SLA - 4h MTTR',
      description: 'Default SLA profile with 4 hour MTTR target',
      isActive: true,
      dimensions: {
        create: [
          { dimensionName: 'MTTR', targetHours: 4, calculationType: 'CALENDAR_HOURS', warningPercent: 80, sortOrder: 1 },
          { dimensionName: 'Repair Time', targetHours: 24, calculationType: 'CALENDAR_HOURS', warningPercent: 80, sortOrder: 2 },
          { dimensionName: 'Rectification', targetHours: 48, calculationType: 'CALENDAR_HOURS', warningPercent: 80, sortOrder: 3 },
        ],
      },
    },
    include: { dimensions: true },
  });

  const defaultWorkingHours = await prisma.workingHoursProfile.create({
    data: {
      profileName: 'Standard Working Hours (9-6)',
      description: 'Monday to Friday 9:00 AM to 6:00 PM with 1 hour lunch break',
      schedules: {
        create: [
          { dayOfWeek: DayOfWeek.MONDAY, isWorkingDay: true, startTime: '09:00', endTime: '18:00', breakStartTime: '13:00', breakEndTime: '14:00' },
          { dayOfWeek: DayOfWeek.TUESDAY, isWorkingDay: true, startTime: '09:00', endTime: '18:00', breakStartTime: '13:00', breakEndTime: '14:00' },
          { dayOfWeek: DayOfWeek.WEDNESDAY, isWorkingDay: true, startTime: '09:00', endTime: '18:00', breakStartTime: '13:00', breakEndTime: '14:00' },
          { dayOfWeek: DayOfWeek.THURSDAY, isWorkingDay: true, startTime: '09:00', endTime: '18:00', breakStartTime: '13:00', breakEndTime: '14:00' },
          { dayOfWeek: DayOfWeek.FRIDAY, isWorkingDay: true, startTime: '09:00', endTime: '18:00', breakStartTime: '13:00', breakEndTime: '14:00' },
          { dayOfWeek: DayOfWeek.SATURDAY, isWorkingDay: false, startTime: '00:00', endTime: '00:00' },
          { dayOfWeek: DayOfWeek.SUNDAY, isWorkingDay: false, startTime: '00:00', endTime: '00:00' },
        ],
      },
    },
    include: { schedules: true },
  });

  const sampleVendor = await prisma.vendor.create({
    data: {
      vendorCode: 'VND-001',
      vendorName: 'ABC Technologies Pvt Ltd',
      vendorType: VendorType.CONTRACTOR,
      status: 'ACTIVE',
      contactPerson: 'Amit Patel',
      phone: '+91-9876543210',
      email: 'amit@abctech.com',
      address: '123 Industrial Area, Mumbai, Maharashtra',
      panNumber: 'ABCPT1234A',
      gstNumber: '27ABCPT1234A1Z5',
    },
  });

  const sampleTenderType = await prisma.tenderType.create({
    data: {
      tenderCode: 'TDR-001',
      tenderName: 'SCADA Maintenance Annual Contract',
      description: 'Annual maintenance contract for SCADA systems and instrumentation',
      isActive: true,
      tenderInstrumentTypes: {
        create: [
          { instrumentType: 'PLC', description: 'Programmable Logic Controller' },
          { instrumentType: 'RTU', description: 'Remote Terminal Unit' },
          { instrumentType: 'FLOW_METER', description: 'Flow Measurement Device' },
          { instrumentType: 'LEVEL_SENSOR', description: 'Level Measurement Sensor' },
          { instrumentType: 'PRESSURE_TRANSMITTER', description: 'Pressure Transmitter' },
        ],
      },
    },
  });

  const sampleSite = await prisma.siteLocation.create({
    data: {
      siteCode: 'SITE-001',
      siteName: 'Main Water Treatment Plant',
      address: 'Sector 12, Industrial Area',
      city: 'Mumbai',
      state: 'Maharashtra',
      pincode: '400001',
      latitude: 19.076,
      longitude: 72.8777,
      geoFenceRadius: 150,
      contactPerson: 'Site Manager',
      phone: '+91-22-12345678',
    },
  });

  const sampleInstrument = await prisma.instrument.create({
    data: {
      instrumentCode: 'INST-001',
      instrumentName: 'PLC Panel - Main Control',
      instrumentType: 'PLC',
      manufacturer: 'Siemens',
      model: 'S7-1500',
      serialNumber: 'S71500-2024-001',
      siteLocationId: sampleSite.id,
      installationDate: new Date('2023-01-15'),
      warrantyExpiry: new Date('2026-01-15'),
      equipmentCost: 500000,
      status: 'ACTIVE',
    },
  });

  const sampleContract = await prisma.contract.create({
    data: {
      contractNumber: 'CNT-2024-001',
      contractName: 'SCADA Annual Maintenance - ABC Technologies',
      vendorId: sampleVendor.id,
      tenderTypeId: sampleTenderType.id,
      startDate: new Date('2024-01-01'),
      endDate: new Date('2026-12-31'),
      contractValue: 5000000,
      status: 'ACTIVE',
      slaProfileId: defaultSlaProfile.id,
      workingHoursProfileId: defaultWorkingHours.id,
      maxPenaltyCapPercent: 10,
      sites: {
        create: [{ siteId: sampleSite.id }],
      },
      instruments: {
        create: [{ instrumentId: sampleInstrument.id }],
      },
      penaltyRules: {
        create: [
          {
            penaltyCategory: 'DEVICE_FAILURE',
            calculationType: 'PER_DAY',
            rate: 5000,
            gracePeriodHours: 48,
            description: 'Rs.5000 per day per instrument after 48h grace period',
          },
          {
            penaltyCategory: 'SLA_BREACH',
            calculationType: 'PER_DAY',
            rate: 10000,
            description: 'Rs.10000 per day for SLA breach',
          },
          {
            penaltyCategory: 'COMMUNICATION_FAILURE',
            calculationType: 'PER_DAY',
            rate: 3000,
            description: 'Rs.3000 per day for communication failure',
          },
        ],
      },
    },
  });

  console.log('Seed data created successfully:');
  console.log('  Admin: admin@ticketsystem.com / Admin@123');
  console.log('  Engineer: engineer@ticketsystem.com / Engineer@123');
  console.log('  Manager: manager@ticketsystem.com / Manager@123');
  console.log(`  SLA Profile: ${defaultSlaProfile.profileName}`);
  console.log(`  Working Hours: ${defaultWorkingHours.profileName}`);
  console.log(`  Vendor: ${sampleVendor.vendorName}`);
  console.log(`  Contract: ${sampleContract.contractName}`);
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
