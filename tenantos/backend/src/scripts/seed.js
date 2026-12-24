// Fills the database with sample organizations, users and activity logs so every dashboard page has data.
//
//   npm run seed              adds the sample data (skips organizations that already exist)
//   npm run seed -- --reset   first removes the sample organizations from an earlier run (and their users and logs)
//
// It refuses to run when NODE_ENV=production. It only ever touches the 10 sample organizations
// (identified by their subdomains), never anything else in the database.
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { config } from '../config/env.js';
import { Organization, User, ActivityLog } from '../models/index.js';
import { nextSequence } from '../models/Counter.js';
import { buildSeedData, SEED_SUBDOMAINS, SEED_ADMIN } from './seedData.js';

async function main() {
  if (config.isProduction) {
    console.error('Refusing to seed sample data into a production environment.');
    process.exit(1);
  }
  const reset = process.argv.includes('--reset');

  await connectDatabase();
  try {
    if (reset) {
      const old = await Organization.find({ subdomain: { $in: SEED_SUBDOMAINS } }).select('_id');
      const ids = old.map((o) => o._id);
      const [users, logs] = await Promise.all([User.deleteMany({ organization: { $in: ids } }), ActivityLog.deleteMany({ organization: { $in: ids } })]);
      const orgs = await Organization.deleteMany({ _id: { $in: ids } });
      console.log(`Removed ${orgs.deletedCount} organizations, ${users.deletedCount} users, ${logs.deletedCount} log entries from an earlier seed.`);
    }

    const data = buildSeedData(new Date());
    const orgDocs = [];
    let created = 0;
    for (const o of data.organizations) {
      const existing = await Organization.findOne({ subdomain: o.subdomain });
      if (existing) {
        orgDocs.push(null); // already there: leave it, and its users and logs, alone
        continue;
      }
      orgDocs.push(await Organization.create(o));
      created += 1;
    }

    let userCount = 0;
    for (const u of data.users) {
      const org = orgDocs[u.orgIndex];
      if (!org) continue;
      const { orgIndex, ...fields } = u;
      await User.create({ ...fields, organization: org._id });
      userCount += 1;
    }

    let logCount = 0;
    for (const l of data.logs) {
      const org = orgDocs[l.orgIndex];
      if (!org) continue;
      await ActivityLog.create({
        logCode: `LOG-${await nextSequence('activityLog', 5000)}`,
        action: l.action,
        description: l.description,
        organization: org._id,
        organizationCode: org.orgCode,
        organizationName: org.name,
        actorName: l.actorName || SEED_ADMIN.name,
        actorType: l.actorType || SEED_ADMIN.type,
        createdAt: l.createdAt,
      });
      logCount += 1;
    }

    const skipped = data.organizations.length - created;
    console.log(`Seeded ${created} organizations, ${userCount} users and ${logCount} activity log entries.`);
    if (skipped) console.log(`${skipped} sample organizations already existed and were left unchanged. Use --reset to recreate them.`);
  } finally {
    await disconnectDatabase();
  }
}

main().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
