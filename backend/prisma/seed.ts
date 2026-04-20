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

  const sampleVendor = await prisma.vendor.upsert({
    where: { vendorCode: 'VND-001' },
    update: {},
    create: {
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

  const vendor2 = await prisma.vendor.upsert({
    where: { vendorCode: 'VND-002' },
    update: {},
    create: {
      vendorCode: 'VND-002',
      vendorName: 'TechServe Solutions',
      vendorType: VendorType.CONTRACTOR,
      status: 'ACTIVE',
      contactPerson: 'Ravi Sharma',
      phone: '+91-9876543211',
      email: 'ravi@techserve.in',
      address: '456 Tech Park, Pune, Maharashtra',
      panNumber: 'TECSV7894B',
      gstNumber: '27TECSV7894B1Z3',
    },
  });

  const vendor3 = await prisma.vendor.upsert({
    where: { vendorCode: 'VND-003' },
    update: {},
    create: {
      vendorCode: 'VND-003',
      vendorName: 'Industrial Services Co',
      vendorType: VendorType.CONTRACTOR,
      status: 'ACTIVE',
      contactPerson: 'Suresh Patel',
      phone: '+91-9876543212',
      email: 'suresh@indservices.com',
      address: '789 Industrial Road, Ahmedabad, Gujarat',
      panNumber: 'INDSV5678C',
      gstNumber: '24INDSV5678C1Z9',
    },
  });

  const vendor4 = await prisma.vendor.upsert({
    where: { vendorCode: 'VND-004' },
    update: {},
    create: {
      vendorCode: 'VND-004',
      vendorName: 'Maintenance Pros',
      vendorType: VendorType.CONTRACTOR,
      status: 'ACTIVE',
      contactPerson: 'Anita Desai',
      phone: '+91-9876543213',
      email: 'anita@maintenancepros.co.in',
      address: '321 Service Center, Bangalore, Karnataka',
      panNumber: 'MNPRV3456D',
      gstNumber: '29MNPRV3456D1Z7',
    },
  });

  // Vendor 1 employees
  const vendor1Manager = await prisma.user.upsert({
    where: { email: 'manager@vendor1.com' },
    update: {},
    create: {
      email: 'manager@vendor1.com',
      passwordHash: await bcrypt.hash('Vendor1@123', 12),
      firstName: 'Vikram',
      lastName: 'Singh',
      phone: '+91-9876000001',
      isActive: true,
      userType: 'CONTRACTOR' as any,
      roles: { create: [{ role: UserRoleType.MANAGER }] },
    },
  });

  const existingVendor1Manager = await prisma.userContractor.findFirst({
    where: { userId: vendor1Manager.id, vendorId: sampleVendor.id }
  });
  if (!existingVendor1Manager) {
    await prisma.userContractor.create({
      data: { userId: vendor1Manager.id, vendorId: sampleVendor.id, isManager: true },
    });
  }

  const vendor1Engineer1 = await prisma.user.upsert({
    where: { email: 'engineer1@vendor1.com' },
    update: {},
    create: {
      email: 'engineer1@vendor1.com',
      passwordHash: await bcrypt.hash('Vendor1@123', 12),
      firstName: 'Arun',
      lastName: 'Kumar',
      phone: '+91-9876000011',
      isActive: true,
      userType: 'CONTRACTOR' as any,
      roles: { create: [{ role: UserRoleType.FIELD_ENGINEER }] },
    },
  });

  const existingVendor1Eng1 = await prisma.userContractor.findFirst({
    where: { userId: vendor1Engineer1.id, vendorId: sampleVendor.id }
  });
  if (!existingVendor1Eng1) {
    await prisma.userContractor.create({
      data: { userId: vendor1Engineer1.id, vendorId: sampleVendor.id, isManager: false },
    });
  }

  const vendor1Engineer2 = await prisma.user.upsert({
    where: { email: 'engineer2@vendor1.com' },
    update: {},
    create: {
      email: 'engineer2@vendor1.com',
      passwordHash: await bcrypt.hash('Vendor1@123', 12),
      firstName: 'Deepa',
      lastName: 'Reddy',
      phone: '+91-9876000012',
      isActive: true,
      userType: 'CONTRACTOR' as any,
      roles: { create: [{ role: UserRoleType.FIELD_ENGINEER }] },
    },
  });

  const existingVendor1Eng2 = await prisma.userContractor.findFirst({
    where: { userId: vendor1Engineer2.id, vendorId: sampleVendor.id }
  });
  if (!existingVendor1Eng2) {
    await prisma.userContractor.create({
      data: { userId: vendor1Engineer2.id, vendorId: sampleVendor.id, isManager: false },
    });
  }

  // Vendor 2 employees
  const vendor2Manager = await prisma.user.upsert({
    where: { email: 'manager@vendor2.com' },
    update: {},
    create: {
      email: 'manager@vendor2.com',
      passwordHash: await bcrypt.hash('Vendor2@123', 12),
      firstName: 'Neha',
      lastName: 'Gupta',
      phone: '+91-9876000002',
      isActive: true,
      userType: 'CONTRACTOR' as any,
      roles: { create: [{ role: UserRoleType.MANAGER }] },
    },
  });

  const existingVendor2Mgr = await prisma.userContractor.findFirst({
    where: { userId: vendor2Manager.id, vendorId: vendor2.id }
  });
  if (!existingVendor2Mgr) {
    await prisma.userContractor.create({
      data: { userId: vendor2Manager.id, vendorId: vendor2.id, isManager: true },
    });
  }

  const vendor2Engineer1 = await prisma.user.upsert({
    where: { email: 'engineer1@vendor2.com' },
    update: {},
    create: {
      email: 'engineer1@vendor2.com',
      passwordHash: await bcrypt.hash('Vendor2@123', 12),
      firstName: 'Kiran',
      lastName: 'Patel',
      phone: '+91-9876000021',
      isActive: true,
      userType: 'CONTRACTOR' as any,
      roles: { create: [{ role: UserRoleType.FIELD_ENGINEER }] },
    },
  });

  const existingVendor2Eng1 = await prisma.userContractor.findFirst({
    where: { userId: vendor2Engineer1.id, vendorId: vendor2.id }
  });
  if (!existingVendor2Eng1) {
    await prisma.userContractor.create({
      data: { userId: vendor2Engineer1.id, vendorId: vendor2.id, isManager: false },
    });
  }

  const vendor2Engineer2 = await prisma.user.upsert({
    where: { email: 'engineer2@vendor2.com' },
    update: {},
    create: {
      email: 'engineer2@vendor2.com',
      passwordHash: await bcrypt.hash('Vendor2@123', 12),
      firstName: 'Pooja',
      lastName: 'Sharma',
      phone: '+91-9876000022',
      isActive: true,
      userType: 'CONTRACTOR' as any,
      roles: { create: [{ role: UserRoleType.FIELD_ENGINEER }] },
    },
  });

  const existingVendor2Eng2 = await prisma.userContractor.findFirst({
    where: { userId: vendor2Engineer2.id, vendorId: vendor2.id }
  });
  if (!existingVendor2Eng2) {
    await prisma.userContractor.create({
      data: { userId: vendor2Engineer2.id, vendorId: vendor2.id, isManager: false },
    });
  }

  // Vendor 3 employees
  const vendor3Manager = await prisma.user.upsert({
    where: { email: 'manager@vendor3.com' },
    update: {},
    create: {
      email: 'manager@vendor3.com',
      passwordHash: await bcrypt.hash('Vendor3@123', 12),
      firstName: 'Mohan',
      lastName: 'Shah',
      phone: '+91-9876000003',
      isActive: true,
      userType: 'CONTRACTOR' as any,
      roles: { create: [{ role: UserRoleType.MANAGER }] },
    },
  });

  const existingVendor3Mgr = await prisma.userContractor.findFirst({
    where: { userId: vendor3Manager.id, vendorId: vendor3.id }
  });
  if (!existingVendor3Mgr) {
    await prisma.userContractor.create({
      data: { userId: vendor3Manager.id, vendorId: vendor3.id, isManager: true },
    });
  }

  const vendor3Engineer1 = await prisma.user.upsert({
    where: { email: 'engineer1@vendor3.com' },
    update: {},
    create: {
      email: 'engineer1@vendor3.com',
      passwordHash: await bcrypt.hash('Vendor3@123', 12),
      firstName: 'Rahul',
      lastName: 'Mehta',
      phone: '+91-9876000031',
      isActive: true,
      userType: 'CONTRACTOR' as any,
      roles: { create: [{ role: UserRoleType.FIELD_ENGINEER }] },
    },
  });

  const existingVendor3Eng1 = await prisma.userContractor.findFirst({
    where: { userId: vendor3Engineer1.id, vendorId: vendor3.id }
  });
  if (!existingVendor3Eng1) {
    await prisma.userContractor.create({
      data: { userId: vendor3Engineer1.id, vendorId: vendor3.id, isManager: false },
    });
  }

  // Vendor 4 employees
  const vendor4Manager = await prisma.user.upsert({
    where: { email: 'manager@vendor4.com' },
    update: {},
    create: {
      email: 'manager@vendor4.com',
      passwordHash: await bcrypt.hash('Vendor4@123', 12),
      firstName: 'Sunita',
      lastName: 'Rao',
      phone: '+91-9876000004',
      isActive: true,
      userType: 'CONTRACTOR' as any,
      roles: { create: [{ role: UserRoleType.MANAGER }] },
    },
  });

  const existingVendor4Mgr = await prisma.userContractor.findFirst({
    where: { userId: vendor4Manager.id, vendorId: vendor4.id }
  });
  if (!existingVendor4Mgr) {
    await prisma.userContractor.create({
      data: { userId: vendor4Manager.id, vendorId: vendor4.id, isManager: true },
    });
  }

  const vendor4Engineer1 = await prisma.user.upsert({
    where: { email: 'engineer1@vendor4.com' },
    update: {},
    create: {
      email: 'engineer1@vendor4.com',
      passwordHash: await bcrypt.hash('Vendor4@123', 12),
      firstName: 'Vijay',
      lastName: 'Nair',
      phone: '+91-9876000041',
      isActive: true,
      userType: 'CONTRACTOR' as any,
      roles: { create: [{ role: UserRoleType.FIELD_ENGINEER }] },
    },
  });

  const existingVendor4Eng1 = await prisma.userContractor.findFirst({
    where: { userId: vendor4Engineer1.id, vendorId: vendor4.id }
  });
  if (!existingVendor4Eng1) {
    await prisma.userContractor.create({
      data: { userId: vendor4Engineer1.id, vendorId: vendor4.id, isManager: false },
    });
  }

  const sampleTenderType = await prisma.tenderType.upsert({
    where: { tenderCode: 'TDR-001' },
    update: {},
    create: {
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

  const sampleSite = await prisma.siteLocation.upsert({
    where: { siteCode: 'SITE-001' },
    update: {},
    create: {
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

  const sampleInstrument = await prisma.instrument.upsert({
    where: { instrumentCode: 'INST-001' },
    update: {},
    create: {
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

  const sampleContract = await prisma.contract.upsert({
    where: { contractNumber: 'CNT-2024-001' },
    update: {},
    create: {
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
  console.log('');
  console.log('=== CONTRACTOR VENDORS ===');
  console.log(`  Vendor 1: ${sampleVendor.vendorName} (${sampleVendor.vendorCode})`);
  console.log(`    Manager: manager@vendor1.com / Vendor1@123`);
  console.log(`    Engineer 1: engineer1@vendor1.com / Vendor1@123`);
  console.log(`    Engineer 2: engineer2@vendor1.com / Vendor1@123`);
  console.log(`  Vendor 2: ${vendor2.vendorName} (${vendor2.vendorCode})`);
  console.log(`    Manager: manager@vendor2.com / Vendor2@123`);
  console.log(`    Engineer 1: engineer1@vendor2.com / Vendor2@123`);
  console.log(`    Engineer 2: engineer2@vendor2.com / Vendor2@123`);
  console.log(`  Vendor 3: ${vendor3.vendorName} (${vendor3.vendorCode})`);
  console.log(`    Manager: manager@vendor3.com / Vendor3@123`);
  console.log(`    Engineer 1: engineer1@vendor3.com / Vendor3@123`);
  console.log(`  Vendor 4: ${vendor4.vendorName} (${vendor4.vendorCode})`);
  console.log(`    Manager: manager@vendor4.com / Vendor4@123`);
  console.log(`    Engineer 1: engineer1@vendor4.com / Vendor4@123`);
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
