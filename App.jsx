import { useState, useEffect } from "react";

const ROOMS = ["Kitchen", "Living Room", "Bathroom", "Bedroom", "Dining Room", "Garage", "Laundry Room", "Office"];

const ROOM_EMOJIS = {
  "Kitchen": "🍳", "Living Room": "🛋️", "Bathroom": "🚿",
  "Bedroom": "🛏️", "Dining Room": "🍽️", "Garage": "🚗",
  "Laundry Room": "🧺", "Office": "💻"
};

const FREQ_OPTIONS = [
  { label: "Daily", days: 1 },
  { label: "Weekly", days: 7 },
  { label: "Bi-weekly", days: 14 },
  { label: "Monthly", days: 30 },
];

const COLORS = [
  "#FF6B6B","#FF9F43","#FFEAA7","#55EFC4","#74B9FF","#A29BFE","#FD79A8","#00CEC9"
];

function getDaysOverdue(task) {
  if (!task.lastCleaned) return null;
  const last = new Date(task.lastCleaned);
  const now = new Date();
  const diffDays = Math.floor((now - last) / (1000 * 60 * 60 * 24));
  return diffDays - task.frequencyDays;
}

function StatusBadge({ task }) {
  const overdue = getDaysOverdue(task);
  if (!task.lastCleaned) return <span style={badge("#aaa","#fff")}>Never done</span>;
  if (overdue > 0) return <span style={badge("#FF6B6B","#fff")}>⚠️ {overdue}d overdue</span>;
  if (overdue === 0) return <span style={badge("#FF9F43","#fff")}>Due today</span>;
  return <span style={badge("#55EFC4","#333")}>✓ {Math.abs(overdue)}d left</span>;
}

function badge(bg, color) {
  return {
    background: bg, color, borderRadius: 20, padding: "2px 10px",
    fontSize: 12, fontWeight: 700, whiteSpace: "nowrap"
  };
}

const defaultTasks = [
  { id: 1, name: "Wipe counters", room: "Kitchen", frequencyDays: 1, lastCleaned: null, color: COLORS[0] },
  { id: 2, name: "Mop floor", room: "Kitchen", frequencyDays: 7, lastCleaned: null, color: COLORS[1] },
  { id: 3, name: "Scrub toilet", room: "Bathroom", frequencyDays: 7, lastCleaned: null, color: COLORS[2] },
  { id: 4, name: "Vacuum carpet", room: "Living Room", frequencyDays: 7, lastCleaned: null, color: COLORS[4] },
  { id: 5, name: "Change sheets", room: "Bedroom", frequencyDays: 14, lastCleaned: null, color: COLORS[5] },
];

