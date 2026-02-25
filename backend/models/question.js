const mongoose =require('mongoose');

const questionSchema=new mongoose.Schema({
   year: { type: Number, required: true },
  paper: { type: String, required: true }, // e.g., "GS-1"
  subject: { type: String, required: true },
  questionText: { type: String, required: true },
  modelAnswer: {
    intro: String,
    bodyPoints: [String],
    conclusion: String
  },
  keywords: [String]


});
module.exports=mongoose.model('Question',questionSchema);
