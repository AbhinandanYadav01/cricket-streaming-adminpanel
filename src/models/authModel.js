import { prisma } from "../lib/prisma.js";

export function findUserByEmail(email) {
  return prisma.user.findUnique({
    where: { email }
  });
}

export function findUserById(id) {
  return prisma.user.findUnique({
    where: { id }
  });
}

export function createUser(data) {
  return prisma.user.create({
    data
  });
}

export function storeRefreshToken(data) {
  return prisma.refreshToken.create({
    data
  });
}

export function findRefreshToken(token) {
  return prisma.refreshToken.findUnique({
    where: { token },
    include: { user: true }
  });
}

export function deleteRefreshToken(token) {
  return prisma.refreshToken.deleteMany({
    where: { token }
  });
}

export function deleteAllUserRefreshTokens(userId) {
  return prisma.refreshToken.deleteMany({
    where: { userId }
  });
}
