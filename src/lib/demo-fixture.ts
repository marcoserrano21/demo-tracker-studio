import { Timestamp } from 'firebase/firestore';
import type { Advisor, DriveLog, FsdOrderRecord, Vehicle } from './types';
import { DEMO_STORE_CODE } from './demo-store';
import { getVehicleImage, PREMIUM_LONG_WHEELBASE_TRIM } from './data';
import { getLevelFromXP } from './xp-system';
import {
  DEMO_MANAGER_ADVISOR_NAME,
  DEMO_RANDOM_ADVISOR_PROFILES,
  getDemoAdvisorEmail,
} from './demo-users';

const DEMO_ADVISOR_NAMES = [
  DEMO_MANAGER_ADVISOR_NAME,
  ...DEMO_RANDOM_ADVISOR_PROFILES.map((profile) => profile.name),
  'Fiona Garcia',
  'George Rodriguez',
] as const;

const FEEDBACK_SAMPLES = [
  'Customer loved the acceleration and one-pedal driving.',
  'Great demo - they are comparing trims this weekend. Driver-assist subscribed.',
  'Smooth highway merge impressed the family.',
  'Charging stop went well; customer asked about home install. Driver-assist attached.',
  'Quiet cabin and screen UX were the highlights.',
];

function slugify(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
}

export function buildDemoVehicles(storeCode: string): Array<Vehicle & { id: string }> {
  const base = [
    {
      id: 'demo-vehicle-01',
      model: 'Model S' as const,
      trim: 'Plaid',
      exteriorColor: 'Pearl White Multi-Coat',
      interiorColor: 'Cream',
      status: 'Available' as const,
      seats: '5-seater' as const,
      imageUrl: getVehicleImage('Model S', 'Plaid'),
      batteryLevel: 88,
    },
    {
      id: 'demo-vehicle-02',
      model: 'Model Y' as const,
      trim: 'Performance',
      exteriorColor: 'Frost Blue Metallic',
      interiorColor: 'Black and White',
      status: 'On Demo' as const,
      seats: '5-seater' as const,
      imageUrl: getVehicleImage('Model Y', 'Performance'),
      batteryLevel: 72,
      driveStartedAt: Date.now() - 95 * 60 * 1000,
      expectedDuration: 57,
      currentDriveId: 'demo-log-active-01',
      overdue: true,
    },
    {
      id: 'demo-vehicle-03',
      model: 'Cybertruck' as const,
      trim: 'Premium All-Wheel Drive',
      exteriorColor: 'Stainless Steel',
      interiorColor: 'White Decor',
      status: 'Charging' as const,
      seats: '5-seater' as const,
      imageUrl: getVehicleImage('Cybertruck', 'Premium All-Wheel Drive'),
      batteryLevel: 22,
      currentDriveId: 'demo-log-active-02',
      wheelSize: '20" Core Wheels',
    },
    {
      id: 'demo-vehicle-04',
      model: 'Model X' as const,
      trim: 'All-Wheel Drive',
      exteriorColor: 'Solid Black',
      interiorColor: 'Black',
      status: 'Available' as const,
      seats: '6-seater' as const,
      imageUrl: getVehicleImage('Model X', 'All-Wheel Drive'),
      batteryLevel: 91,
    },
    {
      id: 'demo-vehicle-05',
      model: 'Model Y' as const,
      trim: PREMIUM_LONG_WHEELBASE_TRIM,
      exteriorColor: 'Cosmic Silver',
      interiorColor: 'Black',
      status: 'Available' as const,
      seats: '6-seater' as const,
      imageUrl: getVehicleImage('Model Y', PREMIUM_LONG_WHEELBASE_TRIM),
      batteryLevel: 79,
      wheelSize: '19" Machina 2.0 Wheels',
    },
    {
      id: 'demo-vehicle-06',
      model: 'Model 3' as const,
      trim: 'Performance',
      exteriorColor: 'Ultra Red',
      interiorColor: 'Black and White',
      status: 'Available' as const,
      seats: '5-seater' as const,
      imageUrl: getVehicleImage('Model 3', 'Performance'),
      batteryLevel: 84,
    },
    {
      id: 'demo-vehicle-07',
      model: 'Model Y' as const,
      trim: 'All-Wheel Drive',
      exteriorColor: 'Stealth Grey',
      interiorColor: 'Black',
      status: 'Scheduled' as const,
      seats: '5-seater' as const,
      imageUrl: getVehicleImage('Model Y', 'All-Wheel Drive'),
      batteryLevel: 95,
    },
    {
      id: 'demo-vehicle-08',
      model: 'Model 3' as const,
      trim: 'Premium All-Wheel Drive',
      exteriorColor: 'Pearl White Multi-Coat',
      interiorColor: 'Black',
      status: 'Needs Attention' as const,
      seats: '5-seater' as const,
      imageUrl: getVehicleImage('Model 3', 'Premium All-Wheel Drive'),
      batteryLevel: 26,
    },
  ];

  return base.map((v, index) => ({
    ...v,
    storeId: storeCode,
    vin: `DEMO${(1001 + index).toString()}`,
    licensePlate: `EV${(200 + index).toString()}DM`,
    wheelSize: v.wheelSize ?? '20" Wheels',
  }));
}

