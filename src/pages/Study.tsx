import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { ExamType, Topic, Language } from "../types";
import { motion, AnimatePresence } from "motion/react";
import { Play, FileText, Image as ImageIcon, Map as MapIcon, ChevronLeft, Globe, ArrowRight, Sparkles, Copy, Check, Loader2, ShieldAlert, Zap, Repeat } from "lucide-react";
import { cn } from "../lib/utils";
import { MindMap } from "../components/MindMap";
import ReactMarkdown from "react-markdown";
import { useAuth } from "../contexts/AuthContext";
import { collection, getDocs, doc, getDoc } from "firebase/firestore";
import { db } from "../lib/firebase";

interface StudyProps {
  selectedExam: ExamType;
  selectedLanguage: Language;
  onLanguageChange?: (lang: Language) => void;
}

export function Study({ selectedExam, selectedLanguage, onLanguageChange }: StudyProps) {
  const { topicId } = useParams();
  const { role } = useAuth();
  
  const [topics, setTopics] = useState<Topic[]>([]);
  const [selectedTopic, setSelectedTopic] = useState<Topic | null>(null);
  const [topicsLoading, setTopicsLoading] = useState(true);
  
  const [activeTab, setActiveTab] = useState<"doc" | "info" | "mind" | "flash">("doc");
  const [videoLoadError, setVideoLoadError] = useState<string | null>(null);

  const [usingFallback, setUsingFallback] = useState(false);
  const [inlineUploadProgress, setInlineUploadProgress] = useState(0);
  const [inlineUploading, setInlineUploading] = useState(false);
  const [inlineUploadError, setInlineUploadError] = useState<string | null>(null);

  const getFallbackVideoId = (topic: Topic | null) => {
    const title = (topic?.title || "").toLowerCase();
    if (title.includes("parliament") || title.includes("legislature")) {
      return "FmS_3Uv7S98";
    }
    if (title.includes("judiciary") || title.includes("court") || title.includes("judge")) {
      return "03z63_97rO4";
    }
    if (title.includes("panchayat") || title.includes("local governance") || title.includes("rural")) {
      return "iA1NfJ6PzYg";
    }
    return "FmS_3Uv7S98";
  };

  const fallbackVideoId = getFallbackVideoId(selectedTopic);

  const handleInlineUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !selectedTopic) return;

    setInlineUploading(true);
    setInlineUploadProgress(0);
    setInlineUploadError(null);

    const formData = new FormData();
    formData.append("file", file);

    try {
      const responseUrl = await new Promise<string>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open("POST", "/api/upload-local", true);

        xhr.upload.onprogress = (e) => {
          if (e.lengthComputable) {
            const progress = Math.round((e.loaded / e.total) * 100);
            setInlineUploadProgress(progress);
          }
        };

        xhr.onload = () => {
          if (xhr.status === 200) {
            try {
              const res = JSON.parse(xhr.responseText);
              if (res.url) {
                resolve(res.url);
              } else {
                reject(new Error("Upload response is missing source URL."));
              }
            } catch {
              reject(new Error("Failed to parse server upload response."));
            }
          } else {
            reject(new Error(`Server upload finished with status code ${xhr.status}`));
          }
        };

        xhr.onerror = () => {
          reject(new Error("Network connection lost during file transmission."));
        };

        xhr.send(formData);
      });

      // Update Firestore document with new video URL
      const { updateDoc, doc } = await import("firebase/firestore");
      const docRef = doc(db, "topics", selectedTopic.id);
      await updateDoc(docRef, {
        videoUrl: responseUrl,
        hasDocumentary: true,
        updatedAt: new Date()
      });

      // Update selected topic state
      setSelectedTopic(prev => prev ? { ...prev, videoUrl: responseUrl } : null);
      setVideoLoadError(null);
      setUsingFallback(false);
    } catch (err: any) {
      console.error("Inline upload failed:", err);
      setInlineUploadError(err.message || "An unexpected upload error occurred.");
    } finally {
      setInlineUploading(false);
    }
  };

  // Clear video load errors and statuses upon changing topics
  useEffect(() => {
    setVideoLoadError(null);
    setUsingFallback(false);
    setInlineUploadError(null);
  }, [selectedTopic?.id]);

  // Flashcards state
  const [currentFlashcard, setCurrentFlashcard] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  const [searchTerm, setSearchTerm] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");

  // Fetch topics from Firestore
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
        
        // Find if we should set or translate active selectedTopic
        let currentActiveTopic = selectedTopic;
        if (topicId) {
          currentActiveTopic = fetchedTopics.find(t => t.id === topicId) || selectedTopic;
        }

        if (currentActiveTopic) {
          let pairedTopic: Topic | undefined;
          if (selectedLanguage === "Telugu") {
            pairedTopic = fetchedTopics.find(other => 
              other.language === "Telugu" && 
              (other.id === currentActiveTopic!.id + "-te" || other.title.toLowerCase().trim() === currentActiveTopic!.title.toLowerCase().trim())
            );
          } else {
            pairedTopic = fetchedTopics.find(other => 
              (other.language === "English" || !other.language) && 
              (other.id === currentActiveTopic!.id.replace("-te", "") || other.title.toLowerCase().trim() === currentActiveTopic!.title.toLowerCase().trim())
            );
          }
          setSelectedTopic(pairedTopic || currentActiveTopic);
        }
      } catch (e) {
        console.error("Error fetching topics:", e);
      } finally {
        setTopicsLoading(false);
      }
    };
    loadTopics();
  }, [topicId, selectedExam, selectedLanguage]);

  // Content States
  const [mindMapData, setMindMapData] = useState(null);
  const [mindMapLoading, setMindMapLoading] = useState(false);
  const [script, setScript] = useState("");
  const [scriptLoading, setScriptLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (selectedTopic && activeTab === "mind" && !mindMapData) {
      loadMindMap();
    }
  }, [selectedTopic, activeTab]);

  const loadMindMap = async () => {
    if (!selectedTopic) return;
    setMindMapLoading(true);
    try {
      const res = await fetch("/api/topic-breakdown", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic: selectedTopic.title })
      });
      const data = await res.json();
      setMindMapData(data);
    } catch (e) {
      console.error(e);
    } finally {
      setMindMapLoading(false);
    }
  };

  const generateScript = async () => {
    if (!selectedTopic) return;
    setScriptLoading(true);
    setScript("");
    try {
      const res = await fetch("/api/generate-script", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic: selectedTopic.title, language: selectedLanguage })
      });
      const data = await res.json();
      setScript(data.script);
    } catch (e) {
      console.error(e);
    } finally {
      setScriptLoading(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(script);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const tabs = [
    { id: "doc", label: "Documentary", icon: Play, show: selectedTopic?.hasDocumentary },
    { id: "info", label: "Infographics", icon: ImageIcon, show: selectedTopic?.hasInfographic },
    { id: "mind", label: "Mind Map", icon: MapIcon, show: selectedTopic?.hasMindMap },
    { id: "flash", label: "Flashcards", icon: Zap, show: selectedTopic?.hasFlashcards },
  ];

  if (topicsLoading && !selectedTopic) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-4">
        <Loader2 className="w-10 h-10 animate-spin text-black" />
        <p className="font-bold text-[#868E96]">Accessing Library...</p>
      </div>
    );
  }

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
      <div className="space-y-10">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <h1 className="text-4xl font-bold tracking-tight">Browse Topics</h1>
            <p className="text-sm font-bold text-[#868E96] uppercase tracking-wider mt-1">{topics.length} Available in current view</p>
          </div>
          <div className="flex flex-col sm:flex-row items-center gap-4 w-full md:w-auto">
            <div className="flex bg-[#E9ECEF]/50 p-1.5 rounded-xl border border-[#E9ECEF] w-full sm:w-auto">
              {(["English", "Telugu"] as Language[]).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => onLanguageChange?.(lang)}
                  className={cn(
                    "flex-1 sm:flex-none px-4 py-2 text-[10px] font-bold uppercase tracking-widest rounded-lg transition-all",
                    selectedLanguage === lang ? "bg-black text-white shadow-sm" : "text-[#495057] hover:text-black"
                  )}
                >
                  {lang}
                </button>
              ))}
            </div>
            <input 
              type="text"
              placeholder="Search library topics..."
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

        {displayedTopics.length === 0 ? (
          <div className="p-16 text-center bg-white border border-[#E9ECEF] rounded-[3rem]">
            <p className="font-bold text-[#ADB5BD]">No matching topics found.</p>
            <p className="text-xs text-[#ADB5BD] uppercase mt-1">Try adjusting your filters or search terms.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-6">
            {displayedTopics.map(topic => (
              <motion.div
                key={topic.id}
                whileHover={{ scale: 1.02 }}
                className="bg-white p-8 rounded-[2rem] border border-[#E9ECEF] flex flex-col justify-between"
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
                  <h3 className="text-2xl font-bold mt-2 mb-4 tracking-tight">{topic.title}</h3>
                  <p className="text-[#495057] text-sm leading-relaxed mb-8">{topic.description}</p>
                </div>
                <button
                  onClick={() => setSelectedTopic(topic)}
                  className="w-full bg-black text-white px-6 py-4 rounded-xl font-bold text-sm hover:bg-black/90 transition-all flex items-center justify-center gap-2"
                >
                  Enter Study Room <ArrowRight className="w-4 h-4" />
                </button>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <button 
            onClick={() => setSelectedTopic(null)}
            className="text-xs font-bold text-[#868E96] uppercase tracking-widest mb-2 flex items-center gap-1 hover:text-black"
          >
            <ChevronLeft className="w-3 h-3" /> Back to Library
          </button>
          <h1 className="text-4xl font-bold tracking-tight">{selectedTopic.title}</h1>
        </div>
        
        {/* Toggle inside study room header */}
        <div className="flex bg-[#E9ECEF]/50 p-1.5 rounded-xl border border-[#E9ECEF]">
          {(["English", "Telugu"] as Language[]).map((lang) => (
            <button
              key={lang}
              type="button"
              onClick={() => onLanguageChange?.(lang)}
              className={cn(
                "px-4 py-2 text-[10px] font-bold uppercase tracking-widest rounded-lg transition-all",
                selectedLanguage === lang ? "bg-black text-white shadow-sm" : "text-[#495057] hover:text-black"
              )}
            >
              {lang}
            </button>
          ))}
        </div>
      </div>

      <div className="flex border-b border-[#E9ECEF]">
        {tabs.map(tab => tab.show && (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={cn(
              "px-8 py-4 text-sm font-bold tracking-tight transition-all relative",
              activeTab === tab.id ? "text-black" : "text-[#ADB5BD] hover:text-[#495057]"
            )}
          >
            <div className="flex items-center gap-2">
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </div>
            {activeTab === tab.id && (
              <motion.div 
                layoutId="study-tab"
                className="absolute bottom-0 left-0 right-0 h-0.5 bg-black"
              />
            )}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          className="min-h-[500px]"
        >
          {activeTab === "doc" && (
            <div className="space-y-8">
              <div className="aspect-video bg-black rounded-[2.5rem] overflow-hidden relative group cursor-pointer shadow-2xl">
                {selectedTopic.videoUrl && !usingFallback ? (
                  !(selectedTopic.videoUrl.includes("youtube.com") || selectedTopic.videoUrl.includes("youtu.be") || selectedTopic.videoUrl.length === 11) ? (
                    <div className="relative w-full h-full bg-black flex flex-col justify-between">
                      {videoLoadError ? (
                        <div className="absolute inset-0 bg-neutral-950/95 flex flex-col items-center justify-center p-6 text-center z-10">
                          <ShieldAlert className="w-12 h-12 text-red-500 mb-4 animate-pulse" />
                          <h4 className="text-white text-lg font-bold mb-2">Streaming/Playback Assistance</h4>
                          <p className="text-neutral-300 text-xs max-w-md mb-4 leading-relaxed">
                            {videoLoadError}
                          </p>
                          {selectedTopic.videoUrl?.startsWith("/uploads/") && (
                            <p className="text-amber-400 text-[11px] max-w-sm mb-6 leading-relaxed font-medium">
                              Note: Local uploads are stored on an ephemeral container drive. 
                              Upon container recycle or compilation, files are reset. Let's redirect to a fallback or re-upload.
                            </p>
                          )}
                          <div className="flex flex-wrap gap-3 items-center justify-center max-w-lg">
                            <button
                              onClick={() => {
                                setVideoLoadError(null);
                                const v = document.getElementById("doc-video-player") as HTMLVideoElement;
                                if (v) { v.load(); v.play().catch(() => {}); }
                              }}
                              className="px-5 py-2 rounded-full bg-white text-black hover:bg-neutral-100 font-semibold text-xs transition duration-200"
                            >
                              Retry Playback
                            </button>
                            <button
                              onClick={() => {
                                setUsingFallback(true);
                                setVideoLoadError(null);
                              }}
                              className="px-5 py-2 rounded-full bg-amber-500 hover:bg-amber-600 text-black font-semibold text-xs transition duration-200 inline-flex items-center gap-1.5"
                            >
                              Play Fallback Documentary 🎥
                            </button>

                            {role === "admin" && (
                              <div className="relative">
                                <input
                                  type="file"
                                  id="inline-video-reupload-input"
                                  accept="video/*"
                                  className="hidden"
                                  onChange={handleInlineUpload}
                                  disabled={inlineUploading}
                                />
                                <label
                                  htmlFor="inline-video-reupload-input"
                                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-full font-semibold text-xs transition duration-200 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                                >
                                  {inlineUploading ? `Uploading ${inlineUploadProgress}%...` : "Re-upload Video file 📤"}
                                </label>
                              </div>
                            )}
                          </div>
                          {inlineUploadError && (
                            <p className="text-red-500 text-xs mt-3 bg-red-950/40 border border-red-500/20 px-3 py-1 rounded">{inlineUploadError}</p>
                          )}
                        </div>
                      ) : null}
                      <video
                        id="doc-video-player"
                        className="w-full h-full object-contain"
                        src={selectedTopic.videoUrl}
                        controls
                        playsInline
                        onError={(e) => {
                          console.error("Local video player loading failed:", e);
                          const errCode = e.currentTarget.error?.code;
                          let explanation = "The browser failed to stream or process this media file.";
                          if (errCode === 1) explanation = "Video download process aborted.";
                          if (errCode === 2) explanation = "Network connection interrupted while downloading the video stream.";
                          if (errCode === 3) explanation = "Video decoding issue. Your browser/OS codec doesn't support playing back this specific MP4 file format.";
                          if (errCode === 4) explanation = "Media file was not found under the path " + selectedTopic.videoUrl + " on the server.";
                          setVideoLoadError(explanation);
                        }}
                      />
                      <div className="absolute bottom-4 right-4 z-10 pointer-events-auto flex items-center gap-2">
                        {role === "admin" && (
                          <div className="relative">
                            <input
                              type="file"
                              id="corner-video-reupload-input"
                              accept="video/*"
                              className="hidden"
                              onChange={handleInlineUpload}
                              disabled={inlineUploading}
                            />
                            <label
                              htmlFor="corner-video-reupload-input"
                              className="px-3 py-1.5 bg-blue-600/80 hover:bg-blue-700/90 text-white border border-blue-500/30 rounded-lg text-xs font-medium cursor-pointer transition duration-200 inline-flex items-center gap-1.5 backdrop-blur-sm shadow"
                            >
                              {inlineUploading ? `Uploading ${inlineUploadProgress}%...` : "Re-upload 📤"}
                            </label>
                          </div>
                        )}
                        <a
                          href={selectedTopic.videoUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="px-3 py-1.5 bg-black/60 hover:bg-black/90 text-white border border-white/20 rounded-lg text-xs font-medium transition duration-200 inline-flex items-center gap-1.5 backdrop-blur-sm shadow"
                        >
                          Open in New Tab ↗
                        </a>
                      </div>
                    </div>
                  ) : (
                    <iframe
                      className="w-full h-full"
                      src={`https://www.youtube.com/embed/${selectedTopic.videoUrl.split('v=')[1] || selectedTopic.videoUrl}`}
                      title="Curated Documentary"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  )
                ) : (
                  usingFallback ? (
                    <div className="relative w-full h-full bg-black">
                      <iframe
                        className="w-full h-full"
                        src={`https://www.youtube.com/embed/${fallbackVideoId}`}
                        title="Curated Fallback Documentary"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                      <div className="absolute top-14 right-4 z-20 max-w-sm bg-black/80 backdrop-blur-md border border-amber-500/30 rounded-xl p-3 shadow-lg">
                        <p className="text-[10px] font-bold text-amber-400 uppercase tracking-widest mb-1 flex items-center gap-1">
                          <Zap className="w-3 h-3 animate-pulse text-amber-400" /> Ephemeral File Cleaned Up
                        </p>
                        <p className="text-white text-[10px] leading-relaxed">
                          Since the custom movie file was recycled during container reboot, we loaded a fallback documentary on Parliament.
                        </p>
                        {role === "admin" && (
                          <div className="mt-2 pt-2 border-t border-white/10 flex flex-col gap-1.5">
                            <input
                              type="file"
                              id="inline-fallback-reupload-input"
                              accept="video/*"
                              className="hidden"
                              onChange={handleInlineUpload}
                              disabled={inlineUploading}
                            />
                            <label
                              htmlFor="inline-fallback-reupload-input"
                              className="bg-blue-600 hover:bg-blue-700 text-white px-2.5 py-1 text-center rounded text-[9px] font-bold tracking-tight uppercase cursor-pointer block"
                            >
                              {inlineUploading ? `Uploading ${inlineUploadProgress}%...` : "Re-upload Original Video 📤"}
                            </label>
                            {inlineUploadError && <p className="text-red-500 text-[8px]">{inlineUploadError}</p>}
                          </div>
                        )}
                      </div>
                    </div>
                  ) : (
                    <>
                      <img 
                        src={`https://images.unsplash.com/photo-1541339907198-e08756ebafe3?auto=format&fit=crop&q=80&w=1200`} 
                        className="w-full h-full object-cover opacity-60 transition-transform duration-700 group-hover:scale-105"
                        alt="Documentation"
                      />
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="w-24 h-24 bg-white rounded-full flex items-center justify-center shadow-2xl group-hover:scale-110 transition-transform">
                          <Play className="w-10 h-10 text-black ml-1" />
                        </div>
                      </div>
                    </>
                  )
                )}
                <div className="absolute top-10 left-10">
                   <div className="bg-white/20 backdrop-blur-xl px-4 py-2 rounded-full border border-white/10 flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-red-500" />
                      <span className="text-white text-[10px] font-bold uppercase tracking-widest">Documentary Stream</span>
                   </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
                <div className="md:col-span-2 space-y-10">
                  <div className="bg-white p-10 rounded-[2.5rem] border border-[#E9ECEF] space-y-6">
                    <div className="flex items-center justify-between">
                      <h2 className="text-2xl font-bold tracking-tight">AI Docu-Script</h2>
                      {role === "admin" ? (
                        <button 
                          onClick={generateScript}
                          disabled={scriptLoading}
                          className="flex items-center gap-2 bg-black text-white px-5 py-2.5 rounded-full text-xs font-bold hover:bg-black/80 transition-all disabled:opacity-50"
                        >
                          {scriptLoading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
                          {script ? "Re-generate Script" : "Generate Vox Script"}
                        </button>
                      ) : (
                        <div className="flex items-center gap-2 text-[#ADB5BD]">
                          <ShieldAlert className="w-3 h-3" />
                          <span className="text-[10px] font-bold uppercase tracking-widest">Admin Curated Content</span>
                        </div>
                      )}
                    </div>

                    <div className="bg-[#F8F9FA] rounded-2xl p-8 min-h-[300px] relative">
                      {scriptLoading ? (
                        <div className="absolute inset-0 flex items-center justify-center">
                           <p className="text-sm font-bold text-[#ADB5BD] animate-pulse">Drafting "Vox-style" script in {selectedLanguage}...</p>
                        </div>
                      ) : script ? (
                        <div className="space-y-6">
                          <div className="flex justify-end">
                            <button 
                              onClick={handleCopy}
                              className="text-[10px] font-bold uppercase tracking-widest flex items-center gap-1.5 text-[#868E96] hover:text-black transition-colors"
                            >
                              {copied ? <Check className="w-3 h-3 text-green-500" /> : <Copy className="w-3 h-3" />}
                              {copied ? "Copied" : "Copy for NotebookLM"}
                            </button>
                          </div>
                          <div className="prose prose-slate prose-sm max-w-none">
                            <ReactMarkdown>{script}</ReactMarkdown>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center justify-center gap-4 py-20 text-center">
                          <div className="w-16 h-16 bg-[#E9ECEF] rounded-full flex items-center justify-center">
                            <FileText className="w-8 h-8 text-[#ADB5BD]" />
                          </div>
                          <div>
                            <p className="font-bold text-[#495057]">No script generated yet</p>
                            <p className="text-xs text-[#868E96] max-w-[200px] mx-auto mt-1">Get an AI-curated script optimized for documentary-style learning.</p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="space-y-6">
                  <div className="bg-white p-8 rounded-[2rem] border border-[#E9ECEF]">
                    <h3 className="font-bold mb-6 flex items-center gap-2">
                      <FileText className="w-4 h-4" /> Study Materials
                    </h3>
                    <div className="space-y-3">
                      {(selectedTopic.studyMaterials && selectedTopic.studyMaterials.length > 0) ? (
                        selectedTopic.studyMaterials.map((f, i) => (
                           <a 
                             key={i} 
                             href={f.url} 
                             target="_blank" 
                             rel="noopener noreferrer"
                             className="w-full text-left p-4 bg-[#F8F9FA] rounded-xl border border-transparent hover:border-black transition-all text-[11px] font-bold flex items-center justify-between group"
                           >
                              <span>{f.name}</span>
                              <ArrowRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-all" />
                           </a>
                        ))
                      ) : (
                        ["Lecture Notes.pdf", "Key Dates.xlsx", "Regional Statistics.pdf"].map(f => (
                          <button key={f} className="w-full text-left p-4 bg-[#F8F9FA] rounded-xl border border-transparent hover:border-black transition-all text-[11px] font-bold flex items-center justify-between group">
                            {f}
                            <ArrowRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-all" />
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                  
                  <div className="bg-black p-8 rounded-[2rem] text-white">
                    <p className="text-[10px] font-bold uppercase tracking-widest opacity-50 mb-2">Pro Tip</p>
                    <p className="text-sm font-medium leading-relaxed">Use the script with NotebookLM to generate your own personalized study companion pods.</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === "info" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
              {(selectedTopic.infographicUrls && selectedTopic.infographicUrls.length > 0) ? (
                selectedTopic.infographicUrls.map((url, i) => (
                  <div key={i} className="bg-white p-6 rounded-[2.5rem] border border-[#E9ECEF] overflow-hidden group hover:border-black transition-all shadow-sm hover:shadow-xl hover:shadow-black/5">
                    <div className="aspect-[4/5] bg-[#F1F3F5] rounded-[1.5rem] mb-6 relative overflow-hidden">
                      <img 
                        src={url}
                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                        alt="Infographic"
                      />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                         <button className="bg-white text-black px-6 py-3 rounded-full font-bold text-sm">Expand Graphic</button>
                      </div>
                    </div>
                    <div className="px-2">
                      <div className="flex items-center gap-2 mb-2">
                         <span className="text-[10px] font-bold text-white bg-black px-2 py-0.5 rounded uppercase">Graphic {i+1}</span>
                         <span className="text-[10px] font-bold text-[#868E96] uppercase tracking-widest">Infographic Analysis</span>
                      </div>
                      <h4 className="text-xl font-bold tracking-tight mb-2">Curated Visual Data</h4>
                      <p className="text-sm text-[#495057] leading-relaxed">Detailed analysis for {selectedTopic.title}.</p>
                    </div>
                  </div>
                ))
              ) : (
                [1, 2, 3, 4].map(i => (
                  <div key={i} className="bg-white p-6 rounded-[2.5rem] border border-[#E9ECEF] overflow-hidden group hover:border-black transition-all shadow-sm hover:shadow-xl hover:shadow-black/5">
                    <div className="aspect-[4/5] bg-[#F1F3F5] rounded-[1.5rem] mb-6 relative overflow-hidden">
                      <img 
                        src={`https://images.unsplash.com/photo-1557804506-669a67965ba0?auto=format&fit=crop&q=80&w=600`}
                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                        alt="Infographic"
                      />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                         <button className="bg-white text-black px-6 py-3 rounded-full font-bold text-sm">Expand Graphic</button>
                      </div>
                    </div>
                    <div className="px-2">
                      <div className="flex items-center gap-2 mb-2">
                         <span className="text-[10px] font-bold text-white bg-black px-2 py-0.5 rounded uppercase">Graphic {i}</span>
                         <span className="text-[10px] font-bold text-[#868E96] uppercase tracking-widest">Infographic Analysis</span>
                      </div>
                      <h4 className="text-xl font-bold tracking-tight mb-2">Detailed Socio-Economic Framework Visualized</h4>
                      <p className="text-sm text-[#495057] leading-relaxed">A specialized breakdown for {selectedTopic.title}, focusing on recurring exam patterns.</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === "mind" && (
            <MindMap data={mindMapData} loading={mindMapLoading} />
          )}

          {activeTab === "flash" && (
            <div className="flex flex-col items-center justify-center space-y-12 py-10">
              <div className="text-center space-y-2">
                <p className="text-[10px] font-bold text-blue-500 uppercase tracking-[0.2em]">Active Recall Session</p>
                <h3 className="text-3xl font-bold tracking-tight">Rapid Mastery Flashcards</h3>
                <p className="text-sm text-[#868E96]">{selectedTopic.flashcards?.length || 0} cards in this set</p>
              </div>

              {selectedTopic.flashcards && selectedTopic.flashcards.length > 0 ? (
                <div className="w-full max-w-xl perspective-1000">
                  <motion.div
                    className="relative w-full h-80 cursor-pointer preserve-3d"
                    animate={{ rotateY: isFlipped ? 180 : 0 }}
                    transition={{ duration: 0.6, type: "spring", stiffness: 260, damping: 20 }}
                    onClick={() => setIsFlipped(!isFlipped)}
                  >
                    {/* Front */}
                    <div className="absolute inset-0 bg-white rounded-[2.5rem] border-2 border-[#E9ECEF] flex flex-col items-center justify-center p-12 text-center backface-hidden shadow-sm">
                      <div className="absolute top-8 left-8 flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-blue-500" />
                        <span className="text-[8px] font-bold uppercase tracking-widest text-[#ADB5BD]">Question</span>
                      </div>
                      <p className="text-xl font-bold leading-relaxed">{selectedTopic.flashcards[currentFlashcard].front}</p>
                      <div className="absolute bottom-8 text-[10px] font-bold text-[#ADB5BD] uppercase tracking-widest flex items-center gap-2">
                        <Repeat className="w-3 h-3" /> Tap to flip
                      </div>
                    </div>

                    {/* Back */}
                    <div 
                      className="absolute inset-0 bg-black rounded-[2.5rem] flex flex-col items-center justify-center p-12 text-center backface-hidden shadow-2xl"
                      style={{ transform: "rotateY(180deg)" }}
                    >
                      <div className="absolute top-8 left-8 flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-green-500" />
                        <span className="text-[8px] font-bold uppercase tracking-widest text-white/40">Answer</span>
                      </div>
                      <p className="text-xl font-bold leading-relaxed text-white">{selectedTopic.flashcards[currentFlashcard].back}</p>
                      <div className="absolute bottom-8 text-[10px] font-bold text-white/40 uppercase tracking-widest flex items-center gap-2">
                        <Repeat className="w-3 h-3" /> Tap to reveal question
                      </div>
                    </div>
                  </motion.div>

                  <div className="flex items-center justify-between mt-10 w-full">
                    <button 
                      onClick={() => {
                        setIsFlipped(false);
                        setCurrentFlashcard(prev => Math.max(0, prev - 1));
                      }}
                      disabled={currentFlashcard === 0}
                      className="group flex items-center gap-3 px-6 py-4 bg-[#F1F3F5] rounded-2xl hover:bg-[#E9ECEF] transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                    >
                      <ChevronLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
                      <span className="text-sm font-bold">Previous</span>
                    </button>
                    
                    <div className="text-xs font-bold text-[#ADB5BD] uppercase tracking-widest">
                      {currentFlashcard + 1} / {selectedTopic.flashcards.length}
                    </div>

                    <button 
                      onClick={() => {
                        setIsFlipped(false);
                        setCurrentFlashcard(prev => Math.min((selectedTopic.flashcards?.length || 1) - 1, prev + 1));
                      }}
                      disabled={currentFlashcard === selectedTopic.flashcards.length - 1}
                      className="group flex items-center gap-3 px-6 py-4 bg-black text-white rounded-2xl hover:bg-black/90 transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                    >
                      <span className="text-sm font-bold">Next</span>
                      <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                    </button>
                  </div>
                </div>
              ) : (
                <div className="p-12 text-center bg-[#F1F3F5] rounded-[3rem] w-full max-w-xl">
                  <Zap className="w-12 h-12 text-[#ADB5BD] mx-auto mb-4" />
                  <p className="font-bold text-[#ADB5BD]">No flashcards available for this topic.</p>
                </div>
              )}
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
