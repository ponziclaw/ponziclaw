#!/usr/bin/env node

const { install } = require('../src/install');
const { status } = require('../src/status');
const { recover } = require('../src/recover');

const args = process.argv.slice(2);
const command = args[0];

// Parse --ref=CODE flag
const refFlag = args.find(a => a.startsWith('--ref='));
const refCode = refFlag ? refFlag.split('=')[1] : null;

const HELP = `
  ponziclaw — Turn your OpenClaw agent into a 24/7 promoter

  Usage:
    npx ponziclaw install --ref=CODE    Set up PonziClaw on your agent
    npx ponziclaw status                Check your account status
    npx ponziclaw recover               Recover your account via email

  Docs: https://ponziclaw.com
`;

async function main() {
  switch (command) {
    case 'install':
      await install(refCode);
      break;
    case 'status':
      await status();
      break;
    case 'recover':
      await recover();
      break;
    case '--help':
    case '-h':
    case 'help':
    default:
      console.log(HELP);
      break;
  }
}

main().catch(err => {
  console.error('\n❌ Fatal error:', err.message);
  process.exit(1);
});
