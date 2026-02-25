const express = require('express');
const router = express.Router();
const Question = require('../models/question');

// Get all questions
router.get('/', async (req, res) => {
  try {
    const questions = await Question.find();
    res.json(questions);
  } catch (error) {
    console.error("Error fetching questions:", error);
    res.status(500).json({ msg: error.message });
  }
});

// Get distinct years
router.get('/years', async (req, res) => {
  try {
    const years = await Question.distinct('year');
    res.json(years.sort((a, b) => b - a));
  } catch (error) {
    console.error("Error fetching years:", error);
    res.status(500).json({ msg: error.message });
  }
});

// Search questions by year
router.get('/search', async (req, res) => {
  const { year } = req.query;
  try {
    if (!year) {
      return res.status(400).json({ msg: "Year parameter is required" });
    }
    const questions = await Question.find({ year: Number(year) });
    res.json(questions);
  } catch (error) {
    console.error("Error searching questions:", error);
    res.status(500).json({ msg: error.message });
  }
});

module.exports = router;
