import React, { useState, useEffect } from "react";

//Google Apps Script (GAS) を外部APIとして利用するためのURL
const GAS_API_URL = "https://script.google.com/macros/s/AKfycbyxGZbQVAaEOmJ9Cj6lIcdy0tJMmrQo4dRJqfqyKANo2LUzLSLu4yp_KbYR_HLA_uKgBQ/exec"; 

//各言語を喋れるvtuberのデータセット
const vtuberData = {
  "en-US": [
    { name: "Gawr Gura", group: "Hololive EN", url: "https://www.youtube.com/@GawrGura" },
    { name: "Mori Calliope", group: "Hololive EN", url: "https://www.youtube.com/@MoriCalliope" },
    { name: "Ninomae Ina'nis", group: "Hololive EN", url: "https://www.youtube.com/@NinomaeInanis" },
    { name: "Ike Eveland", group: "Nijisanji EN", url: "https://www.youtube.com/@IkeEveland" },
    { name: "Shu Yamino", group: "Nijisanji EN", url: "https://www.youtube.com/@ShuYamino" },
    { name: "Elira Pendora", group: "Nijisanji EN", url: "https://www.youtube.com/@EliraPendora" },
    { name: "Rosemi Lovelock", group: "Nijisanji EN", url: "https://www.youtube.com/@RosemiLovelock" },
  ],
  "id-ID": [
    { name: "Kobo Kanaeru", group: "Hololive ID", url: "https://www.youtube.com/@KoboKanaeru" },
    { name: "Moona Hoshinova", group: "Hololive ID", url: "https://www.youtube.com/@MoonaHoshinova" },
    { name: "Kureiji Ollie", group: "Hololive ID", url: "https://www.youtube.com/@KureijiOllie" },
    { name: "Vestia Zeta", group: "Hololive ID", url: "https://www.youtube.com/@VestiaZeta" },
    { name: "Hana Macchia", group: "Nijisanji ID", url: "https://www.youtube.com/@HanaMacchia" },
  ],
  "ko-KR": [
    { name: "Seffyna", group: "Nijisanji", url: "https://www.youtube.com/@Seffyna" },
    { name: "Ban Hada", group: "Nijisanji", url: "https://www.youtube.com/@BanHada" },
    { name: "Ha Yun", group: "Nijisanji", url: "https://www.youtube.com/@HaYun" },
    { name: "Sera Na", group: "Nijisanji", url: "https://www.youtube.com/@NaSera" },
  ],
  "zh-CN": [
    { name: "VirtuaReal (Bilibili)", group: "Nijisanji CN", url: "https://space.bilibili.com/413748120" },
    { name: "Rosalyn", group: "Hololive CN (Grad)", url: "https://www.youtube.com/results?search_query=Hololive+China" },
  ],
  "fr-FR": [
    { name: "Alban Knox", group: "Nijisanji EN (FR speaker)", url: "https://www.youtube.com/@AlbanKnox" },
    { name: "Kamiko Kana", group: "Indie", url: "https://www.youtube.com/@KamikoKana" },
  ],
  // データがない言語用
  "default": []
};

