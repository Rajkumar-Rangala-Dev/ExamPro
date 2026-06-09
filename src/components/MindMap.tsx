import { motion } from "motion/react";
import { Loader2 } from "lucide-react";

interface MindMapNode {
  centralNode: string;
  branches: {
    label: string;
    subNodes: string[];
  }[];
}

interface MindMapProps {
  data: MindMapNode | null;
  loading: boolean;
}

export function MindMap({ data, loading }: MindMapProps) {
  if (loading) {
    return (
      <div className="h-[500px] flex flex-col items-center justify-center gap-4 bg-white rounded-[3rem] border border-[#E9ECEF]">
        <Loader2 className="w-10 h-10 animate-spin text-black" />
        <p className="font-bold text-[#868E96]">Mapping topic relationships...</p>
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="bg-white border border-[#E9ECEF] rounded-[3rem] p-12 overflow-hidden relative min-h-[600px] flex items-center justify-center">
      <div className="relative w-full max-w-4xl">
        {/* Central Node */}
        <motion.div 
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="mx-auto w-48 h-48 bg-black rounded-full flex items-center justify-center text-center p-6 text-white z-10 relative shadow-2xl"
        >
          <span className="font-bold text-lg leading-tight">{data.centralNode}</span>
        </motion.div>

        {/* Branches */}
        <div className="absolute inset-0 flex items-center justify-center">
          {Array.isArray(data.branches) && data.branches.map((branch, i) => {
            const angle = (i * 360) / data.branches.length;
            const radius = 220;
            const x = Math.cos((angle * Math.PI) / 180) * radius;
            const y = Math.sin((angle * Math.PI) / 180) * radius;

            return (
              <div key={i} className="absolute flex flex-col items-center group">
                {/* Connector Line */}
                <svg className="absolute pointer-events-none overflow-visible" width="1" height="1">
                  <motion.line
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    x1="0" y1="0"
                    x2={x} y2={y}
                    stroke="#E9ECEF"
                    strokeWidth="2"
                  />
                </svg>

                <motion.div
                  initial={{ x: 0, y: 0, opacity: 0 }}
                  animate={{ x, y, opacity: 1 }}
                  transition={{ delay: 0.2 + i * 0.1 }}
                  className="bg-[#F8F9FA] border border-[#E9ECEF] p-4 rounded-2xl w-40 text-center shadow-sm hover:border-black transition-all cursor-pointer relative z-20 group"
                >
                  <p className="font-bold text-sm mb-2">{branch.label}</p>
                  <div className="flex flex-col gap-1">
                    {Array.isArray(branch.subNodes) && branch.subNodes.map((sub, j) => (
                      <span key={j} className="text-[10px] text-[#868E96] bg-white px-2 py-1 rounded border border-[#F1F3F5]">
                        {sub}
                      </span>
                    ))}
                  </div>
                </motion.div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="absolute bottom-10 left-0 right-0 flex justify-center gap-4">
         <span className="text-[10px] font-bold text-[#ADB5BD] uppercase tracking-widest bg-[#F8F9FA] px-4 py-2 rounded-full border border-[#E9ECEF]">
           Dynamic AI-Generated Mind Map
         </span>
      </div>
    </div>
  );
}
