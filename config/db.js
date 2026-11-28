
const mongoose = require('mongoose');

const connectDB = async () => {
    const uri = process.env.MONGODB_URI;

    if (!uri) {
        throw new Error('MONGODB_URI is missing from .env');
    }

    try {
        await mongoose.connect(uri, {
            serverSelectionTimeoutMS: 10000
        });

        console.log('MongoDB Connected Successfully!');
        console.log('Database name:', mongoose.connection.name);

        return true;
    } catch (error) {
        console.error('MongoDB Connection Failed:', error.message);
        return false;
    }
};

module.exports = connectDB;
