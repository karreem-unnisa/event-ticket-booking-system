import 'dotenv/config';
import { createApp } from './app.js';
import { seedSampleEventsIfEmpty } from './db/seed.js';

const PORT = Number(process.env.PORT ?? 4000);
const { app, db } = createApp();

seedSampleEventsIfEmpty(db);

app.listen(PORT, () => {
  console.log(`Event Ticket Booking API running on http://localhost:${PORT}`);
});
