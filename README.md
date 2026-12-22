# Mobile Shop Management System

A full-stack starter for a Pakistani mobile shop management system.

## Requirements
- Node.js 20+
- MongoDB Atlas or local MongoDB
- VS Code

## Run locally

### 1. Backend
```bash
cd backend
cp .env.example .env
npm install
npm run dev
```
Set `MONGODB_URI` and a long random `JWT_SECRET` in `backend/.env`.

### 2. Frontend
Open another terminal:
```bash
cd frontend
npm install
npm run dev
```
Open the Vite URL shown in the terminal.

The first time you open the app it asks you to create the owner account.

## Included
Login, inventory, sales, purchases, customers, suppliers, expenses, cash register,
reports (CSV export), printable invoices and password change, IMEI scanning and search.

## Not included yet
user roles, multi-item invoices, payments against old
balances and a full accounting ledger. Test with sample data before real use.
