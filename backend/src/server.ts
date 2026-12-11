import 'dotenv/config';
import { createApp } from './app.js';

const PORT = Number(process.env.PORT ?? 4000);
const { app } = createApp();

app.listen(PORT, () => {
  console.log(`Event Ticket Booking API running on http://localhost:${PORT}`);
});
