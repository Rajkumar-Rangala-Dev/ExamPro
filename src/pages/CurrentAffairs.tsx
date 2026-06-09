import { useState, useEffect } from "react";
import { ExamType, NewsItem, Language } from "../types";
import { motion, AnimatePresence } from "motion/react";
import { Loader2, Calendar, Bookmark, Share2, Search, Filter } from "lucide-react";
import { cn } from "../lib/utils";

interface CurrentAffairsProps {
  selectedExam: ExamType;
  selectedLanguage: Language;
}

export function CurrentAffairs({ selectedExam, selectedLanguage }: CurrentAffairsProps) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [news, setNews] = useState<NewsItem[]>([]);
  const [searchTerm, setSearchTerm] = useState("");

  const loadNews = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/current-affairs?examType=${selectedExam}&language=${selectedLanguage}`);
      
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

      setNews(Array.isArray(data.news) ? data.news : []);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "An unexpected error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNews();
  }, [selectedExam, selectedLanguage]);

  const filteredNews = (news || []).filter(item => 
    item?.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item?.summary?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <p className="text-sm font-bold text-[#868E96] uppercase tracking-widest mb-2">Daily Intelligence</p>
          <h1 className="text-4xl font-bold tracking-tight">Current Affairs for {selectedExam}</h1>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#ADB5BD]" />
            <input 
              type="text"
              placeholder="Search topics..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="bg-white border border-[#E9ECEF] rounded-2xl pl-11 pr-6 py-3 text-sm focus:outline-none focus:border-black transition-all w-64"
            />
          </div>
          <button className="p-3 bg-white border border-[#E9ECEF] rounded-2xl hover:border-black transition-all">
            <Filter className="w-5 h-5" />
          </button>
        </div>
      </div>

      {loading ? (
        <div className="h-[600px] flex flex-col items-center justify-center gap-4">
          <Loader2 className="w-10 h-10 animate-spin text-black" />
          <p className="font-bold text-[#868E96] animate-pulse italic">Aggregating and summarizing relevant updates for {selectedExam}...</p>
        </div>
      ) : error ? (
        <div className="h-[400px] bg-red-50 border border-red-100 rounded-[3rem] flex flex-col items-center justify-center gap-6 p-10 text-center">
          <div className="p-4 bg-white rounded-full shadow-sm text-red-500">
            <Filter className="w-8 h-8" />
          </div>
          <div>
             <h3 className="text-xl font-bold text-red-900 mb-2">Service Temporarily Unavailable</h3>
             <p className="text-red-700 max-w-md mx-auto">{error}</p>
          </div>
          <button 
            onClick={loadNews}
            className="px-8 py-3 bg-red-600 text-white rounded-xl font-bold text-sm hover:bg-red-700 transition-all"
          >
            Retry Connection
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-8">
          <AnimatePresence mode="popLayout">
            {filteredNews.map((item, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, scale: 0.98, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                className="group bg-white border border-[#E9ECEF] rounded-[2.5rem] p-10 hover:border-black transition-all hover:shadow-2xl hover:shadow-black/5 flex flex-col md:flex-row gap-10"
              >
                <div className="flex-1 space-y-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className="px-3 py-1 bg-black text-white text-[10px] font-bold uppercase tracking-widest rounded-full">
                        {item.category}
                      </span>
                      <div className="flex items-center gap-1.5 text-[#868E96] text-xs font-medium">
                        <Calendar className="w-3.5 h-3.5" />
                        {item.date}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                       <button className="p-2 hover:bg-[#F1F3F5] rounded-lg transition-colors">
                          <Bookmark className="w-4 h-4 text-[#ADB5BD]" />
                       </button>
                       <button className="p-2 hover:bg-[#F1F3F5] rounded-lg transition-colors">
                          <Share2 className="w-4 h-4 text-[#ADB5BD]" />
                       </button>
                    </div>
                  </div>

                  <h3 className="text-3xl font-bold tracking-tight leading-tight group-hover:text-black transition-colors">
                    {item.title}
                  </h3>

                  <p className="text-[#495057] text-lg leading-relaxed">{item.summary}</p>
                  
                  <div className="pt-4 flex items-center gap-4">
                    <button className="text-sm font-bold border-b-2 border-black pb-0.5 hover:opacity-70 transition-all">
                      Read Full Analysis
                    </button>
                    <button className="text-sm font-bold text-[#868E96] hover:text-black transition-all">
                      Related Topics
                    </button>
                  </div>
                </div>

                <div className="w-full md:w-72 shrink-0">
                  <div className="aspect-[4/3] bg-[#F1F3F5] rounded-[2rem] overflow-hidden">
                    <img 
                      src={`https://images.unsplash.com/photo-1504711434969-e33886168f5c?auto=format&fit=crop&q=80&w=600`}
                      className="w-full h-full object-cover transition-transform group-hover:scale-110 duration-700"
                      alt="News"
                    />
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>

          {filteredNews.length === 0 && (
            <div className="text-center py-20 bg-[#F1F3F5] rounded-[3rem]">
               <p className="font-bold text-[#868E96]">No updates found matching your search.</p>
            </div>
          )}

          <div className="flex justify-center pt-10">
            <button 
              onClick={loadNews}
              className="px-10 py-5 bg-white border border-[#E9ECEF] rounded-full font-bold text-sm hover:border-black transition-all flex items-center gap-2 group"
            >
              Load More Archives <span className="group-hover:translate-x-1 transition-transform">→</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
