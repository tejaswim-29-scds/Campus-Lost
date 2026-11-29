require('dotenv').config();

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const readline = require('readline');

const User = require('./models/user');

const rl = readline.createInterface({
input: process.stdin,
output: process.stdout
});

async function resetAdmin() {
try {
const email = 'revathi@gmail.com';

const password = await new Promise(resolve => {
rl.question('Enter your new admin password: ', resolve);
});

if (password.length < 8) {
throw new Error('Password must contain at least 8 characters.');
}

await mongoose.connect(process.env.MONGODB_URI);

const hashedPassword = await bcrypt.hash(password, 10);

const result = await User.updateOne(
{ email: email },
{
$set: {
password: hashedPassword,
role: 'admin'
}
}
);

if (result.matchedCount === 0) {
throw new Error('Admin account not found.');
}

console.log('Admin password updated successfully!');
console.log('Admin email:', email);
console.log('Admin role: admin');

} catch (error) {
console.error('Error:', error.message);
} finally {
rl.close();
await mongoose.disconnect();
}
}

resetAdmin();
