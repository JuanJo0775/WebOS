import React, { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence, useDragControls } from "framer-motion";
import "./index.css";

/* -------------------- CONSTANTES -------------------- */
const LS_FILES = "webos_files_v1";
const LS_ICONS = "webos_icons_v1";
const LS_THEME = "webos_theme";

const load = (k, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(k) || "null") ?? fallback;
  } catch {
    return fallback;
  }
};
const save = (k, v) => localStorage.setItem(k, JSON.stringify(v));
const uid = (pre = "") =>
  `${pre}${Date.now().toString(36)}${Math.floor(Math.random() * 999).toString(36)}`;

/* -------------------- APP -------------------- */
export default function App() {
  const [theme, setTheme] = useState(() => load(LS_THEME, "dark"));
  const [wins, setWins] = useState([]);
  const [zOrder, setZOrder] = useState([]);
  const [files, setFiles] = useState(() => load(LS_FILES, []));
  const [time, setTime] = useState(() => new Date().toLocaleTimeString());
  const [iconPositions, setIconPositions] = useState(() => {
    const saved = load(LS_ICONS, {});
    return Object.keys(saved).length
      ? saved
      : {
          docs: { x: 60, y: 120 },
          paint: { x: 60, y: 240 },
          game: { x: 200, y: 120 },
          browser: { x: 200, y: 240 },
          explorer: { x: 340, y: 120 },
        };
  });

  /* -------------------- EFECTOS -------------------- */
  useEffect(() => {
    save(LS_ICONS, iconPositions);
    save(LS_FILES, files);
  }, [iconPositions, files]);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    save(LS_THEME, theme);
  }, [theme]);

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date().toLocaleTimeString()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!wins.some(w => w.id === "welcome")) {
      openWindow("welcome", {
        title: "Centro de Control",
        content: <Welcome />,
        size: { w: 720, h: 420 },
      });
    }
  }, []);

  /* -------------------- FUNCIONES DE VENTANAS -------------------- */
  const openWindow = (id, { title, content, size = { w: 720, h: 480 } }) => {
    if (id === "welcome" && wins.some(w => w.id === "welcome")) return;
    const win = {
      uid: uid(id + "-"),
      id,
      title,
      content,
      ...size,
      x: 100 + Math.random() * 100,
      y: 80 + Math.random() * 100,
      minimized: false,
      maximized: false,
    };
    setWins(s => [...s, win]);
    setZOrder(z => [...z, win.uid]);
  };

  const closeWindow = uid => {
    setWins(s => s.filter(w => w.uid !== uid));
    setZOrder(z => z.filter(x => x !== uid));
  };

  const focusWindow = uid =>
    setZOrder(z => [...z.filter(x => x !== uid), uid]);

  const minimizeWindow = uid =>
    setWins(s => s.map(w => (w.uid === uid ? { ...w, minimized: true } : w)));

  const restoreWindow = uid =>
    setWins(s =>
      s.map(w =>
        w.uid === uid ? { ...w, minimized: false } : w
      )
    );

  const toggleMaximize = uid =>
    setWins(s =>
      s.map(w => {
        if (w.uid !== uid) return w;
        return w.maximized
          ? { ...w, maximized: false, ...w.prev }
          : {
              ...w,
              prev: { x: w.x, y: w.y, w: w.w, h: w.h },
              maximized: true,
              x: 6,
              y: 6,
              w: window.innerWidth - 12,
              h: window.innerHeight - 84,
            };
      })
    );

  const updateGeometry = (uid, g) =>
    setWins(s =>
      s.map(w =>
        w.uid === uid
          ? { ...w, ...g }
          : w
      )
    );

  /* -------------------- MAPA DE APPS -------------------- */
  const openApp = key => {
    const apps = {
      docs: {
        title: "Docs - Editor",
        content: <Docs files={files} setFiles={setFiles} />,
        size: { w: 820, h: 520 },
      },
      paint: { title: "Paint Pro", content: <Paint />, size: { w: 900, h: 600 } },
      game: { title: "AstroRun", content: <AstroRun />, size: { w: 760, h: 460 } },
      browser: { title: "Navegador", content: <BrowserSim />, size: { w: 960, h: 600 } },
      explorer: {
        title: "Explorador",
        content: (
          <FileExplorer
            files={files}
            setFiles={setFiles}
            openImage={f =>
              openWindow("image", {
                title: f.name,
                content: <ImageViewer src={f.dataUrl} name={f.name} />,
                size: { w: 640, h: 480 },
              })
            }
          />
        ),
        size: { w: 860, h: 520 },
      },
    };
    if (apps[key]) openWindow(key, apps[key]);
  };

  /* -------------------- RENDER -------------------- */
  return (
    <div className="relative h-screen w-screen overflow-hidden select-none">
      <BackgroundVisual />
      <Desktop
        iconPositions={iconPositions}
        setIconPositions={setIconPositions}
        onOpen={openApp}
      />

      <AnimatePresence>
        {wins.map(w =>
          !w.minimized ? (
            <WindowShell
              key={w.uid}
              win={w}
              zIndex={zOrder.indexOf(w.uid)}
              onFocus={() => focusWindow(w.uid)}
              onClose={() => closeWindow(w.uid)}
              onMinimize={() => minimizeWindow(w.uid)}
              onMaximize={() => toggleMaximize(w.uid)}
              updateGeometry={g => updateGeometry(w.uid, g)}
              isTop={zOrder[zOrder.length - 1] === w.uid}
            />
          ) : null
        )}
      </AnimatePresence>

      <Taskbar
        windows={wins}
        theme={theme}
        time={time}
        toggleTheme={() => setTheme(t => (t === "dark" ? "light" : "dark"))}
        onMenu={() =>
          openWindow("welcome", {
            title: "Centro de Control",
            content: <Welcome />,
            size: { w: 720, h: 380 },
          })
        }
        onRestore={restoreWindow}
      />
    </div>
  );
}

