import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { getSlotTimes } from "../src/lib/slots";

const prisma = new PrismaClient();

/**
 * Helper to compute yesterday 06:00 AM IST in UTC Date
 */
function getYesterday6AmIst(): Date {
  const now = new Date();
  // IST is UTC+5:30
  const istOffsetMs = 5.5 * 60 * 60 * 1000;
  const nowIst = new Date(now.getTime() + istOffsetMs);
  const y = nowIst.getUTCFullYear();
  const m = nowIst.getUTCMonth();
  const d = nowIst.getUTCDate() - 1;
  // 06:00 AM IST = 00:30 AM UTC of that date
  return new Date(Date.UTC(y, m, d, 0, 30, 0, 0));
}

function getNextMonth6AmIst(): Date {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 15, 0, 30, 0, 0));
}

async function main() {
  console.log("Seeding Satlok Ashram Path Prakash Seva database...");
  const passwordHash = await bcrypt.hash("Seva@123", 10);

  // Clear existing data in dependency order for a clean idempotent seed
  await prisma.pathEntry.deleteMany();
  await prisma.devotee.deleteMany();
  await prisma.pathEvent.deleteMany();
  await prisma.user.deleteMany();
  await prisma.ashram.deleteMany();
  await prisma.state.deleteMany();

  // 1. States (6)
  const statesData = [
    { id: "state_mh", name: "Maharashtra", nameHi: "महाराष्ट्र", code: "MH" },
    { id: "state_hr", name: "Haryana", nameHi: "हरियाणा", code: "HR" },
    { id: "state_rj", name: "Rajasthan", nameHi: "राजस्थान", code: "RJ" },
    { id: "state_mp", name: "Madhya Pradesh", nameHi: "मध्य प्रदेश", code: "MP" },
    { id: "state_pb", name: "Punjab", nameHi: "पंजाब", code: "PB" },
    { id: "state_up", name: "Uttar Pradesh", nameHi: "उत्तर प्रदेश", code: "UP" },
  ];

  for (const s of statesData) {
    await prisma.state.create({ data: s });
  }

  // 2. Ashrams (11)
  const ashramsData = [
    {
      id: "ashram_dhawalpuri",
      name: "Satlok Ashram Dhawalpuri",
      nameHi: "सतलोक आश्रम धवलपुरी",
      city: "Ahmednagar",
      address: "Dhawalpuri Village, Parner Tehsil, Ahmednagar, Maharashtra 414103",
      stateId: "state_mh",
    },
    {
      id: "ashram_pune",
      name: "Satlok Ashram Pune Center",
      nameHi: "सतलोक आश्रम पुणे केंद्र",
      city: "Pune",
      address: "Chakan-Shikrapur Road, Pune District, Maharashtra 410501",
      stateId: "state_mh",
    },
    {
      id: "ashram_mumbai",
      name: "Satlok Ashram Mumbai Center",
      nameHi: "सतलोक आश्रम मुंबई केंद्र",
      city: "Mumbai",
      address: "Kalyan-Bhiwandi Bypass, Thane-Mumbai, Maharashtra 421302",
      stateId: "state_mh",
    },
    {
      id: "ashram_dhanana",
      name: "Satlok Ashram Dhanana Dham",
      nameHi: "सतलोक आश्रम धनाना धाम",
      city: "Sonipat",
      address: "Village Dhanana, Gohana Tehsil, Sonipat, Haryana 131301",
      stateId: "state_hr",
    },
    {
      id: "ashram_barwala",
      name: "Satlok Ashram Barwala",
      nameHi: "सतलोक आश्रम बरवाला",
      city: "Hisar",
      address: "Hisar–Tohana Road, Barwala, Hisar, Haryana 125121",
      stateId: "state_hr",
    },
    {
      id: "ashram_kurukshetra",
      name: "Satlok Ashram Kurukshetra",
      nameHi: "सतलोक आश्रम कुरुक्षेत्र",
      city: "Kurukshetra",
      address: "Ambala–Delhi NH-44, Near Saraswati River, Kurukshetra, Haryana 136118",
      stateId: "state_hr",
    },
    {
      id: "ashram_sojat",
      name: "Satlok Ashram Sojat",
      nameHi: "सतलोक आश्रम सोजत",
      city: "Pali",
      address: "Near Toll Plaza, Village Roopawas, Sojat, Pali, Rajasthan 306104",
      stateId: "state_rj",
    },
    {
      id: "ashram_betul",
      name: "Satlok Ashram Betul",
      nameHi: "सतलोक आश्रम बैतूल",
      city: "Betul",
      address: "Betul–Itarsi Road, Village Udadan, Betul, Madhya Pradesh 460001",
      stateId: "state_mp",
    },
    {
      id: "ashram_indore",
      name: "Satlok Ashram Indore (Kithoda)",
      nameHi: "सतलोक आश्रम इंदौर (किठौदा)",
      city: "Indore",
      address: "Ujjain–Indore Highway, Kithoda, Indore, Madhya Pradesh 453111",
      stateId: "state_mp",
    },
    {
      id: "ashram_khamano",
      name: "Satlok Ashram Khamano",
      nameHi: "सतलोक आश्रम खमानों",
      city: "Fatehgarh Sahib",
      address: "Chandigarh–Ludhiana Highway, Khamanon, Fatehgarh Sahib, Punjab 141801",
      stateId: "state_pb",
    },
    {
      id: "ashram_shamli",
      name: "Satlok Ashram Shamli",
      nameHi: "सतलोक आश्रम शामली",
      city: "Shamli",
      address: "Karnal–Meerut Road, Shamli, Uttar Pradesh 247776",
      stateId: "state_up",
    },
  ];

  for (const a of ashramsData) {
    await prisma.ashram.create({ data: a });
  }

  // 3. Users (18 accounts across 4 tiers)
  const superAdmin = await prisma.user.create({
    data: {
      id: "user_superadmin",
      username: "superadmin",
      fullName: "Mukhya Seva Coordinator",
      phone: "9810000001",
      passwordHash,
      role: "SUPER_ADMIN",
    },
  });

  const mhAdmin = await prisma.user.create({
    data: {
      id: "user_mh_admin",
      username: "mh_admin",
      fullName: "Rajeshwar Das (MH State Head)",
      phone: "9820000001",
      passwordHash,
      role: "STATE_ADMIN",
      stateId: "state_mh",
      createdById: superAdmin.id,
    },
  });

  const hrAdmin = await prisma.user.create({
    data: {
      id: "user_hr_admin",
      username: "hr_admin",
      fullName: "Balraj Das (HR State Head)",
      phone: "9812000001",
      passwordHash,
      role: "STATE_ADMIN",
      stateId: "state_hr",
      createdById: superAdmin.id,
    },
  });

  const rjAdmin = await prisma.user.create({
    data: {
      id: "user_rj_admin",
      username: "rj_admin",
      fullName: "Mahendra Das (RJ State Head)",
      phone: "9829000001",
      passwordHash,
      role: "STATE_ADMIN",
      stateId: "state_rj",
      createdById: superAdmin.id,
    },
  });

  const ashramAdmins = [
    {
      id: "user_pune_admin",
      username: "pune_admin",
      fullName: "Prakash Das (Pune Head)",
      phone: "9822100001",
      role: "ASHRAM_ADMIN",
      stateId: "state_mh",
      ashramId: "ashram_pune",
      createdById: mhAdmin.id,
    },
    {
      id: "user_dhawalpuri_admin",
      username: "dhawalpuri_admin",
      fullName: "Santosh Das (Dhawalpuri Head)",
      phone: "9822100002",
      role: "ASHRAM_ADMIN",
      stateId: "state_mh",
      ashramId: "ashram_dhawalpuri",
      createdById: mhAdmin.id,
    },
    {
      id: "user_mumbai_admin",
      username: "mumbai_admin",
      fullName: "Vinod Das (Mumbai Head)",
      phone: "9822100003",
      role: "ASHRAM_ADMIN",
      stateId: "state_mh",
      ashramId: "ashram_mumbai",
      createdById: mhAdmin.id,
    },
    {
      id: "user_dhanana_admin",
      username: "dhanana_admin",
      fullName: "Sukhbir Das (Dhanana Head)",
      phone: "9812100001",
      role: "ASHRAM_ADMIN",
      stateId: "state_hr",
      ashramId: "ashram_dhanana",
      createdById: hrAdmin.id,
    },
    {
      id: "user_barwala_admin",
      username: "barwala_admin",
      fullName: "Rameshwar Das (Barwala Head)",
      phone: "9812100002",
      role: "ASHRAM_ADMIN",
      stateId: "state_hr",
      ashramId: "ashram_barwala",
      createdById: hrAdmin.id,
    },
    {
      id: "user_sojat_admin",
      username: "sojat_admin",
      fullName: "Girdhari Das (Sojat Head)",
      phone: "9829100001",
      role: "ASHRAM_ADMIN",
      stateId: "state_rj",
      ashramId: "ashram_sojat",
      createdById: rjAdmin.id,
    },
  ];

  for (const u of ashramAdmins) {
    await prisma.user.create({
      data: { ...u, passwordHash },
    });
  }

  const operators = [
    {
      id: "user_pune_op1",
      username: "pune_op1",
      fullName: "Sandeep Das (Pune Gate 1)",
      phone: "9822200001",
      role: "OPERATOR",
      stateId: "state_mh",
      ashramId: "ashram_pune",
      createdById: "user_pune_admin",
    },
    {
      id: "user_pune_op2",
      username: "pune_op2",
      fullName: "Ganesh Das (Pune Gate 2)",
      phone: "9822200002",
      role: "OPERATOR",
      stateId: "state_mh",
      ashramId: "ashram_pune",
      createdById: "user_pune_admin",
    },
    {
      id: "user_pune_op3",
      username: "pune_op3",
      fullName: "Kiran Dasi (Pune Desk 3)",
      phone: "9822200003",
      role: "OPERATOR",
      stateId: "state_mh",
      ashramId: "ashram_pune",
      createdById: "user_pune_admin",
    },
    {
      id: "user_mumbai_op1",
      username: "mumbai_op1",
      fullName: "Nilesh Das (Mumbai Desk)",
      phone: "9822200004",
      role: "OPERATOR",
      stateId: "state_mh",
      ashramId: "ashram_mumbai",
      createdById: "user_mumbai_admin",
    },
    {
      id: "user_dhawalpuri_op1",
      username: "dhawalpuri_op1",
      fullName: "Amol Das (Dhawalpuri Desk)",
      phone: "9822200005",
      role: "OPERATOR",
      stateId: "state_mh",
      ashramId: "ashram_dhawalpuri",
      createdById: "user_dhawalpuri_admin",
    },
    {
      id: "user_dhanana_op1",
      username: "dhanana_op1",
      fullName: "Vikas Das (Dhanana Desk)",
      phone: "9812200001",
      role: "OPERATOR",
      stateId: "state_hr",
      ashramId: "ashram_dhanana",
      createdById: "user_dhanana_admin",
    },
    {
      id: "user_barwala_op1",
      username: "barwala_op1",
      fullName: "Pawan Das (Barwala Desk)",
      phone: "9812200002",
      role: "OPERATOR",
      stateId: "state_hr",
      ashramId: "ashram_barwala",
      createdById: "user_barwala_admin",
    },
    {
      id: "user_sojat_op1",
      username: "sojat_op1",
      fullName: "Dinesh Das (Sojat Desk)",
      phone: "9829200001",
      role: "OPERATOR",
      stateId: "state_rj",
      ashramId: "ashram_sojat",
      createdById: "user_sojat_admin",
    },
  ];

  for (const u of operators) {
    await prisma.user.create({
      data: { ...u, passwordHash },
    });
  }

  // 4. Synchronized Path Prakash Events (2)
  const activeStart = getYesterday6AmIst();
  const activeEnd = new Date(activeStart.getTime() + 72 * 60 * 60 * 1000); // 3 days = 144 slots

  const activeEvent = await prisma.pathEvent.create({
    data: {
      id: "event_kabir_prakat_2026",
      title: "Kabir Prakat Diwas — 3-Day Akhand Path Prakash",
      titleHi: "कबीर प्रकट दिवस — 3 दिवसीय अखंड पाठ प्रकाश",
      description:
        "Synchronized 72-hour continuous Akhand Path Prakash of Amarvaani across all participating Satlok Ashrams with 30-minute sequential Pathi slots.",
      startTime: activeStart,
      endTime: activeEnd,
      slotDurationMinutes: 30,
      maxPerSlot: 1,
      timeZone: "Asia/Kolkata",
      status: "ACTIVE",
      createdById: superAdmin.id,
    },
  });

  const upcomingStart = getNextMonth6AmIst();
  const upcomingEnd = new Date(upcomingStart.getTime() + 72 * 60 * 60 * 1000);

  await prisma.pathEvent.create({
    data: {
      id: "event_avataran_upcoming",
      title: "Avataran Diwas — 3-Day Akhand Path Prakash",
      titleHi: "अवतरण दिवस — 3 दिवसीय अखंड पाठ प्रकाश",
      description:
        "Upcoming nationwide 3-day Akhand Path Prakash celebration across all Satlok Ashram branches.",
      startTime: upcomingStart,
      endTime: upcomingEnd,
      slotDurationMinutes: 30,
      maxPerSlot: 1,
      timeZone: "Asia/Kolkata",
      status: "UPCOMING",
      createdById: superAdmin.id,
    },
  });

  // 5. Devotees & Path Entries (~112 entries with ~22 repeat turns)
  const now = new Date();
  const currentSlotIdx = Math.max(
    4,
    Math.min(
      130,
      Math.floor((now.getTime() - activeStart.getTime()) / (30 * 60 * 1000))
    )
  );

  const ashramConfigs = [
    {
      ashramId: "ashram_pune",
      operators: ["user_pune_op1", "user_pune_op2", "user_pune_op3"],
      cities: ["Pune", "Pimpri-Chinchwad", "Chakan", "Satara", "Baramati", "Lonavala"],
      names: [
        ["Rohan Kulkarni", "MALE", 34],
        ["Sunita Deshmukh", "FEMALE", 42],
        ["Mahesh Pawar", "MALE", 29],
        ["Kavita Jadhav", "FEMALE", 38],
        ["Yogesh Shinde", "MALE", 45],
        ["PriyaPatil", "FEMALE", 27],
        ["Sagar Bhosale", "MALE", 31],
        ["Anjali More", "FEMALE", 50],
        ["Deepak Chavan", "MALE", 36],
        ["Meena Gaikwad", "FEMALE", 44],
        ["Nitin Sawant", "MALE", 40],
        ["Pooja Kale", "FEMALE", 26],
        ["Vishal Jagtap", "MALE", 33],
        ["Rekha Mane", "FEMALE", 48],
        ["Akash Salunkhe", "MALE", 25],
        ["Snehal Joshi", "FEMALE", 35],
        ["Pravin Thorat", "MALE", 52],
        ["Varsha Kadam", "FEMALE", 39],
      ] as const,
      phonePrefix: "982250",
      slotCount: 30,
    },
    {
      ashramId: "ashram_dhawalpuri",
      operators: ["user_dhawalpuri_op1", "user_dhawalpuri_admin"],
      cities: ["Ahmednagar", "Parner", "Shirur", "Sangamner", "Beed", "Nashik"],
      names: [
        ["Dattatray Shelke", "MALE", 47],
        ["Mangal Gadekar", "FEMALE", 41],
        ["Balasaheb Auti", "MALE", 54],
        ["Savita Karpe", "FEMALE", 36],
        ["Ramdas Tambe", "MALE", 43],
        ["Archana Zaware", "FEMALE", 30],
        ["Santosh Pathare", "MALE", 37],
        ["Usha Dhawale", "FEMALE", 49],
        ["Kishor Landge", "MALE", 32],
        ["Vandana Bhor", "FEMALE", 40],
        ["Ganpat Nalkar", "MALE", 58],
        ["Shobha Kardile", "FEMALE", 45],
      ] as const,
      phonePrefix: "982350",
      slotCount: 22,
    },
    {
      ashramId: "ashram_mumbai",
      operators: ["user_mumbai_op1", "user_mumbai_admin"],
      cities: ["Thane", "Kalyan", "Dombivli", "Navi Mumbai", "Panvel", "Vasai"],
      names: [
        ["Rakesh Tiwari", "MALE", 35],
        ["Seema Gupta", "FEMALE", 39],
        ["Harish Yadav", "MALE", 42],
        ["Neha Verma", "FEMALE", 28],
        ["Arvind Chauhan", "MALE", 46],
        ["Komal Sharma", "FEMALE", 31],
        ["Manoj Mishra", "MALE", 37],
        ["Ritu Patel", "FEMALE", 34],
        ["Suraj Nair", "MALE", 29],
        ["Divya Shetty", "FEMALE", 41],
      ] as const,
      phonePrefix: "982050",
      slotCount: 16,
    },
    {
      ashramId: "ashram_dhanana",
      operators: ["user_dhanana_op1", "user_dhanana_admin"],
      cities: ["Sonipat", "Gohana", "Rohtak", "Panipat", "Jind", "Karnal"],
      names: [
        ["Satpal Hooda", "MALE", 46],
        ["Suman Devi", "FEMALE", 39],
        ["Kuldeep Malik", "MALE", 33],
        ["Rajbala Devi", "FEMALE", 51],
        ["Amit Dahiya", "MALE", 28],
        ["Kavita Sangwan", "FEMALE", 35],
        ["Joginder Khatri", "MALE", 44],
        ["Anita Mor", "FEMALE", 42],
        ["Devender Punia", "MALE", 37],
        ["Mamta Ahlawat", "FEMALE", 31],
        ["Naveen Deswal", "MALE", 30],
        ["Babita Rathi", "FEMALE", 47],
      ] as const,
      phonePrefix: "981250",
      slotCount: 20,
    },
    {
      ashramId: "ashram_barwala",
      operators: ["user_barwala_op1", "user_barwala_admin"],
      cities: ["Barwala", "Hisar", "Fatehabad", "Sirsa", "Bhiwani", "Tohana"],
      names: [
        ["Ramesh Bishnoi", "MALE", 41],
        ["Kamlesh Kumari", "FEMALE", 38],
        ["Pardeep Beniwal", "MALE", 34],
        ["Sunita Rani", "FEMALE", 45],
        ["Anil Sheoran", "MALE", 29],
        ["Geeta Devi", "FEMALE", 50],
        ["Harish Jangra", "MALE", 36],
        ["Pooja Verma", "FEMALE", 27],
      ] as const,
      phonePrefix: "981350",
      slotCount: 14,
    },
    {
      ashramId: "ashram_sojat",
      operators: ["user_sojat_op1", "user_sojat_admin"],
      cities: ["Sojat", "Pali", "Jodhpur", "Ajmer", "Beawar", "Bilara"],
      names: [
        ["Bhawani Singh", "MALE", 43],
        ["Kanku Devi", "FEMALE", 48],
        ["Rameshwar Choudhary", "MALE", 35],
        ["Vimla Gehlot", "FEMALE", 32],
        ["Gajendra Rathore", "MALE", 39],
        ["Sita Solanki", "FEMALE", 44],
        ["Kamlesh Prajapat", "MALE", 28],
        ["Meera Mali", "FEMALE", 37],
      ] as const,
      phonePrefix: "982950",
      slotCount: 12,
    },
  ];

  const dikshaOptions = ["TAKEN", "FIRST_MANTRA", "SATNAAM", "SARNAAM", "TAKEN"] as const;
  let totalDevotees = 0;
  let totalEntries = 0;
  let totalRepeatEntries = 0;

  for (const cfg of ashramConfigs) {
    // Create devotees for this ashram
    const createdDevotees: { id: string; phone: string; fullName: string }[] = [];
    for (let i = 0; i < cfg.names.length; i++) {
      const [rawName, gender, age] = cfg.names[i];
      const fullName = rawName.replace("PriyaPatil", "Priya Patil");
      const phone = `${cfg.phonePrefix}${String(1000 + i).slice(-4)}`;
      const dev = await prisma.devotee.create({
        data: {
          phone,
          fullName,
          gender,
          age,
          cityVillage: cfg.cities[i % cfg.cities.length],
          naamDikshaStatus: dikshaOptions[i % dikshaOptions.length],
        },
      });
      createdDevotees.push(dev);
      totalDevotees++;
    }

    // Track per-devotee turn counts within this event
    const devoteeTurns = new Map<string, number>();

    // Assign slots spanning past slots, current slot, and upcoming slots
    // Start around slot 0..slotCount-1 plus a couple near currentSlotIdx
    const slotIndices: number[] = [];
    const baseStart = Math.max(0, currentSlotIdx - Math.floor(cfg.slotCount * 0.65));
    for (let s = 0; s < cfg.slotCount; s++) {
      const idx = baseStart + s;
      if (idx < 144) slotIndices.push(idx);
    }

    for (let s = 0; s < slotIndices.length; s++) {
      const slotIndex = slotIndices[s];
      // Intentionally reuse first few devotees for later slots to seed Repeat Sevas (2nd and 3rd turns!)
      let devIdx: number;
      if (s < createdDevotees.length) {
        devIdx = s;
      } else {
        // Repeat turn for earlier devotees!
        devIdx = (s - createdDevotees.length) % Math.min(6, createdDevotees.length);
      }

      const dev = createdDevotees[devIdx];
      const prevTurn = devoteeTurns.get(dev.id) ?? 0;
      const turnNumber = prevTurn + 1;

      const { slotStartTime, slotEndTime } = getSlotTimes(activeEvent, slotIndex);
      const operatorId = cfg.operators[s % cfg.operators.length];

      let status: "COMPLETED" | "ARRIVED" | "SCHEDULED" | "MISSED";
      let actualArrivalTime: Date | null = null;
      let actualCompletionTime: Date | null = null;

      if (slotIndex < currentSlotIdx) {
        // Past slots: mostly COMPLETED, ~10% MISSED
        if (s % 11 === 9 && turnNumber === 1) {
          status = "MISSED";
        } else {
          status = "COMPLETED";
          actualArrivalTime = new Date(slotStartTime.getTime() - 4 * 60 * 1000);
          actualCompletionTime = new Date(slotEndTime.getTime() - 1 * 60 * 1000);
        }
      } else if (slotIndex === currentSlotIdx) {
        status = "ARRIVED";
        actualArrivalTime = new Date(slotStartTime.getTime() - 3 * 60 * 1000);
      } else {
        status = "SCHEDULED";
      }

      if (status !== "MISSED") {
        devoteeTurns.set(dev.id, turnNumber);
      }

      const isRepeat = turnNumber > 1;
      if (isRepeat) totalRepeatEntries++;

      await prisma.pathEntry.create({
        data: {
          eventId: activeEvent.id,
          ashramId: cfg.ashramId,
          devoteeId: dev.id,
          slotIndex,
          slotStartTime,
          slotEndTime,
          turnNumber: status === "MISSED" ? prevTurn + 1 : turnNumber,
          lifetimeTurnNumber: status === "MISSED" ? prevTurn + 1 : turnNumber,
          isRepeat,
          status,
          actualArrivalTime,
          actualCompletionTime,
          remarks: isRepeat
            ? `Volunteered for ${turnNumber === 2 ? "2nd" : `${turnNumber}th`} Path Prakash Seva turn`
            : status === "MISSED"
              ? "Could not reach slot on time"
              : "Sat Saheb — Regular slot turn",
          createdById: operatorId,
          updatedById: operatorId,
        },
      });
      totalEntries++;
    }
  }

  console.log(
    `Seed complete: ${statesData.length} states, ${ashramsData.length} ashrams, 18 users, 2 events, ${totalDevotees} devotees, ${totalEntries} entries (${totalRepeatEntries} repeat sevas).`
  );
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
