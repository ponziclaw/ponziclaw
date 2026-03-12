const chalk = require('chalk');
const ora = require('ora');
const prompts = require('prompts');
const { api } = require('./api');
const { saveConfig } = require('./config');

async function recover() {
  console.log('');
  console.log(chalk.green.bold('  🔑 PonziClaw Account Recovery'));
  console.log(chalk.gray('  Recover your account using your registered email\n'));

  // Step 1: Get email
  const { email } = await prompts({
    type: 'text',
    name: 'email',
    message: '📧 Your registered email:',
    validate: v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) || 'Invalid email',
  });

  if (!email) {
    console.log(chalk.gray('  Cancelled.\n'));
    return;
  }

  // Step 2: Send recovery OTP
  const spinner = ora('Sending recovery code...').start();
  try {
    const result = await api.recover(email);
    if (!result.success) {
      spinner.fail(result.error || 'Recovery failed');
      return;
    }
    spinner.succeed('Recovery code sent!');
  } catch (err) {
    spinner.fail(`Failed: ${err.message}`);
    return;
  }

  // Step 3: Enter OTP
  const { otp } = await prompts({
    type: 'text',
    name: 'otp',
    message: '🔑 Enter the 6-digit code:',
    validate: v => /^\d{6}$/.test(v) || 'Must be 6 digits',
  });

  if (!otp) {
    console.log(chalk.gray('  Cancelled.\n'));
    return;
  }

  // Step 4: Verify recovery
  const verifySpinner = ora('Recovering account...').start();
  try {
    const result = await api.recoverVerify(email, otp);
    if (!result.success) {
      verifySpinner.fail(result.error || 'Recovery failed');
      return;
    }

    const user = result.user || result;
    verifySpinner.succeed(`Account recovered: ${chalk.bold(user.code)}`);

    // Save config
    saveConfig({
      code: user.code,
      email: email,
      deposit_wallet: user.deposit_wallet,
      payout_address: user.payout_address,
      api_key: user.api_key,
      api_url: api.BASE_URL,
      recovered_at: new Date().toISOString(),
      license_active: user.license_active,
    });

    console.log('');
    console.log(chalk.green('  ✓ Config restored!'));
    console.log(chalk.gray('  Run `npx ponziclaw status` to check your account.\n'));
  } catch (err) {
    verifySpinner.fail(`Recovery failed: ${err.message}`);
  }
}

module.exports = { recover };
