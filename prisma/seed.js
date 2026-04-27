import bcrypt from "bcryptjs";
import prismaPackage from "@prisma/client";

const { PrismaClient } = prismaPackage;

const prisma = new PrismaClient();

const sampleMatches = [
  {
    slug: "india-vs-australia",
    title: "India vs Australia",
    team1: "India",
    team2: "Australia",
    matchType: "TEST",
    venue: "Narendra Modi Stadium, Ahmedabad",
    startTime: new Date("2026-03-24T13:30:00.000Z"),
    status: "LIVE",
    thumbnail: "https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?auto=format&fit=crop&w=1200&q=80",
    summary: "Day 3 is live with India pushing for a strong fourth-innings target.",
    score: "IND 284/4",
    liveScore: "India need 118 runs with 6 wickets in hand.",
    streams: [
      {
        label: "Stream 1",
        iframeUrl: "https://example.com/embed/india-australia-primary",
        quality: "HD",
        isActive: true,
        isPrimary: true,
        displayOrder: 1
      },
      {
        label: "Stream 2",
        iframeUrl: "https://example.com/embed/india-australia-backup",
        quality: "Backup",
        isActive: true,
        isPrimary: false,
        displayOrder: 2
      },
      {
        label: "Stream 3",
        iframeUrl: "https://example.com/embed/india-australia-alt",
        quality: "Alt",
        isActive: true,
        isPrimary: false,
        displayOrder: 3
      }
    ]
  },
  {
    slug: "mumbai-vs-chennai",
    title: "Mumbai vs Chennai",
    team1: "Mumbai",
    team2: "Chennai",
    matchType: "T20",
    venue: "Wankhede Stadium, Mumbai",
    startTime: new Date("2026-03-24T16:00:00.000Z"),
    status: "UPCOMING",
    thumbnail: "https://images.unsplash.com/photo-1519834785169-98be25ec3f84?auto=format&fit=crop&w=1200&q=80",
    summary: "IPL final build-up with toss and lineup coverage.",
    score: "Toss soon",
    liveScore: "Starts in 18 minutes.",
    streams: [
      {
        label: "Stream 1",
        iframeUrl: "https://example.com/embed/mumbai-chennai-primary",
        quality: "HD",
        isActive: true,
        isPrimary: true,
        displayOrder: 1
      },
      {
        label: "Stream 2",
        iframeUrl: "https://example.com/embed/mumbai-chennai-backup",
        quality: "Backup",
        isActive: true,
        isPrimary: false,
        displayOrder: 2
      }
    ]
  },
  {
    slug: "pakistan-vs-sri-lanka",
    title: "Pakistan vs Sri Lanka",
    team1: "Pakistan",
    team2: "Sri Lanka",
    matchType: "ODI",
    venue: "R. Premadasa Stadium, Colombo",
    startTime: new Date("2026-03-25T09:30:00.000Z"),
    status: "FINISHED",
    thumbnail: "https://images.unsplash.com/photo-1579952363873-27d3bfad9c0d?auto=format&fit=crop&w=1200&q=80",
    summary: "Asia Cup full replay and highlights package.",
    score: "Pakistan won by 5 wickets",
    liveScore: "Full highlights available.",
    streams: [
      {
        label: "Replay 1",
        iframeUrl: "https://example.com/embed/pak-sri-replay",
        quality: "Replay",
        isActive: true,
        isPrimary: true,
        displayOrder: 1
      }
    ]
  },
  {
    slug: "england-vs-south-africa",
    title: "England vs South Africa",
    team1: "England",
    team2: "South Africa",
    matchType: "ODI",
    venue: "The Oval, London",
    startTime: new Date("2026-03-24T11:00:00.000Z"),
    status: "LIVE",
    thumbnail: "https://images.unsplash.com/photo-1624526267942-ab0ff8a3e972?auto=format&fit=crop&w=1200&q=80",
    summary: "England defend under lights in a tight ODI chase.",
    score: "ENG 201/5",
    liveScore: "South Africa chasing under lights.",
    streams: [
      {
        label: "Stream 1",
        iframeUrl: "https://example.com/embed/eng-sa-primary",
        quality: "HD",
        isActive: true,
        isPrimary: true,
        displayOrder: 1
      },
      {
        label: "Stream 2",
        iframeUrl: "https://example.com/embed/eng-sa-backup",
        quality: "Backup",
        isActive: true,
        isPrimary: false,
        displayOrder: 2
      }
    ]
  }
];

async function main() {
  await prisma.streamLog.deleteMany();
  await prisma.refreshToken.deleteMany();
  await prisma.stream.deleteMany();
  await prisma.match.deleteMany();
  await prisma.user.deleteMany();

  const adminPasswordHash = await bcrypt.hash("admin123", 10);

  await prisma.user.create({
    data: {
      name: "CricWave Admin",
      username: "admin",
      email: "admin@cricwave.com",
      passwordHash: adminPasswordHash,
      role: "ADMIN"
    }
  });

  for (const match of sampleMatches) {
    const { streams, ...matchData } = match;
    await prisma.match.create({
      data: {
        ...matchData,
        streams: {
          create: streams
        }
      }
    });
  }

  await prisma.adminSettings.upsert({
    where: { id: "singleton" },
    update: {},
    create: {
      id: "singleton",
      backendApiBaseUrl: "http://localhost:3001",
      backendApiKey: "",
      aiPrimaryProvider: "Groq",
      aiSecondaryProvider: "OpenRouter",
      googleMapsApiKey: "",
      googleClientId: "",
      googleClientSecret: "",
      openRouterBaseUrl: "https://openrouter.ai/api/v1",
      openRouterApiKey: "",
      openRouterModel: "google/gemma-3-27b-it",
      groqBaseUrl: "https://api.groq.com/openai/v1",
      groqApiKey: "",
      groqModel: "llama-3.3-70b-versatile"
    }
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
