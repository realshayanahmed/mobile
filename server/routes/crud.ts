import { Router } from "express";
import type { Model } from "mongoose";
import { z, type AnyZodObject } from "zod";
import { HttpError, wrap } from "../middleware/http.js";

const text = z.string().trim().max(200).optional();
const required = z.string().trim().min(1, "This field is required").max(200);
const money = z.coerce.number().min(0);
const count = z.coerce.number().int().min(0);

export const schemas = {
  product: z.object({ name: required, brand: text, model: text, category: z.enum(["mobile", "accessory"]),
    storage: text, color: text, purchasePrice: money, sellingPrice: money, quantity: count, lowStockThreshold: count }),
  customer: z.object({ name: required, phone: text, address: text, openingBalance: z.coerce.number().default(0) }),
  supplier: z.object({ name: required, phone: text, address: text, openingBalance: z.coerce.number().default(0) }),
  expense: z.object({ title: required, category: text, amount: money, date: z.coerce.date() })
};

export function crud(Item: Model<any>, schema: AnyZodObject) {
  const router = Router();
  router.get("/", wrap(async (_req, res) => { res.json(await Item.find().sort({ createdAt: -1 })); }));
  router.post("/", wrap(async (req, res) => { res.status(201).json(await Item.create(schema.parse(req.body))); }));
  router.put("/:id", wrap(async (req, res) => {
    const item = await Item.findByIdAndUpdate(req.params.id, schema.parse(req.body), { new: true, runValidators: true });
    if (!item) throw new HttpError(404, "Record not found");
    res.json(item);
  }));
  router.delete("/:id", wrap(async (req, res) => {
    if (!(await Item.findByIdAndDelete(req.params.id))) throw new HttpError(404, "Record not found");
    res.json({ ok: true });
  }));
  return router;
}