export default function App() {
  // State管理 
  const [inputText, setInputText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [isListening, setIsListening] = useState(false);
  
  const [selectedLangs, setSelectedLangs] = useState(["en-US", "id-ID"]); // 初期値を推しが多い言語に
  const [history, setHistory] = useState([]);

  // その言語を話すvtuber一覧用State
  const [showModal, setShowModal] = useState(false);
  const [currentVtuberList, setCurrentVtuberList] = useState([]);
  const [currentLangName, setCurrentLangName] = useState("");

  const languages = [
    { code: "en-US", name: "英語", flag: "🇺🇸" },
    { code: "id-ID", name: "インドネシア語", flag: "🇮🇩" },
    { code: "ko-KR", name: "韓国語", flag: "🇰🇷" },
    { code: "zh-CN", name: "中国語", flag: "🇨🇳" },
    { code: "fr-FR", name: "フランス語", flag: "🇫🇷" },
    { code: "es-ES", name: "スペイン語", flag: "🇪🇸" },
    { code: "de-DE", name: "ドイツ語", flag: "🇩🇪" },
    { code: "th-TH", name: "タイ語", flag: "🇹🇭" },
  ];

  // 初期化 
  useEffect(() => {
    const savedHistory = localStorage.getItem("multiTransHistory");
    if (savedHistory) setHistory(JSON.parse(savedHistory));
  }, []);

  const updateHistory = (newHistory) => {
    setHistory(newHistory);
    localStorage.setItem("multiTransHistory", JSON.stringify(newHistory));
  };

  const toggleLanguage = (code) => {
    if (selectedLangs.includes(code)) {
      if (selectedLangs.length > 1) setSelectedLangs(selectedLangs.filter(c => c !== code));
    } else {
      setSelectedLangs([...selectedLangs, code]);
    }
  };

  // 翻訳実行
  const handleTranslate = async () => {
    if (!inputText.trim()) return;
    setLoading(true); setError(null);
    try {
      const requestPromises = selectedLangs.map(async (langCode) => {
        const target = langCode.split("-")[0]; 
        const response = await fetch(`${GAS_API_URL}?text=${encodeURIComponent(inputText)}&target=${target}`);
        const data = await response.json();
        return {
          langCode: langCode,
          flag: languages.find(l => l.code === langCode)?.flag || "🏳️",
          name: languages.find(l => l.code === langCode)?.name || target,
          text: data.text || "エラー"
        };
      });
      const results = await Promise.all(requestPromises);
      const newRecord = { id: Date.now(), original: inputText, translations: results, timestamp: new Date().toLocaleTimeString() };
      updateHistory([newRecord, ...history]);
      setInputText(""); 
    } catch (err) {
      console.error(err); setError("翻訳エラー");
    } finally {
      setLoading(false);
    }
  };

  const handleSpeak = (text, langCode) => {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = langCode;
    const voices = window.speechSynthesis.getVoices();
    const targetVoice = voices.find(v => v.lang === langCode) || voices.find(v => v.lang.startsWith(langCode.split("-")[0]));
    if (targetVoice) utterance.voice = targetVoice;
    utterance.rate = 0.9; 
    window.speechSynthesis.speak(utterance);
  };

  const handleVoiceInput = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) { alert("対応していません"); return; }
    const recognition = new SpeechRecognition();
    //ここで翻訳元の音声言語を変えられる
    recognition.lang = "ja-JP";
    recognition.interimResults = false;
    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);
    recognition.onresult = (event) => setInputText(event.results[0][0].transcript);
    recognition.start();
  };

  //コピー機能と削除機能外部API
  const handleCopy = (text) => navigator.clipboard.writeText(text);
  const handleDelete = (id) => updateHistory(history.filter(item => item.id !== id));

  // VTuberリスト表示機能 
  const handleShowVtubers = (langCode, langName) => {
    const list = vtuberData[langCode] || [];
    setCurrentVtuberList(list);
    setCurrentLangName(langName);
    setShowModal(true);
  };

  // スタイル 
  const styles = {
    container: { fontFamily: "'Segoe UI', sans-serif", maxWidth: "700px", margin: "0 auto", padding: "20px", color: "#333" },
    header: { textAlign: "center", marginBottom: "30px", color: "#444" },
    inputArea: { backgroundColor: "#fff", padding: "25px", borderRadius: "20px", boxShadow: "0 10px 25px rgba(0,0,0,0.08)", marginBottom: "30px", position: "sticky", top: "20px", zIndex: 100 },
    textAreaWrapper: { position: "relative" },
    textArea: { width: "100%", height: "80px", padding: "12px", paddingRight: "50px", fontSize: "16px", borderRadius: "10px", border: "2px solid #e0e0e0", boxSizing: "border-box", resize: "none", outline: "none" },
    micBtn: { position: "absolute", bottom: "10px", right: "10px", background: "none", border: "none", fontSize: "16px", cursor: "pointer", color: isListening ? "#e74c3c" : "#4A90E2", transition: "transform 0.2s" },
    langSelector: { display: "flex", flexWrap: "wrap", gap: "8px", margin: "15px 0" },
    langLabel: (isActive) => ({ padding: "8px 16px", borderRadius: "50px", fontSize: "14px", cursor: "pointer", border: isActive ? "2px solid #4A90E2" : "2px solid #eee", backgroundColor: isActive ? "#eaf4ff" : "transparent", color: isActive ? "#4A90E2" : "#666", fontWeight: isActive ? "bold" : "normal", userSelect: "none" }),
    btnPrimary: { width: "100%", padding: "12px", backgroundColor: "#4A90E2", color: "white", border: "none", borderRadius: "10px", fontWeight: "bold", fontSize: "16px", cursor: "pointer", opacity: loading ? 0.7 : 1 },
    historyArea: { marginTop: "20px" },
    card: { backgroundColor: "#fff", padding: "20px", borderRadius: "16px", marginBottom: "20px", boxShadow: "0 4px 15px rgba(0,0,0,0.05)", borderLeft: "6px solid #4A90E2" },
    cardHeader: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "15px", paddingBottom: "10px", borderBottom: "1px solid #f0f0f0" },
    originalText: { fontSize: "18px", fontWeight: "bold", color: "#2c3e50" },
    deleteBtn: { background: "none", border: "none", cursor: "pointer", fontSize: "18px", opacity: 0.6 ,color:"#000"},
    translationRow: { display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px", backgroundColor: "#f9f9f9", borderRadius: "8px", marginBottom: "8px" },
    transText: { fontSize: "16px", fontWeight: "500", color: "#34495e" },
    actionBtn: { backgroundColor: "#fff",border: "1px solid #ddd", borderRadius: "8px",padding: "0 10px", height: "36px", width: "auto", display: "flex", alignItems: "center", justifyContent: "center", gap: "4px", cursor: "pointer", fontSize: "12px",fontWeight: "bold", color: "#555",boxShadow: "0 2px 5px rgba(0,0,0,0.05)", marginLeft: "5px" 
    },
    // 推しボタン
    oshiBtn: { backgroundColor: "#ff4757", color: "white", border: "none", borderRadius: "8px", padding: "0 12px", height: "36px", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", fontSize: "12px", fontWeight: "bold", boxShadow: "0 2px 5px rgba(0,0,0,0.1)", marginLeft: "5px" },
    // モーダル
    modalOverlay: { position: "fixed", top: 0, left: 0, width: "100%", height: "100%", backgroundColor: "rgba(0,0,0,0.5)", display: "flex", justifyContent: "center", alignItems: "center", zIndex: 1000 },
    modalContent: { backgroundColor: "white", padding: "30px", borderRadius: "16px", width: "90%", maxWidth: "400px", maxHeight: "80vh", overflowY: "auto", position: "relative" },
    modalClose: { position: "absolute", top: "10px", right: "10px", background: "none", border: "none", fontSize: "20px", cursor: "pointer" ,color:"#333"},
    vtuberItem: { display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 0",color:"#333", borderBottom: "1px solid #333" },
    groupBadge: { fontSize: "10px", backgroundColor: "#eee", padding: "2px 6px", borderRadius: "4px", color: "#666", marginRight: "8px" }
  };

  return (
    <div style={{ backgroundColor: "#ecf5ffff", minHeight: "100vh", paddingBottom: "50px" }}>
      <div style={styles.container}>
        <h1 style={styles.header}>🌏WORD EXPLORER with Vtuber🌏</h1>

        {/* 入力エリア */}
        <div style={styles.inputArea}>
          <div style={styles.textAreaWrapper}>
            <textarea
              style={styles.textArea}
              placeholder="日本語を入力..."
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
            />
            <button onClick={handleVoiceInput} style={{...styles.micBtn, transform: isListening ? "scale(1.2)" : "scale(1)"}}>
              {isListening ? "🔴" : "🎤音声入力"}
            </button>
          </div>
          
          <div style={styles.langSelector}>
            {languages.map((lang) => {
              const isActive = selectedLangs.includes(lang.code);
              return (
                <label key={lang.code} style={styles.langLabel(isActive)}>
                  <input type="checkbox" checked={isActive} onChange={() => toggleLanguage(lang.code)} style={{ display: "none" }} />
                  {lang.flag} {lang.name}
                </label>
              );
            })}
          </div>

          <button onClick={handleTranslate} disabled={loading || !inputText} style={styles.btnPrimary}>
            {loading ? "翻訳中..." : "一括翻訳🚀"}
          </button>
          {error && <p style={{ color: "red", fontSize: "12px" }}>{error}</p>}
        </div>

        {/* 履歴リスト */}
        <div style={styles.historyArea}>
          {history.length === 0 && <p style={{ textAlign: "center", color: "#aaa" }}>気軽に検索してみよう！</p>}
          
          {history.map((item) => (
            <div key={item.id} style={styles.card}>
              <div style={styles.cardHeader}>
                <span style={styles.originalText}>🇯🇵 {item.original}</span>
                <button onClick={() => handleDelete(item.id)} style={styles.deleteBtn}>🗑️削除</button>
              </div>
              <div>
                {item.translations.map((t, idx) => (
                  <div key={idx} style={styles.translationRow}>
                    <div style={{ display: "flex", alignItems: "center", gap: "10px", flex: 1 }}>
                      <span style={{ fontSize: "24px" }}>{t.flag}</span>
                      <div>
                        <div style={{ fontSize: "11px", color: "#888" }}>{t.name}</div>
                        <div style={styles.transText}>{t.text}</div>
                      </div>
                    </div>
                    <div style={{ display: "flex" }}>
                      <button onClick={() => handleCopy(t.text)} style={styles.actionBtn}>📋コピー</button>
                      <button onClick={() => handleSpeak(t.text, t.langCode)} style={styles.actionBtn}>🔊音声</button>
                      
                      {/* ★「推し」ボタン */}
                      <button 
                        onClick={() => handleShowVtubers(t.langCode, t.name)}
                        style={styles.oshiBtn}
                      >
                        📺 Vtuber
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ★VTuberリスト表示モーダル */}
      {showModal && (
        <div style={styles.modalOverlay} onClick={() => setShowModal(false)}>
          <div style={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <button style={styles.modalClose} onClick={() => setShowModal(false)}>✕</button>
            <h2 style={{ fontSize: "18px", marginBottom: "15px", borderBottom: "2px solid #ff4757", paddingBottom: "10px" }}>
              {currentLangName}を話すVTuberさん
            </h2>
            
            {currentVtuberList.length > 0 ? (
              <div>
                {currentVtuberList.map((v, i) => (
                  <div key={i} style={styles.vtuberItem}>
                    <div>
                      <span style={styles.groupBadge}>{v.group}</span>
                      <span style={{ fontWeight: "bold" }}>{v.name}</span>
                    </div>
                    <a 
                      href={v.url} 
                      target="_blank" 
                      rel="noreferrer"
                      style={{ color: "#ff0000", textDecoration: "none", fontSize: "14px", fontWeight: "bold" }}
                    >
                      YouTube ▶
                    </a>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ textAlign: "center", padding: "20px", color: "#666" }}>
                <p>登録データがまだありません...</p>
                <a 
                  href={`https://www.youtube.com/results?search_query=${currentLangName}+VTuber`} 
                  target="_blank" 
                  rel="noreferrer"
                  style={{ display: "block", marginTop: "10px", color: "#4A90E2" }}
                >
                  YouTubeで検索する 🔎
                </a>
              </div>
            )}
            
            <div style={{ marginTop: "20px", fontSize: "12px", color: "#aaa", textAlign: "center" }}>
               ※クリックでチャンネルへ移動
            </div>
          </div>
        </div>
      )}
    </div>
  );
}