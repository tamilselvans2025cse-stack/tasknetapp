import 'dotenv/config';
import fs from 'node:fs/promises';
import mongoose from 'mongoose';

const mappingPath = process.argv[2];
const apply = process.argv.includes('--apply');
if (!mappingPath) {
  console.error('Usage: node scripts/migrate-task-owners.js <mapping.json> [--apply]');
  process.exit(2);
}
if (!process.env.MONGODB_URI) throw new Error('Set MONGODB_URI in backend/.env');

const mapping = JSON.parse(await fs.readFile(mappingPath, 'utf8'));
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
for (const [mongoId, supabaseId] of Object.entries(mapping)) {
  if (!mongoose.isValidObjectId(mongoId) || !uuidPattern.test(supabaseId)) {
    throw new Error(`Invalid mapping entry for MongoDB user ID ${mongoId}`);
  }
}

await mongoose.connect(process.env.MONGODB_URI);
try {
  const tasks = mongoose.connection.collection('tasks');
  const unmapped = await tasks.countDocuments({ user: { $type: 'objectId', $nin: Object.keys(mapping).map(id => new mongoose.Types.ObjectId(id)) } });
  if (unmapped) throw new Error(`${unmapped} legacy task owner(s) have no mapping. Add every old User _id to the mapping file; no records were changed.`);

  const counts = {};
  for (const [mongoId, supabaseId] of Object.entries(mapping)) {
    counts[mongoId] = await tasks.countDocuments({ user: new mongoose.Types.ObjectId(mongoId) });
  }
  console.log(`${apply ? 'Applying' : 'Dry run:'} ${Object.values(counts).reduce((a, b) => a + b, 0)} task owner update(s).`);
  console.log(JSON.stringify(counts, null, 2));
  if (!apply) {
    console.log('No records changed. Review the mapping, then rerun with --apply to update only the listed task owner fields.');
  } else {
    for (const [mongoId, supabaseId] of Object.entries(mapping)) {
      await tasks.updateMany({ user: new mongoose.Types.ObjectId(mongoId) }, { $set: { user: supabaseId } });
    }
    console.log('Migration complete. Task documents and all non-owner fields were preserved.');
  }
} finally {
  await mongoose.disconnect();
}
