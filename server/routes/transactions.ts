import { Router } from "express";
import { Types } from "mongoose";
import { z } from "zod";
import { ImeiRecord } from "../models/ImeiRecord.js";
import { imeiList } from "./imeis.js";
import { Product } from "../models/Product.js";
import { Transaction } from "../models/Transaction.js";
import { HttpError, wrap } from "../middleware/http.js";

const schema = z.object({
  type: z.enum(["sale", "purchase"]),
  product: z.string().regex(/^[a-f\d]{24}$/i, "Choose a product"),
  party: z.string().trim().max(200).optional(),
  phone: z.string().trim().max(30).optional(),
  imeis: imeiList.default([]),
  quantity: z.coerce.number().int().min(1, "Quantity must be at least 1"),
  unitPrice: z.coerce.number().min(0),
  paid: z.coerce.number().min(0),
  date: z.coerce.date()
});

export const transactionRouter = Router();

transactionRouter.get("/", wrap(async (_req, res) => {
  res.json(await Transaction.find().sort({ date: -1, createdAt: -1 }));
}));

transactionRouter.post("/", wrap(async (req, res) => {
  const data = schema.parse(req.body);
  if (data.imeis.length && data.imeis.length !== data.quantity) throw new HttpError(400, "Quantity must match the number of scanned IMEIs");
  const total = data.quantity * data.unitPrice;
  if (data.paid > total) throw new HttpError(400, "Paid amount cannot be more than the total");
  const sale = data.type === "sale";
  const found = await ImeiRecord.find({ imei: { $in: data.imeis } });
  for (const record of found) {
    if (!sale && record.status === "in_stock") throw new HttpError(400, `IMEI ${record.imei} is already in stock`);
    if (sale && record.status !== "in_stock") throw new HttpError(400, `IMEI ${record.imei} is already sold`);
    if (sale && String(record.product) !== data.product) throw new HttpError(400, `IMEI ${record.imei} belongs to a different product`);
  }
  const change = sale ? -data.quantity : data.quantity;

  // Checking and changing stock in one step stops two sales taking the same unit.
  const product = await Product.findOneAndUpdate(
    { _id: data.product, ...(sale ? { quantity: { $gte: data.quantity } } : {}) },
    { $inc: { quantity: change }, ...(sale ? {} : { $set: { purchasePrice: data.unitPrice } }) }
  ); // returns the product as it was before the update
  if (!product) throw new HttpError(400, sale ? "Not enough stock for this sale" : "Product not found");

  const id = new Types.ObjectId();
  try {
    // A sale can include phones whose IMEI was never registered, but not instead of ones that were.
    if (sale && data.imeis.length) {
      const others = await ImeiRecord.countDocuments({ product: data.product, status: "in_stock", imei: { $nin: data.imeis } });
      if (others > product.quantity - data.quantity) throw new HttpError(400, "Scan an IMEI that is registered in stock for this product");
    }
    const item = await Transaction.create({ _id: id, ...data, total, productName: product.name,
      unitCost: sale ? product.purchasePrice : data.unitPrice });
    const update = sale
      ? { status: "sold", sale: id, soldAt: data.date }
      : { status: "in_stock", product: data.product, purchasePrice: data.unitPrice, purchase: id, sale: null, soldAt: null };
    for (const imei of data.imeis) {
      await ImeiRecord.updateOne({ imei },
        { $set: update, ...(sale ? { $setOnInsert: { product: data.product, purchasePrice: product.purchasePrice } } : {}) },
        { upsert: true });
    }
    res.status(201).json(item);
  } catch (error) {
    await Product.updateOne({ _id: data.product }, { $inc: { quantity: -change } });
    await Transaction.deleteOne({ _id: id });
    throw error;
  }
}));

// Deleting a sale returns the stock; deleting a purchase removes it.
transactionRouter.delete("/:id", wrap(async (req, res) => {
  const item = await Transaction.findById(req.params.id);
  if (!item) throw new HttpError(404, "Transaction not found");
  if (item.imeis.length) {
    const unchanged = await ImeiRecord.countDocuments({ imei: { $in: item.imeis },
      ...(item.type === "sale" ? { sale: item._id, status: "sold" } : { purchase: item._id, status: "in_stock" }) });
    if (unchanged !== item.imeis.length)
      throw new HttpError(400, "A phone in this record has since been sold or bought again, so it cannot be deleted");
  }
  if (item.type === "sale") {
    await Product.updateOne({ _id: item.product }, { $inc: { quantity: item.quantity } });
  } else {
    const removed = await Product.updateOne({ _id: item.product, quantity: { $gte: item.quantity } }, { $inc: { quantity: -item.quantity } });
    if (!removed.matchedCount && (await Product.exists({ _id: item.product })))
      throw new HttpError(400, "Some of this stock is already sold, so the purchase cannot be deleted");
  }
  if (item.type === "sale") await ImeiRecord.updateMany({ sale: item._id }, { $set: { status: "in_stock", sale: null, soldAt: null } });
  else await ImeiRecord.deleteMany({ purchase: item._id });
  await item.deleteOne();
  res.json({ ok: true });
}));
