import React, { useState, useEffect, useRef } from "react";
import { 
  Upload, 
  Download, 
  Trash2, 
  User, 
  Building2, 
  MapPin, 
  Image as ImageIcon,
  Loader2,
  CheckCircle2,
  ChevronRight,
  History
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { Dealer, Showroom, BackgroundType, HistoryItem, DEALER_SHOWROOMS } from "./types";
import { generateSalesRepImages } from "./services/geminiService";

export default function App() {
  const [name, setName] = useState("");
  const [dealer, setDealer] = useState<Dealer>("마이스터모터스");
  const [showroom, setShowroom] = useState<Showroom>("");
  const [background, setBackground] = useState<BackgroundType>("solid");
  const [sourceImages, setSourceImages] = useState<string[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [activeTab, setActiveTab] = useState<"studio" | "history">("studio");
  const [generatedResult, setGeneratedResult] = useState<{
    front: string;
    side: string;
    full: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchHistory();
  }, []);

  useEffect(() => {
    // Reset showroom when dealer changes
    if (DEALER_SHOWROOMS[dealer]) {
      setShowroom(DEALER_SHOWROOMS[dealer][0]);
    }
  }, [dealer]);

  const fetchHistory = async () => {
    try {
      const res = await fetch("/api/history");
      const data = await res.json();
      setHistory(data);
    } catch (error) {
      console.error("Failed to fetch history", error);
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList) return;
    
    const files = Array.from(fileList);
    if (files.length + sourceImages.length > 3) {
      alert("최대 3장의 사진까지만 업로드 가능합니다.");
      return;
    }

    files.forEach((file: File) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === "string") {
          setSourceImages(prev => [...prev, reader.result as string]);
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const removeSourceImage = (index: number) => {
    setSourceImages(prev => prev.filter((_, i) => i !== index));
  };

  const handleGenerate = async () => {
    if (!name || !dealer || !showroom || sourceImages.length === 0) {
      alert("모든 정보를 입력하고 사진을 최소 1장 업로드해주세요.");
      return;
    }

    setIsGenerating(true);
    setGeneratedResult(null);

    try {
      const results = await generateSalesRepImages(sourceImages, background, name);
      
      if (results.front && results.side && results.full) {
        const resultData = {
          front: results.front,
          side: results.side,
          full: results.full
        };
        setGeneratedResult(resultData);

        // Save to history
        await fetch("/api/history", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name,
            dealer,
            showroom,
            image_front: results.front,
            image_side: results.side,
            image_full: results.full,
            background_type: background
          })
        });
        
        fetchHistory();
      }
    } catch (error: any) {
      console.error("Generation failed", error);
      const message = error.message || "이미지 생성 중 오류가 발생했습니다. 다시 시도해주세요.";
      alert(message);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("정말 삭제하시겠습니까?")) return;
    try {
      await fetch(`/api/history/${id}`, { method: "DELETE" });
      fetchHistory();
    } catch (error) {
      console.error("Delete failed", error);
    }
  };

  const downloadImage = (base64: string, filename: string) => {
    const link = document.createElement("a");
    link.href = base64;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen font-sans">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 vw-bg-blue rounded-full flex items-center justify-center text-white font-bold text-xl">
              W
            </div>
            <div>
              <h1 className="vw-blue font-bold text-lg leading-tight">VW Photo Studio</h1>
              <p className="text-xs text-slate-500">Sales Representative Profile Platform</p>
            </div>
          </div>
          <nav className="flex gap-1 bg-slate-100 p-1 rounded-lg">
            <button 
              onClick={() => setActiveTab("studio")}
              className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all ${activeTab === "studio" ? "bg-white text-blue-600 shadow-sm" : "text-slate-600 hover:text-slate-900"}`}
            >
              스튜디오
            </button>
            <button 
              onClick={() => setActiveTab("history")}
              className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all ${activeTab === "history" ? "bg-white text-blue-600 shadow-sm" : "text-slate-600 hover:text-slate-900"}`}
            >
              히스토리
            </button>
          </nav>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        <AnimatePresence mode="wait">
          {activeTab === "studio" ? (
            <motion.div 
              key="studio"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-8"
            >
              {/* Left Column: Form */}
              <div className="lg:col-span-4 space-y-6">
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 space-y-6">
                  <h2 className="text-lg font-semibold flex items-center gap-2">
                    <User className="w-5 h-5 text-blue-500" />
                    정보 입력
                  </h2>
                  
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">이름</label>
                      <input 
                        type="text" 
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="영업사원 이름"
                        className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">딜러사</label>
                      <select 
                        value={dealer}
                        onChange={(e) => setDealer(e.target.value as Dealer)}
                        className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                      >
                        {Object.keys(DEALER_SHOWROOMS).map(d => (
                          <option key={d} value={d}>{d}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">전시장</label>
                      <select 
                        value={showroom}
                        onChange={(e) => setShowroom(e.target.value)}
                        className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                      >
                        {DEALER_SHOWROOMS[dealer].map(s => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <hr className="border-slate-100" />

                  <div className="space-y-4">
                    <h3 className="text-sm font-semibold text-slate-700 flex items-center gap-2">
                      <ImageIcon className="w-4 h-4" />
                      배경 선택
                    </h3>
                    <div className="grid grid-cols-3 gap-2">
                      {(["solid", "logo", "showroom"] as BackgroundType[]).map((type) => (
                        <button
                          key={type}
                          onClick={() => setBackground(type)}
                          className={`px-2 py-3 rounded-xl border text-xs font-medium transition-all ${
                            background === type 
                              ? "border-blue-500 bg-blue-50 text-blue-600 shadow-sm" 
                              : "border-slate-200 hover:border-slate-300 text-slate-600"
                          }`}
                        >
                          {type === "solid" && "단색"}
                          {type === "logo" && "로고 포함"}
                          {type === "showroom" && "전시장"}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h3 className="text-sm font-semibold text-slate-700 flex items-center gap-2">
                      <Upload className="w-4 h-4" />
                      사진 업로드 (최대 3장)
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {sourceImages.map((img, idx) => (
                        <div key={idx} className="relative w-20 h-20 group">
                          <img src={img} className="w-full h-full object-cover rounded-lg border border-slate-200" />
                          <button 
                            onClick={() => removeSourceImage(idx)}
                            className="absolute -top-2 -right-2 bg-red-500 text-white p-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                      {sourceImages.length < 3 && (
                        <button 
                          onClick={() => fileInputRef.current?.click()}
                          className="w-20 h-20 rounded-lg border-2 border-dashed border-slate-200 flex flex-col items-center justify-center text-slate-400 hover:border-blue-400 hover:text-blue-400 transition-all"
                        >
                          <Upload className="w-5 h-5" />
                          <span className="text-[10px] mt-1">추가</span>
                        </button>
                      )}
                    </div>
                    <input 
                      type="file" 
                      ref={fileInputRef} 
                      onChange={handleImageUpload} 
                      className="hidden" 
                      multiple 
                      accept="image/*" 
                    />
                  </div>

                  <button
                    onClick={handleGenerate}
                    disabled={isGenerating}
                    className="w-full py-3 vw-bg-blue text-white rounded-xl font-semibold flex items-center justify-center gap-2 hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg shadow-blue-900/20"
                  >
                    {isGenerating ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" />
                        생성 중...
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-5 h-5" />
                        이미지 생성하기
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Right Column: Preview */}
              <div className="lg:col-span-8">
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 min-h-[600px] flex flex-col">
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="text-lg font-semibold">생성 결과</h2>
                    {generatedResult && (
                      <div className="flex gap-2">
                        <button 
                          onClick={() => {
                            downloadImage(generatedResult.front, `${name}_front.png`);
                            downloadImage(generatedResult.side, `${name}_side.png`);
                            downloadImage(generatedResult.full, `${name}_full.png`);
                          }}
                          className="flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 rounded-lg text-sm font-medium transition-all"
                        >
                          <Download className="w-4 h-4" />
                          전체 다운로드
                        </button>
                      </div>
                    )}
                  </div>

                  {!generatedResult && !isGenerating && (
                    <div className="flex-1 flex flex-col items-center justify-center text-slate-400 space-y-4">
                      <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center">
                        <ImageIcon className="w-10 h-10" />
                      </div>
                      <p className="text-sm">정보를 입력하고 생성 버튼을 눌러주세요.</p>
                    </div>
                  )}

                  {isGenerating && (
                    <div className="flex-1 flex flex-col items-center justify-center space-y-6">
                      <div className="relative">
                        <Loader2 className="w-16 h-16 text-blue-500 animate-spin" />
                        <div className="absolute inset-0 flex items-center justify-center">
                          <div className="w-8 h-8 vw-bg-blue rounded-full" />
                        </div>
                      </div>
                      <div className="text-center space-y-2">
                        <p className="font-semibold text-lg">AI가 이미지를 생성하고 있습니다</p>
                        <p className="text-sm text-slate-500">톤앤매너를 맞추는 중입니다. 잠시만 기다려주세요.</p>
                      </div>
                    </div>
                  )}

                  {generatedResult && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      <div className="space-y-3">
                        <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">상반신 정면</p>
                        <div className="aspect-[3/4] rounded-xl overflow-hidden border border-slate-100 shadow-sm group relative">
                          <img src={generatedResult.front} className="w-full h-full object-cover" />
                          <button 
                            onClick={() => downloadImage(generatedResult.front, `${name}_front.png`)}
                            className="absolute bottom-4 right-4 bg-white/90 backdrop-blur p-2 rounded-full shadow-lg opacity-0 group-hover:opacity-100 transition-all"
                          >
                            <Download className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                      <div className="space-y-3">
                        <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">상반신 측면 (45도)</p>
                        <div className="aspect-[3/4] rounded-xl overflow-hidden border border-slate-100 shadow-sm group relative">
                          <img src={generatedResult.side} className="w-full h-full object-cover" />
                          <button 
                            onClick={() => downloadImage(generatedResult.side, `${name}_side.png`)}
                            className="absolute bottom-4 right-4 bg-white/90 backdrop-blur p-2 rounded-full shadow-lg opacity-0 group-hover:opacity-100 transition-all"
                          >
                            <Download className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                      <div className="space-y-3">
                        <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">전신샷</p>
                        <div className="aspect-[3/4] rounded-xl overflow-hidden border border-slate-100 shadow-sm group relative">
                          <img src={generatedResult.full} className="w-full h-full object-cover" />
                          <button 
                            onClick={() => downloadImage(generatedResult.full, `${name}_full.png`)}
                            className="absolute bottom-4 right-4 bg-white/90 backdrop-blur p-2 rounded-full shadow-lg opacity-0 group-hover:opacity-100 transition-all"
                          >
                            <Download className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div 
              key="history"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold vw-blue flex items-center gap-2">
                  <History className="w-6 h-6" />
                  생성 히스토리
                </h2>
                <p className="text-sm text-slate-500">총 {history.length}개의 기록이 있습니다.</p>
              </div>

              {history.length === 0 ? (
                <div className="bg-white p-20 rounded-2xl border border-slate-200 flex flex-col items-center justify-center text-slate-400 space-y-4">
                  <History className="w-12 h-12 opacity-20" />
                  <p>아직 생성된 이미지가 없습니다.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-6">
                  {history.map((item) => (
                    <div key={item.id} className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col md:flex-row gap-6">
                      <div className="md:w-64 space-y-4">
                        <div>
                          <h3 className="text-xl font-bold vw-blue">{item.name}</h3>
                          <p className="text-sm text-slate-500 flex items-center gap-1 mt-1">
                            <Building2 className="w-3 h-3" />
                            {item.dealer}
                          </p>
                          <p className="text-sm text-slate-500 flex items-center gap-1">
                            <MapPin className="w-3 h-3" />
                            {item.showroom}
                          </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <span className="px-2 py-1 bg-slate-100 rounded text-[10px] font-bold text-slate-500 uppercase">
                            {item.background_type === "solid" && "단색 배경"}
                            {item.background_type === "logo" && "로고 배경"}
                            {item.background_type === "showroom" && "전시장 배경"}
                          </span>
                          <span className="px-2 py-1 bg-slate-100 rounded text-[10px] font-bold text-slate-500 uppercase">
                            {new Date(item.created_at).toLocaleDateString()}
                          </span>
                        </div>
                        <div className="flex gap-2 pt-4">
                          <button 
                            onClick={() => handleDelete(item.id)}
                            className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-all"
                            title="삭제"
                          >
                            <Trash2 className="w-5 h-5" />
                          </button>
                          <button 
                            onClick={() => {
                              downloadImage(item.image_front, `${item.name}_front.png`);
                              downloadImage(item.image_side, `${item.name}_side.png`);
                              downloadImage(item.image_full, `${item.name}_full.png`);
                            }}
                            className="flex-1 flex items-center justify-center gap-2 py-2 bg-blue-50 text-blue-600 hover:bg-blue-100 rounded-lg text-sm font-semibold transition-all"
                          >
                            <Download className="w-4 h-4" />
                            전체 다운로드
                          </button>
                        </div>
                      </div>
                      
                      <div className="flex-1 grid grid-cols-3 gap-4">
                        <div className="aspect-[3/4] rounded-lg overflow-hidden border border-slate-100 group relative">
                          <img src={item.image_front} className="w-full h-full object-cover" />
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                            <button onClick={() => downloadImage(item.image_front, `${item.name}_front.png`)} className="text-white">
                              <Download className="w-5 h-5" />
                            </button>
                          </div>
                          <div className="absolute top-2 left-2 bg-white/80 backdrop-blur px-1.5 py-0.5 rounded text-[8px] font-bold">FRONT</div>
                        </div>
                        <div className="aspect-[3/4] rounded-lg overflow-hidden border border-slate-100 group relative">
                          <img src={item.image_side} className="w-full h-full object-cover" />
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                            <button onClick={() => downloadImage(item.image_side, `${item.name}_side.png`)} className="text-white">
                              <Download className="w-5 h-5" />
                            </button>
                          </div>
                          <div className="absolute top-2 left-2 bg-white/80 backdrop-blur px-1.5 py-0.5 rounded text-[8px] font-bold">SIDE</div>
                        </div>
                        <div className="aspect-[3/4] rounded-lg overflow-hidden border border-slate-100 group relative">
                          <img src={item.image_full} className="w-full h-full object-cover" />
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                            <button onClick={() => downloadImage(item.image_full, `${item.name}_full.png`)} className="text-white">
                              <Download className="w-5 h-5" />
                            </button>
                          </div>
                          <div className="absolute top-2 left-2 bg-white/80 backdrop-blur px-1.5 py-0.5 rounded text-[8px] font-bold">FULL</div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <footer className="bg-white border-t border-slate-200 py-8 mt-12">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <p className="text-sm text-slate-500">© 2026 Volkswagen Korea Sales Representative Photo Studio. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
