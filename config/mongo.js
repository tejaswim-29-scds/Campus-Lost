const { MongoClient } = require("mongodb");

let client;
let users;

const connectMongo = async () => {
    client = new MongoClient(process.env.MONGODB_URI);
    await client.connect();

    users = client.db("campus_lost_found").collection("users");
};

const getUsersCollection = () => {
    if (!users) {
        throw new Error("MongoDB is not connected");
    }

    return users;
};

module.exports = { connectMongo, getUsersCollection };