/* -------------------- COMPONENTES -------------------- */
function Welcome() {
  return (
    <div className="flex flex-col items-center justify-center h-full text-center space-y-6">
      <h2 className="text-3xl font-bold text-white/90">✨ Bienvenido a WebOS ✨</h2>
      <p className="text-white/70 max-w-md leading-relaxed">
        Entorno web con escritorio, apps integradas, persistencia local y animaciones suaves.
      </p>
      <ul className="text-sm text-white/60 space-y-1">
        <li>🖱️ Doble clic para abrir apps.</li>
        <li>🪟 Arrastra las ventanas desde su barra.</li>
        <li>🎨 Paint y Archivos soportan imágenes locales.</li>
        <li>🌗 Cambia entre modos claro/oscuro.</li>
      </ul>
    </div>
  );
}

/* Fondo dinámico */
function BackgroundVisual() {
  return (
    <motion.div className="absolute inset-0 bg-gradient-to-br from-[#0a0f2d] via-[#151a3a] to-[#2a1040]" />
  );
}

/* Escritorio */
function Desktop({ onOpen, iconPositions, setIconPositions }) {
  const icons = [
    { id: "docs", name: "Docs", glyph: glyphDoc() },
    { id: "paint", name: "Paint", glyph: glyphPaint() },
    { id: "game", name: "AstroRun", glyph: glyphGame() },
    { id: "browser", name: "Navegador", glyph: glyphBrowser() },
    { id: "explorer", name: "Archivos", glyph: glyphFolder() },
  ];
  return (
    <div className="absolute inset-0">
      {icons.map(ic => (
        <motion.div
          key={ic.id}
          className="absolute text-center cursor-pointer"
          style={iconPositions[ic.id]}
          drag
          dragMomentum={false}
          onDragEnd={(e, info) =>
            setIconPositions(p => ({ ...p, [ic.id]: { x: info.point.x, y: info.point.y } }))
          }
          onDoubleClick={() => onOpen(ic.id)}
          whileTap={{ scale: 0.95 }}
        >
          <div className="w-20 h-20 mx-auto rounded-2xl bg-white/10 flex items-center justify-center backdrop-blur">
            {ic.glyph}
          </div>
          <div className="mt-2 text-white/90 text-sm">{ic.name}</div>
        </motion.div>
      ))}
    </div>
  );
}

/* Ventanas */
function WindowShell({ win, zIndex, onFocus, onClose, onMinimize, onMaximize, updateGeometry, isTop }) {
  const dragControls = useDragControls();
  const handlePointer = e => {
    dragControls.start(e);
    onFocus();
  };
  return (
    <motion.div
      style={{ left: win.x, top: win.y, width: win.w, height: win.h, zIndex: 100 + zIndex }}
      className="absolute rounded-2xl border border-white/10 bg-white/10 backdrop-blur overflow-hidden"
      drag
      dragControls={dragControls}
      dragListener={false}
      onDragEnd={(e, info) =>
        updateGeometry(win.uid, {
          x: Math.max(0, info.point.x),
          y: Math.max(0, info.point.y),
        })
      }
      animate={{
        boxShadow: isTop ? "0 12px 28px rgba(0,0,0,0.5)" : "0 4px 10px rgba(0,0,0,0.3)",
      }}
    >
      <div
        onPointerDown={handlePointer}
        className="flex items-center justify-between px-3 py-2 border-b border-white/10 bg-white/5"
      >
        <div className="flex gap-2">
          <button onClick={() => onClose(win.uid)} className="w-3 h-3 rounded-full bg-red-500" />
          <button onClick={() => onMinimize(win.uid)} className="w-3 h-3 rounded-full bg-yellow-400" />
          <button onClick={() => onMaximize(win.uid)} className="w-3 h-3 rounded-full bg-green-500" />
        </div>
        <div className="text-sm text-white/90">{win.title}</div>
      </div>
      <div className="p-3 h-[calc(100%-36px)] overflow-auto text-white/90">
        {win.content}
      </div>
    </motion.div>
  );
}

