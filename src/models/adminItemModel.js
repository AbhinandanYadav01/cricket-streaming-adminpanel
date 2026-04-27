import prismaPackage from "@prisma/client";
import { prisma } from "../lib/prisma.js";

const { AdminItemStatus } = prismaPackage;

export function listAdminItems(type) {
  return prisma.adminItem.findMany({
    where: { type },
    orderBy: { createdAt: "desc" }
  });
}

export function createAdminItem(type, data) {
  const statusValue = String(data.status || "ACTIVE").toUpperCase();
  const status = AdminItemStatus[statusValue] || AdminItemStatus.ACTIVE;

  return prisma.adminItem.create({
    data: {
      type,
      name: data.name.trim(),
      tag: data.tag?.trim() || null,
      status,
      meta: data.meta ?? {}
    }
  });
}

export async function deleteAdminItem(type, id) {
  const existing = await prisma.adminItem.findFirst({
    where: { id, type }
  });

  if (!existing) {
    return null;
  }

  return prisma.adminItem.delete({
    where: { id }
  });
}
