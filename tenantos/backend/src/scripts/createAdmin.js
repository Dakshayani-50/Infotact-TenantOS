// Creates the first (or any additional) Super Admin account directly in the database.
//
//   npm run create-admin -- --name "Your Name" --email you@company.com
//
// The password is asked for in the terminal (hidden while you type). It is stored only as a bcrypt hash.
// For automation you may set the ADMIN_PASSWORD environment variable instead of typing it.
import readline from 'node:readline';
import bcrypt from 'bcryptjs';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import ActivityLog from '../models/ActivityLog.js';
import PlatformAdmin from '../models/PlatformAdmin.js';
import { BCRYPT_ROUNDS } from '../controllers/authController.js';
import { cleanString, isEmail, passwordProblem } from '../utils/validators.js';

function readArg(flag) {
  const i = process.argv.indexOf(flag);
  return i > -1 ? process.argv[i + 1] : '';
}

// Asks a question and shows "*" instead of the characters typed.
function askHidden(question) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    rl.stdoutMuted = false;
    rl._writeToOutput = (text) => rl.output.write(rl.stdoutMuted && !/[\r\n]/.test(text) ? '*' : text);
    rl.question(question, (answer) => {
      rl.close();
      console.log('');
      resolve(answer);
    });
    rl.stdoutMuted = true;
  });
}

async function main() {
  const name = cleanString(readArg('--name'), { max: 80 });
  const email = cleanString(readArg('--email'), { max: 254 }).toLowerCase();

  if (name.length < 2 || !isEmail(email)) {
    console.error('Usage: npm run create-admin -- --name "Your Name" --email you@company.com');
    process.exit(1);
  }

  const password = process.env.ADMIN_PASSWORD || (process.stdin.isTTY ? await askHidden('Password: ') : '');
  const problem = passwordProblem(password);
  if (problem) {
    console.error(`\n${problem}`);
    process.exit(1);
  }

  await connectDatabase();
  try {
    if (await PlatformAdmin.exists({ email })) {
      console.error(`\nA Super Admin with the email ${email} already exists.`);
      process.exitCode = 1;
      return;
    }
    const admin = await PlatformAdmin.create({
      name,
      email,
      passwordHash: await bcrypt.hash(password, BCRYPT_ROUNDS),
      status: 'active', // created from the server's own terminal, so no approval step is needed
      requestedVia: 'cli',
      approvedBy: 'cli',
    });
    await ActivityLog.record({
      action: 'admin_action',
      description: `Super Admin account created for ${name} (${email}) from the command line`,
      actor: { id: admin._id, name: 'System', type: 'system' },
    });
    console.log(`\nSuper Admin created: ${name} <${email}>. You can now sign in.`);
  } finally {
    await disconnectDatabase();
  }
}

main().catch((err) => {
  console.error(`\nFailed: ${err.message}`);
  process.exit(1);
});
