import { motion } from "motion/react";
import { ExamType, Topic, Language } from "../types";
import { BookOpen, PenTool, TrendingUp, Clock, ArrowRight, Loader2 } from "lucide-react";
import { Link } from "react-router-dom";
import { useState, useEffect } from "react";
import { collection, getDocs, limit, query } from "firebase/firestore";
import { db } from "../lib/firebase";

interface DashboardProps {
  selectedExam: ExamType;
  selectedLanguage: Language;
}

export function Dashboard({ selectedExam, selectedLanguage }: DashboardProps) {
  const [topics, setTopics] = useState<Topic[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTopics = async () => {
      try {
        const snap = await getDocs(query(collection(db, "topics")));
        const allTopics = snap.docs.map(d => ({ ...d.data(), id: d.id } as Topic));
        // Filter by selected exam and language with support for language and exam fallbacks
        const filtered = allTopics.filter(t => {
          // Exam Filter (with fallback for unset/empty examTypes to prevent them from disappearing)
          const matchesExam = !selectedExam || !t.examTypes || t.examTypes.length === 0 || t.examTypes.includes(selectedExam);
          if (!matchesExam) return false;

          // Language Filter with fallback
          if (selectedLanguage === "Telugu") {
            // Is it a Telugu topic?
            if (t.language === "Telugu") return true;
            
            // If it is English or undefined language: check if there exists a Telugu version of the same topic
            const hasTeluguVersion = allTopics.some(other => 
              other.language === "Telugu" && 
              (other.id === t.id + "-te" || other.title.toLowerCase().trim() === t.title.toLowerCase().trim())
            );
            
            return !hasTeluguVersion; // Show English if no Telugu version exists
          } else {
            // selectedLanguage is English
            if (t.language === "English" || !t.language) return true;
            
            // If it is Telugu-only, show it ONLY if there is no English version
            const hasEnglishVersion = allTopics.some(other => 
              (other.language === "English" || !other.language) && 
              (other.id === t.id.replace("-te", "") || other.title.toLowerCase().trim() === t.title.toLowerCase().trim())
            );
            
            return !hasEnglishVersion;
          }
        });
        setTopics(filtered);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    fetchTopics();
  }, [selectedExam, selectedLanguage]);
  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const item = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0 }
  };

  return (
    <div className="space-y-10">
      <header>
        <motion.p 
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="text-sm font-bold text-[#868E96] uppercase tracking-widest mb-2"
        >
          Preparation Hub
        </motion.p>
        <motion.h1 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-5xl font-bold tracking-tight text-black"
        >
          Welcome, {selectedExam} Aspirant
        </motion.h1>
      </header>

      {/* Stats Board */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {[
          { label: "Lessons Completed", value: "12/45", icon: BookOpen, color: "bg-blue-50 text-blue-600" },
          { label: "Avg. Mock Score", value: "78%", icon: TrendingUp, color: "bg-green-50 text-green-600" },
          { label: "Daily Streak", value: "5 Days", icon: Clock, color: "bg-orange-50 text-orange-600" },
          { label: "Practice Tests", value: "24", icon: PenTool, color: "bg-purple-50 text-purple-600" },
        ].map((stat, i) => (
          <motion.div 
            key={i}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: i * 0.1 }}
            className="bg-white p-6 rounded-3xl border border-[#E9ECEF] flex flex-col gap-4"
          >
            <div className={`p-3 rounded-2xl w-fit ${stat.color}`}>
              <stat.icon className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-bold text-[#868E96] uppercase tracking-wider">{stat.label}</p>
              <p className="text-2xl font-bold mt-1">{stat.value}</p>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Topics Section */}
      <section>
        <div className="flex items-center justify-between mb-8">
          <h2 className="text-2xl font-bold tracking-tight">Core Curriculum</h2>
          <Link to="/study" className="text-sm font-semibold flex items-center gap-2 hover:underline">
            View All Topics <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <motion.div 
          variants={container}
          initial="hidden"
          animate="show"
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-6"
        >
          {loading ? (
             <div className="col-span-full py-20 flex flex-col items-center gap-4">
                <Loader2 className="animate-spin" />
                <p className="text-xs font-bold text-[#868E96]">Loading Library...</p>
             </div>
          ) : topics.length === 0 ? (
            <div className="col-span-full py-20 bg-white border border-dashed border-[#E9ECEF] rounded-[3rem] text-center">
               <p className="text-[#ADB5BD]">Welcome! Admin will populate the curriculum shortly.</p>
            </div>
          ) : topics.map((topic) => (
            <motion.div
              key={topic.id}
              variants={item}
              className="group bg-white rounded-[2rem] border border-[#E9ECEF] overflow-hidden hover:border-black transition-all hover:shadow-2xl hover:shadow-black/5"
            >
              <div className="p-8">
                <div className="flex items-start justify-between mb-6">
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold text-black/40 uppercase tracking-widest">{topic.category}</span>
                    <h3 className="text-2xl font-bold tracking-tight group-hover:text-black transition-colors">{topic.title}</h3>
                  </div>
                  <div className="p-4 bg-[#F8F9FA] rounded-[1.25rem] group-hover:bg-black group-hover:text-white transition-all">
                    <BookOpen className="w-6 h-6 " />
                  </div>
                </div>
                <p className="text-[#495057] text-sm leading-relaxed mb-8">{topic.description}</p>
                
                <div className="flex gap-2 mb-8">
                  {topic.hasDocumentary && <span className="bg-[#E9ECEF] px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider">Documentary</span>}
                  {topic.hasMindMap && <span className="bg-[#E9ECEF] px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider">Mind Map</span>}
                  {topic.hasInfographic && <span className="bg-[#E9ECEF] px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider">Infographics</span>}
                  {topic.hasFlashcards && <span className="bg-blue-50 text-blue-600 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider">Flashcards</span>}
                </div>

                <div className="flex gap-4">
                  <Link 
                    to={`/study/${topic.id}`}
                    className="flex-1 bg-black text-white px-6 py-4 rounded-2xl font-bold text-sm text-center hover:bg-black/90 transition-all"
                  >
                    Start Learning
                  </Link>
                  <Link 
                    to={`/practice/${topic.id}`}
                    className="flex-1 bg-[#F1F3F5] text-black px-6 py-4 rounded-2xl font-bold text-sm text-center hover:bg-[#E9ECEF] transition-all"
                  >
                    Take Mock
                  </Link>
                </div>
              </div>
            </motion.div>
          ))}
        </motion.div>
      </section>
    </div>
  );
}
