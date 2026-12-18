import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

// 25 December, 00:00 West Africa Time.
crons.cron("christmas draw", "0 23 24 12 *", internal.christmas.run, {});

export default crons;
