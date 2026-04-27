import prismaPackage from "@prisma/client";
import { createAdminItem, deleteAdminItem, listAdminItems } from "../models/adminItemModel.js";

const { AdminItemType } = prismaPackage;

const typeMap = {
  league: AdminItemType.LEAGUE,
  leagues: AdminItemType.LEAGUE,
  team: AdminItemType.TEAM,
  teams: AdminItemType.TEAM,
  highlight: AdminItemType.HIGHLIGHT,
  highlights: AdminItemType.HIGHLIGHT,
  page: AdminItemType.PAGE,
  pages: AdminItemType.PAGE,
  ad: AdminItemType.AD,
  ads: AdminItemType.AD,
  user: AdminItemType.USER,
  users: AdminItemType.USER
};

function resolveType(typeParam) {
  const key = String(typeParam || "").toLowerCase();
  return typeMap[key] || null;
}

export async function listAdminItemsController(req, res, next) {
  try {
    const type = resolveType(req.params.type);
    if (!type) {
      const error = new Error("Invalid category type");
      error.statusCode = 400;
      throw error;
    }

    const items = await listAdminItems(type);
    res.json({ items });
  } catch (error) {
    next(error);
  }
}

export async function createAdminItemController(req, res, next) {
  try {
    const type = resolveType(req.params.type);
    if (!type) {
      const error = new Error("Invalid category type");
      error.statusCode = 400;
      throw error;
    }

    if (!req.body?.name) {
      const error = new Error("Name is required");
      error.statusCode = 400;
      throw error;
    }

    const item = await createAdminItem(type, req.body);
    res.status(201).json({ item });
  } catch (error) {
    next(error);
  }
}

export async function deleteAdminItemController(req, res, next) {
  try {
    const type = resolveType(req.params.type);
    if (!type) {
      const error = new Error("Invalid category type");
      error.statusCode = 400;
      throw error;
    }

    const item = await deleteAdminItem(type, req.params.id);
    if (!item) {
      const error = new Error("Item not found");
      error.statusCode = 404;
      throw error;
    }

    res.json({ message: "Item deleted" });
  } catch (error) {
    next(error);
  }
}
