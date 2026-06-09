import { ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { LayoutDashboard, BookOpen, PenTool, Newspaper, ChevronDown, ShieldCheck, LogOut, Languages } from "lucide-react";
import { ExamType, Language } from "../types";
import { EXAMS } from "../constants";
import { cn } from "../lib/utils";
import { motion } from "motion/react";
import { useAuth } from "../contexts/AuthContext";

interface LayoutProps {
  children: ReactNode;
  selectedExam: ExamType;
  onExamChange: (exam: ExamType) => void;
  selectedLanguage: Language;
  onLanguageChange: (lang: Language) => void;
}

export function Layout({ 
  children, 
  selectedExam, 
  onExamChange, 
  selectedLanguage, 
  onLanguageChange 
}: LayoutProps) {
  const location = useLocation();
  const { role, logout, user } = useAuth();

  const navItems = [
    { name: "Dashboard", path: "/", icon: LayoutDashboard },
    { name: "Study Room", path: "/study", icon: BookOpen },
    { name: "Practice", path: "/practice", icon: PenTool },
    { name: "Current Affairs", path: "/current-affairs", icon: Newspaper },
  ];

  if (role === "admin") {
    navItems.push({ name: "Admin Panel", path: "/admin", icon: ShieldCheck });
  }

  return (
    <div className="min-h-screen bg-[#F8F9FA] flex">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-[#E9ECEF] flex flex-col fixed h-full z-20">
        <div className="p-6">
          <Link to="/" className="flex items-center gap-2">
            <div className="w-8 h-8 bg-black rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-lg">G</span>
            </div>
            <span className="font-bold text-xl tracking-tight">ExamPro</span>
          </Link>
        </div>

        <div className="px-6 mb-4">
          <div className="relative">
            <select
              value={selectedExam}
              onChange={(e) => onExamChange(e.target.value as ExamType)}
              className="w-full appearance-none bg-[#F1F3F5] rounded-xl px-4 py-3 pr-10 font-bold text-xs uppercase tracking-wider focus:outline-none cursor-pointer hover:bg-[#E9ECEF] transition-colors"
            >
              {EXAMS.map((exam) => (
                <option key={exam} value={exam}>
                  {exam} Aspirant
                </option>
              ))}
            </select>
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none text-[#ADB5BD]" />
          </div>
        </div>

        <div className="px-6 mb-6">
          <div className="p-1 bg-[#F1F3F5] rounded-xl flex gap-1">
            {(["English", "Telugu"] as Language[]).map((lang) => (
              <button
                key={lang}
                onClick={() => onLanguageChange(lang)}
                className={cn(
                  "flex-1 py-2 text-[10px] font-bold uppercase tracking-widest rounded-lg transition-all",
                  selectedLanguage === lang ? "bg-black text-white shadow-sm" : "text-[#868E96] hover:text-black"
                )}
              >
                {lang}
              </button>
            ))}
          </div>
        </div>

        <nav className="flex-1 px-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path || (item.path !== "/" && location.pathname.startsWith(item.path));
            const Icon = item.icon;
            return (
              <Link
                key={item.name}
                to={item.path}
                className={cn(
                  "flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all group relative",
                  isActive ? "bg-black text-white" : "text-[#495057] hover:bg-[#F1F3F5]"
                )}
              >
                <Icon className={cn("w-5 h-5", isActive ? "text-white" : "text-[#ADB5BD] group-hover:text-[#495057]")} />
                <span className="relative z-10">{item.name}</span>
                {isActive && (
                  <motion.div
                    layoutId="nav-active"
                    className="absolute inset-0 bg-black rounded-xl"
                    transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                  />
                )}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 mt-auto">
          <div className="bg-[#F8F9FA] rounded-2xl p-4 mb-2">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-blue-500 to-purple-500 flex items-center justify-center text-white text-xs font-bold">
                {user?.email?.[0].toUpperCase()}
              </div>
              <div className="overflow-hidden">
                <p className="text-xs font-bold truncate">{user?.email}</p>
                <p className="text-[10px] uppercase font-bold text-[#ADB5BD] tracking-wider">{role}</p>
              </div>
            </div>
            <button 
              onClick={logout}
              className="w-full flex items-center gap-2 px-3 py-2 text-xs font-bold text-red-500 hover:bg-red-50 rounded-xl transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" /> Log Out
            </button>
          </div>
          
          <div className="bg-black/5 rounded-2xl p-4">
            <p className="text-[10px] uppercase font-bold tracking-wider text-[#868E96] mb-1">Status</p>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
              <p className="text-xs font-semibold">SaaS Platform Live</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 ml-64 min-h-screen overflow-auto">
        <div className="p-10 max-w-7xl mx-auto">
          {children}
        </div>
      </main>
    </div>
  );
}
