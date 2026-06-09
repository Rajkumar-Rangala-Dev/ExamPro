import { useState, useEffect } from "react";
import { collection, getDocs, addDoc, serverTimestamp, query, orderBy, updateDoc, doc, deleteDoc, setDoc, getDoc } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL, uploadBytesResumable } from "firebase/storage";
import { db, storage } from "../lib/firebase";
import { TOPICS as INITIAL_TOPICS } from "../constants";
import { motion, AnimatePresence } from "motion/react";
import { Users, BookOpen, Plus, Loader2, Database, Check, X, Edit2, Trash2, Video, FileUp, Upload } from "lucide-react";
import { Topic } from "../types";
import { cn } from "../lib/utils";

export function AdminDashboard() {
  const [users, setUsers] = useState<any[]>([]);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [bootstrapping, setBootstrapping] = useState(false);
  const [activeFilter, setActiveFilter] = useState<"All" | "Group 1" | "Group 2" | "Group 3">("All");
  const [searchTerm, setSearchTerm] = useState("");
  const [uploading, setUploading] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [currentUploadTask, setCurrentUploadTask] = useState<any>(null);
  const [saveStatus, setSaveStatus] = useState<{ type: 'success' | 'error' | null, message: string | null }>({ type: null, message: null });
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadStatusText, setUploadStatusText] = useState<string | null>(null);
  const [showTroubleshooting, setShowTroubleshooting] = useState(false);

  // Form State
  const [showForm, setShowForm] = useState(false);
  const [editingTopic, setEditingTopic] = useState<Topic | null>(null);
  const [formTopic, setFormTopic] = useState<Partial<Topic>>({
    title: "",
    description: "",
    category: "General Studies",
    language: "English",
    examTypes: ["Group 1"],
    videoUrl: "",
    infographicUrls: [],
    flashcards: [],
    studyMaterials: [],
    hasDocumentary: true,
    hasInfographic: true,
    hasMindMap: true,
    hasFlashcards: false
  });

  const [studyMaterialsText, setStudyMaterialsText] = useState("");
  const [flashcardsText, setFlashcardsText] = useState("");

  useEffect(() => {
    if (formTopic.studyMaterials) {
      const formatted = formTopic.studyMaterials.map(m => `${m.name} | ${m.url}`).join('\n');
      const currentLines = studyMaterialsText.split('\n').filter(l => l.includes('|'));
      if (currentLines.length !== formTopic.studyMaterials.length) {
        setStudyMaterialsText(formatted);
      }
    } else {
      setStudyMaterialsText("");
    }
  }, [formTopic.studyMaterials]);

  useEffect(() => {
    if (formTopic.flashcards) {
      const formatted = formTopic.flashcards.map(f => `${f.front} | ${f.back}`).join('\n');
      const currentLines = flashcardsText.split('\n').filter(l => l.includes('|'));
      if (currentLines.length !== formTopic.flashcards.length) {
        setFlashcardsText(formatted);
      }
    } else {
      setFlashcardsText("");
    }
  }, [formTopic.flashcards]);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const usersSnap = await getDocs(collection(db, "users"));
      setUsers(usersSnap.docs.map(d => ({ ...d.data(), id: d.id })));

      const topicsSnap = await getDocs(query(collection(db, "topics"), orderBy("title")));
      setTopics(topicsSnap.docs.map(d => ({ ...d.data(), id: d.id } as Topic)));
    } catch (e: any) {
      console.error(e);
      setError(e.message || "Failed to fetch administrative data.");
    } finally {
      setLoading(false);
    }
  };

  const handleCancelUpload = () => {
    if (currentUploadTask) {
      try {
        currentUploadTask.cancel();
      } catch (e) {
        console.error("Cancel failed", e);
      }
      setCurrentUploadTask(null);
      setUploading(null);
      setUploadProgress(0);
    }
  };

  const extractYouTubeId = (url: string) => {
    if (!url) return "";
    if (url.length === 11) return url;
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
    const match = url.match(regExp);
    return (match && match[2].length === 11) ? match[2] : url;
  };

  const handleFileUpload = async (file: File, type: string) => {
    setUploading(type);
    setUploadProgress(0);
    setUploadError(null);
    
    const CHUNK_SIZE = 5 * 1024 * 1024; // 5MB chunks (guarantees passing below Cloud Run 32MB single post payload proxy limits)
    const isLargeFile = file.size > CHUNK_SIZE;
    
    if (isLargeFile) {
      setUploadStatusText(`Initiating segmented split-upload (${Math.ceil(file.size / CHUNK_SIZE)} parts)...`);
    } else {
      setUploadStatusText("Initiating server-side upload...");
    }

    try {
      if (isLargeFile) {
        const totalChunks = Math.ceil(file.size / CHUNK_SIZE);
        const uploadId = `upload_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
        let finalUrl: string | null = null;

        for (let chunkIndex = 0; chunkIndex < totalChunks; chunkIndex++) {
          const start = chunkIndex * CHUNK_SIZE;
          const end = Math.min(start + CHUNK_SIZE, file.size);
          const chunk = file.slice(start, end);

          const formData = new FormData();
          formData.append("file", chunk, file.name);
          formData.append("originalName", file.name);
          formData.append("chunkIndex", chunkIndex.toString());
          formData.append("totalChunks", totalChunks.toString());
          formData.append("uploadId", uploadId);

          const progressOffset = (chunkIndex / totalChunks) * 100;
          const progressStep = 100 / totalChunks;

          const responseUrl = await new Promise<string | null>((resolveChunk, rejectChunk) => {
            const xhr = new XMLHttpRequest();
            xhr.open("POST", "/api/upload-chunk", true);

            xhr.upload.onprogress = (event) => {
              if (event.lengthComputable) {
                const chunkPercent = (event.loaded / event.total) * progressStep;
                const totalPercent = Math.round(progressOffset + chunkPercent);
                setUploadProgress(totalPercent);
                setUploadStatusText(`Uploading: Part ${chunkIndex + 1}/${totalChunks} (${totalPercent}%)`);
              }
            };

            xhr.onload = () => {
              if (xhr.status === 200) {
                try {
                  const res = JSON.parse(xhr.responseText);
                  if (res.url) {
                    resolveChunk(res.url); // Merged URL returned
                  } else {
                    resolveChunk("chunk_received");
                  }
                } catch (e) {
                  rejectChunk(new Error("Failed to parse chunk upload response."));
                }
              } else {
                rejectChunk(new Error(`Chunk upload failed with server status: ${xhr.status}`));
              }
            };

            xhr.onerror = () => {
              rejectChunk(new Error("Network connection interrupted during chunk upload."));
            };

            xhr.send(formData);
          });

          if (responseUrl && responseUrl !== "chunk_received") {
            finalUrl = responseUrl;
            break; // Merged file URL has been returned successfully!
          }
        }

        if (finalUrl) {
          setUploading(null);
          setUploadProgress(0);
          setUploadStatusText(null);
          setUploadError(null);
          return finalUrl;
        } else {
          throw new Error("Local chunking server merged the segments but failed to return a persistent URL.");
        }
      } else {
        // Standard small file local upload (automatically synced to GCS on server-side if configuration is set, bypassing browser CORS!)
        const formData = new FormData();
        formData.append("file", file);

        const localUrl = await new Promise<string | null>((resolve, reject) => {
          const xhr = new XMLHttpRequest();
          xhr.open("POST", "/api/upload-local", true);

          xhr.upload.onprogress = (event) => {
            if (event.lengthComputable) {
              const progress = (event.loaded / event.total) * 100;
              setUploadProgress(Math.round(progress));
              setUploadStatusText(`Uploading: ${Math.round(progress)}%`);
            }
          };

          xhr.onload = () => {
            if (xhr.status === 200) {
              try {
                const res = JSON.parse(xhr.responseText);
                console.log("Local upload complete:", res.url);
                resolve(res.url);
              } catch (e) {
                console.error("Local upload parsing error:", e);
                reject(new Error("The server accepted the file, but returned an invalid JSON response structure."));
              }
            } else {
              console.error("Local upload failed with status:", xhr.status);
              let serverErrMsg = "Server returned failure status code.";
              try {
                const res = JSON.parse(xhr.responseText);
                if (res.error) serverErrMsg = res.error;
              } catch {}
              reject(new Error(`Server error (${xhr.status}): ${serverErrMsg}`));
            }
          };

          xhr.onerror = () => {
            console.error("Local upload network interface error");
            reject(new Error("A network error occurred. Please check if your connection is active or if the server is offline."));
          };

          xhr.send(formData);
        });

        if (localUrl) {
          setUploading(null);
          setUploadProgress(0);
          setUploadStatusText(null);
          setUploadError(null);
          return localUrl;
        }

        throw new Error("Direct server upload completed but did not yield a valid download URL.");
      }
    } catch (e: any) {
      console.warn("Primary API upload failed. Falling back to direct client-side GCS upload...", e);
      const serverErrorText = e?.message || "Internal server error during upload.";
      
      setUploadError(
        `Server-side upload failed: "${serverErrorText}"\n\n` +
        "Bypassing server: We are launching a secondary Direct Browser Storage Upload fallback directly to your GCS bucket...\n" +
        "⚠️ CRITICAL NOTE: If the progress indicator below remains STUCK at 0%, it is due to CORS restrictions or inactive Storage Rules. Click the 'Shield' guide below for exact setup commands, or paste a public YouTube link instead."
      );
      
      setUploadStatusText("Bypassing server... Starting direct browser-to-bucket upload...");
      setUploadProgress(0);

      try {
        const storageRef = ref(storage, `content/${Date.now()}_${file.name}`);
        const uploadTask = uploadBytesResumable(storageRef, file);
        setCurrentUploadTask(uploadTask);

        return await new Promise<string | null>((resolveFB) => {
          uploadTask.on(
            'state_changed',
            (snapshot) => {
              const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
              setUploadProgress(Math.round(progress));
              setUploadStatusText(`Uploading to Cloud Storage: ${Math.round(progress)}%`);
            },
            (errorFB: any) => {
              if (errorFB.code === 'storage/canceled') {
                console.log("Upload canceled by user");
                setUploadError("Upload canceled.");
              } else {
                console.error("Firebase direct client upload failed with error:", errorFB);
                setUploadError(
                  `Server-side upload failed with: "${serverErrorText}"\n\n` +
                  `And Direct Browser GCS upload failed with: "${errorFB.message}" (Code: ${errorFB.code})\n\n` +
                  "Recommendation: Please click the 'Shield' guide below to configure CORS rules, or paste a YouTube/host URL."
                );
              }
              setUploading(null);
              setCurrentUploadTask(null);
              setUploadStatusText(null);
              resolveFB(null);
            },
            async () => {
              try {
                const url = await getDownloadURL(uploadTask.snapshot.ref);
                setUploading(null);
                setCurrentUploadTask(null);
                setUploadProgress(0);
                setUploadStatusText(null);
                setUploadError(null);
                resolveFB(url);
              } catch (err) {
                console.error("Failed to get download url", err);
                setUploadError("Uploaded successfully to Cloud Storage but failed to retrieve the public URL.");
                setUploadStatusText(null);
                resolveFB(null);
              }
            }
          );
        });
      } catch (fbErr: any) {
        console.error("Firebase direct upload process failed", fbErr);
        setUploading(null);
        setUploadStatusText(null);
        setUploadError(
          `Server upload failed: "${serverErrorText}"\n\n` +
          `Direct bucket crash: "${fbErr.message || fbErr}"`
        );
        return null;
      }
    }
  };

  const handleCSVUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        const lines = text.split(/\r?\n/).filter(l => l.trim());
        
        const cards = lines.map(line => {
          // Priority 1: Check for Pipe (|) separator
          if (line.includes('|')) {
            const pipeIndex = line.indexOf('|');
            return {
              front: line.substring(0, pipeIndex).trim().replace(/^"|"$/g, '').trim(),
              back: line.substring(pipeIndex + 1).trim().replace(/^"|"$/g, '').trim()
            };
          }
          
          // Priority 2: Robust CSV parsing for 2 columns (handles commas inside quotes)
          const columns: string[] = [];
          let currentField = "";
          let inQuotes = false;
          
          for (let i = 0; i < line.length; i++) {
            const char = line[i];
            if (char === '"') {
              if (inQuotes && line[i + 1] === '"') {
                // Escaped quote
                currentField += '"';
                i++;
              } else {
                inQuotes = !inQuotes;
              }
            } else if (char === ',' && !inQuotes) {
              columns.push(currentField.trim());
              currentField = "";
            } else {
              currentField += char;
            }
          }
          columns.push(currentField.trim());
          
          if (columns.length >= 2) {
            return {
              front: columns[0].replace(/^"|"$/g, '').trim(),
              back: columns.slice(1).join(', ').replace(/^"|"$/g, '').trim()
            };
          }
          
          return null;
        }).filter((card): card is { front: string; back: string } => card !== null && !!card.front && !!card.back);
        
        if (cards.length === 0) {
          setSaveStatus({ type: 'error', message: "No valid flashcards found. Please use 'Question | Answer' format or a 2-column CSV." });
          return;
        }

        setFormTopic(prev => ({
          ...prev,
          flashcards: [...(prev.flashcards || []), ...cards],
          hasFlashcards: true
        }));
        
        setSaveStatus({ type: 'success', message: `Successfully imported ${cards.length} flashcards.` });
        setTimeout(() => setSaveStatus({ type: null, message: null }), 3000);
      } catch (err) {
        console.error("File Parse error", err);
        setSaveStatus({ type: 'error', message: "Failed to parse file." });
      } finally {
        e.target.value = '';
      }
    };
    reader.readAsText(file);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSaveTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveStatus({ type: null, message: null });
    
    if (!formTopic.title) {
      setSaveStatus({ type: 'error', message: "Title is required" });
      return;
    }

    setLoading(true);
    try {
      console.log("Attempting to save topic...", formTopic);
      // Remove id and clean up data
      const { id, ...dataToSave } = formTopic as any;
      
      // Ensure no undefined values and sanitize arrays
      const sanitizedData: any = {};
      Object.keys(dataToSave).forEach(key => {
        const val = dataToSave[key];
        if (val !== undefined && val !== null) {
          sanitizedData[key] = val;
        }
      });

      const finalData = { 
        ...sanitizedData, 
        updatedAt: serverTimestamp() 
      };

      if (editingTopic && editingTopic.id) {
        let targetId = editingTopic.id;
        
        // If the language was changed during editing, save to a different document ID 
        // to prevent overwriting other language data
        if (editingTopic.language !== formTopic.language) {
          if (formTopic.language === "Telugu") {
            if (!targetId.endsWith("-te")) {
              targetId = targetId + "-te";
            }
          } else {
            targetId = targetId.replace("-te", "");
          }
        }

        const docRef = doc(db, "topics", targetId);
        // Use setDoc with merge: true instead of updateDoc to avoid "No document to update" error
        await setDoc(docRef, finalData, { merge: true });

        // Bilingual synchronization: sync shared materials across language counterpart variations of the topic!
        try {
          const companionTopics = topics.filter(other => 
            other.id !== targetId && (
              other.id === targetId + "-te" || 
              other.id === targetId.replace("-te", "") ||
              other.title.toLowerCase().trim() === formTopic.title?.toLowerCase().trim()
            )
          );
          
          for (const companion of companionTopics) {
            console.log("Synchronizing study materials to counterpart topic:", companion.id);
            const companionRef = doc(db, "topics", companion.id);
            await setDoc(companionRef, {
              studyMaterials: finalData.studyMaterials || [],
              videoUrl: finalData.videoUrl || "",
              infographicUrls: finalData.infographicUrls || [],
              hasDocumentary: finalData.hasDocumentary !== undefined ? finalData.hasDocumentary : true,
              hasInfographic: finalData.hasInfographic !== undefined ? finalData.hasInfographic : true,
              hasMindMap: finalData.hasMindMap !== undefined ? finalData.hasMindMap : true,
              hasFlashcards: finalData.hasFlashcards !== undefined ? finalData.hasFlashcards : false,
              updatedAt: serverTimestamp()
            }, { merge: true });
          }
        } catch (syncErr) {
          console.error("Bilingual synchronization warning (non-fatal):", syncErr);
        }
      } else {
        await addDoc(collection(db, "topics"), finalData);
      }
      
      setSaveStatus({ type: 'success', message: "Topic saved successfully!" });
      
      // Keep success message visible for 2 seconds before closing
      setTimeout(async () => {
        setShowForm(false);
        setEditingTopic(null);
        setFormTopic({ 
          title: "", 
          description: "", 
          category: "General Studies", 
          language: "English",
          examTypes: ["Group 1"],
          videoUrl: "", 
          infographicUrls: [],
          flashcards: [],
          studyMaterials: [],
          hasDocumentary: true, 
          hasInfographic: true, 
          hasMindMap: true,
          hasFlashcards: false
        });
        setSaveStatus({ type: null, message: null });
        await fetchData();
      }, 1500);

    } catch (e: any) {
      console.error("Save error details:", e);
      setSaveStatus({ type: 'error', message: e.message || "Failed to save topic. Check console for details." });
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (topic: Topic) => {
    setEditingTopic(topic);
    setFormTopic(topic);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this topic?")) return;
    try {
      await deleteDoc(doc(db, "topics", id));
      await fetchData();
    } catch (e) {
      console.error(e);
    }
  };

  const bootstrapTopics = async () => {
    setBootstrapping(true);
    try {
      for (const t of INITIAL_TOPICS) {
        await setDoc(doc(db, "topics", t.id), {
          ...t,
          updatedAt: serverTimestamp()
        });
      }
      await fetchData();
    } catch (e: any) {
      console.error(e);
      setError(e.message || "Failed to bootstrap topics.");
    } finally {
      setBootstrapping(false);
    }
  };

  return (
    <div className="space-y-10">
      <header className="flex items-center justify-between">
        <div>
          <p className="text-sm font-bold text-[#868E96] uppercase tracking-widest mb-2">Internal Systems</p>
          <h1 className="text-4xl font-bold tracking-tight">Admin Control Center</h1>
        </div>
        <button 
          onClick={bootstrapTopics}
          disabled={bootstrapping}
          className="bg-black text-white px-6 py-3 rounded-2xl font-bold text-sm flex items-center gap-2 hover:bg-black/90 transition-all disabled:opacity-50"
        >
          {bootstrapping ? <Loader2 className="w-4 h-4 animate-spin" /> : <Database className="w-4 h-4" />}
          Sync Initial Topics
        </button>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
        {/* User Management */}
        <section className="bg-white border border-[#E9ECEF] rounded-[2.5rem] p-10">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-2xl font-bold tracking-tight flex items-center gap-3">
              <Users className="w-6 h-6" /> User Management
            </h2>
            <span className="bg-[#F1F3F5] px-3 py-1 rounded-full text-[10px] font-bold text-[#495057]">{users?.length || 0} Registered</span>
          </div>

          <div className="space-y-4">
            {loading ? (
              <div className="py-10 flex justify-center">
                <Loader2 className="animate-spin" />
              </div>
            ) : error ? (
              <div className="p-6 bg-red-50 text-red-600 rounded-2xl text-xs font-bold leading-relaxed">
                {error}
              </div>
            ) : (
              Array.isArray(users) && users.map((u) => (
                <div
                  key={u.id}
                  className="p-4 bg-[#F8F9FA] rounded-2xl flex items-center justify-between border border-transparent hover:border-[#E9ECEF] transition-all"
                >
                  <div>
                    <p className="font-bold text-sm">{u.email}</p>
                    <p className="text-[10px] text-[#868E96] uppercase tracking-widest">{u.userId}</p>
                  </div>
                  <span
                    className={`px-2 py-1 rounded text-[10px] font-bold uppercase ${
                      u.role === "admin" ? "bg-purple-100 text-purple-600" : "bg-blue-100 text-blue-600"
                    }`}
                  >
                    {u.role}
                  </span>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Content Management */}
        <section className="bg-white border border-[#E9ECEF] rounded-[2.5rem] p-10">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h2 className="text-2xl font-bold tracking-tight flex items-center gap-3">
                <BookOpen className="w-6 h-6" /> Content Library
              </h2>
              <div className="space-y-4 mt-6">
                <input 
                  type="text"
                  placeholder="Search topics..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full bg-[#F8F9FA] border border-[#E9ECEF] rounded-xl p-3 text-sm focus:outline-none focus:border-black"
                />
                <div className="flex gap-2 flex-wrap">
                  {["All", "Group 1", "Group 2", "Group 3"].map(g => (
                    <button 
                      key={g}
                      onClick={() => setActiveFilter(g as any)}
                      className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase transition-all ${
                        activeFilter === g ? "bg-black text-white" : "bg-[#F1F3F5] text-[#495057] hover:bg-[#E9ECEF]"
                      }`}
                    >
                      {g}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <button 
              onClick={() => { setShowForm(true); setEditingTopic(null); }}
              className="p-2 bg-black text-white rounded-xl hover:bg-black/80 transition-all self-start"
            >
              <Plus className="w-5 h-5" />
            </button>
          </div>

          <div className="space-y-4">
            {loading && !showForm ? (
              <div className="py-10 flex justify-center"><Loader2 className="animate-spin" /></div>
            ) : (
              topics
                .filter(t => activeFilter === "All" || t.examTypes?.includes(activeFilter as any))
                .filter(t => t.title.toLowerCase().includes(searchTerm.toLowerCase()) || t.category.toLowerCase().includes(searchTerm.toLowerCase()))
                .map(t => (
                <div key={t.id} className="p-4 bg-[#F8F9FA] rounded-2xl flex items-center justify-between border border-transparent hover:border-[#E9ECEF] transition-all group">
                  <div className="overflow-hidden mr-4">
                    <div className="flex items-center gap-2">
                       <p className="font-bold text-sm truncate">{t.title}</p>
                       <span className={cn(
                         "text-[8px] px-1.5 py-0.5 rounded font-bold uppercase",
                         t.language === "Telugu" ? "bg-orange-100 text-orange-600" : "bg-blue-100 text-blue-600"
                       )}>
                         {t.language === "Telugu" ? "TE" : "EN"}
                       </span>
                    </div>
                    <div className="flex gap-1 mt-1">
                      <p className="text-[10px] text-[#868E96] uppercase tracking-widest">{t.category}</p>
                      <span className="text-[8px] text-[#ADB5BD]">•</span>
                      <p className="text-[10px] text-blue-500 font-bold uppercase tracking-widest">
                        {t.examTypes?.join(" | ") || "No Exam Assigned"}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex gap-1 mr-2">
                      {t.videoUrl && <Video className="w-3 h-3 text-red-500" />}
                      {t.hasDocumentary && <Check className="w-3 h-3 text-green-500" />}
                    </div>
                    <button onClick={() => handleEdit(t)} className="p-2 hover:bg-white rounded-lg text-[#ADB5BD] hover:text-black transition-colors opacity-0 group-hover:opacity-100">
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => handleDelete(t.id)} className="p-2 hover:bg-white rounded-lg text-[#ADB5BD] hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
            {topics.length === 0 && !loading && (
              <div className="text-center py-10">
                <p className="text-sm font-bold text-[#ADB5BD]">No production topics found.</p>
                <p className="text-[10px] text-[#ADB5BD] uppercase mt-1">Use plus button to create content.</p>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Add/Edit Overlay */}
      <AnimatePresence>
        {showForm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-6 sm:p-10">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
              onClick={() => setShowForm(false)}
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-white w-full max-w-2xl rounded-[3rem] p-10 relative z-10 shadow-2xl overflow-y-auto max-h-[90vh]"
            >
              <div className="flex items-center justify-between mb-10">
                 <h2 className="text-3xl font-bold tracking-tight">{editingTopic ? 'Edit Topic' : 'New Curated Topic'}</h2>
                 <button onClick={() => setShowForm(false)} className="p-2 hover:bg-[#F1F3F5] rounded-xl transition-colors">
                    <X className="w-6 h-6" />
                 </button>
              </div>

              <form onSubmit={handleSaveTopic} className="space-y-6">
                {showTroubleshooting && (
                  <motion.div 
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-blue-50 border border-blue-200 rounded-3xl p-6 text-xs text-[#343A40] space-y-4 col-span-full"
                  >
                    <div className="flex items-center justify-between border-b border-blue-200 pb-2">
                      <h3 className="font-bold text-blue-950 flex items-center gap-2 text-sm">
                        <span>🛡️ Firebase Storage Configuration Guide</span>
                      </h3>
                      <button 
                        type="button" 
                        onClick={() => setShowTroubleshooting(false)} 
                        className="text-blue-500 hover:text-blue-700 font-bold"
                      >
                        Dismiss
                      </button>
                    </div>
                    
                     <div className="space-y-3 font-medium leading-relaxed">
                       <p>
                         Firebase Storage is NOT activated or configured by default for raw direct uploads in this sandbox container. 
                         To enable direct client-side uploads, please perform these three quick setup steps:
                       </p>
                       
                       <div className="space-y-1">
                         <div className="font-bold text-blue-900">1. Click "Get Started" in Firebase Storage</div>
                         <p className="pl-4">
                           Go to your <a href="https://console.firebase.google.com/" target="_blank" rel="noreferrer" className="text-blue-600 underline font-bold hover:text-blue-800">Firebase Console</a>, 
                           select your project <code className="bg-white px-1.5 py-0.5 rounded border border-blue-100 font-mono text-[10px]">gen-lang-client-0754289099</code>, click <strong>Storage</strong> in the left sidebar, and click <strong>Get Started</strong> in test or production mode.
                         </p>
                       </div>

                       <div className="space-y-1">
                         <div className="font-bold text-blue-900">2. Deploy Storage Security Rules</div>
                         <p className="pl-4">
                           In the <strong>Rules</strong> tab of your Storage console, ensure you permit writes. For example, during setup:
                         </p>
                         <pre className="bg-white p-3 rounded-xl border border-blue-200 font-mono text-[10px] overflow-x-auto text-[#0b5190] max-w-full">
{`rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /{allPaths=**} {
      allow read, write: if request.auth != null;
    }
  }
}`}
                         </pre>
                       </div>

                       <div className="space-y-1">
                         <div className="font-bold text-[#b51212]">3. Setup GCS CORS Configuration (CRITICAL for stuck 0% uploads)</div>
                         <p className="pl-4">
                           Browsers prevent uploads from the dynamic dev-domain unless CORS headers are configured on your bucket. 
                           Save a file named <code className="bg-white px-1.5 py-0.5 rounded border border-blue-200 font-mono">cors.json</code>:
                         </p>
                         <pre className="bg-white p-3 rounded-xl border border-blue-200 font-mono text-[10px] overflow-x-auto text-orange-800 max-w-full">
{`[
  {
    "origin": ["*"],
    "method": ["GET", "POST", "PUT", "DELETE", "HEAD"],
    "responseHeader": ["Content-Type", "x-goog-meta-*", "x-goog-resumable"],
    "maxAgeSeconds": 3600
  }
]`}
                         </pre>
                         <p className="pl-4">
                           And apply it via your Google Cloud terminal:
                         </p>
                         <pre className="bg-[#212529] text-[#f8f9fa] p-3 rounded-xl font-mono text-[10px] overflow-x-auto max-w-full">
                           gsutil cors set cors.json gs://gen-lang-client-0754289099.firebasestorage.app
                         </pre>
                       </div>
                     </div>
                  </motion.div>
                )}
                <div className="grid grid-cols-2 gap-6">
                  <div className="col-span-full space-y-2">
                    <label className="text-xs font-bold uppercase tracking-widest text-[#868E96]">Title</label>
                    <input 
                      type="text" 
                      required
                      value={formTopic.title}
                      onChange={e => setFormTopic({...formTopic, title: e.target.value})}
                      className="w-full bg-[#F8F9FA] border border-[#E9ECEF] rounded-2xl p-4 focus:outline-none focus:border-black"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-widest text-[#868E96]">Category</label>
                    <input 
                      type="text" 
                      value={formTopic.category}
                      onChange={e => setFormTopic({...formTopic, category: e.target.value})}
                      className="w-full bg-[#F8F9FA] border border-[#E9ECEF] rounded-2xl p-4 focus:outline-none focus:border-black"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-widest text-[#868E96]">Content Language</label>
                    <select 
                      value={formTopic.language}
                      onChange={e => setFormTopic({...formTopic, language: e.target.value as any})}
                      className="w-full bg-[#F8F9FA] border border-[#E9ECEF] rounded-2xl p-4 focus:outline-none focus:border-black font-bold"
                    >
                      <option value="English">English</option>
                      <option value="Telugu">Telugu</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold uppercase tracking-widest text-[#868E96]">Video ID or URL</label>
                      <label className="cursor-pointer flex items-center gap-1 text-[10px] font-bold text-blue-500 hover:text-blue-600 transition-colors">
                        <FileUp className="w-3 h-3" />
                        <span>Upload Video</span>
                        <input 
                          type="file" 
                          accept="video/*" 
                          className="hidden" 
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              const url = await handleFileUpload(file, 'video');
                              if (url) {
                                setFormTopic(prev => ({ ...prev, videoUrl: url }));
                              }
                            }
                          }} 
                        />
                      </label>
                    </div>
                    <div className="relative">
                      <input 
                        type="text" 
                        placeholder="Paste YouTube Link or Video ID"
                        value={formTopic.videoUrl}
                        onChange={e => setFormTopic({...formTopic, videoUrl: extractYouTubeId(e.target.value)})}
                        className="w-full bg-[#F8F9FA] border border-[#E9ECEF] rounded-2xl p-4 pr-12 focus:outline-none focus:border-black"
                      />
                      {uploading === 'video' && (
                        <button 
                          type="button"
                          onClick={handleCancelUpload}
                          className="absolute right-4 top-1/2 -translate-y-1/2 flex items-center gap-2 group"
                        >
                          <span className="text-[10px] font-bold text-blue-500 group-hover:hidden">{uploadProgress}%</span>
                          <Loader2 className="w-4 h-4 animate-spin text-blue-500 group-hover:hidden" />
                          <X className="w-4 h-4 text-red-500 hidden group-hover:block" />
                        </button>
                      )}
                    </div>
                    {uploading === 'video' && (
                      <div className="space-y-1 mt-1">
                        <div className="w-full bg-[#F1F3F5] h-1 rounded-full overflow-hidden">
                          <motion.div 
                            initial={{ width: 0 }}
                            animate={{ width: `${uploadProgress}%` }}
                            className="bg-blue-500 h-full"
                          />
                        </div>
                        {uploadStatusText && (
                          <div className="text-[10px] text-blue-500 font-bold animate-pulse">{uploadStatusText}</div>
                        )}
                      </div>
                    )}
                    {uploadError && uploading === 'video' && (
                      <div className="text-[10px] text-red-500 font-bold bg-red-50 border border-red-100 p-2.5 rounded-xl whitespace-pre-wrap mt-1">
                        {uploadError}
                        <button
                          type="button"
                          onClick={() => setShowTroubleshooting(!showTroubleshooting)}
                          className="mt-2 text-blue-600 hover:text-blue-800 underline block text-left font-extrabold focus:outline-none cursor-pointer"
                        >
                          {showTroubleshooting ? "Hide Setup Instructions" : "🛡️ How to enable Firebase Storage Rules & CORS?"}
                        </button>
                      </div>
                    )}
                    <p className="text-[10px] text-[#ADB5BD] font-medium leading-relaxed flex flex-col gap-1 mt-1">
                      <span>Tip: Paste a YouTube URL and we'll automatically extract the ID.</span>
                      <span className="text-orange-500 font-bold">Note: Standard videos should preferably be embedded via YouTube to bypass proxy limits entirely.</span>
                    </p>
                  </div>
                  <div className="col-span-full space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold uppercase tracking-widest text-[#868E96]">Infographic URLs (One per line)</label>
                      <label className="cursor-pointer flex items-center gap-1 text-[10px] font-bold text-blue-500 hover:text-blue-600 transition-colors">
                        <Upload className="w-3 h-3" />
                        <span>Upload Image</span>
                        <input 
                          type="file" 
                          accept="image/*" 
                          className="hidden" 
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              const url = await handleFileUpload(file, 'info');
                              if (url) {
                                setFormTopic(prev => ({
                                  ...prev,
                                  infographicUrls: [...(prev.infographicUrls || []), url]
                                }));
                              }
                            }
                          }} 
                        />
                      </label>
                    </div>
                    <div className="relative">
                      <textarea 
                        rows={2}
                        placeholder="https://images.unsplash.com/..."
                        value={formTopic.infographicUrls?.join('\n')}
                        onChange={e => setFormTopic({...formTopic, infographicUrls: e.target.value.split('\n').filter(l => l.trim())})}
                        className="w-full bg-[#F8F9FA] border border-[#E9ECEF] rounded-2xl p-4 focus:outline-none focus:border-black resize-none"
                      />
                      {uploading === 'info' && <Loader2 className="w-4 h-4 animate-spin absolute right-4 top-4 text-blue-500" />}
                    </div>
                    {uploading === 'info' && (
                      <div className="space-y-1 mt-1">
                        <div className="w-full bg-[#F1F3F5] h-1 rounded-full overflow-hidden">
                          <motion.div 
                            initial={{ width: 0 }}
                            animate={{ width: `${uploadProgress}%` }}
                            className="bg-blue-500 h-full"
                          />
                        </div>
                        {uploadStatusText && (
                          <div className="text-[10px] text-blue-500 font-bold animate-pulse">{uploadStatusText}</div>
                        )}
                      </div>
                    )}
                    {uploadError && uploading === 'info' && (
                      <div className="text-[10px] text-red-500 font-bold bg-red-50 border border-red-100 p-2.5 rounded-xl whitespace-pre-wrap mt-1">
                        {uploadError}
                        <button
                          type="button"
                          onClick={() => setShowTroubleshooting(!showTroubleshooting)}
                          className="mt-2 text-blue-600 hover:text-blue-800 underline block text-left font-extrabold focus:outline-none cursor-pointer"
                        >
                          {showTroubleshooting ? "Hide Setup Instructions" : "🛡️ How to enable Firebase Storage Rules & CORS?"}
                        </button>
                      </div>
                    )}
                  </div>
                  <div className="col-span-full space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold uppercase tracking-widest text-[#868E96]">Study Materials (Format: Name | URL)</label>
                      <label className="cursor-pointer flex items-center gap-1 text-[10px] font-bold text-blue-500 hover:text-blue-600 transition-colors">
                        <Upload className="w-3 h-3" />
                        <span>Upload Document</span>
                        <input 
                          type="file" 
                          accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv" 
                          className="hidden" 
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              const url = await handleFileUpload(file, 'material');
                              if (url) {
                                const newMaterial = { name: file.name, url: url };
                                setFormTopic(prev => ({
                                  ...prev,
                                  studyMaterials: [...(prev.studyMaterials || []), newMaterial]
                                }));
                              }
                            }
                          }} 
                        />
                      </label>
                    </div>
                    <div className="relative">
                      <textarea 
                        rows={2}
                        placeholder="Lecture Notes | https://drive.google.com/..."
                        value={studyMaterialsText}
                        onChange={e => {
                          setStudyMaterialsText(e.target.value);
                          const lines = e.target.value.split('\n').filter(l => l.includes('|'));
                          setFormTopic(prev => ({
                            ...prev, 
                            studyMaterials: lines.map(l => {
                              const [name, url] = l.split('|').map(s => s.trim());
                              return { name: name || "Document", url: url || "" };
                            })
                          }));
                        }}
                        className="w-full bg-[#F8F9FA] border border-[#E9ECEF] rounded-2xl p-4 focus:outline-none focus:border-black resize-none"
                      />
                      {uploading === 'material' && (
                        <div className="absolute right-4 top-4 flex items-center gap-2 bg-[#F8F9FA] pl-2 py-1">
                          <span className="text-[10px] font-bold text-blue-500">{uploadProgress}%</span>
                          <Loader2 className="w-4 h-4 animate-spin text-blue-500" />
                        </div>
                      )}
                    </div>
                    {uploading === 'material' && (
                      <div className="space-y-1 mt-1">
                        <div className="w-full bg-[#F1F3F5] h-1 rounded-full overflow-hidden">
                          <motion.div 
                            initial={{ width: 0 }}
                            animate={{ width: `${uploadProgress}%` }}
                            className="bg-blue-500 h-full"
                          />
                        </div>
                        {uploadStatusText && (
                          <div className="text-[10px] text-blue-500 font-bold animate-pulse">{uploadStatusText}</div>
                        )}
                      </div>
                    )}
                    {uploadError && uploading === 'material' && (
                      <div className="text-[10px] text-red-500 font-bold bg-[#FFF5F5] border border-red-100 p-2.5 rounded-xl whitespace-pre-wrap mt-1">
                        {uploadError}
                        <button
                          type="button"
                          onClick={() => setShowTroubleshooting(!showTroubleshooting)}
                          className="mt-2 text-blue-600 hover:text-blue-800 underline block text-left font-extrabold focus:outline-none cursor-pointer"
                        >
                          {showTroubleshooting ? "Hide Setup Instructions" : "🛡️ How to enable Firebase Storage Rules & CORS?"}
                        </button>
                      </div>
                    )}
                  </div>
                  <div className="col-span-full space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold uppercase tracking-widest text-[#868E96]">Flashcards (Format: Front | Back)</label>
                      <label className="cursor-pointer flex items-center gap-1 text-[10px] font-bold text-blue-500 hover:text-blue-600 transition-colors">
                        <Upload className="w-3 h-3" />
                        <span>Upload CSV</span>
                        <input 
                          type="file" 
                          accept=".csv" 
                          className="hidden" 
                          onChange={handleCSVUpload} 
                        />
                      </label>
                    </div>
                    <textarea 
                      rows={3}
                      placeholder="Who founded Satavahana dynasty? | Simuka"
                      value={flashcardsText}
                      onChange={e => {
                        setFlashcardsText(e.target.value);
                        const lines = e.target.value.split('\n').filter(l => l.includes('|'));
                        setFormTopic(prev => ({
                          ...prev, 
                          flashcards: lines.map(l => {
                            const [front, back] = l.split('|').map(s => s.trim());
                            return { front: front || "Question", back: back || "" };
                          }),
                          hasFlashcards: lines.length > 0
                        }));
                      }}
                      className="w-full bg-[#F8F9FA] border border-[#E9ECEF] rounded-2xl p-4 focus:outline-none focus:border-black resize-none"
                    />
                    <p className="text-[10px] text-[#ADB5BD] font-medium leading-relaxed">Tip: Use "Question | Answer" per line or upload a 2-column CSV.</p>
                  </div>
                  <div className="col-span-full space-y-2">
                    <label className="text-xs font-bold uppercase tracking-widest text-[#868E96]">Target Exams</label>
                    <div className="flex gap-4">
                      {["Group 1", "Group 2", "Group 3"].map((exam) => (
                        <label key={exam} className="flex items-center gap-2 cursor-pointer">
                          <input 
                            type="checkbox" 
                            checked={formTopic.examTypes?.includes(exam as any)} 
                            onChange={e => {
                              const current = formTopic.examTypes || [];
                              const next = e.target.checked 
                                ? [...current, exam as any]
                                : current.filter(x => x !== exam);
                              setFormTopic({...formTopic, examTypes: next});
                            }}
                            className="w-4 h-4 rounded border-[#E9ECEF] text-black focus:ring-black"
                          />
                          <span className="text-sm font-bold text-[#495057]">{exam}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                  <div className="col-span-full space-y-2">
                    <label className="text-xs font-bold uppercase tracking-widest text-[#868E96]">Description</label>
                    <textarea 
                      rows={3}
                      value={formTopic.description}
                      onChange={e => setFormTopic({...formTopic, description: e.target.value})}
                      className="w-full bg-[#F8F9FA] border border-[#E9ECEF] rounded-2xl p-4 focus:outline-none focus:border-black resize-none"
                    />
                  </div>
                  
                  <div className="col-span-full flex gap-6 mt-4">
                    <label className="flex items-center gap-2 cursor-pointer group">
                       <input 
                          type="checkbox" 
                          checked={formTopic.hasDocumentary} 
                          onChange={e => setFormTopic({...formTopic, hasDocumentary: e.target.checked})}
                          className="w-5 h-5 rounded-lg border-[#E9ECEF] text-black focus:ring-black"
                       />
                       <span className="text-sm font-bold text-[#495057]">Documentary</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer group">
                       <input 
                          type="checkbox" 
                          checked={formTopic.hasInfographic} 
                          onChange={e => setFormTopic({...formTopic, hasInfographic: e.target.checked})}
                          className="w-5 h-5 rounded-lg border-[#E9ECEF] text-black focus:ring-black"
                       />
                       <span className="text-sm font-bold text-[#495057]">Infographics</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer group">
                       <input 
                          type="checkbox" 
                          checked={formTopic.hasMindMap} 
                          onChange={e => setFormTopic({...formTopic, hasMindMap: e.target.checked})}
                          className="w-5 h-5 rounded-lg border-[#E9ECEF] text-black focus:ring-black"
                       />
                       <span className="text-sm font-bold text-[#495057]">Mind Map</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer group">
                       <input 
                          type="checkbox" 
                          checked={formTopic.hasFlashcards} 
                          onChange={e => setFormTopic({...formTopic, hasFlashcards: e.target.checked})}
                          className="w-5 h-5 rounded-lg border-[#E9ECEF] text-black focus:ring-black"
                       />
                       <span className="text-sm font-bold text-[#495057]">Flashcards</span>
                    </label>
                  </div>
                </div>

                <div className="pt-6 space-y-4">
                  {saveStatus.type && (
                    <div className={cn(
                      "p-4 rounded-2xl text-sm font-bold text-center",
                      saveStatus.type === 'success' ? "bg-green-50 text-green-600" : "bg-red-50 text-red-600"
                    )}>
                      {saveStatus.message}
                    </div>
                  )}
                  <button 
                    type="submit" 
                    disabled={loading || !!uploading || saveStatus.type === 'success'}
                    className="w-full bg-black text-white p-5 rounded-[1.5rem] font-bold text-lg hover:bg-black/90 active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {loading ? (
                      <span className="flex items-center justify-center gap-2">
                        <Loader2 className="w-5 h-5 animate-spin" />
                        Saving Topic...
                      </span>
                    ) : saveStatus.type === 'success' ? (
                      <span className="flex items-center justify-center gap-2">
                        <Check className="w-5 h-5" />
                        Saved!
                      </span>
                    ) : (
                      editingTopic ? 'Save Changes' : 'Create Topic'
                    )}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
