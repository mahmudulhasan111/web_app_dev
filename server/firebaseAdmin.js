const admin = require("firebase-admin");
const serviceAccount = require("./serviceAccountKey.json");

// Initialize Firebase Admin SDK
admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
});

// Firestore Database
const db = admin.firestore();

console.log("✅ Firebase Admin Connected Successfully");

module.exports = {
    admin,
    db,
};