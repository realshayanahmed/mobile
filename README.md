# Mobile Shop Management System

A full-stack starter for a Pakistani mobile shop management system.

## Requirements
- Node.js 20+
- MongoDB Atlas or local MongoDB
- VS Code

## Run locally
```bash
cp .env.example .env   # then fill in your values
npm install
npm run dev:server     # terminal 1: backend
npm run dev            # terminal 2: website
```

## Deploy on Vercel
Import this repository and set `MONGODB_URI` and `JWT_SECRET` in the project's environment variables.

## Included
Login, inventory, sales, purchases, customers, suppliers, expenses, cash register,
reports (CSV export), printable invoices and password change, IMEI scanning and search.

## Not included yet
user roles, multi-item invoices, payments against old
balances and a full accounting ledger. Test with sample data before real use.
