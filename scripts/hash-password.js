/**
 * FEMS - CLI helper to bcrypt-hash a password for seeds or manual use.
 */

const bcrypt = require('bcrypt');

const password = process.argv[2] || 'Admin@123';
bcrypt.hash(password, 12).then((hash) => {
  console.log('Password:', password);
  console.log('Hash:', hash);
});
