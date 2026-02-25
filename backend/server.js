const express = require("express");
require('dotenv').config();
const cors = require('cors');
const { mongoose } = require("mongoose");
const questionRoutes = require('./routes/questionRoutes');
const app = express();


app.use(express.json());
const connectDb = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("mongoose is connected")
  } catch (error) {
    console.error(`MongoDB connection error: ${error.message}`);
    process.exit(1);
  }
}
connectDb();
app.use(cors());
app.use('/api/questions', questionRoutes);
app.listen(process.env.PORT, () => {
  console.log(`Server is running on port ${process.env.PORT}`);
});

