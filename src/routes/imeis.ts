import { Router } from "express";
import { z } from "zod";
import { ImeiRecord } from "../models/ImeiRecord.js";
import { Product } from "../models/Product.js";
import { HttpError, wrap } from "../middleware/http.js";

export const imeiList = z.array(z.string().regex(/^\d{15}$/, "IMEI must be 15 digits")).max(200)
  .refine(list => new Set(list).size === list.length, "The same IMEI was scanned twice");

export const imeiRouter = Router();

imeiRouter.get("/", wrap(async (_req, res) => { res.json(await ImeiRecord.find().sort({ createdAt: -1 })); }));

// Registers IMEIs for phones that are already counted in stock.
imeiRouter.post("/", wrap(async (req, res) => {
  const data = z.object({ product: z.string().regex(/^[a-f\d]{24}$/i), imeis: imeiList }).parse(req.body);
  const product = await Product.findById(data.product);
  if (!product) throw new HttpError(404, "Product not found");
  const registered = await ImeiRecord.countDocuments({ product: product._id, status: "in_stock" });
  if (registered + data.imeis.length > product.quantity)
    throw new HttpError(400, `Only ${Math.max(product.quantity - registered, 0)} phone(s) in stock still need an IMEI`);
  const taken = await ImeiRecord.findOne({ imei: { $in: data.imeis } });
  if (taken) throw new HttpError(400, `IMEI ${taken.imei} is already saved`);
  await ImeiRecord.insertMany(data.imeis.map(imei => ({ imei, product: product._id, purchasePrice: product.purchasePrice })));
  res.status(201).json({ ok: true });
}));
