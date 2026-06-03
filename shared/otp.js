/**
 * FEMS - One-time password generation and verification.
 * Exports generateOtp, hashOtp, verifyOtp.
 */

const crypto = require('crypto');
const bcrypt = require('bcrypt');

function generateOtp() {
  return String(crypto.randomInt(100000, 999999));
}

async function hashOtp(otp) {
  return bcrypt.hash(otp, 10);
}

async function verifyOtp(otp, hash) {
  return bcrypt.compare(otp, hash);
}

module.exports = { generateOtp, hashOtp, verifyOtp };
