import { useAuth } from "../contexts/AuthContext";
import { motion } from "motion/react";
import { LogIn, GraduationCap } from "lucide-react";
import { Navigate } from "react-router-dom";

export function Login() {
  const { user, login, loading } = useAuth();

  if (user && !loading) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="min-h-screen bg-[#F8F9FA] flex items-center justify-center p-6">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md bg-white rounded-[3rem] p-12 border border-[#E9ECEF] shadow-2xl shadow-black/5 text-center"
      >
        <div className="w-20 h-20 bg-black rounded-3xl flex items-center justify-center mx-auto mb-8">
          <GraduationCap className="w-10 h-10 text-white" />
        </div>
        
        <h1 className="text-4xl font-bold tracking-tight mb-4">ExamPro Login</h1>
        <p className="text-[#868E96] mb-12 font-medium">A complete platform for Group 1, 2, and 3 aspirants.</p>
        
        <button
          onClick={login}
          disabled={loading}
          className="w-full bg-black text-white px-8 py-5 rounded-[1.5rem] font-bold text-lg flex items-center justify-center gap-3 hover:bg-black/90 transition-all group active:scale-[0.98]"
        >
          <LogIn className="w-6 h-6 group-hover:-translate-x-1 transition-transform" />
          Continue with Google
        </button>
        
        <p className="mt-8 text-[10px] uppercase font-bold tracking-widest text-[#ADB5BD]">
          Secure SaaS Infrastructure
        </p>
      </motion.div>
    </div>
  );
}