/* Taskbar */
function Taskbar({ windows, theme, time, toggleTheme, onMenu, onRestore }) {
  return (
    <div className="absolute bottom-0 left-0 right-0 h-16 bg-black/30 backdrop-blur flex items-center justify-between px-6 border-t border-white/10">
      <div className="flex gap-3">
        <button onClick={onMenu} className="px-4 py-2 bg-white/10 rounded-xl">Inicio</button>
        {windows.map(w => (
          <button key={w.uid} onClick={() => onRestore(w.uid)} className="px-3 py-1 bg-white/10 rounded">
            {w.title}
          </button>
        ))}
      </div>
      <div className="flex items-center gap-3 text-white/80">
        <button onClick={toggleTheme}>{theme === "dark" ? "🌞" : "🌙"}</button>
        <span>{time}</span>
      </div>
    </div>
  );
}

/* -------------------- APPS -------------------- */
function Docs({ files, setFiles }) {
  const [active, setActive] = useState(files[0]?.id || null);
  const editorRef = useRef();
  const create = () => {
    const f = { id: uid("f-"), name: `Doc-${files.length + 1}`, html: "<p>Nuevo documento</p>" };
    const next = [f, ...files];
    setFiles(next);
    setActive(f.id);
  };
  const save = () => {
    const html = editorRef.current.innerHTML;
    setFiles(f => f.map(x => (x.id === active ? { ...x, html } : x)));
  };
  const f = files.find(x => x.id === active);
  return (
    <div className="flex h-full gap-3">
      <aside className="w-48 bg-white/5 rounded-lg p-2">
        <button onClick={create} className="w-full mb-2 bg-white/10 rounded p-1">Nuevo</button>
        {files.map(x => (
          <div key={x.id} onClick={() => setActive(x.id)} className={`text-sm cursor-pointer truncate ${x.id === active ? "font-semibold" : ""}`}>
            {x.name}
          </div>
        ))}
      </aside>
      <main className="flex-1 bg-white/10 rounded p-3 overflow-auto">
        <div
          ref={editorRef}
          contentEditable
          className="min-h-[200px] outline-none"
          dangerouslySetInnerHTML={{ __html: f?.html || "" }}
          onInput={save}
        />
      </main>
    </div>
  );
}

function Paint() {
  const ref = useRef();
  const [color, setColor] = useState("#ffffff");
  const [size, setSize] = useState(4);
  useEffect(() => {
    const c = ref.current, ctx = c.getContext("2d");
    const resize = () => {
      const { width, height } = c.getBoundingClientRect();
      c.width = width * 2; c.height = height * 2; ctx.scale(2, 2);
      ctx.lineCap = "round"; ctx.lineJoin = "round";
    };
    resize(); window.addEventListener("resize", resize);
    let draw = false;
    const pos = e => ({ x: e.offsetX, y: e.offsetY });
    c.onpointerdown = e => { draw = true; const p = pos(e); ctx.beginPath(); ctx.moveTo(p.x, p.y); };
    c.onpointermove = e => { if (!draw) return; const p = pos(e); ctx.lineTo(p.x, p.y); ctx.strokeStyle = color; ctx.lineWidth = size; ctx.stroke(); };
    window.onpointerup = () => (draw = false);
    return () => window.removeEventListener("resize", resize);
  }, [color, size]);
  return (
    <div className="h-full flex flex-col">
      <div className="flex gap-3 mb-2">
        <input type="color" value={color} onChange={e => setColor(e.target.value)} />
        <input type="range" min="1" max="40" value={size} onChange={e => setSize(+e.target.value)} />
      </div>
      <canvas ref={ref} className="flex-1 bg-black/20 rounded cursor-crosshair" />
    </div>
  );
}

function BrowserSim() {
  const [url, setUrl] = useState("https://ejemplo.com");
  const [txt, setTxt] = useState("Simulador de navegador.");
  return (
    <div className="flex flex-col h-full">
      <div className="flex gap-2 mb-2">
        <input className="flex-1 bg-white/10 p-1 rounded" value={url} onChange={e => setUrl(e.target.value)} />
        <button onClick={() => setTxt("Simulando " + url)} className="bg-white/10 px-2 rounded">Ir</button>
      </div>
      <div className="flex-1 bg-white/5 rounded p-3">{txt}</div>
    </div>
  );
}

