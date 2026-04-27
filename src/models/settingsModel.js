import { prisma } from "../lib/prisma.js";

const SETTINGS_ID = "singleton";

export function getSettings() {
  return prisma.adminSettings.findUnique({
    where: { id: SETTINGS_ID }
  });
}

export function upsertSettings(data) {
  return prisma.adminSettings.upsert({
    where: { id: SETTINGS_ID },
    update: data,
    create: {
      id: SETTINGS_ID,
      ...data
    }
  });
}
