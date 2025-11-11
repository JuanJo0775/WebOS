import React, { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import "./index.css";

/*
  WebOS Single-file (App.jsx)
  - Ventanas movibles, enfoque/z-order gestionado.
  - Docs con persistencia (localStorage) y export.
  - Paint con guardado/descarga.
  - AstroRun con control por teclado SOLO cuando la ventana está enfocada.
  - Barra de tareas, íconos inline SVG. Tipografía monoespaciada recomendada.
*/

/* ---------- Helpers & Storage ---------- */
const LS_KEY = "webos_files_v1";
const saveFilesToLS = (files) => localStorage.setItem(LS_KEY, JSON.stringify(files));
const loadFilesFromLS = () => {
  try {
    return JSON.parse(localStorage.getItem(LS_KEY) || "[]");
  } catch (e) {
    return [];
  }
};

const uid = (pre = "") => `${pre}${Date.now().toString(36)}${Math.floor(Math.random()*999).toString(36)}`;

/* ---------- Main App ---------- */
export default function App() {
  const [wins, setWins] = useState([]); // array of window objects
  const [zOrder, setZOrder] = useState([]); // uids in stacking order (last = top)
  const [files, setFiles] = useState(() => loadFilesFromLS());

  useEffect(() => {
    // initial welcome window
    openWindow("welcome", {
      title: "Centro de Control",
      content: <Welcome />,
      size: { w: 720, h: 420 },
    });
    // eslint-disable-next-line
  }, []);

  useEffect(() => saveFilesToLS(files), [files]);

  /* ---------- Welcome window ---------- */
  function Welcome() {
    return (
      <div className="h-full flex flex-col justify-center items-center text-center p-6">
        <h2 className="text-2xl font-bold mb-4">Bienvenido a WebOS 🚀</h2>
        <p className="text-white/80 max-w-lg mb-4">
          Doble clic en los íconos del escritorio para abrir aplicaciones como <b>Docs</b>, <b>Paint</b>, o el juego <b>AstroRun</b>.
        </p>
        <p className="text-sm text-white/60">
          Tus documentos se guardan localmente en el navegador.
        </p>
      </div>
    );
  }


  function openWindow(id, { title, content, size = { w: 720, h: 480 } } = {}) {
    const winUid = uid(id + "-");
    const w = {
      uid: winUid,
      id,
      title,
      content,
      x: Math.max(20, 60 + Math.random() * 120),
      y: Math.max(40, 60 + Math.random() * 80),
      w: size.w,
      h: size.h,
      minimized: false,
    };
    setWins((s) => [...s, w]);
    setZOrder((z) => [...z, winUid]);
    return winUid;
  }

  function closeWindow(winUid) {
    setWins((s) => s.filter((x) => x.uid !== winUid));
    setZOrder((z) => z.filter((u) => u !== winUid));
  }

  function focusWindow(winUid) {
    setZOrder((z) => {
      const filtered = z.filter((u) => u !== winUid);
      return [...filtered, winUid];
    });
  }

  function minimizeWindow(winUid) {
    setWins((s) => s.map((w) => (w.uid === winUid ? { ...w, minimized: true } : w)));
  }

  function restoreWindow(winUid) {
    setWins((s) => s.map((w) => (w.uid === winUid ? { ...w, minimized: false } : w)));
    focusWindow(winUid);
  }

  // open specific apps
  const openApp = (key) => {
    const map = {
      docs: { title: "Docs - Editor", content: <Docs files={files} setFiles={setFiles} /> , size:{w:820,h:520}},
      paint: { title: "Paint Pro", content: <Paint /> , size:{w:900,h:600}},
      game: { title: "AstroRun", content: <AstroRun /> , size:{w:760,h:460}},
      browser: { title: "Navegador", content: <BrowserSim /> , size:{w:980,h:620}},
      explorer: { title: "Explorador", content: <FileExplorer /> , size:{w:860,h:520}},
    };
    if (map[key]) openWindow(key, map[key]);
  };

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-gradient-to-br from-[#08102a] via-[#0b1b3a] to-[#22103a] text-white">
      <BackgroundVisual />
      <Desktop onOpen={openApp} />
      {/* Windows */}
      <div className="absolute inset-0 z-30 pointer-events-none">
        <AnimatePresence>
          {wins.map((w) => (
            <WindowShell
              key={w.uid}
              win={w}
              zIndex={zOrder.indexOf(w.uid)}
              onFocus={() => focusWindow(w.uid)}
              onClose={() => closeWindow(w.uid)}
              onMinimize={() => minimizeWindow(w.uid)}
              restore={() => restoreWindow(w.uid)}
              isTop={zOrder[zOrder.length-1] === w.uid}
            />
          ))}
        </AnimatePresence>
      </div>
      <Taskbar
        windows={wins}
        zOrder={zOrder}
        onClickApp={(k) => {
          if (k === "menu") openWindow("welcome", { title: "Centro de Control", content: <Welcome /> , size:{w:720,h:380} });
        }}
        onRestore={(uid) => restoreWindow(uid)}
        onMinimize={(uid) => minimizeWindow(uid)}
      />
    </div>
  );
}

/* ---------- Visual Background ---------- */
function BackgroundVisual() {
  return (
    <motion.div
      className="absolute inset-0 -z-20"
      initial={{ opacity: 0.9 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 1.2 }}
    >
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-indigo-900/20 via-sky-800/10 to-transparent" />
      <svg className="absolute right-0 bottom-0 opacity-10" width="800" height="600" viewBox="0 0 800 600" fill="none">
        <defs>
          <linearGradient id="g1" x1="0" x2="1"><stop offset="0" stopColor="#7c3aed"/><stop offset="1" stopColor="#06b6d4"/></linearGradient>
        </defs>
        <circle cx="600" cy="500" r="300" fill="url(#g1)" />
      </svg>
    </motion.div>
  );
}

/* ---------- Desktop with icons ---------- */
function Desktop({ onOpen }) {
  const icons = [
    { id: "docs", name: "Docs", glyph: glyphDoc() },
    { id: "paint", name: "Paint", glyph: glyphPaint() },
    { id: "game", name: "AstroRun", glyph: glyphGame() },
    { id: "browser", name: "Navegador", glyph: glyphBrowser() },
    { id: "explorer", name: "Archivos", glyph: glyphFolder() },
  ];

  return (
    <div className="p-8 h-full w-full relative">
      <h1 className="absolute left-8 top-6 text-2xl font-semibold tracking-tight drop-shadow-lg">WebOS</h1>
      <div className="absolute bottom-28 left-12 grid grid-cols-4 gap-6">
        {icons.map((ic) => (
          <div key={ic.id} onDoubleClick={() => onOpen(ic.id)} className="w-28 text-center cursor-pointer pointer-events-auto select-none">
            <motion.div whileHover={{ scale: 1.06 }} whileTap={{ scale: 0.98 }} className="mx-auto mb-2 w-20 h-20 rounded-2xl bg-white/6 flex items-center justify-center shadow-md backdrop-blur">
              {ic.glyph}
            </motion.div>
            <div className="text-sm text-white/90">{ic.name}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------- Window Shell (frame + drag + z-order) ---------- */
function WindowShell({ win, zIndex, onFocus, onClose, onMinimize, restore, isTop }) {
  const nodeRef = useRef(null);
  const [pos, setPos] = useState({ x: win.x, y: win.y });
  const [size, setSize] = useState({ w: win.w, h: win.h });
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    setPos({ x: win.x, y: win.y });
    setSize({ w: win.w, h: win.h });
  }, [win.x, win.y, win.w, win.h]);

  if (win.minimized) return null;

  return (
    <motion.div
      ref={nodeRef}
      className="absolute pointer-events-auto"
      style={{
        left: pos.x,
        top: pos.y,
        width: size.w,
        height: size.h,
        zIndex: 100 + zIndex,
      }}
      drag
      dragMomentum={false}
      dragElastic={0.08}
      dragConstraints={{ left: 0, top: 0, right: window.innerWidth - 120, bottom: window.innerHeight - 80 }}
      onDragStart={() => { setDragging(true); onFocus(); }}
      onDragEnd={(e, info) => {
        setDragging(false);
        setPos((p) => ({ x: Math.max(6, Math.min(info.point.x, window.innerWidth - 60 - size.w)), y: Math.max(6, Math.min(info.point.y, window.innerHeight - 40 - size.h)) }));
      }}
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1, boxShadow: isTop ? "0 20px 40px rgba(0,0,0,0.6)" : "0 8px 20px rgba(0,0,0,0.35)" }}
      exit={{ opacity: 0, scale: 0.96 }}
    >
      <div className={`flex flex-col bg-white/6 backdrop-blur rounded-2xl border border-white/8 overflow-hidden h-full`}>
        <div onMouseDown={onFocus} className="flex items-center justify-between px-3 py-2 border-b border-white/6">
          <div className="flex items-center gap-3">
            <div className="w-2 h-2 rounded-full bg-red-500" />
            <div className="w-2 h-2 rounded-full bg-yellow-400" />
            <div className="w-2 h-2 rounded-full bg-green-400" />
            <div className="ml-2 font-semibold text-sm">{win.title}</div>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => onMinimize(win.uid)} className="px-2 py-1 rounded bg-white/8 text-xs">—</button>
            <button onClick={() => restore && restore(win.uid)} className="px-2 py-1 rounded bg-white/8 text-xs">▢</button>
            <button onClick={() => onClose(win.uid)} className="px-2 py-1 rounded bg-white/8 text-xs">✕</button>
          </div>
        </div>
        <div className="p-3 h-[calc(100%-48px)] overflow-auto" style={{ fontFamily: 'inherit' }}>
          {/*
              We render the content inside a small context so apps can detect focus via isTop prop.
              To allow apps to know if they're focused, we clone with a prop `__isTop`.
           */}
          {React.cloneElement(win.content, { __isTop: isTop, __winUid: win.uid })}
        </div>
      </div>
    </motion.div>
  );
}

/* ---------- Taskbar ---------- */
function Taskbar({ windows, zOrder, onClickApp, onRestore, onMinimize }) {
  return (
    <div className="absolute left-0 right-0 bottom-0 h-18 flex items-center justify-between px-4 py-3 bg-black/30 backdrop-blur border-t border-white/6 z-40">
      <div className="flex items-center gap-3">
        <button onClick={() => onClickApp("menu")} className="px-3 py-2 bg-white/6 rounded-xl">Inicio</button>
        {windows.map((w) => (
          <div key={w.uid} className="flex items-center gap-2">
            <button
              onClick={() => {
                // if minimized, restore; else bring to top
                if (w.minimized) onRestore(w.uid);
                else onRestore(w.uid); // bring to top
              }}
              className="px-3 py-2 rounded bg-white/6 text-sm"
            >
              {w.title}
            </button>
          </div>
        ))}
      </div>
      <div className="text-sm text-white/70">{new Date().toLocaleTimeString()}</div>
    </div>
  );
}

/* ---------- APPS (Docs, Paint, BrowserSim, FileExplorer, AstroRun) ---------- */

/* ---------- Docs: editor with files persistence ---------- */
function Docs({ files = [], setFiles, __isTop, __winUid }) {
  // files is an array of { id, name, html }
  const [localFiles, setLocalFiles] = useState(files || []);
  const [activeId, setActiveId] = useState(localFiles[0]?.id || null);
  const [loading, setLoading] = useState(false);
  const editorRef = useRef();

  useEffect(() => {
    setLocalFiles(files || []);
    setActiveId((f) => f || (files[0]?.id || null));
  }, [files]);

  useEffect(() => {
    if (activeId) {
      const f = localFiles.find((x) => x.id === activeId);
      if (f && editorRef.current) editorRef.current.innerHTML = f.html;
    }
  }, [activeId, localFiles]);

  function createFile() {
    const f = { id: uid("f-"), name: `Documento-${localFiles.length + 1}.html`, html: "<h2>Documento nuevo</h2><p>Escribe...</p>" };
    const next = [f, ...localFiles];
    setLocalFiles(next);
    setFiles(next);
    setActiveId(f.id);
  }

  function saveEditor() {
    if (!activeId || !editorRef.current) return;
    const html = editorRef.current.innerHTML;
    const next = localFiles.map((x) => (x.id === activeId ? { ...x, html } : x));
    setLocalFiles(next);
    setFiles(next);
    alert("Documento guardado localmente.");
  }

  function exportFile() {
    const f = localFiles.find((x) => x.id === activeId);
    if (!f) return;
    const blob = new Blob([f.html], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = f.name;
    a.click();
    URL.revokeObjectURL(url);
  }

  function deleteFile(id) {
    const next = localFiles.filter((x) => x.id !== id);
    setLocalFiles(next);
    setFiles(next);
    if (activeId === id && next[0]) setActiveId(next[0].id);
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-3">
          <button onClick={createFile} className="px-3 py-1 rounded bg-white/6">Nuevo</button>
          <button onClick={saveEditor} className="px-3 py-1 rounded bg-white/6">Guardar</button>
          <button onClick={exportFile} className="px-3 py-1 rounded bg-white/6">Exportar</button>
        </div>
        <div className="text-xs text-white/70">Docs (persistencia local)</div>
      </div>

      <div className="flex gap-4 h-full">
        <aside className="w-56 p-2 bg-white/4 rounded-lg overflow-auto border border-white/6">
          {localFiles.length === 0 ? <div className="text-sm text-white/70">No hay archivos</div> : null}
          <ul className="space-y-2">
            {localFiles.map((f) => (
              <li key={f.id} className="flex items-center justify-between">
                <button onClick={() => setActiveId(f.id)} className={`text-sm text-left truncate pr-2 ${f.id === activeId ? "font-semibold" : "text-white/90"}`}>{f.name}</button>
                <div className="flex gap-1">
                  <button onClick={() => deleteFile(f.id)} className="text-xs px-2 rounded bg-white/6">🗑</button>
                </div>
              </li>
            ))}
          </ul>
        </aside>

        <main className="flex-1 flex flex-col">
          <div className="p-2 bg-white/5 rounded mb-2 text-xs text-white/70">Haz click en el área para editar. Guardar preserva en localStorage.</div>
          <div ref={editorRef} contentEditable className="flex-1 p-4 rounded bg-white/6 overflow-auto" style={{ minHeight: 240 }} />
        </main>
      </div>
    </div>
  );
}

/* ---------- Paint: canvas that saves to localStorage and download ---------- */
function Paint({ __isTop }) {
  const canvasRef = useRef();
  const [tool, setTool] = useState("brush");
  const [color, setColor] = useState("#ffffff");
  const [size, setSize] = useState(4);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      const rect = c.getBoundingClientRect();
      c.width = rect.width * dpr;
      c.height = rect.height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
    };
    resize();
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    let drawing = false;
    const pos = (e) => {
      const r = c.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    function down(e) {
      drawing = true;
      ctx.beginPath();
      const p = pos(e);
      ctx.moveTo(p.x, p.y);
    }
    function move(e) {
      if (!drawing) return;
      const p = pos(e);
      ctx.lineTo(p.x, p.y);
      ctx.strokeStyle = color;
      ctx.lineWidth = size;
      ctx.stroke();
    }
    function up() { drawing = false; }
    c.addEventListener("pointerdown", down);
    c.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    return () => {
      c.removeEventListener("pointerdown", down);
      c.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
  }, [color, size]);

  function clear() {
    const c = canvasRef.current;
    const ctx = c.getContext("2d");
    ctx.clearRect(0, 0, c.width, c.height);
  }

  function download() {
    const c = canvasRef.current;
    const url = c.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = url;
    a.download = "paint.png";
    a.click();
  }

  return (
    <div className="h-full flex flex-col">
      <div className="flex items-center gap-3 mb-3">
        <div>
          <label className="text-xs mr-2">Color</label>
          <input type="color" value={color} onChange={(e)=>setColor(e.target.value)} />
        </div>
        <div>
          <label className="text-xs mr-2">Tamaño</label>
          <input type="range" min="1" max="24" value={size} onChange={(e)=>setSize(e.target.value)} />
        </div>
        <button onClick={clear} className="px-3 py-1 rounded bg-white/6">Limpiar</button>
        <button onClick={download} className="px-3 py-1 rounded bg-white/6">Descargar</button>
      </div>
      <div className="flex-1 rounded-lg overflow-hidden border border-white/6">
        <canvas ref={canvasRef} style={{ width: "100%", height: "100%", display: "block" }} />
      </div>
    </div>
  );
}

/* ---------- BrowserSim ---------- */
function BrowserSim() {
  const [url, setUrl] = useState("https://example.local");
  const [content, setContent] = useState("Contenido simulado. No carga páginas reales.");
  function go() { setContent(`Simulación: ${url}`); }
  return (
    <div className="h-full flex flex-col">
      <div className="flex gap-2 mb-3">
        <input className="flex-1 p-2 rounded bg-white/6" value={url} onChange={(e)=>setUrl(e.target.value)} />
        <button onClick={go} className="px-3 py-1 rounded bg-white/6">Ir</button>
      </div>
      <div className="flex-1 p-4 rounded bg-white/5 overflow-auto">{content}</div>
    </div>
  );
}

/* ---------- FileExplorer ---------- */
function FileExplorer() {
  const items = ["Documento.md", "Imagen.png", "Notas.txt"];
  return (
    <div className="h-full grid grid-cols-3 gap-4">
      {items.map((it) => (
        <div key={it} className="p-4 rounded bg-white/6 border border-white/8">{it}</div>
      ))}
    </div>
  );
}

/* ---------- AstroRun: arcade, keyboard active only when focused ---------- */
function AstroRun({ __isTop }) {
  const [running, setRunning] = useState(false);
  const [playerY, setPlayerY] = useState(120);
  const [obs, setObs] = useState([]);
  const [score, setScore] = useState(0);
  const rafRef = useRef(null);

  useEffect(() => {
    function step() {
      setObs((o) => {
        const next = o.map((x) => ({ ...x, x: x.x - 6 })).filter((x) => x.x > -40);
        if (Math.random() < 0.04) next.push({ id: uid("o-"), x: 820, y: 20 + Math.random() * 260 });
        return next;
      });
      setScore((s) => s + 1);
      rafRef.current = requestAnimationFrame(step);
    }
    if (running) rafRef.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafRef.current);
  }, [running]);

  useEffect(() => {
    // collision detect
    const id = setInterval(() => {
      obs.forEach((o) => {
        if (o.x < 80 && o.x > 40 && Math.abs(o.y - playerY) < 28) {
          setRunning(false);
          setObs([]);
          setScore(0);
        }
      });
    }, 80);
    return () => clearInterval(id);
  }, [obs, playerY]);

  useEffect(() => {
    // keyboard controls only when this window is top (focused)
    function onKey(e) {
      if (!__isTop) return;
      if (e.key === "ArrowUp") setPlayerY((p) => Math.max(4, p - 28));
      if (e.key === "ArrowDown") setPlayerY((p) => Math.min(320, p + 28));
      if (e.key === " ") setRunning((r) => !r);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [__isTop]);

  return (
    <div className="h-full flex flex-col">
      <div className="flex justify-between mb-3">
        <div>AstroRun — evita obstáculos (↑↓), Space para iniciar</div>
        <div className="flex gap-2"><div>Score: {score}</div><button onClick={()=>setRunning(r=>!r)} className="px-3 py-1 rounded bg-white/6">{running ? "Pausa" : "Jugar"}</button></div>
      </div>
      <div className="flex-1 relative bg-gradient-to-b from-sky-900 to-indigo-900 rounded-lg overflow-hidden" style={{height:340}}>
        <div style={{position:'absolute', left:40, top:playerY, width:26, height:22, background:'#fff', borderRadius:6}} />
        {obs.map(o=>(
          <div key={o.id} style={{position:'absolute', left:o.x, top:o.y, width:22, height:22, background:'#ff6b6b', borderRadius:6}} />
        ))}
      </div>
    </div>
  );
}

/* ---------- Minimal glyphs (inline SVG) ---------- */
function glyphDoc() {
  return <svg width="36" height="36" viewBox="0 0 24 24" fill="none"><rect x="3" y="3" width="18" height="18" rx="3" stroke="white" strokeOpacity="0.9" strokeWidth="1.2"/><path d="M7 8h10M7 12h10M7 16h6" stroke="white" strokeOpacity="0.9" strokeWidth="1.2" strokeLinecap="round"/></svg>;
}
function glyphPaint() {
  return <svg width="36" height="36" viewBox="0 0 24 24" fill="none"><circle cx="8" cy="8" r="2.2" stroke="white" strokeOpacity="0.9" strokeWidth="1.2"/><path d="M3 21c2-4 8-8 12-8 0 4-4 8-8 8-2 0-4 0-4 0z" stroke="white" strokeOpacity="0.9" strokeWidth="1.2" fill="white" fillOpacity="0.05"/></svg>;
}
function glyphGame() {
  return <svg width="36" height="36" viewBox="0 0 24 24" fill="none"><rect x="3" y="6" width="18" height="12" rx="2" stroke="white" strokeOpacity="0.9" strokeWidth="1.2"/><circle cx="9" cy="12" r="1.4" fill="white"/><path d="M15 11v2M13 12h2" stroke="white" strokeOpacity="0.9" strokeWidth="1.2" strokeLinecap="round"/></svg>;
}
function glyphBrowser() {
  return <svg width="36" height="36" viewBox="0 0 24 24" fill="none"><rect x="3" y="4" width="18" height="16" rx="2" stroke="white" strokeOpacity="0.9" strokeWidth="1.2"/><path d="M3 8h18" stroke="white" strokeOpacity="0.9" strokeWidth="1.2"/></svg>;
}
function glyphFolder() {
  return <svg width="36" height="36" viewBox="0 0 24 24" fill="none"><path d="M3 7a2 2 0 0 1 2-2h3l2 2h7a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z" stroke="white" strokeOpacity="0.9" strokeWidth="1.2" fill="white" fillOpacity="0.03"/></svg>;
}