export default function App() {
  const [tasks, setTasks] = useState(() => {
    try {
      const saved = localStorage.getItem("cleaningTasks");
      return saved ? JSON.parse(saved) : defaultTasks;
    } catch { return defaultTasks; }
  });

  const [selectedRoom, setSelectedRoom] = useState("All");
  const [showAdd, setShowAdd] = useState(false);
  const [newTask, setNewTask] = useState({ name: "", room: ROOMS[0], frequencyDays: 7, color: COLORS[0] });
  const [filter, setFilter] = useState("all");
  const [installPrompt, setInstallPrompt] = useState(null);
  const [showInstallBanner, setShowInstallBanner] = useState(false);

  useEffect(() => {
    try { localStorage.setItem("cleaningTasks", JSON.stringify(tasks)); } catch {}
  }, [tasks]);

  // Capture the install prompt for Android/Chrome
  useEffect(() => {
    const handler = (e) => {
      e.preventDefault();
      setInstallPrompt(e);
      setShowInstallBanner(true);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const handleInstall = async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    if (outcome === "accepted") setShowInstallBanner(false);
    setInstallPrompt(null);
  };

  const markDone = (id) => {
    setTasks(ts => ts.map(t => t.id === id ? { ...t, lastCleaned: new Date().toISOString() } : t));
  };

  const deleteTask = (id) => setTasks(ts => ts.filter(t => t.id !== id));

  const addTask = () => {
    if (!newTask.name.trim()) return;
    setTasks(ts => [...ts, { ...newTask, id: Date.now(), lastCleaned: null }]);
    setNewTask({ name: "", room: ROOMS[0], frequencyDays: 7, color: COLORS[0] });
    setShowAdd(false);
  };

  const rooms = ["All", ...ROOMS.filter(r => tasks.some(t => t.room === r))];

  let filtered = tasks
    .filter(t => selectedRoom === "All" || t.room === selectedRoom)
    .filter(t => {
      if (filter === "overdue") return getDaysOverdue(t) > 0 || !t.lastCleaned;
      if (filter === "upcoming") { const d = getDaysOverdue(t); return d !== null && d <= 0; }
      return true;
    })
    .sort((a, b) => {
      const da = getDaysOverdue(a) ?? 999, db = getDaysOverdue(b) ?? 999;
      return db - da;
    });

  const overdueCount = tasks.filter(t => getDaysOverdue(t) > 0 || !t.lastCleaned).length;

  return (
    <div style={{ minHeight: "100vh", background: "linear-gradient(135deg, #fff9f0 0%, #fff0fb 50%, #f0f8ff 100%)", fontFamily: "'Nunito', 'Segoe UI', sans-serif", paddingBottom: 80 }}>

      {/* Install Banner (Android/Chrome) */}
      {showInstallBanner && (
        <div style={{ background: "#A29BFE", padding: "10px 16px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <span style={{ color: "#fff", fontWeight: 700, fontSize: 13 }}>📲 Install Home Fresh on your phone!</span>
          <div style={{ display: "flex", gap: 8 }}>
            <button onClick={handleInstall} style={{ background: "#fff", color: "#A29BFE", border: "none", borderRadius: 10, padding: "5px 12px", fontWeight: 800, fontSize: 12, cursor: "pointer" }}>Install</button>
            <button onClick={() => setShowInstallBanner(false)} style={{ background: "transparent", color: "#fff", border: "none", fontSize: 16, cursor: "pointer" }}>✕</button>
          </div>
        </div>
      )}

      {/* Header */}
      <div style={{ background: "linear-gradient(135deg, #FF6B6B, #FF9F43, #FFEAA7)", padding: "env(safe-area-inset-top, 28px) 24px 20px", paddingTop: "max(env(safe-area-inset-top), 28px)", textAlign: "center", boxShadow: "0 4px 20px rgba(255,107,107,0.3)" }}>
        <div style={{ fontSize: 40 }}>🏠✨</div>
        <h1 style={{ margin: "6px 0 2px", fontSize: 28, fontWeight: 900, color: "#fff", letterSpacing: -1, textShadow: "0 2px 8px rgba(0,0,0,0.15)" }}>Home Fresh</h1>
        <p style={{ margin: 0, color: "rgba(255,255,255,0.9)", fontWeight: 600, fontSize: 14 }}>Your house, sparkling clean 🫧</p>
        {overdueCount > 0 && (
          <div style={{ marginTop: 12, display: "inline-block", background: "rgba(255,255,255,0.9)", borderRadius: 20, padding: "4px 16px", color: "#FF6B6B", fontWeight: 800, fontSize: 13 }}>
            ⚠️ {overdueCount} task{overdueCount > 1 ? "s" : ""} need attention!
          </div>
        )}
      </div>

      <div style={{ maxWidth: 600, margin: "0 auto", padding: "0 16px" }}>
        {/* Filter pills */}
        <div style={{ display: "flex", gap: 8, padding: "16px 0 8px", overflowX: "auto", WebkitOverflowScrolling: "touch" }}>
          {["all","overdue","upcoming"].map(f => (
            <button key={f} onClick={() => setFilter(f)} style={{
              borderRadius: 20, padding: "6px 16px", border: "none", cursor: "pointer", fontWeight: 700, fontSize: 13, whiteSpace: "nowrap",
              background: filter === f ? "#FF6B6B" : "#fff", color: filter === f ? "#fff" : "#666",
              boxShadow: filter === f ? "0 2px 12px rgba(255,107,107,0.4)" : "0 1px 4px rgba(0,0,0,0.1)",
              WebkitTapHighlightColor: "transparent"
            }}>
              {f === "all" ? "🏠 All Tasks" : f === "overdue" ? "⚠️ Needs Cleaning" : "✅ On Track"}
            </button>
          ))}
        </div>

        {/* Room tabs */}
        <div style={{ display: "flex", gap: 8, padding: "4px 0 12px", overflowX: "auto", WebkitOverflowScrolling: "touch" }}>
          {rooms.map(room => (
            <button key={room} onClick={() => setSelectedRoom(room)} style={{
              borderRadius: 20, padding: "5px 14px", border: "2px solid", cursor: "pointer", fontWeight: 700, fontSize: 12, whiteSpace: "nowrap",
              borderColor: selectedRoom === room ? "#A29BFE" : "#e0e0e0",
              background: selectedRoom === room ? "#A29BFE" : "#fff",
              color: selectedRoom === room ? "#fff" : "#888",
              WebkitTapHighlightColor: "transparent"
            }}>
              {room === "All" ? "All Rooms" : `${ROOM_EMOJIS[room] || "🏠"} ${room}`}
            </button>
          ))}
        </div>

        {/* Task list */}
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {filtered.length === 0 && (
            <div style={{ textAlign: "center", padding: 40, color: "#aaa", fontSize: 15 }}>
              <div style={{ fontSize: 40 }}>🎉</div>
              <div style={{ fontWeight: 700, marginTop: 8 }}>All caught up!</div>
            </div>
          )}
          {filtered.map(task => {
            const overdue = getDaysOverdue(task);
            const isOverdue = overdue > 0 || !task.lastCleaned;
            return (
              <div key={task.id} style={{
                background: "#fff", borderRadius: 16, padding: "14px 16px",
                boxShadow: isOverdue ? "0 4px 20px rgba(255,107,107,0.18)" : "0 2px 10px rgba(0,0,0,0.07)",
                border: `2px solid ${isOverdue ? "#FFD0D0" : "#f0f0f0"}`,
                display: "flex", alignItems: "center", gap: 12,
              }}>
                <div style={{ width: 10, minWidth: 10, height: 48, borderRadius: 8, background: task.color }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 800, fontSize: 15, color: "#333", marginBottom: 2 }}>{task.name}</div>
                  <div style={{ fontSize: 12, color: "#888", marginBottom: 4 }}>
                    {ROOM_EMOJIS[task.room]} {task.room} · {FREQ_OPTIONS.find(f => f.days === task.frequencyDays)?.label || `Every ${task.frequencyDays}d`}
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                    <StatusBadge task={task} />
                    {task.lastCleaned && (
                      <span style={{ fontSize: 11, color: "#bbb" }}>
                        Last: {new Date(task.lastCleaned).toLocaleDateString()}
                      </span>
                    )}
                  </div>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  <button onClick={() => markDone(task.id)} style={{
                    background: "linear-gradient(135deg, #55EFC4, #00CEC9)", color: "#fff", border: "none",
                    borderRadius: 10, padding: "8px 14px", fontWeight: 800, fontSize: 13, cursor: "pointer",
                    boxShadow: "0 2px 8px rgba(85,239,196,0.4)", WebkitTapHighlightColor: "transparent"
                  }}>✓ Done</button>
                  <button onClick={() => deleteTask(task.id)} style={{
                    background: "#f8f8f8", color: "#ccc", border: "none",
                    borderRadius: 10, padding: "5px 10px", fontWeight: 700, fontSize: 11, cursor: "pointer",
                    WebkitTapHighlightColor: "transparent"
                  }}>✕ Remove</button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Add task button */}
        <button onClick={() => setShowAdd(v => !v)} style={{
          marginTop: 20, width: "100%", padding: "14px", borderRadius: 16, border: "2.5px dashed #FF9F43",
          background: showAdd ? "#FFF5E0" : "transparent", color: "#FF9F43", fontWeight: 800, fontSize: 15,
          cursor: "pointer", WebkitTapHighlightColor: "transparent"
        }}>
          {showAdd ? "✕ Cancel" : "+ Add Cleaning Task"}
        </button>

        {showAdd && (
          <div style={{ background: "#fff", borderRadius: 16, padding: 20, marginTop: 10, boxShadow: "0 4px 20px rgba(0,0,0,0.1)", border: "2px solid #FFEAA7" }}>
            <h3 style={{ margin: "0 0 14px", fontWeight: 900, color: "#333" }}>New Task 🧹</h3>
            <input
              placeholder="Task name (e.g. Wipe counters)"
              value={newTask.name}
              onChange={e => setNewTask(t => ({ ...t, name: e.target.value }))}
              style={{ width: "100%", padding: "10px 12px", borderRadius: 10, border: "2px solid #f0f0f0", fontSize: 16, fontFamily: "inherit", boxSizing: "border-box", marginBottom: 10, outline: "none" }}
            />
            <div style={{ display: "flex", gap: 10, marginBottom: 10 }}>
              <select value={newTask.room} onChange={e => setNewTask(t => ({ ...t, room: e.target.value }))}
                style={{ flex: 1, padding: "10px 12px", borderRadius: 10, border: "2px solid #f0f0f0", fontSize: 14, fontFamily: "inherit", outline: "none" }}>
                {ROOMS.map(r => <option key={r}>{r}</option>)}
              </select>
              <select value={newTask.frequencyDays} onChange={e => setNewTask(t => ({ ...t, frequencyDays: Number(e.target.value) }))}
                style={{ flex: 1, padding: "10px 12px", borderRadius: 10, border: "2px solid #f0f0f0", fontSize: 14, fontFamily: "inherit", outline: "none" }}>
                {FREQ_OPTIONS.map(f => <option key={f.days} value={f.days}>{f.label}</option>)}
              </select>
            </div>
            <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
              {COLORS.map(c => (
                <div key={c} onClick={() => setNewTask(t => ({ ...t, color: c }))} style={{
                  width: 28, height: 28, borderRadius: "50%", background: c, cursor: "pointer",
                  border: newTask.color === c ? "3px solid #333" : "3px solid transparent", boxSizing: "border-box"
                }} />
              ))}
            </div>
            <button onClick={addTask} style={{
              width: "100%", padding: 14, borderRadius: 12, border: "none",
              background: "linear-gradient(135deg, #FF6B6B, #FF9F43)", color: "#fff",
              fontWeight: 900, fontSize: 15, cursor: "pointer", boxShadow: "0 4px 14px rgba(255,107,107,0.4)",
              WebkitTapHighlightColor: "transparent"
            }}>Add Task ✨</button>
          </div>
        )}

        {/* iOS install instructions (shown always as tip) */}
        <div style={{ marginTop: 24, background: "#f0f8ff", borderRadius: 14, padding: "12px 16px", border: "1.5px solid #74B9FF" }}>
          <p style={{ margin: 0, fontSize: 12, color: "#555", fontWeight: 600 }}>
            📱 <strong>Install on iPhone:</strong> Tap the Share button in Safari → "Add to Home Screen"<br/>
            🤖 <strong>Install on Android:</strong> Tap the menu in Chrome → "Add to Home screen"
          </p>
        </div>
      </div>
    </div>
  );
}
