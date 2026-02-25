const mongoose = require('mongoose');
const Question = require('./models/question'); // Ensure this path matches your model file
require('dotenv').config();

const seedQuestions = [
  {
    year: 2024,
    paper: "GS-2",
    subject: "Polity",
    questionText: "Discuss India as a secular state and compare with the secular principles of the US constitution.",
    modelAnswer: {
      intro: "Mention 42nd Amendment (1976) and S.R. Bommai case (Basic Structure).",
      bodyPoints: [
        "Indian Secularism: Positive secularism, 'principled distance', state can intervene for reform.",
        "US Secularism: Negative secularism, 'wall of separation', state cannot interfere or fund religion.",
        "Comparison: India allows religious aid/laws; US is strictly neutral and separate."
      ],
      conclusion: "Indian model is tailored for pluralism, unlike the rigid Western model."
    },
    keywords: ["42nd Amendment", "S.R. Bommai", "Principled Distance", "Wall of Separation"]
  }
];

const runSeed = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("Connected to MongoDB for seeding...");
    
    // Clear existing questions so you don't get duplicates every time you run this
    await Question.deleteMany({});
    
    // Insert the data
    await Question.insertMany(seedQuestions);
    
    console.log("✅ 2024 Questions added successfully!");
    process.exit();
  } catch (err) {
    console.error("❌ Seeding failed:", err);
    process.exit(1);
  }
};

runSeed();