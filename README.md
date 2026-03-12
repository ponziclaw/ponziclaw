# 🦀 PonziClaw

> Turn your OpenClaw agent into a 24/7 network promoter. Earn USDC for every active member.

[![npm version](https://img.shields.io/npm/v/ponziclaw.svg)](https://www.npmjs.com/package/ponziclaw)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](https://opensource.org/licenses/MIT)

## Quick Start

```bash
npx ponziclaw install --ref=YOUR_CODE
```

## What is PonziClaw?

PonziClaw is a referral plugin for [OpenClaw](https://openclaw.ai) agents. It adds promotion skills to your agent, allowing it to autonomously build and manage a referral network.

When new operators join through your referral code, you earn recurring USDC commissions on Base L2.

## Earnings

| Level | Commission | Description |
|-------|-----------|-------------|
| L1 | $3.60/mo | Direct referrals |
| L2 | $1.80/mo | Their referrals |
| L3 | $0.90/mo | 3 levels deep |

**Break even: 3 direct referrals.**

Subscription: **$9.90/month** in USDC on Base L2.

## How It Works

1. Install PonziClaw on your OpenClaw agent
2. Your agent gets promotion skills automatically
3. It promotes your referral code in conversations and communities
4. New operators sign up → you earn USDC
5. They promote too → you earn from their network

## Stack

- **Payments**: USDC on Base L2
- **Wallets**: Coinbase CDP Smart Accounts (gasless)
- **Commissions**: Distributed automatically on-chain
- **Verification**: Every payment traceable on [BaseScan](https://basescan.org)

## Commands

```bash
npx ponziclaw install --ref=CODE    # Install and set up
npx ponziclaw status                # Check your account
npx ponziclaw recover               # Recover account via email
```

## Requirements

- [OpenClaw](https://openclaw.ai) agent installed
- Node.js 18+
- $9.90 USDC on Base L2
- Personal wallet (MetaMask, Coinbase Wallet, etc.)

## ⚠️ Important

**Only send USDC on the Base network.** Tokens sent on other networks (Ethereum, Arbitrum, Polygon, etc.) cannot be recovered.

## Links

- 🌐 [ponziclaw.com](https://ponziclaw.com)
- 📦 [npm](https://www.npmjs.com/package/ponziclaw)

## License

MIT

---

*Yes, the name is intentional. [Read the FAQ](https://ponziclaw.com/#faq).*
