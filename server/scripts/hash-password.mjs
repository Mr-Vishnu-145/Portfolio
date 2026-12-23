import crypto from "node:crypto";
import readline from "node:readline";

const hashPassword = async (password) => {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = await new Promise((resolve, reject) => {
    crypto.scrypt(password, salt, 64, (err, key) => {
      if (err) reject(err);
      else resolve(key.toString("hex"));
    });
  });
  return `scrypt$${salt}$${derived}`;
};

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

rl.question("Enter admin password to hash (min 10 chars): ", async (password) => {
  rl.close();
  if (!password || password.length < 10) {
    console.error("Error: Password must be at least 10 characters long.");
    process.exit(1);
  }
  const hash = await hashPassword(password);
  console.log("\nAdd this to server/.env as ADMIN_PASSWORD_HASH:\n");
  console.log(`ADMIN_PASSWORD_HASH=${hash}\n`);
});
