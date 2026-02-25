import { useState, useEffect } from 'react';
import axios from 'axios';
import { GoogleGenAI } from "@google/genai";
import ReactMarkdown from 'react-markdown';

export default function App() {
  // --- NAVIGATION STATE ---
  const [mode, setMode] = useState("evaluate"); 
  const [loading, setLoading] = useState(false);

  // --- 1. EVALUATOR STATE ---
  const [years, setYears] = useState([]);
  const [selectedYear, setSelectedYear] = useState("");
  const [questions, setQuestions] = useState([]);
  const [selectedQuestion, setSelectedQuestion] = useState(null);
  const [studentAnswer, setStudentAnswer] = useState("");
  const [evaluationFeedback, setEvaluationFeedback] = useState("");

  // --- 2. SUMMARIZER STATE ---
  const [summaryInput, setSummaryInput] = useState("");
  const [summaryOutput, setSummaryOutput] = useState("");

  // --- 3. VISION (UPDATED FOR MULTIPLE FILES) ---
  const [noteFiles, setNoteFiles] = useState([]); // Changed from noteImage to noteFiles array
  const [previews, setPreviews] = useState([]);  // Array for multiple previews
  const [visionOutput, setVisionOutput] = useState("");

  // --- EFFECTS (For Evaluator) ---
  useEffect(() => {
    axios.get('http://localhost:8000/api/questions/years')
      .then(res => setYears(res.data))
      .catch(err => console.error(err));
  }, []);

  useEffect(() => {
    if (selectedYear) {
      axios.get(`http://localhost:8000/api/questions/search?year=${selectedYear}`)
        .then(res => {
          setQuestions(res.data);
          setSelectedQuestion(null);
          setEvaluationFeedback("");
        })
        .catch(err => console.error(err));
    }
  }, [selectedYear]);

  // --- HELPER: FILE TO BASE64 (Updated for any file type) ---
  const fileToGenerativePart = async (file) => {
    const base64EncodedDataPromise = new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result.split(',')[1]);
      reader.readAsDataURL(file);
    });
    return {
      inlineData: { data: await base64EncodedDataPromise, mimeType: file.type },
    };
  };

  // --- LOGIC: EVALUATE ANSWER ---
  const handleEvaluate = async () => {
    if (!studentAnswer || !selectedQuestion) return;
    setLoading(true);
    try {
      const ai = new GoogleGenAI({ apiKey: import.meta.env.VITE_GEMINI_KEY });
      const prompt = `You are a strict UPSC Examiner. Evaluate based on: 
      Q: ${selectedQuestion.questionText}. 
      Model Answer: ${selectedQuestion.modelAnswer.intro}, ${selectedQuestion.modelAnswer.bodyPoints}. 
      Student: ${studentAnswer}. 
      Give Marks/10, Strengths, and Missing points in Hindi-English mix.`;

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: [{ role: 'user', parts: [{ text: prompt }] }]
      });
      setEvaluationFeedback(response.text);
    } catch (error) {
      setEvaluationFeedback("Error: " + error.message);
    } finally { setLoading(false); }
  };

  // --- LOGIC: SUMMARIZE ---
  const handleSummarize = async () => {
    if (!summaryInput) return;
    setLoading(true);
    try {
      const ai = new GoogleGenAI({ apiKey: import.meta.env.VITE_GEMINI_KEY });
      const prompt = `UPSC Mentor: Summarize this in Hindi with headings: Context, Key Points, Conclusion. Text: ${summaryInput}`;
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: [{ role: 'user', parts: [{ text: prompt }] }]
      });
      setSummaryOutput(response.text);
    } catch (error) { setSummaryOutput("Error: " + error.message); }
    finally { setLoading(false); }
  };

  // --- LOGIC: VISION (UPDATED FOR MULTIPLE PHOTOS AND PDF) ---
  const handleVisionAnalysis = async () => {
    if (noteFiles.length === 0) return;
    setLoading(true);
    try {
      const ai = new GoogleGenAI({ apiKey: import.meta.env.VITE_GEMINI_KEY });
      
      // Convert all uploaded files into generative parts
      const fileParts = await Promise.all(
        noteFiles.map(file => fileToGenerativePart(file))
      );

      const prompt = `Read the content in these attached notes (images or PDF). 
      1. Create 1 Mains-style analytical question (15 marks).
      2. Create 3 UPSC standard MCQs with answers.
      Ensure questions are strictly based on the content of these notes. Use Hindi-English mix.`;

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: [{ role: 'user', parts: [...fileParts, { text: prompt }] }]
      });
      setVisionOutput(response.text);
    } catch (error) { setVisionOutput("Error: " + error.message); }
    finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8 font-sans text-gray-900">
      <div className="max-w-4xl mx-auto">

        {/* HEADER */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-extrabold text-indigo-900 tracking-tight sm:text-5xl">UPSC Monk</h1>
          <p className="mt-4 text-lg text-gray-600">Your AI-Powered Preparation Partner</p>
        </div>

        {/* MAIN CARD CONTAINER */}
        <div className="bg-white rounded-2xl shadow-xl overflow-hidden border border-gray-100">

          {/* NAVIGATION TABS */}
          <div className="flex border-b border-gray-100">
            {['evaluate', 'summarize', 'vision'].map((m) => (
              <button
                key={m}
                onClick={() => setMode(m)}
                className={`flex-1 py-4 text-sm font-semibold uppercase tracking-wider transition-all duration-200 
                   ${mode === m
                    ? 'bg-indigo-50 text-indigo-700 border-b-2 border-indigo-600'
                    : 'text-gray-400 hover:text-gray-600 hover:bg-gray-50'}`}
              >
                {m === 'evaluate' && '📝 Evaluator'}
                {m === 'summarize' && '📰 Summarize'}
                {m === 'vision' && '📷 Vision'}
              </button>
            ))}
          </div>

          {/* CONTENT AREA */}
          <div className="p-6 sm:p-10">

            {/* 1. EVALUATOR UI */}
            {mode === "evaluate" && (
              <div className="space-y-8 animate-in fade-in duration-300">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase mb-2 tracking-wide">Select Year</label>
                    <div className="relative">
                      <select
                        className="block w-full pl-3 pr-10 py-3 text-base border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-lg border bg-gray-50 transition-shadow hover:shadow-sm"
                        value={selectedYear}
                        onChange={(e) => setSelectedYear(e.target.value)}
                      >
                        <option value="">-- Choose Year --</option>
                        {years.map(y => <option key={y} value={y}>{y}</option>)}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase mb-2 tracking-wide">Select Question</label>
                    <div className="relative">
                      <select
                        className="block w-full pl-3 pr-10 py-3 text-base border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-lg border bg-gray-50 transition-shadow hover:shadow-sm disabled:opacity-50 disabled:bg-gray-100"
                        disabled={!selectedYear}
                        onChange={(e) => setSelectedQuestion(questions.find(q => q._id === e.target.value))}
                      >
                        <option value="">-- Choose Question --</option>
                        {questions.map(q => <option key={q._id} value={q._id}>{q.questionText.substring(0, 40)}...</option>)}
                      </select>
                    </div>
                  </div>
                </div>

                {selectedQuestion && (
                  <div className="space-y-6 pt-6 border-t border-gray-100">
                    <div className="bg-indigo-50 p-6 rounded-xl border border-indigo-100 shadow-sm">
                      <h3 className="text-indigo-900 font-bold mb-3 text-xs uppercase tracking-wide">Selected Question</h3>
                      <p className="text-gray-800 text-lg leading-relaxed font-serif italic">"{selectedQuestion.questionText}"</p>
                    </div>

                    <div className="space-y-2">
                      <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide">Your Answer</label>
                      <textarea
                        className="w-full h-80 p-5 text-gray-700 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition resize-none shadow-sm text-base leading-relaxed"
                        placeholder="Start typing your answer here..."
                        value={studentAnswer}
                        onChange={(e) => setStudentAnswer(e.target.value)}
                      />
                    </div>

                    <button
                      onClick={handleEvaluate}
                      disabled={loading}
                      className="w-full py-4 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-md hover:shadow-lg transform active:scale-[0.99] transition-all disabled:opacity-70 disabled:cursor-not-allowed flex justify-center items-center gap-2"
                    >
                      {loading ? (
                        <>
                          <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                          <span>Analyzing Answer...</span>
                        </>
                      ) : "Submit for Evaluation"}
                    </button>

                    {evaluationFeedback && (
                      <div className="bg-green-50 p-6 rounded-xl border border-green-200 mt-8 animate-in slide-in-from-bottom-2">
                        <h3 className="text-green-800 font-bold mb-4 flex items-center gap-2 border-b border-green-200 pb-2">
                          <span className="text-xl">✅</span> Evaluation Report
                        </h3>
                        <div className="prose prose-indigo max-w-none text-gray-700 leading-7">
                          <ReactMarkdown>{evaluationFeedback}</ReactMarkdown>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* 2. SUMMARIZER UI */}
            {mode === "summarize" && (
              <div className="space-y-6 animate-in fade-in duration-300">
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-2 tracking-wide">News Article</label>
                  <textarea
                    className="w-full h-80 p-5 text-gray-700 border border-gray-300 rounded-xl focus:ring-2 focus:ring-teal-500 focus:border-transparent outline-none transition resize-none shadow-sm text-sm"
                    placeholder="Paste the English news article here (e.g. from The Hindu, Indian Express)..."
                    value={summaryInput}
                    onChange={(e) => setSummaryInput(e.target.value)}
                  />
                </div>

                <button
                  onClick={handleSummarize}
                  disabled={loading}
                  className="w-full py-4 bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-xl shadow-md hover:shadow-lg transform active:scale-[0.99] transition-all disabled:opacity-70 disabled:cursor-not-allowed flex justify-center items-center gap-2"
                >
                  {loading ? (
                    <>
                      <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                      <span>Summarizing...</span>
                    </>
                  ) : "Generate Hindi Summary"}
                </button>

                {summaryOutput && (
                  <div className="bg-gray-50 p-6 rounded-xl border border-gray-200 mt-6 shadow-inner">
                    <h3 className="text-gray-900 font-bold mb-4 flex items-center gap-2">
                      <span>📄</span> Summary
                    </h3>
                    <div className="prose prose-sm max-w-none text-gray-800 leading-relaxed">
                      <ReactMarkdown>{summaryOutput}</ReactMarkdown>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 3. VISION UI (STAYING IDENTICAL IN UI, LOGIC UPDATED) */}
            {mode === "vision" && (
              <div className="space-y-8 animate-in fade-in duration-300">

                <div
                  className="group relative border-2 border-dashed border-gray-300 rounded-2xl p-12 text-center hover:bg-gray-50 hover:border-indigo-300 transition-all cursor-pointer bg-slate-50"
                >
                  <input
                    type="file"
                    multiple // Enables multiple file selection
                    accept="image/*,application/pdf" // Allows images and PDF
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                    onChange={(e) => {
                      const files = Array.from(e.target.files);
                      setNoteFiles(files);
                      
                      // Handle multiple previews
                      const filePreviews = files.map(file => 
                        file.type === "application/pdf" 
                          ? "https://cdn-icons-png.flaticon.com/512/337/337946.png" // PDF placeholder icon
                          : URL.createObjectURL(file)
                      );
                      setPreviews(filePreviews);
                    }}
                  />

                  {previews.length > 0 ? (
                    <div className="relative z-0 flex flex-wrap gap-4 justify-center">
                      {previews.map((src, idx) => (
                         <img key={idx} src={src} className="max-h-40 rounded-lg shadow-md" alt={`Preview ${idx}`} />
                      ))}
                      <div className="w-full text-indigo-600 text-xs font-bold mt-2">{noteFiles.length} files selected (Click to change)</div>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="mx-auto w-20 h-20 bg-white shadow-sm border border-gray-100 rounded-full flex items-center justify-center text-3xl text-indigo-500 group-hover:scale-110 transition-transform">
                        📷
                      </div>
                      <div>
                        <p className="text-lg text-gray-700 font-semibold">Upload Handwritten Notes</p>
                        <p className="text-sm text-gray-400 mt-1">Select multiple photos or a PDF</p>
                      </div>
                    </div>
                  )}
                </div>

                <button
                  onClick={handleVisionAnalysis}
                  disabled={loading || noteFiles.length === 0}
                  className="w-full py-4 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-xl shadow-md hover:shadow-lg transform active:scale-[0.99] transition-all disabled:opacity-70 disabled:cursor-not-allowed flex justify-center items-center gap-2"
                >
                  {loading ? (
                    <>
                      <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                      <span>Analyzing Content...</span>
                    </>
                  ) : "Generate Questions from Notes"}
                </button>

                {visionOutput && (
                  <div className="bg-yellow-50 p-6 rounded-xl border border-yellow-200 mt-6 shadow-sm">
                    <h3 className="text-yellow-900 font-bold mb-4 flex items-center gap-2">
                      <span>💡</span> Generated Questions
                    </h3>
                    <div className="prose prose-yellow max-w-none text-gray-800 leading-relaxed">
                      <ReactMarkdown>{visionOutput}</ReactMarkdown>
                    </div>
                  </div>
                )}
              </div>
            )}

          </div>
        </div>

        {/* FOOTER */}
        <div className="mt-12 text-center text-gray-400 text-sm pb-8">
          &copy; {new Date().getFullYear()} UPSC Monk. All rights reserved.
        </div>
      </div>
    </div>
  );
}