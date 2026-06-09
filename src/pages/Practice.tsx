import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { ExamType, Question, Topic, Language } from "../types";
import { motion, AnimatePresence } from "motion/react";
import { ChevronRight, ChevronLeft, RefreshCw, CheckCircle2, XCircle, Info, Loader2 } from "lucide-react";
import { cn } from "../lib/utils";
import { collection, getDocs, doc, getDoc } from "firebase/firestore";
import { db } from "../lib/firebase";

interface PracticeProps {
  selectedExam: ExamType;
  selectedLanguage: Language;
}

export function Practice({ selectedExam, selectedLanguage }: PracticeProps) {
  const { topicId } = useParams();
  const [topics, setTopics] = useState<Topic[]>([]);
  const [selectedTopic, setSelectedTopic] = useState<Topic | null>(null);
  const [topicsLoading, setTopicsLoading] = useState(true);
  
  const [searchTerm, setSearchTerm] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [showResult, setShowResult] = useState(false);
  const [difficulty, setDifficulty] = useState<"Easy" | "Medium" | "Hard">("Medium");

  useEffect(() => {
    const loadTopics = async () => {
      setTopicsLoading(true);
      try {
        const snap = await getDocs(collection(db, "topics"));
        const fetchedTopics = snap.docs.map(d => ({ ...d.data(), id: d.id } as Topic));
        
        // Filter by selected exam and language with support for language and exam fallbacks
        const filtered = fetchedTopics.filter(t => {
          // Exam Filter (with fallback for unset/empty examTypes to prevent them from disappearing)
          const matchesExam = !selectedExam || !t.examTypes || t.examTypes.length === 0 || t.examTypes.includes(selectedExam);
          if (!matchesExam) return false;

          // Language Filter with fallback
          if (selectedLanguage === "Telugu") {
            // Is it a Telugu topic?
            if (t.language === "Telugu") return true;
            
            // If it is English or undefined language: check if there exists a Telugu version of the same topic
            const hasTeluguVersion = fetchedTopics.some(other => 
              other.language === "Telugu" && 
              (other.id === t.id + "-te" || other.title.toLowerCase().trim() === t.title.toLowerCase().trim())
            );
            
            return !hasTeluguVersion; // Show English if no Telugu version exists
          } else {
            // selectedLanguage is English
            if (t.language === "English" || !t.language) return true;
            
            // If it is Telugu-only, show it ONLY if there is no English version
            const hasEnglishVersion = fetchedTopics.some(other => 
              (other.language === "English" || !other.language) && 
              (other.id === t.id.replace("-te", "") || other.title.toLowerCase().trim() === t.title.toLowerCase().trim())
            );
            
            return !hasEnglishVersion;
          }
        });
        setTopics(filtered);
        
        if (topicId) {
          const topic = fetchedTopics.find(t => t.id === topicId);
          if (topic) setSelectedTopic(topic);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setTopicsLoading(false);
      }
    };
    loadTopics();
  }, [topicId, selectedExam, selectedLanguage]);

  const generateMock = async () => {
    if (!selectedTopic) return;
    setLoading(true);
    setError(null);
    setCurrentIndex(0);
    setAnswers({});
    setShowResult(false);
    
    try {
      const response = await fetch("/api/generate-mock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: selectedTopic.title,
          examType: selectedExam,
          difficulty: difficulty,
          language: selectedLanguage,
          previousQuestions: questions.map(q => q.id)
        })
      });
      
      let data;
      const text = await response.text();
      try {
        data = JSON.parse(text);
      } catch (jsonErr) {
        console.error("Non-JSON response:", text);
        throw new Error(`Server returned an invalid response format (${response.status}). This often happens during high AI traffic.`);
      }

      if (!response.ok) {
        throw new Error(data.error || `Server error: ${response.status}`);
      }

      setQuestions(Array.isArray(data.questions) ? data.questions : []);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Failed to reach the AI server. Check your connection.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedTopic) {
      generateMock();
    }
  }, [selectedTopic, difficulty]);

  if (!selectedTopic) {
    const categories = ["All", ...Array.from(new Set(topics.map(t => t.category).filter(Boolean)))];
    const displayedTopics = topics
      .filter(t => activeCategory === "All" || t.category === activeCategory)
      .filter(t => 
        t.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
        (t.description && t.description.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (t.category && t.category.toLowerCase().includes(searchTerm.toLowerCase()))
      );

    return (
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <h1 className="text-4xl font-bold tracking-tight">Select a Topic for Practice</h1>
            <p className="text-sm font-bold text-[#868E96] uppercase tracking-wider mt-1">{topics.length} Available in current view</p>
          </div>
          <div className="flex flex-col sm:flex-row gap-4 w-full md:w-auto">
            <input 
              type="text"
              placeholder="Search practice topics..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="px-4 py-3 bg-white border border-[#E9ECEF] rounded-xl text-sm focus:outline-none focus:border-black w-full sm:w-64"
            />
          </div>
        </div>

        {/* Category Tabs */}
        {categories.length > 1 && (
          <div className="flex gap-2 flex-wrap pb-2 border-b border-[#E9ECEF]">
            {categories.map(cat => (
              <button
                key={cat}
                onClick={() => setActiveCategory(catName => catName === cat ? "All" : cat)}
                className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all ${
                  (cat === "All" ? activeCategory === "All" : activeCategory === cat)
                    ? "bg-black text-white"
                    : "bg-white text-[#495057] hover:bg-[#F1F3F5] border border-[#E9ECEF]"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}

        {topicsLoading ? (
           <div className="py-20 flex flex-col items-center gap-4">
              <Loader2 className="animate-spin" />
              <p className="text-xs font-bold text-[#868E96]">Loading Library...</p>
           </div>
        ) : displayedTopics.length === 0 ? (
          <div className="p-16 text-center bg-white border border-[#E9ECEF] rounded-[3rem]">
            <p className="font-bold text-[#ADB5BD]">No matching topics found.</p>
            <p className="text-xs text-[#ADB5BD] uppercase mt-1">Try adjusting your filters or search terms.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {displayedTopics.map(topic => (
              <button
                key={topic.id}
                onClick={() => setSelectedTopic(topic)}
                className="p-8 bg-white border border-[#E9ECEF] rounded-3xl text-left hover:border-black hover:shadow-xl transition-all group flex flex-col justify-between"
              >
                <div>
                  <div className="flex justify-between items-start mb-2">
                    <span className="text-[10px] font-bold text-black/40 uppercase tracking-widest">{topic.category}</span>
                    <span className={cn(
                      "text-[8px] px-1.5 py-0.5 rounded font-bold uppercase tracking-wider",
                      topic.language === "Telugu" ? "bg-orange-100 text-orange-600" : "bg-blue-100 text-blue-600"
                    )}>
                      {topic.language === "Telugu" ? "TELEGU" : "ENGLISH"}
                    </span>
                  </div>
                  <h3 className="text-xl font-bold mb-2 group-hover:text-black transition-colors">{topic.title}</h3>
                  <p className="text-sm text-[#868E96] leading-relaxed mb-4">{topic.description}</p>
                </div>
                <div className="text-xs font-bold text-black/40 group-hover:text-black font-mono flex items-center gap-1 mt-2">
                  Launch Practice Arena &rarr;
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  const handleAnswer = (optionIndex: number) => {
    if (showResult) return;
    setAnswers({ ...answers, [currentIndex]: optionIndex });
  };

  const calculateScore = () => {
    let score = 0;
    questions.forEach((q, i) => {
      if (answers[i] === q.correctIndex) score++;
    });
    return score;
  };

  return (
    <div className="max-w-4xl mx-auto space-y-10">
      <div className="flex items-center justify-between">
        <div>
          <button 
            onClick={() => setSelectedTopic(null)}
            className="text-xs font-bold text-[#868E96] uppercase tracking-widest mb-2 flex items-center gap-1 hover:text-black"
          >
            <ChevronLeft className="w-3 h-3" /> Change Topic
          </button>
          <h1 className="text-4xl font-bold tracking-tight">{selectedTopic.title} Mock Test</h1>
        </div>
        
        <div className="flex bg-[#F1F3F5] p-1 rounded-xl">
          {(["Easy", "Medium", "Hard"] as const).map(d => (
            <button
              key={d}
              onClick={() => setDifficulty(d)}
              className={cn(
                "px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all",
                difficulty === d ? "bg-white text-black shadow-sm" : "text-[#868E96] hover:text-[#495057]"
              )}
            >
              {d}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="h-[400px] bg-white border border-[#E9ECEF] rounded-[2rem] flex flex-col items-center justify-center gap-4">
          <Loader2 className="w-10 h-10 animate-spin text-black" />
          <p className="font-bold text-[#868E96] animate-pulse">Engineering unique questions with AI...</p>
        </div>
      ) : error ? (
        <div className="h-[400px] bg-red-50 border border-red-100 rounded-[2rem] flex flex-col items-center justify-center gap-6 p-10 text-center">
          <XCircle className="w-12 h-12 text-red-500" />
          <div>
            <h3 className="text-xl font-bold text-red-900 mb-2">Generation Failed</h3>
            <p className="text-red-700 max-w-md mx-auto">{error}</p>
          </div>
          <button 
            onClick={generateMock}
            className="px-8 py-3 bg-red-600 text-white rounded-xl font-bold text-sm hover:bg-red-700 transition-all"
          >
            Retry Generation
          </button>
        </div>
      ) : questions.length > 0 ? (
        <AnimatePresence mode="wait">
          {!showResult ? (
            <motion.div 
              key={currentIndex}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="bg-white border border-[#E9ECEF] rounded-[2rem] p-10 shadow-xl shadow-black/5"
            >
              <div className="flex items-center justify-between mb-10">
                <span className="text-xs font-bold text-[#868E96] uppercase tracking-widest">
                  Question {currentIndex + 1} of {questions.length}
                </span>
                <div className="w-24 h-1.5 bg-[#F1F3F5] rounded-full overflow-hidden">
                  <motion.div 
                    className="h-full bg-black"
                    initial={{ width: 0 }}
                    animate={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }}
                  />
                </div>
              </div>

              <h2 className="text-2xl font-bold leading-tight mb-10">
                {questions[currentIndex].text}
              </h2>

              <div className="grid gap-4">
                {questions[currentIndex].options.map((option, i) => (
                  <button
                    key={i}
                    onClick={() => handleAnswer(i)}
                    className={cn(
                      "group p-6 rounded-2xl border text-left transition-all relative flex items-center justify-between",
                      answers[currentIndex] === i 
                        ? "border-black bg-black text-white" 
                        : "border-[#E9ECEF] hover:border-[#ADB5BD] bg-white"
                    )}
                  >
                    <span className="font-medium">{option}</span>
                    <div className={cn(
                      "w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all",
                      answers[currentIndex] === i 
                        ? "border-white bg-white/20" 
                        : "border-[#E9ECEF] group-hover:border-[#ADB5BD]"
                    )}>
                      {answers[currentIndex] === i && <div className="w-2.5 h-2.5 rounded-full bg-white" />}
                    </div>
                  </button>
                ))}
              </div>

              <div className="mt-12 flex justify-between">
                <button
                  disabled={currentIndex === 0}
                  onClick={() => setCurrentIndex(currentIndex - 1)}
                  className="px-6 py-4 rounded-2xl font-bold text-sm bg-[#F1F3F5] hover:bg-[#E9ECEF] disabled:opacity-50 transition-all"
                >
                  Previous
                </button>
                {currentIndex === questions.length - 1 ? (
                  <button
                    disabled={Object.keys(answers).length < questions.length}
                    onClick={() => setShowResult(true)}
                    className="px-10 py-4 rounded-2xl font-bold text-sm bg-black text-white hover:bg-black/90 disabled:opacity-50 transition-all flex items-center gap-2"
                  >
                    Finish Test <ChevronRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    onClick={() => setCurrentIndex(currentIndex + 1)}
                    className="px-8 py-4 rounded-2xl font-bold text-sm bg-black text-white hover:bg-black/90 transition-all flex items-center gap-2"
                  >
                    Next <ChevronRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            </motion.div>
          ) : (
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-white border border-[#E9ECEF] rounded-[2rem] p-10 shadow-xl shadow-black/5"
            >
              <div className="text-center mb-12">
                <div className="w-24 h-24 bg-black rounded-3xl flex items-center justify-center mx-auto mb-6">
                  <CheckCircle2 className="w-12 h-12 text-white" />
                </div>
                <h2 className="text-4xl font-bold tracking-tight mb-2">Test Completed</h2>
                <p className="text-[#868E96] font-medium">You scored {calculateScore()} out of {questions.length}</p>
              </div>

              <div className="space-y-6 mb-12">
                {questions.map((q, i) => (
                  <div key={q.id} className="p-6 rounded-3xl border border-[#E9ECEF]">
                    <div className="flex items-start gap-4 mb-4">
                      {answers[i] === q.correctIndex ? (
                        <CheckCircle2 className="w-6 h-6 text-green-500 shrink-0" />
                      ) : (
                        <XCircle className="w-6 h-6 text-red-500 shrink-0" />
                      )}
                      <p className="font-bold text-lg">{q.text}</p>
                    </div>
                    <div className="pl-10 space-y-4">
                      <div className="flex gap-2 text-sm">
                        <span className="text-[#868E96]">Your Answer:</span>
                        <span className={cn("font-bold", answers[i] === q.correctIndex ? "text-green-600" : "text-red-600")}>
                          {q.options[answers[i]]}
                        </span>
                      </div>
                      {answers[i] !== q.correctIndex && (
                        <div className="flex gap-2 text-sm">
                          <span className="text-[#868E96]">Correct Answer:</span>
                          <span className="font-bold text-green-600">{q.options[q.correctIndex]}</span>
                        </div>
                      )}
                      <div className="bg-[#F8F9FA] p-4 rounded-2xl flex gap-3">
                        <Info className="w-4 h-4 text-[#868E96] shrink-0 mt-0.5" />
                        <p className="text-xs text-[#495057] leading-relaxed italic">{q.explanation}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex gap-4">
                <button
                  onClick={generateMock}
                  className="flex-1 px-6 py-5 rounded-2xl font-bold text-sm bg-black text-white hover:bg-black/90 transition-all flex items-center justify-center gap-2"
                >
                  <RefreshCw className="w-4 h-4" /> Try Different Mock
                </button>
                <Link
                  to="/study"
                  className="flex-1 px-6 py-5 rounded-2xl font-bold text-sm bg-[#F1F3F5] text-black hover:bg-[#E9ECEF] transition-all flex items-center justify-center gap-2"
                >
                  Back to Studying
                </Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      ) : null}
    </div>
  );
}
