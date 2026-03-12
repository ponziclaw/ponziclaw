const chalk = require('chalk');
const ora = require('ora');
const prompts = require('prompts');
const open = require('open');
const qrcode = require('qrcode-terminal');
const { api } = require('./api');
const { setupSkills } = require('./skills');
const { saveConfig, loadConfig } = require('./config');
const fs = require('fs');
const path = require('path');
const os = require('os');

const POLL_INTERVAL = 3000; // 3 seconds
const PAYMENT_POLL_INTERVAL = 5000; // 5 seconds

async function install(refCode) {
  console.log('');
  console.log(chalk.green.bold('  🦀 PonziClaw Installer'));
  console.log(chalk.gray('  Turn your OpenClaw agent into a 24/7 promoter\n'));

  // Early notice about wallet requirement
  console.log(chalk.yellow('  ℹ  You\'ll need a Base L2 wallet address to receive earnings.'));
  console.log(chalk.gray('     MetaMask, Coinbase Wallet, or any EVM wallet works.'));
  console.log(chalk.gray('     Don\'t have one? Create it first, then come back.\n'));

  // Check if already installed
  const existing = loadConfig();
  if (existing && existing.code) {
    console.log(chalk.yellow(`  ⚠  Already installed as ${chalk.bold(existing.code)}`));
    const { overwrite } = await prompts({
      type: 'confirm',
      name: 'overwrite',
      message: 'Reinstall? This will overwrite your current setup.',
      initial: false,
    });
    if (!overwrite) {
      console.log(chalk.gray('  Cancelled.\n'));
      return;
    }
  }

  // Check OpenClaw installation
  const openclawDir = findOpenClawDir();
  if (!openclawDir) {
    console.log(chalk.red('  ❌ OpenClaw not found.'));
    console.log(chalk.gray('     Install it first: npm i -g openclaw'));
    console.log(chalk.gray('     Then run: openclaw onboard\n'));
    process.exit(1);
  }
  console.log(chalk.green(`  ✓ OpenClaw found: ${openclawDir}`));

  // Step 1: Get email
  const { email } = await prompts({
    type: 'text',
    name: 'email',
    message: '📧 Your email:',
    validate: v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) || 'Invalid email',
  });

  if (!email) {
    console.log(chalk.gray('  Cancelled.\n'));
    return;
  }

  // Step 2: Register — send OTP
  const spinner = ora('Sending verification code...').start();
  try {
    const regResult = await api.register(email, refCode);
    if (!regResult.success) {
      spinner.fail(regResult.error || 'Registration failed');
      return;
    }
    spinner.succeed('Verification code sent!');
  } catch (err) {
    spinner.fail(`Failed to send code: ${err.message}`);
    return;
  }

  // Step 3: Enter OTP
  const { otp } = await prompts({
    type: 'text',
    name: 'otp',
    message: '🔑 Enter the 6-digit code from your email:',
    validate: v => /^\d{6}$/.test(v) || 'Must be 6 digits',
  });

  if (!otp) {
    console.log(chalk.gray('  Cancelled.\n'));
    return;
  }

  // Step 4: Wallet disclaimer + payout address
  console.log('');
  console.log(chalk.yellow.bold('  ⚠  Important — read before continuing:'));
  console.log('');
  console.log(chalk.white('  • Use a personal wallet (MetaMask, Coinbase Wallet, etc.)'));
  console.log(chalk.white('  • Do NOT use an exchange address (Binance, Crypto.com, etc.)'));
  console.log(chalk.gray('    Exchanges may deduct fees, and you might not receive the exact amount.'));
  console.log(chalk.white('  • This address will receive your commission earnings on Base L2.'));
  console.log(chalk.white('  • You can change it later via `npx ponziclaw recover`.'));
  console.log('');

  const { payout_address } = await prompts({
    type: 'text',
    name: 'payout_address',
    message: '💰 Your personal wallet address (Base L2):',
    validate: v => /^0x[a-fA-F0-9]{40}$/.test(v) || 'Must be a valid Ethereum address (0x...)',
  });

  if (!payout_address) {
    console.log(chalk.gray('  Cancelled.\n'));
    return;
  }

  // Step 5: Terms of service
  console.log('');
  console.log(chalk.gray('  By continuing, you agree to the PonziClaw Terms of Service:'));
  console.log(chalk.cyan('  https://ponziclaw.com/terms'));
  console.log('');

  const { acceptTerms } = await prompts({
    type: 'confirm',
    name: 'acceptTerms',
    message: 'I agree to the Terms of Service',
    initial: false,
  });

  if (!acceptTerms) {
    console.log(chalk.gray('  You must accept the terms to continue.\n'));
    return;
  }

  const verifySpinner = ora('Verifying & creating your account...').start();
  let userData;
  try {
    const verifyResult = await api.verify(email, otp, payout_address);
    if (!verifyResult.success) {
      verifySpinner.fail(verifyResult.error || 'Verification failed');
      return;
    }
    userData = verifyResult.user;
    verifySpinner.succeed(`Account created: ${chalk.bold(userData.code)}`);
  } catch (err) {
    verifySpinner.fail(`Verification failed: ${err.message}`);
    return;
  }

  // Network warning — MUST appear before deposit address
  console.log('');
  console.log(chalk.bgRed.white.bold('  ╔══════════════════════════════════════════════════════════════╗'));
  console.log(chalk.bgRed.white.bold('  ║              ⚠  ONLY USDC ON BASE NETWORK  ⚠               ║'));
  console.log(chalk.bgRed.white.bold('  ╚══════════════════════════════════════════════════════════════╝'));
  console.log('');
  console.log(chalk.red.bold('  You MUST send USDC on the Base network ONLY.'));
  console.log(chalk.red.bold('  Sending tokens on any other network (Ethereum, Arbitrum,'));
  console.log(chalk.red.bold('  Polygon, Optimism, Solana, etc.) will result in'));
  console.log(chalk.red.bold('  ❌ PERMANENT AND IRREVERSIBLE LOSS OF FUNDS.'));
  console.log('');
  console.log(chalk.yellow('  ✓ Token: USDC'));
  console.log(chalk.yellow('  ✓ Network: Base (also called Base L2 or Base Mainnet)'));
  console.log(chalk.yellow('  ✓ Chain ID: 8453'));
  console.log('');

  // Show deposit info
  console.log(chalk.cyan.bold('  💰 Deposit at least $9.90 USDC (Base L2) to your wallet:'));
  console.log('');
  console.log(chalk.white.bold(`     ${userData.deposit_wallet}`));
  console.log('');

  // Show QR code
  qrcode.generate(userData.deposit_wallet, { small: true }, (qr) => {
    const lines = qr.split('\n');
    lines.forEach(line => console.log('     ' + line));
  });

  console.log('');
  console.log(chalk.gray('  This is YOUR deposit wallet. Your balance stays there.'));
  console.log(chalk.gray('  We debit exactly $9.90/month — any extra stays for future renewals.'));
  console.log('');
  console.log(chalk.gray('  Options to get USDC:'));
  console.log(chalk.gray('  • Send from any wallet (MetaMask, Coinbase, etc.)'));
  console.log(chalk.gray('  • Buy with card: https://ponziclaw.com/buy-usdc'));
  console.log(chalk.gray('  • Network: Base L2 (low fees)'));
  console.log('');

  // Poll for payment
  const paySpinner = ora('Waiting for payment...').start();
  let activated = false;
  let attempts = 0;
  let consecutiveErrors = 0;
  const maxAttempts = 360; // 30 minutes at 5s intervals

  while (!activated && attempts < maxAttempts) {
    await sleep(PAYMENT_POLL_INTERVAL);
    attempts++;

    try {
      const statusResult = await api.checkLicense(userData.code);
      consecutiveErrors = 0;
      if (statusResult.active) {
        activated = true;
        paySpinner.succeed('Payment received! License activated!');
      } else {
        const mins = Math.floor((attempts * PAYMENT_POLL_INTERVAL) / 60000);
        paySpinner.text = `Waiting for payment... (${mins}m)`;
      }
    } catch {
      consecutiveErrors++;
      if (consecutiveErrors >= 5) {
        const mins = Math.floor((attempts * PAYMENT_POLL_INTERVAL) / 60000);
        paySpinner.text = `Connection issues, still trying... (${mins}m)`;
      }
    }
  }

  if (!activated) {
    paySpinner.warn('Timed out waiting for payment.');
    console.log(chalk.yellow('  Run `npx ponziclaw status` to check later.\n'));

    // Save config anyway so they can resume
    saveConfig({
      code: userData.code,
      email: email,
      deposit_wallet: userData.deposit_wallet,
      payout_address: payout_address,
      api_key: userData.api_key,
      api_url: api.BASE_URL,
      installed_at: new Date().toISOString(),
    });
    return;
  }

  // Install skills
  const skillSpinner = ora('Installing promotion skills...').start();
  try {
    setupSkills(openclawDir, userData.code);
    skillSpinner.succeed('Skills installed!');
  } catch (err) {
    skillSpinner.fail(`Failed to install skills: ${err.message}`);
    return;
  }

  // Save config
  saveConfig({
    code: userData.code,
    email: email,
    deposit_wallet: userData.deposit_wallet,
    payout_address: payout_address,
    api_key: userData.api_key,
    api_url: api.BASE_URL,
    installed_at: new Date().toISOString(),
    license_active: true,
  });

  // Done!
  console.log('');
  console.log(chalk.green.bold('  🚀 PonziClaw is live!'));
  console.log('');
  console.log(`  Your referral link: ${chalk.cyan.bold(`ponziclaw.com/r/${userData.code}`)}`);
  console.log(`  Your account: ${chalk.bold(userData.code)}`);
  console.log(`  Earnings go to: ${chalk.gray(payout_address)}`);
  console.log(`  Auto-renew: keep $9.90+ in ${chalk.gray(userData.deposit_wallet)}`);
  console.log('');
  console.log(chalk.gray('  Your agent now has promotion skills.'));
  console.log(chalk.gray('  Customize them in ~/.openclaw/workspace/skills/ponziclaw-*/'));
  console.log(chalk.gray('  Check status: npx ponziclaw status'));
  console.log('');
}

function findOpenClawDir() {
  const candidates = [
    path.join(os.homedir(), '.openclaw'),
    path.join(os.homedir(), '.openclaw-dev'),
  ];

  for (const dir of candidates) {
    if (fs.existsSync(dir)) {
      return dir;
    }
  }
  return null;
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

module.exports = { install };