export function buildDemoAdvisors(storeCode: string): Advisor[] {
  return DEMO_ADVISOR_NAMES.map((name, index) => {
    const baseXp = [4200, 3100, 2800, 2400, 2100, 1900, 1600, 1200][index] ?? 1000;
    const isManagerDemo = name === DEMO_MANAGER_ADVISOR_NAME;
    return {
      id: `demo-advisor-${slugify(name)}`,
      storeId: storeCode,
      name,
      email: getDemoAdvisorEmail(name),
      role: isManagerDemo ? 'moderator' : 'advisor',
      defaultTab: 'fleet',
      themePreference: 'dark',
      fontSize: 'base',
      fleetView: 'grid',
      xp: baseXp,
      level: getLevelFromXP(baseXp),
    } satisfies Advisor;
  });
}

export function buildDemoDriveLogs(
  vehicles: Array<Vehicle & { id: string }>,
  advisors: Advisor[],
): DriveLog[] {
  const logs: DriveLog[] = [];
  const advisorNames = advisors.map((a) => a.name);
  const purposes: DriveLog['purpose'][] = ['Demo', 'Demo', 'Demo', 'Charging', 'Demo'];
  const durations = [52, 57, 63, 48, 71, 57];
  const now = Date.now();

  for (let i = 0; i < 48; i++) {
    const vehicle = vehicles[i % vehicles.length];
    const advisor = advisorNames[i % advisorNames.length];
    const purpose = purposes[i % purposes.length];
    const daysAgo = Math.floor(i / 2);
    const hour = 9 + (i % 8);
    const start = new Date(now - daysAgo * 24 * 60 * 60 * 1000);
    start.setHours(hour, (i % 4) * 15, 0, 0);
    const expectedDuration = purpose === 'Charging' ? 120 : durations[i % durations.length];
    const durationMs = expectedDuration * 60 * 1000;
    const end = new Date(start.getTime() + durationMs);
    const startBattery = 55 + (i % 40);
    const endBattery = Math.max(12, startBattery - (purpose === 'Charging' ? -25 : 8 + (i % 15)));
    const isCompleted = true;
    const rating = purpose === 'Demo' && isCompleted ? (i % 5 === 0 ? 4 : 5) : undefined;
    const customerPurchased = purpose === 'Demo' && isCompleted && i % 7 === 0;
    const fsdSubscribed =
      purpose === 'Demo' && isCompleted && (i % 7 === 0 || i % 11 === 0);

    logs.push({
      id: `demo-log-${String(i + 1).padStart(3, '0')}`,
      vehicleId: vehicle.id,
      vehicleModel: vehicle.model,
      vehicleTrim: vehicle.trim,
      vehicleVin: vehicle.vin,
      vehicleSeats: vehicle.seats,
      coPilot: advisor,
      advisorIn: advisor,
      purpose,
      startTime: Timestamp.fromDate(start),
      endTime: isCompleted ? Timestamp.fromDate(end) : undefined,
      expectedDuration,
      startBattery,
      endBattery: isCompleted ? endBattery : undefined,
      feedback:
        isCompleted && purpose === 'Demo'
          ? FEEDBACK_SAMPLES[i % FEEDBACK_SAMPLES.length]
          : undefined,
      rating,
      issueDetected: isCompleted && i % 11 === 0,
      customerPurchased: customerPurchased || fsdSubscribed || undefined,
      purchaseModel: customerPurchased || fsdSubscribed ? vehicle.model : undefined,
      purchaseTrim: customerPurchased || fsdSubscribed ? vehicle.trim : undefined,
      fsdSubscribed: fsdSubscribed || undefined,
      sentimentLabel: rating && rating >= 4 ? 'positive' : 'neutral',
    });
  }

  logs.push({
    id: 'demo-log-active-01',
    vehicleId: 'demo-vehicle-02',
    vehicleModel: 'Model Y',
    vehicleTrim: 'Performance',
    vehicleVin: 'DEMO1002',
    vehicleSeats: '5-seater',
    coPilot: 'Alice Johnson',
    purpose: 'Demo',
    startTime: Timestamp.fromDate(new Date(now - 95 * 60 * 1000)),
    expectedDuration: 57,
    startBattery: 78,
  });

  logs.push({
    id: 'demo-log-active-02',
    vehicleId: 'demo-vehicle-03',
    vehicleModel: 'Cybertruck',
    vehicleTrim: 'Premium All-Wheel Drive',
    vehicleVin: 'DEMO1003',
    vehicleSeats: '5-seater',
    coPilot: 'Ethan Davis',
    purpose: 'Charging',
    startTime: Timestamp.fromDate(new Date(now - 90 * 60 * 1000)),
    expectedDuration: 120,
    startBattery: 22,
  });

  // Future bookings so Schedule agrees with the Scheduled vehicle on Fleet.
  const atHour = (daysAhead: number, hour: number) => {
    const d = new Date(now + daysAhead * 24 * 60 * 60 * 1000);
    d.setHours(hour, 0, 0, 0);
    return d.getTime();
  };
  const firstSlot = atHour(0, 16) > now + 60 * 60 * 1000 ? atHour(0, 16) : atHour(1, 10);
  const scheduledSpecs = [
    { id: 'demo-log-sched-01', vehicle: vehicles[6], startMs: firstSlot, coPilot: 'Bob Williams' },
    { id: 'demo-log-sched-02', vehicle: vehicles[0], startMs: atHour(1, 14), coPilot: 'Diana Miller' },
    { id: 'demo-log-sched-03', vehicle: vehicles[3], startMs: atHour(2, 11), coPilot: 'Alice Johnson' },
  ];
  for (const spec of scheduledSpecs) {
    logs.push({
      id: spec.id,
      vehicleId: spec.vehicle.id,
      vehicleModel: spec.vehicle.model,
      vehicleTrim: spec.vehicle.trim,
      vehicleVin: spec.vehicle.vin,
      vehicleSeats: spec.vehicle.seats,
      coPilot: spec.coPilot,
      advisorIn: spec.coPilot,
      purpose: 'Scheduled',
      startTime: Timestamp.fromDate(new Date(spec.startMs)),
      expectedDuration: 57,
      startBattery: spec.vehicle.batteryLevel,
      feedback: '',
    });
  }

  return logs;
}

export function buildLocalDemoFixture(storeCode: string = DEMO_STORE_CODE) {
  const vehicles = buildDemoVehicles(storeCode);
  const advisors = buildDemoAdvisors(storeCode);
  const driveLogs = buildDemoDriveLogs(vehicles, advisors);
  return { storeCode, vehicles, advisors, driveLogs, fsdOrders: [] as FsdOrderRecord[] };
}
