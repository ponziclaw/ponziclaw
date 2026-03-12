const chalk = require('chalk');
const ora = require('ora');
const { api } = require('./api');
const { loadConfig } = require('./config');

async function status() {
  const config = loadConfig();

  if (!config || !config.code) {
    console.log(chalk.red('\n  ❌ PonziClaw not installed.'));
    console.log(chalk.gray('  Run: npx ponziclaw install --ref=CODE\n'));
    return;
  }

  const spinner = ora('Fetching status...').start();

  try {
    const data = await api.getStatus(config.code);

    if (data.error) {
      spinner.fail(data.error);
      return;
    }

    spinner.stop();

    const user = data.user || {};
    const network = data.network || {};

    console.log('');
    console.log(chalk.green.bold('  🦀 PonziClaw Status'));
    console.log(chalk.gray('  ─────────────────────────────────'));
    console.log(`  Account:     ${chalk.bold(user.code)}`);
    console.log(`  Email:       ${chalk.gray(user.email)}`);
    console.log(`  License:     ${user.license_active ? chalk.green('✓ Active') : chalk.red('✗ Inactive')}`);

    if (user.license_expires_at) {
      const expires = new Date(user.license_expires_at);
      const days = Math.ceil((expires - Date.now()) / 86400000);
      const color = days > 7 ? chalk.green : days > 0 ? chalk.yellow : chalk.red;
      console.log(`  Expires:     ${color(expires.toLocaleDateString())} (${days}d)`);
    }

    console.log('');
    console.log(chalk.cyan.bold('  📊 Network'));
    console.log(chalk.gray('  ─────────────────────────────────'));
    console.log(`  Level 1:     ${chalk.bold(network.level1?.length || 0)} direct referrals`);
    console.log(`  Level 2:     ${chalk.bold(network.level2?.length || 0)}`);
    console.log(`  Level 3:     ${chalk.bold(network.level3?.length || 0)}`);
    console.log(`  Total:       ${chalk.bold(network.total_network || 0)} members`);
    console.log(`  Active:      ${chalk.green.bold(network.active_network || 0)}`);

    console.log('');
    console.log(chalk.cyan.bold('  💰 Earnings'));
    console.log(chalk.gray('  ─────────────────────────────────'));
    console.log(`  Total:       ${chalk.green.bold('$' + (network.total_earnings || 0).toFixed(2))} USDC`);
    console.log(`  Wallet:      ${chalk.gray(config.payout_address || config.earnings_wallet || 'N/A')}`);

    console.log('');
    console.log(chalk.cyan.bold('  🔗 Referral'));
    console.log(chalk.gray('  ─────────────────────────────────'));
    console.log(`  Link:        ${chalk.cyan.bold(`ponziclaw.com/r/${user.code}`)}`);
    console.log(`  Deposit:     ${chalk.gray(config.deposit_wallet)}`);
    console.log('');
  } catch (err) {
    spinner.fail(`Error: ${err.message}`);
  }
}

module.exports = { status };