function FileExplorer({ files, setFiles, openImage }) {
  const upload = e => {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => {
      const newFile = { id: uid("img-"), name: f.name, type: "img", dataUrl: reader.result };
      setFiles(v => [newFile, ...v]);
    };
    reader.readAsDataURL(f    );
  };

  return (
    <div className="h-full flex flex-col">
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-white/80 font-semibold">Archivos</h3>
        <input
          type="file"
          accept="image/*"
          onChange={upload}
          className="text-sm text-white/60"
        />
      </div>

      <div className="grid grid-cols-4 gap-3 overflow-auto">
        {files.map(f => (
          <div
            key={f.id}
            onDoubleClick={() => f.type === "img" && openImage(f)}
            className="flex flex-col items-center justify-center p-2 bg-white/5 rounded-lg hover:bg-white/10 cursor-pointer"
          >
            {f.type === "img" ? (
              <img src={f.dataUrl} alt={f.name} className="w-16 h-16 object-cover rounded" />
            ) : (
              <div className="w-16 h-16 bg-white/10 rounded flex items-center justify-center text-xs">
                DOC
              </div>
            )}
            <span className="mt-1 text-xs text-white/70 truncate w-full text-center">{f.name}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* Visor de imágenes */
function ImageViewer({ src, name }) {
  return (
    <div className="flex flex-col h-full items-center justify-center gap-2">
      <img src={src} alt={name} className="max-h-[80%] rounded-lg border border-white/20" />
      <p className="text-sm text-white/70">{name}</p>
    </div>
  );
}

/* Juego sencillo tipo AstroRun */
function AstroRun() {
  const [pos, setPos] = useState(200);
  const [obs, setObs] = useState([]);
  const [score, setScore] = useState(0);
  const ref = useRef();

  useEffect(() => {
    const gen = setInterval(() => {
      setObs(o => [...o, { id: uid("o-"), x: 700, y: Math.random() * 300 }]);
    }, 1500);
    return () => clearInterval(gen);
  }, []);

  useEffect(() => {
    const move = e => {
      if (e.key === "ArrowUp") setPos(p => Math.max(0, p - 30));
      if (e.key === "ArrowDown") setPos(p => Math.min(360, p + 30));
    };
    window.addEventListener("keydown", move);
    return () => window.removeEventListener("keydown", move);
  }, []);

  useEffect(() => {
    const loop = setInterval(() => {
      setObs(o =>
        o
          .map(x => ({ ...x, x: x.x - 6 }))
          .filter(x => x.x > -30)
      );
      setScore(s => s + 1);
    }, 50);
    return () => clearInterval(loop);
  }, []);

  useEffect(() => {
    const hit = obs.some(o => Math.abs(o.x - 50) < 30 && Math.abs(o.y - pos) < 30);
    if (hit) {
      alert(`☄️ Game Over - Puntuación: ${score}`);
      setObs([]);
      setScore(0);
    }
  }, [obs]);

  return (
    <div
      ref={ref}
      className="relative w-full h-full bg-gradient-to-b from-indigo-900 to-sky-800 rounded-lg overflow-hidden"
    >
      <div className="absolute left-10" style={{ top: pos }}>
        <svg width="30" height="30" viewBox="0 0 24 24" fill="#fff">
          <path d="M12 2L15 8L22 9L17 14L18 21L12 18L6 21L7 14L2 9L9 8L12 2Z" />
        </svg>
      </div>
      {obs.map(o => (
        <div
          key={o.id}
          className="absolute bg-pink-500 rounded-full"
          style={{ left: o.x, top: o.y, width: 20, height: 20 }}
        />
      ))}
      <div className="absolute top-2 right-4 text-white/80 text-sm">
        Puntos: {score}
      </div>
    </div>
  );
}

/* -------------------- ICONOS SVG -------------------- */
function glyphDoc() {
  return (
    <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
      <path d="M7 2h8l5 5v15a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1z" />
    </svg>
  );
}
function glyphPaint() {
  return (
    <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
      <path d="M12 20h9" />
      <path d="M12 4h9" />
      <path d="M3 12h18" />
    </svg>
  );
}
function glyphGame() {
  return (
    <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
      <circle cx="12" cy="12" r="10" />
      <path d="M15 10l-4 4m0-4l4 4" />
    </svg>
  );
}
function glyphBrowser() {
  return (
    <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
      <circle cx="12" cy="12" r="10" />
      <path d="M2 12h20M12 2a15 15 0 0 1 0 20" />
    </svg>
  );
}
function glyphFolder() {
  return (
    <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
      <path d="M3 7h5l2 3h11v9H3z" />
    </svg>
  );
}
