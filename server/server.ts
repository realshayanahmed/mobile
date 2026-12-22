// Local development only. On Vercel, api/index.ts is used instead.
import { app } from "./app.js";
import { env } from "./config/env.js";
import { connectDatabase } from "./config/db.js";

await connectDatabase();
app.listen(env.PORT, () => console.log(`API listening on http://localhost:${env.PORT}`));
