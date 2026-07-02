const express = require("express");
const cors = require("cors");
require("dotenv").config();

const { db } = require("./firebaseAdmin");

const app = express();

app.use(cors());
app.use(express.json());

// Home Route
app.get("/", async (req, res) => {
  try {
    const doc = await db.collection("test").add({
      message: "Firebase Connected Successfully",
      createdAt: new Date(),
    });

    res.status(200).json({
      success: true,
      message: "Backend is running 🚀",
      documentId: doc.id,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(` Server running on http://localhost:${PORT}`);
});
