
// ─── STORAGE HELPERS ──────────────────────────────────────────────────────────
const STORAGE_KEY = "expenseApp_v1";
const load = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
};
const save = (data) => {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch {}
};

// ─── DATE HELPERS ─────────────────────────────────────────────────────────────
const today = () => new Date().toISOString().split("T")[0];
const monthKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
const monthLabel = (mk) => {
  const [y, m] = mk.split("-");
  return new Date(+y, +m - 1, 1).toLocaleString("default", { month: "long", year: "numeric" });
};
const daysInMonth = (mk) => {
  const [y, m] = mk.split("-");
  return new Date(+y, +m, 0).getDate();
};
const sundaysInMonth = (mk) => {
  const [y, m] = mk.split("-");
  const days = daysInMonth(mk);
  let count = 0;
  for (let d = 1; d <= days; d++) {
    if (new Date(+y, +m - 1, d).getDay() === 0) count++;
  }
  return count;
};
const remainingNonSundaysInMonth = (mk, fromDate) => {
  const [y, m] = mk.split("-");
  const days = daysInMonth(mk);
  const from = new Date(fromDate);
  let count = 0;
  for (let d = from.getDate(); d <= days; d++) {
    const day = new Date(+y, +m - 1, d).getDay();
    if (day !== 0) count++;
  }
  return count;
};

// ─── DEFAULT STATE ─────────────────────────────────────────────────────────────
const defaultState = () => ({
  categories: ["Food", "Travel", "Shopping", "Utilities", "Health", "Entertainment", "Gym", "Other"],
  foodBudget: 4300,
  eggCostPerEgg: 8,
  oatsCostPerServing: 0,
  oatsBagCost: 0,
  oatsBagDate: null,
  monthlyBuckets: {},   // { "2025-01": { income: 0, needs: 0, wants: 0, savings: 0, cash: 0, bank: 0 } }
  transactions: [],     // { id, date, amount, category, bucket, note, payMode, type: "expense"|"income"|"egg"|"oat" }
  gymQueue: [],         // pending gym splits
  pendingOats: null,    // { cost, date, servingsLeft }
  pendingEgg: { cost: 8, active: false },
});

// ─── INITIAL BUCKET SETUP ────────────────────────────────────────────────────
const ensureMonth = (state, mk) => {
  if (!state.monthlyBuckets[mk]) {
    state.monthlyBuckets[mk] = { income: 0, needs: 0, wants: 0, savings: 0, cash: 0, bank: 0 };
  }
  return state;
};

// ─── ICONS (SVG inline) ───────────────────────────────────────────────────────
const Icon = ({ name, size = 18, color = "currentColor" }) => {
  const icons = {
    home: <svg width={size} height={size} fill="none" stroke={color} strokeWidth="2" viewBox="0 0 24 24"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9,22 9,12 15,12 15,22"/></svg>,
    plus: <svg width={size} height={size} fill="none" stroke={color} strokeWidth="2" viewBox="0 0 24 24"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>,
    wallet: <svg width={size} height={size} fill="none" stroke={color} strokeWidth="2" viewBox="0 0 24 24"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M16 13a1 1 0 1 0 0-2 1 1 0 0 0 0 2z" fill={color}/></svg>,
    chart: <svg width={size} height={size} fill="none" stroke={color} strokeWidth="2" viewBox="0 0 24 24"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>,
    settings: <svg width={size} height={size} fill="none" stroke={color} strokeWidth="2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>,
    egg: <svg width={size} height={size} fill="none" stroke={color} strokeWidth="2" viewBox="0 0 24 24"><path d="M12 22C6.48 22 2 17.52 2 12c0-4 3.12-10 10-10s10 6 10 10c0 5.52-4.48 10-10 10z"/></svg>,
    download: <svg width={size} height={size} fill="none" stroke={color} strokeWidth="2" viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7,10 12,15 17,10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>,
    trash: <svg width={size} height={size} fill="none" stroke={color} strokeWidth="2" viewBox="0 0 24 24"><polyline points="3,6 5,6 21,6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>,
    edit: <svg width={size} height={size} fill="none" stroke={color} strokeWidth="2" viewBox="0 0 24 24"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>,
    arrow_right: <svg width={size} height={size} fill="none" stroke={color} strokeWidth="2" viewBox="0 0 24 24"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12,5 19,12 12,19"/></svg>,
    check: <svg width={size} height={size} fill="none" stroke={color} strokeWidth="2" viewBox="0 0 24 24"><polyline points="20,6 9,17 4,12"/></svg>,
    x: <svg width={size} height={size} fill="none" stroke={color} strokeWidth="2" viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>,
    info: <svg width={size} height={size} fill="none" stroke={color} strokeWidth="2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>,
    cash: <svg width={size} height={size} fill="none" stroke={color} strokeWidth="2" viewBox="0 0 24 24"><rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2"/><path d="M6 12h.01M18 12h.01"/></svg>,
    bank: <svg width={size} height={size} fill="none" stroke={color} strokeWidth="2" viewBox="0 0 24 24"><line x1="3" y1="22" x2="21" y2="22"/><line x1="6" y1="18" x2="6" y2="11"/><line x1="10" y1="18" x2="10" y2="11"/><line x1="14" y1="18" x2="14" y2="11"/><line x1="18" y1="18" x2="18" y2="11"/><polygon points="12,2 2,7 22,7"/></svg>,
  };
  return icons[name] || null;
};

// ─── MAIN APP ─────────────────────────────────────────────────────────────────
function App() {
  const [state, setState] = useState(() => {
    const stored = load();
    const def = defaultState();
    return stored ? { ...def, ...stored } : def;
  });
  const [tab, setTab] = useState("home");
  const [modal, setModal] = useState(null); // { type, data }
  const [currentMonth, setCurrentMonth] = useState(monthKey());

  useEffect(() => { save(state); }, [state]);

  const mk = currentMonth;
  const bucket = state.monthlyBuckets[mk] || { income: 0, needs: 0, wants: 0, savings: 0, cash: 0, bank: 0 };

  const monthTx = state.transactions.filter(t => t.date?.startsWith(mk));

  // Food spend this month
  const foodSpend = monthTx
    .filter(t => t.category === "Food" && (t.type === "expense" || t.type === "egg" || t.type === "oat"))
    .reduce((s, t) => s + t.amount, 0);

  const dayOfMonth = new Date().getDate();
  const totalDays = daysInMonth(mk);
  const dailyFoodBudget = state.foodBudget / totalDays;
  const expectedFoodSpendByToday = dailyFoodBudget * dayOfMonth;
  const foodSurplusOrDeficit = expectedFoodSpendByToday - foodSpend;

  const update = useCallback((fn) => {
    setState(prev => {
      const next = JSON.parse(JSON.stringify(prev));
      fn(next);
      return next;
    });
  }, []);

  // ── CLOSE MONTH ──────────────────────────────────────────────────────────────
  const closeMonth = () => {
    update(s => {
      ensureMonth(s, mk);
      const b = s.monthlyBuckets[mk];
      const leftover = (b.needs || 0) + (b.wants || 0);
      if (leftover > 0) {
        b.savings = (b.savings || 0) + leftover;
        b.needs = 0;
        b.wants = 0;
      }
    });
    setModal({ type: "info", message: "Month closed! Remaining Needs & Wants moved to Savings." });
  };

  // ── TABS ─────────────────────────────────────────────────────────────────────
  const tabs = [
    { id: "home", label: "Home", icon: "home" },
    { id: "add", label: "Add", icon: "plus" },
    { id: "transactions", label: "Txns", icon: "wallet" },
    { id: "analytics", label: "Stats", icon: "chart" },
    { id: "settings", label: "Settings", icon: "settings" },
  ];

  return (
    <div style={{ fontFamily: "'DM Sans', 'Segoe UI', sans-serif", background: "#0f1117", minHeight: "100vh", color: "#e8eaf0", maxWidth: 430, margin: "0 auto", position: "relative", paddingBottom: 80 }}>
      {/* Header */}
      <div style={{ background: "linear-gradient(135deg, #1a1d2e 0%, #0f1117 100%)", padding: "20px 20px 12px", borderBottom: "1px solid #1e2235" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <div style={{ fontSize: 11, color: "#6b7280", textTransform: "uppercase", letterSpacing: 1.5 }}>Budget Tracker</div>
            <div style={{ fontSize: 20, fontWeight: 700, color: "#fff" }}>{monthLabel(mk)}</div>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <button onClick={() => { const [y,m] = mk.split("-"); const d = new Date(+y, +m-2, 1); setCurrentMonth(monthKey(d)); }}
              style={{ background: "#1e2235", border: "none", color: "#9ca3af", borderRadius: 8, width: 32, height: 32, cursor: "pointer", fontSize: 16 }}>‹</button>
            <button onClick={() => { const [y,m] = mk.split("-"); const d = new Date(+y, +m, 1); setCurrentMonth(monthKey(d)); }}
              style={{ background: "#1e2235", border: "none", color: "#9ca3af", borderRadius: 8, width: 32, height: 32, cursor: "pointer", fontSize: 16 }}>›</button>
          </div>
        </div>
        {/* Cash/Bank pills */}
        <div style={{ display: "flex", gap: 10, marginTop: 12 }}>
          {[{ label: "Cash", key: "cash", icon: "cash", color: "#10b981" }, { label: "Bank", key: "bank", icon: "bank", color: "#6366f1" }].map(({ label, key, icon, color }) => (
            <button key={key} onClick={() => setModal({ type: "adjustBalance", account: key, color, currentVal: bucket[key] || 0 })}
              style={{ flex: 1, background: "#1e2235", borderRadius: 12, padding: "10px 14px", display: "flex", alignItems: "center", gap: 8, border: `1px solid ${color}22`, cursor: "pointer", textAlign: "left" }}>
              <span style={{ color }}><Icon name={icon} size={16} color={color} /></span>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 10, color: "#6b7280" }}>{label}</div>
                <div style={{ fontSize: 16, fontWeight: 700, color }}> ₹{(bucket[key] || 0).toLocaleString()}</div>
              </div>
              <span style={{ fontSize: 10, color: "#4b5563", marginLeft: 4 }}>✏️</span>
            </button>
          ))}
        </div>
      </div>

      {/* Food budget indicator */}
      {mk === monthKey() && (
        <div style={{ margin: "12px 16px 0", background: foodSurplusOrDeficit >= 0 ? "#064e3b" : "#7f1d1d", borderRadius: 10, padding: "8px 14px", display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 13 }}>
          <span>🍽️ Food Budget Today</span>
          <span style={{ fontWeight: 700, color: foodSurplusOrDeficit >= 0 ? "#34d399" : "#f87171" }}>
            {foodSurplusOrDeficit >= 0 ? `+₹${foodSurplusOrDeficit.toFixed(0)} under` : `-₹${Math.abs(foodSurplusOrDeficit).toFixed(0)} over`}
          </span>
        </div>
      )}

      {/* Main content */}
      <div style={{ padding: "16px 16px 0" }}>
        {tab === "home" && <HomeTab state={state} bucket={bucket} mk={mk} foodSpend={foodSpend} monthTx={monthTx} setModal={setModal} update={update} closeMonth={closeMonth} />}
        {tab === "add" && <AddTab state={state} update={update} setModal={setModal} mk={mk} />}
        {tab === "transactions" && <TransactionsTab monthTx={monthTx} state={state} update={update} mk={mk} />}
        {tab === "analytics" && <AnalyticsTab monthTx={monthTx} state={state} mk={mk} update={update} />}
        {tab === "settings" && <SettingsTab state={state} update={update} setModal={setModal} mk={mk} />}
      </div>

      {/* Bottom nav */}
      <div style={{ position: "fixed", bottom: 0, left: "50%", transform: "translateX(-50%)", width: "100%", maxWidth: 430, background: "#13161f", borderTop: "1px solid #1e2235", display: "flex", padding: "8px 0 12px", zIndex: 100 }}>
        {tabs.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            style={{ flex: 1, background: "none", border: "none", color: tab === t.id ? "#6366f1" : "#6b7280", display: "flex", flexDirection: "column", alignItems: "center", gap: 3, cursor: "pointer", padding: 0 }}>
            {t.id === "add"
              ? <div style={{ background: "#6366f1", borderRadius: 16, width: 44, height: 44, display: "flex", alignItems: "center", justifyContent: "center", marginTop: -16, boxShadow: "0 0 20px #6366f180" }}><Icon name="plus" size={22} color="#fff" /></div>
              : <Icon name={t.icon} size={20} color={tab === t.id ? "#6366f1" : "#6b7280"} />}
            <span style={{ fontSize: 10 }}>{t.label}</span>
          </button>
        ))}
      </div>

      {/* Modals */}
      {modal && <Modal modal={modal} setModal={setModal} state={state} update={update} mk={mk} />}
    </div>
  );
}

// ─── HOME TAB ─────────────────────────────────────────────────────────────────
function HomeTab({ state, bucket, mk, foodSpend, monthTx, setModal, update, closeMonth }) {
  const totalExpenses = monthTx.filter(t => t.type === "expense" || t.type === "egg" || t.type === "oat").reduce((s, t) => s + t.amount, 0);
  const totalIncome = monthTx.filter(t => t.type === "income").reduce((s, t) => s + t.amount, 0);

  const buckets = [
    { key: "needs", label: "Needs", color: "#f59e0b", icon: "🏠" },
    { key: "wants", label: "Wants", color: "#ec4899", icon: "🛍️" },
    { key: "savings", label: "Savings", color: "#10b981", icon: "💰" },
  ];

  return (
    <div>
      {/* Summary cards */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 16 }}>
        <div style={{ background: "#1e2235", borderRadius: 14, padding: 16 }}>
          <div style={{ fontSize: 11, color: "#6b7280" }}>Total Income</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: "#34d399" }}>₹{(bucket.income || 0).toLocaleString()}</div>
        </div>
        <div style={{ background: "#1e2235", borderRadius: 14, padding: 16 }}>
          <div style={{ fontSize: 11, color: "#6b7280" }}>Total Spent</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: "#f87171" }}>₹{totalExpenses.toLocaleString()}</div>
        </div>
      </div>

      {/* Buckets */}
      <div style={{ fontSize: 13, fontWeight: 600, color: "#9ca3af", marginBottom: 10, textTransform: "uppercase", letterSpacing: 1 }}>Buckets</div>
      {buckets.map(({ key, label, color, icon }) => (
        <div key={key} style={{ background: "#1e2235", borderRadius: 14, padding: "14px 16px", marginBottom: 10, display: "flex", alignItems: "center", gap: 14 }}>
          <div style={{ fontSize: 24 }}>{icon}</div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 13, color: "#9ca3af" }}>{label}</div>
            <div style={{ fontSize: 20, fontWeight: 700, color }}> ₹{(bucket[key] || 0).toLocaleString()}</div>
          </div>
          <button onClick={() => setModal({ type: "editBucket", bucket: key, currentVal: bucket[key] || 0 })}
            style={{ background: "#2a2f45", border: "none", borderRadius: 8, padding: "6px 10px", color: "#9ca3af", cursor: "pointer", fontSize: 12 }}>Edit</button>
        </div>
      ))}

      {/* Egg & Oats quick log */}
      <div style={{ fontSize: 13, fontWeight: 600, color: "#9ca3af", margin: "16px 0 10px", textTransform: "uppercase", letterSpacing: 1 }}>Daily Consumables</div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
        <button onClick={() => setModal({ type: "buyEggs" })}
          style={{ background: "linear-gradient(135deg, #1e2235, #2a2f45)", border: "1px solid #f59e0b44", borderRadius: 14, padding: 14, color: "#fff", cursor: "pointer", textAlign: "center" }}>
          <div style={{ fontSize: 24 }}>🛒</div>
          <div style={{ fontSize: 13, marginTop: 4, fontWeight: 600 }}>Buy Eggs</div>
          <div style={{ fontSize: 11, color: "#f59e0b" }}>Log purchase</div>
        </button>
        <button onClick={() => setModal({ type: "logEgg" })}
          style={{ background: "linear-gradient(135deg, #1e2235, #2a2f45)", border: "1px solid #2a2f45", borderRadius: 14, padding: 14, color: "#fff", cursor: "pointer", textAlign: "center" }}>
          <div style={{ fontSize: 24 }}>🥚</div>
          <div style={{ fontSize: 13, marginTop: 4, fontWeight: 600 }}>Had Eggs</div>
          <div style={{ fontSize: 11, color: "#6b7280" }}>₹{state.eggCostPerEgg}/egg today</div>
        </button>
        <button onClick={() => setModal({ type: "logOats" })}
          style={{ gridColumn: "1 / -1", background: "linear-gradient(135deg, #1e2235, #2a2f45)", border: "1px solid #2a2f45", borderRadius: 14, padding: 14, color: "#fff", cursor: "pointer", display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ fontSize: 24 }}>🥣</div>
          <div style={{ textAlign: "left" }}>
            <div style={{ fontSize: 13, fontWeight: 600 }}>Buy Oats</div>
            <div style={{ fontSize: 11, color: "#6b7280" }}>Distribute cost across month</div>
          </div>
        </button>
      </div>

      {/* Close month */}
      <button onClick={closeMonth} style={{ width: "100%", marginTop: 20, background: "#1e2235", border: "1px dashed #374151", borderRadius: 14, padding: "12px 0", color: "#9ca3af", cursor: "pointer", fontSize: 13 }}>
        📦 Close Month (Move leftover → Savings)
      </button>
    </div>
  );
}

// ─── ADD TAB ──────────────────────────────────────────────────────────────────
function AddTab({ state, update, setModal, mk }) {
  const [form, setForm] = useState({ type: "expense", amount: "", category: state.categories[0] || "Food", bucket: "needs", note: "", payMode: "online", date: today() });
  const [step, setStep] = useState(1); // 1=category, 2=bucket, 3=details

  const buckets = ["needs", "wants", "savings"];

  const submit = () => {
    if (!form.amount || isNaN(+form.amount) || +form.amount <= 0) return;
    const amt = parseFloat(form.amount);

    // Gym fee split
    if (form.category === "Gym" && form.type === "expense") {
      setModal({ type: "gymSplit", amount: amt, payMode: form.payMode, date: form.date, bucket: form.bucket, note: form.note });
      setForm(f => ({ ...f, amount: "" }));
      setStep(1);
      return;
    }

    update(s => {
      ensureMonth(s, mk);
      const b = s.monthlyBuckets[mk];
      const tx = { id: Date.now(), date: form.date, amount: amt, category: form.category, bucket: form.bucket, note: form.note, payMode: form.payMode, type: form.type };
      s.transactions.push(tx);

      if (form.type === "income") {
        b.income = (b.income || 0) + amt;
        if (form.payMode === "cash") b.cash = (b.cash || 0) + amt;
        else b.bank = (b.bank || 0) + amt;
      } else {
        b[form.bucket] = (b[form.bucket] || 0) - amt;
        if (form.payMode === "cash") b.cash = (b.cash || 0) - amt;
        else b.bank = (b.bank || 0) - amt;
      }
    });
    setForm(f => ({ ...f, amount: "", note: "" }));
    setStep(1);
  };

  const F = ({ label, children }) => (
    <div style={{ marginBottom: 14 }}>
      <div style={{ fontSize: 12, color: "#9ca3af", marginBottom: 6, textTransform: "uppercase", letterSpacing: 0.8 }}>{label}</div>
      {children}
    </div>
  );

  const inp = { background: "#1e2235", border: "1px solid #2a2f45", borderRadius: 10, color: "#fff", padding: "10px 14px", width: "100%", fontSize: 15, outline: "none", boxSizing: "border-box" };

  return (
    <div>
      {/* Type toggle */}
      <div style={{ display: "flex", background: "#1e2235", borderRadius: 12, padding: 4, marginBottom: 20 }}>
        {["expense", "income"].map(t => (
          <button key={t} onClick={() => setForm(f => ({ ...f, type: t }))}
            style={{ flex: 1, background: form.type === t ? (t === "expense" ? "#dc2626" : "#059669") : "transparent", border: "none", borderRadius: 9, padding: "10px 0", color: "#fff", cursor: "pointer", fontWeight: 600, fontSize: 14, textTransform: "capitalize", transition: "all 0.2s" }}>
            {t === "expense" ? "➖ Expense" : "➕ Income"}
          </button>
        ))}
      </div>

      {/* Step 1: Category */}
      <F label="1. Category">
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {state.categories.map(c => (
            <button key={c} onClick={() => setForm(f => ({ ...f, category: c }))}
              style={{ background: form.category === c ? "#6366f1" : "#1e2235", border: `1px solid ${form.category === c ? "#6366f1" : "#2a2f45"}`, borderRadius: 20, padding: "6px 14px", color: "#fff", cursor: "pointer", fontSize: 13, fontWeight: form.category === c ? 600 : 400 }}>
              {c}
            </button>
          ))}
        </div>
      </F>

      {/* Step 2: Bucket */}
      {form.type === "expense" && (
        <F label="2. Bucket">
          <div style={{ display: "flex", gap: 8 }}>
            {buckets.map(b => (
              <button key={b} onClick={() => setForm(f => ({ ...f, bucket: b }))}
                style={{ flex: 1, background: form.bucket === b ? "#374151" : "#1e2235", border: `1px solid ${form.bucket === b ? "#6366f1" : "#2a2f45"}`, borderRadius: 10, padding: "8px 0", color: form.bucket === b ? "#fff" : "#9ca3af", cursor: "pointer", fontSize: 13, textTransform: "capitalize", fontWeight: form.bucket === b ? 600 : 400 }}>
                {b}
              </button>
            ))}
          </div>
        </F>
      )}

      {/* Amount */}
      <F label="3. Amount (₹)">
        <input style={inp} type="number" placeholder="0.00" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} />
      </F>

      {/* Pay mode */}
      <F label="Payment Mode">
        <div style={{ display: "flex", gap: 8 }}>
          {["cash", "online"].map(m => (
            <button key={m} onClick={() => setForm(f => ({ ...f, payMode: m }))}
              style={{ flex: 1, background: form.payMode === m ? "#1e3a5f" : "#1e2235", border: `1px solid ${form.payMode === m ? "#3b82f6" : "#2a2f45"}`, borderRadius: 10, padding: "8px 0", color: form.payMode === m ? "#60a5fa" : "#9ca3af", cursor: "pointer", fontSize: 13, display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
              <Icon name={m === "cash" ? "cash" : "bank"} size={14} color={form.payMode === m ? "#60a5fa" : "#9ca3af"} /> {m.charAt(0).toUpperCase() + m.slice(1)}
            </button>
          ))}
        </div>
      </F>

      {/* Date & Note */}
      <F label="Date">
        <input style={inp} type="date" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} />
      </F>
      <F label="Note (optional)">
        <input style={inp} type="text" placeholder="What was this for?" value={form.note} onChange={e => setForm(f => ({ ...f, note: e.target.value }))} />
      </F>

      <button onClick={submit} style={{ width: "100%", background: "linear-gradient(135deg, #6366f1, #8b5cf6)", border: "none", borderRadius: 14, padding: "14px 0", color: "#fff", fontWeight: 700, fontSize: 16, cursor: "pointer", marginTop: 4 }}>
        {form.type === "expense" ? "Add Expense" : "Add Income"}
      </button>

      {/* Add income to buckets */}
      {form.type === "income" && (
        <button onClick={() => setModal({ type: "allocateIncome" })}
          style={{ width: "100%", background: "#1e2235", border: "1px solid #2a2f45", borderRadius: 14, padding: "12px 0", color: "#9ca3af", fontSize: 14, cursor: "pointer", marginTop: 10 }}>
          ⚖️ Allocate to Needs / Wants / Savings
        </button>
      )}
    </div>
  );
}

// ─── TRANSACTIONS TAB ─────────────────────────────────────────────────────────
function TransactionsTab({ monthTx, state, update, mk }) {
  const [filter, setFilter] = useState("all");
  const cats = ["all", ...state.categories];

  const filtered = [...monthTx]
    .filter(t => filter === "all" || t.category === filter)
    .sort((a, b) => b.date.localeCompare(a.date));

  const deleteT = (id) => update(s => { s.transactions = s.transactions.filter(t => t.id !== id); });

  return (
    <div>
      <div style={{ display: "flex", gap: 8, overflowX: "auto", paddingBottom: 10, marginBottom: 12 }}>
        {cats.map(c => (
          <button key={c} onClick={() => setFilter(c)}
            style={{ flexShrink: 0, background: filter === c ? "#6366f1" : "#1e2235", border: "none", borderRadius: 20, padding: "6px 14px", color: "#fff", cursor: "pointer", fontSize: 12, fontWeight: filter === c ? 700 : 400 }}>
            {c}
          </button>
        ))}
      </div>

      {filtered.length === 0 && <div style={{ color: "#6b7280", textAlign: "center", padding: "40px 0" }}>No transactions</div>}

      {filtered.map(t => (
        <div key={t.id} style={{ background: "#1e2235", borderRadius: 12, padding: "12px 14px", marginBottom: 8, display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ fontSize: 22 }}>{t.type === "income" ? "💵" : t.category === "Food" ? "🍽️" : t.category === "Travel" ? "🚗" : t.category === "Gym" ? "💪" : "🛒"}</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 14, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{t.note || t.category}</div>
            <div style={{ fontSize: 11, color: "#6b7280" }}>{t.date} · {t.bucket || "-"} · {t.payMode === "cash" ? "💵" : "🏦"}</div>
          </div>
          <div style={{ textAlign: "right" }}>
            <div style={{ fontSize: 16, fontWeight: 700, color: t.type === "income" ? "#34d399" : "#f87171" }}>
              {t.type === "income" ? "+" : "-"}₹{t.amount.toLocaleString()}
            </div>
            <button onClick={() => deleteT(t.id)} style={{ background: "none", border: "none", color: "#6b7280", cursor: "pointer", padding: 0, marginTop: 2 }}>
              <Icon name="trash" size={14} />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── ANALYTICS TAB ────────────────────────────────────────────────────────────
function AnalyticsTab({ monthTx, state, mk, update }) {
  const expenses = monthTx.filter(t => t.type !== "income");
  const total = expenses.reduce((s, t) => s + t.amount, 0);
  const byCat = {};
  expenses.forEach(t => { byCat[t.category] = (byCat[t.category] || 0) + t.amount; });
  const sorted = Object.entries(byCat).sort((a, b) => b[1] - a[1]);

  const colors = ["#6366f1", "#ec4899", "#f59e0b", "#10b981", "#3b82f6", "#8b5cf6", "#ef4444", "#14b8a6"];

  const exportExcel = () => {
    // Build CSV
    const rows = [["Date", "Category", "Bucket", "Amount", "Type", "PayMode", "Note"]];
    monthTx.forEach(t => rows.push([t.date, t.category, t.bucket || "", t.amount, t.type, t.payMode, t.note || ""]));
    const csv = rows.map(r => r.map(c => `"${c}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `expenses-${mk}.csv`;
    a.click();
  };

  // Simple SVG pie chart
  const PieChart = () => {
    if (total === 0) return <div style={{ color: "#6b7280", textAlign: "center", padding: 20 }}>No data</div>;
    let cumulative = 0;
    const segments = sorted.map(([cat, amt], i) => {
      const pct = amt / total;
      const startAngle = cumulative * 2 * Math.PI - Math.PI / 2;
      const endAngle = (cumulative + pct) * 2 * Math.PI - Math.PI / 2;
      cumulative += pct;
      const r = 80;
      const x1 = 100 + r * Math.cos(startAngle);
      const y1 = 100 + r * Math.sin(startAngle);
      const x2 = 100 + r * Math.cos(endAngle);
      const y2 = 100 + r * Math.sin(endAngle);
      const largeArc = pct > 0.5 ? 1 : 0;
      return { path: `M 100 100 L ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2} Z`, color: colors[i % colors.length], cat, pct };
    });

    return (
      <svg viewBox="0 0 200 200" style={{ width: "100%", maxWidth: 200, display: "block", margin: "0 auto" }}>
        {segments.map((s, i) => <path key={i} d={s.path} fill={s.color} stroke="#0f1117" strokeWidth="2" />)}
        <circle cx="100" cy="100" r="40" fill="#1e2235" />
        <text x="100" y="96" textAnchor="middle" fill="#fff" fontSize="10" fontWeight="bold">₹{(total/1000).toFixed(1)}k</text>
        <text x="100" y="110" textAnchor="middle" fill="#9ca3af" fontSize="8">spent</text>
      </svg>
    );
  };

  return (
    <div>
      <PieChart />
      <div style={{ marginTop: 16 }}>
        {sorted.map(([cat, amt], i) => (
          <div key={cat} style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
            <div style={{ width: 12, height: 12, borderRadius: 3, background: colors[i % colors.length], flexShrink: 0 }} />
            <div style={{ flex: 1, fontSize: 14 }}>{cat}</div>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontSize: 14, fontWeight: 700 }}>₹{amt.toLocaleString()}</div>
              <div style={{ fontSize: 11, color: "#6b7280" }}>{((amt / total) * 100).toFixed(1)}%</div>
            </div>
          </div>
        ))}
      </div>

      {/* Food budget detail */}
      <div style={{ background: "#1e2235", borderRadius: 14, padding: 16, marginTop: 16 }}>
        <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 10 }}>🍽️ Food Budget Detail</div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 6 }}>
          <span style={{ color: "#9ca3af" }}>Monthly Budget</span>
          <span>₹{state.foodBudget}</span>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 6 }}>
          <span style={{ color: "#9ca3af" }}>Spent</span>
          <span style={{ color: "#f87171" }}>₹{(byCat["Food"] || 0).toLocaleString()}</span>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
          <span style={{ color: "#9ca3af" }}>Remaining</span>
          <span style={{ color: "#34d399" }}>₹{(state.foodBudget - (byCat["Food"] || 0)).toLocaleString()}</span>
        </div>
        <div style={{ background: "#0f1117", borderRadius: 8, height: 8, marginTop: 12 }}>
          <div style={{ background: (byCat["Food"] || 0) > state.foodBudget ? "#ef4444" : "#10b981", borderRadius: 8, height: 8, width: `${Math.min(100, ((byCat["Food"] || 0) / state.foodBudget) * 100)}%`, transition: "width 0.5s" }} />
        </div>
      </div>

      <button onClick={exportExcel}
        style={{ width: "100%", background: "linear-gradient(135deg, #065f46, #047857)", border: "none", borderRadius: 14, padding: "14px 0", color: "#fff", fontWeight: 700, fontSize: 15, cursor: "pointer", marginTop: 16, display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
        <Icon name="download" size={18} color="#fff" /> Export to CSV (Excel)
      </button>
    </div>
  );
}

// ─── SETTINGS TAB ─────────────────────────────────────────────────────────────
function SettingsTab({ state, update, setModal, mk }) {
  const [newCat, setNewCat] = useState("");

  return (
    <div>
      {/* Food budget */}
      <div style={{ background: "#1e2235", borderRadius: 14, padding: 16, marginBottom: 16 }}>
        <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 12 }}>🍽️ Food Budget</div>
        <div style={{ display: "flex", gap: 10 }}>
          <input style={{ flex: 1, background: "#0f1117", border: "1px solid #2a2f45", borderRadius: 10, color: "#fff", padding: "10px 14px", fontSize: 15, outline: "none" }}
            type="number" value={state.foodBudget}
            onChange={e => update(s => { s.foodBudget = +e.target.value; })} />
          <div style={{ display: "flex", alignItems: "center", color: "#9ca3af", fontSize: 14 }}>/ month</div>
        </div>
        <div style={{ marginTop: 8, fontSize: 12, color: "#6b7280" }}>Daily: ₹{(state.foodBudget / daysInMonth(mk)).toFixed(0)}</div>
      </div>

      {/* Egg cost */}
      <div style={{ background: "#1e2235", borderRadius: 14, padding: 16, marginBottom: 16 }}>
        <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 12 }}>🥚 Egg Cost per Egg</div>
        <input style={{ width: "100%", background: "#0f1117", border: "1px solid #2a2f45", borderRadius: 10, color: "#fff", padding: "10px 14px", fontSize: 15, outline: "none", boxSizing: "border-box" }}
          type="number" value={state.eggCostPerEgg}
          onChange={e => update(s => { s.eggCostPerEgg = +e.target.value; })} />
      </div>

      {/* Gym fee split */}
      <button onClick={() => setModal({ type: "gymSplitSetup" })}
        style={{ width: "100%", background: "#1e2235", border: "1px solid #2a2f45", borderRadius: 14, padding: 16, color: "#fff", cursor: "pointer", textAlign: "left", marginBottom: 16 }}>
        <div style={{ fontSize: 14, fontWeight: 600 }}>💪 Log Gym Fee (3-month split)</div>
        <div style={{ fontSize: 12, color: "#6b7280", marginTop: 4 }}>Enter total fee, split across 3 months</div>
      </button>

      {/* Budget allocation */}
      <button onClick={() => setModal({ type: "allocateIncome" })}
        style={{ width: "100%", background: "#1e2235", border: "1px solid #2a2f45", borderRadius: 14, padding: 16, color: "#fff", cursor: "pointer", textAlign: "left", marginBottom: 16 }}>
        <div style={{ fontSize: 14, fontWeight: 600 }}>⚖️ Set Bucket Allocations</div>
        <div style={{ fontSize: 12, color: "#6b7280", marginTop: 4 }}>Distribute income to Needs / Wants / Savings</div>
      </button>

      {/* Categories */}
      <div style={{ background: "#1e2235", borderRadius: 14, padding: 16 }}>
        <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 12 }}>📂 Categories</div>
        {state.categories.map(c => (
          <div key={c} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 0", borderBottom: "1px solid #2a2f45" }}>
            <span style={{ fontSize: 14 }}>{c}</span>
            {c !== "Food" && c !== "Gym" && (
              <button onClick={() => update(s => { s.categories = s.categories.filter(x => x !== c); })}
                style={{ background: "none", border: "none", color: "#ef4444", cursor: "pointer" }}><Icon name="x" size={16} /></button>
            )}
          </div>
        ))}
        <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
          <input style={{ flex: 1, background: "#0f1117", border: "1px solid #2a2f45", borderRadius: 10, color: "#fff", padding: "8px 12px", fontSize: 14, outline: "none" }}
            placeholder="New category..." value={newCat} onChange={e => setNewCat(e.target.value)} />
          <button onClick={() => { if (newCat.trim() && !state.categories.includes(newCat.trim())) { update(s => { s.categories.push(newCat.trim()); }); setNewCat(""); } }}
            style={{ background: "#6366f1", border: "none", borderRadius: 10, padding: "8px 16px", color: "#fff", cursor: "pointer", fontWeight: 600 }}>Add</button>
        </div>
      </div>
    </div>
  );
}

// ─── SHARED MODAL STYLES ──────────────────────────────────────────────────────
const OVERLAY = { position: "fixed", inset: 0, background: "#000000bb", zIndex: 200, display: "flex", alignItems: "flex-end", justifyContent: "center" };
const SHEET   = { background: "#1a1d2e", borderRadius: "20px 20px 0 0", width: "100%", maxWidth: 430, padding: "24px 20px 36px", maxHeight: "80vh", overflowY: "auto" };
const INP     = { width: "100%", background: "#0f1117", border: "1px solid #2a2f45", borderRadius: 10, color: "#fff", padding: "10px 14px", fontSize: 15, outline: "none", boxSizing: "border-box", marginBottom: 12 };
const BTN     = { width: "100%", background: "#6366f1", border: "none", borderRadius: 12, padding: "12px 0", color: "#fff", fontWeight: 700, fontSize: 15, cursor: "pointer" };

// ─── MODAL ROUTER ─────────────────────────────────────────────────────────────
function Modal({ modal, setModal, state, update, mk }) {
  const close = () => setModal(null);
  const props = { modal, close, state, update, mk };
  if (modal.type === "buyEggs")      return <BuyEggsModal {...props} />;
  if (modal.type === "logEgg")       return <EggModal {...props} />;
  if (modal.type === "logOats")      return <OatsModal {...props} />;
  if (modal.type === "gymSplit" || modal.type === "gymSplitSetup") return <GymModal {...props} />;
  if (modal.type === "editBucket")   return <EditBucketModal {...props} />;
  if (modal.type === "allocateIncome") return <AllocateModal {...props} />;
  if (modal.type === "adjustBalance") return <AdjustBalanceModal {...props} />;
  if (modal.type === "info")         return <InfoModal {...props} />;
  return null;
}

// ─── BUY EGGS MODAL ───────────────────────────────────────────────────────────
function BuyEggsModal({ modal, close, state, update, mk }) {
  const [count,   setCount]   = useState(12);
  const [cost,    setCost]    = useState(String(state.eggCostPerEgg * 12));
  const [payMode, setPayMode] = useState("cash");
  const [bucket,  setBucket]  = useState("needs");
  const [updateRate, setUpdateRate] = useState(true);

  const costNum    = parseFloat(cost) || 0;
  const perEgg     = count > 0 ? (costNum / count).toFixed(2) : 0;

  const save = () => {
    if (!costNum || costNum <= 0) return;
    update(s => {
      ensureMonth(s, mk);
      const b = s.monthlyBuckets[mk];
      s.transactions.push({
        id: Date.now(), date: today(), amount: costNum,
        category: "Food", bucket, note: `Bought ${count} eggs`,
        payMode, type: "expense",
      });
      b[bucket] = (b[bucket] || 0) - costNum;
      if (payMode === "cash") b.cash = (b.cash || 0) - costNum;
      else b.bank = (b.bank || 0) - costNum;
      if (updateRate) s.eggCostPerEgg = parseFloat(perEgg);
    });
    close();
  };

  return (
    <div style={OVERLAY} onClick={close}>
      <div style={SHEET} onClick={e => e.stopPropagation()}>
        <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 20 }}>🛒 Buy Eggs</div>

        <div style={{ fontSize: 13, color: "#9ca3af", marginBottom: 6 }}>Number of eggs bought</div>
        <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 16, justifyContent: "center" }}>
          <button onClick={() => setCount(Math.max(1, count - 6))} style={{ background: "#2a2f45", border: "none", borderRadius: 10, width: 40, height: 40, color: "#fff", fontSize: 18, cursor: "pointer" }}>−</button>
          <input type="number" value={count} onChange={e => setCount(Math.max(1, +e.target.value))}
            style={{ ...INP, width: 70, textAlign: "center", marginBottom: 0 }} />
          <button onClick={() => setCount(count + 6)} style={{ background: "#2a2f45", border: "none", borderRadius: 10, width: 40, height: 40, color: "#fff", fontSize: 18, cursor: "pointer" }}>+</button>
        </div>

        <div style={{ fontSize: 13, color: "#9ca3af", marginBottom: 6 }}>Total cost paid (₹)</div>
        <input style={INP} type="number" placeholder="e.g. 96" value={cost}
          onChange={e => setCost(e.target.value)} />

        {costNum > 0 && count > 0 && (
          <div style={{ background: "#0f1117", borderRadius: 10, padding: "10px 14px", marginBottom: 12, display: "flex", justifyContent: "space-between" }}>
            <span style={{ color: "#9ca3af", fontSize: 13 }}>Cost per egg</span>
            <span style={{ fontWeight: 700, color: "#f59e0b" }}>₹{perEgg}</span>
          </div>
        )}

        <div style={{ fontSize: 13, color: "#9ca3af", marginBottom: 6 }}>Bucket</div>
        <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
          {["needs", "wants"].map(b => (
            <button key={b} onClick={() => setBucket(b)}
              style={{ flex: 1, background: bucket === b ? "#374151" : "#0f1117", border: `1px solid ${bucket === b ? "#6366f1" : "#2a2f45"}`, borderRadius: 10, padding: "8px 0", color: bucket === b ? "#fff" : "#9ca3af", cursor: "pointer", fontSize: 13, textTransform: "capitalize" }}>
              {b}
            </button>
          ))}
        </div>

        <div style={{ fontSize: 13, color: "#9ca3af", marginBottom: 6 }}>Payment Mode</div>
        <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
          {["cash", "online"].map(m => (
            <button key={m} onClick={() => setPayMode(m)}
              style={{ flex: 1, background: payMode === m ? "#1e3a5f" : "#0f1117", border: `1px solid ${payMode === m ? "#3b82f6" : "#2a2f45"}`, borderRadius: 10, padding: "8px 0", color: payMode === m ? "#60a5fa" : "#9ca3af", cursor: "pointer", fontSize: 13, textTransform: "capitalize" }}>
              {m}
            </button>
          ))}
        </div>

        <label style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 18, cursor: "pointer" }}>
          <input type="checkbox" checked={updateRate} onChange={e => setUpdateRate(e.target.checked)}
            style={{ width: 16, height: 16, accentColor: "#6366f1" }} />
          <span style={{ fontSize: 13, color: "#9ca3af" }}>Update egg cost to ₹{perEgg}/egg going forward</span>
        </label>

        <button onClick={save} style={BTN}>Log Purchase · ₹{costNum.toLocaleString()}</button>
      </div>
    </div>
  );
}

// ─── EGG MODAL ────────────────────────────────────────────────────────────────
function EggModal({ modal, close, state, update, mk }) {
  const [count, setCount] = useState(2);
  const total = count * state.eggCostPerEgg;
  const save = () => {
    update(s => {
      ensureMonth(s, mk);
      const b = s.monthlyBuckets[mk];
      s.transactions.push({ id: Date.now(), date: today(), amount: total, category: "Food", bucket: "needs", note: `${count} eggs`, payMode: "cash", type: "egg" });
      b.needs = (b.needs || 0) - total;
      b.cash  = (b.cash  || 0) - total;
    });
    close();
  };
  return (
    <div style={OVERLAY} onClick={close}>
      <div style={SHEET} onClick={e => e.stopPropagation()}>
        <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 20 }}>🥚 Log Eggs Today</div>
        <div style={{ fontSize: 13, color: "#9ca3af", marginBottom: 8 }}>How many eggs did you have?</div>
        <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 20, justifyContent: "center" }}>
          <button onClick={() => setCount(Math.max(1, count - 1))} style={{ background: "#2a2f45", border: "none", borderRadius: 10, width: 42, height: 42, color: "#fff", fontSize: 22, cursor: "pointer" }}>−</button>
          <span style={{ fontSize: 36, fontWeight: 800 }}>{count}</span>
          <button onClick={() => setCount(count + 1)} style={{ background: "#2a2f45", border: "none", borderRadius: 10, width: 42, height: 42, color: "#fff", fontSize: 22, cursor: "pointer" }}>+</button>
        </div>
        <div style={{ background: "#0f1117", borderRadius: 10, padding: "10px 14px", marginBottom: 16, display: "flex", justifyContent: "space-between" }}>
          <span style={{ color: "#9ca3af" }}>Cost ({count} × ₹{state.eggCostPerEgg})</span>
          <span style={{ fontWeight: 700, color: "#f59e0b" }}>₹{total}</span>
        </div>
        <button onClick={save} style={BTN}>Log ₹{total} to Food</button>
      </div>
    </div>
  );
}

// ─── OATS MODAL ───────────────────────────────────────────────────────────────
function OatsModal({ modal, close, state, update, mk }) {
  const [cost, setCost] = useState("");
  const nonSundays = remainingNonSundaysInMonth(mk, today());
  const save = () => {
    if (!cost || isNaN(+cost) || +cost <= 0 || nonSundays === 0) return;
    const totalCost = parseFloat(cost);
    const perDay = totalCost / nonSundays;
    update(s => {
      ensureMonth(s, mk);
      const b = s.monthlyBuckets[mk];
      const [y, m] = mk.split("-");
      const days = daysInMonth(mk);
      const fromDay = new Date().getDate();
      let created = 0;
      for (let d = fromDay; d <= days; d++) {
        if (new Date(+y, +m - 1, d).getDay() === 0) continue;
        const dateStr = `${y}-${m}-${String(d).padStart(2, "0")}`;
        s.transactions.push({ id: Date.now() + created++, date: dateStr, amount: parseFloat(perDay.toFixed(2)), category: "Food", bucket: "needs", note: "Oats (distributed)", payMode: "cash", type: "oat" });
      }
      b.needs = (b.needs || 0) - totalCost;
      b.cash  = (b.cash  || 0) - totalCost;
    });
    close();
  };
  return (
    <div style={OVERLAY} onClick={close}>
      <div style={SHEET} onClick={e => e.stopPropagation()}>
        <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 20 }}>🥣 Buy Oats</div>
        <div style={{ fontSize: 13, color: "#9ca3af", marginBottom: 6 }}>Total cost of oats bag (₹)</div>
        <input style={INP} type="number" placeholder="e.g. 300" value={cost} onChange={e => setCost(e.target.value)} />
        {cost && !isNaN(+cost) && +cost > 0 && (
          <div style={{ background: "#0f1117", borderRadius: 10, padding: "10px 14px", marginBottom: 12 }}>
            <div style={{ color: "#9ca3af", fontSize: 13 }}>Non-Sunday days remaining: <b style={{ color: "#fff" }}>{nonSundays}</b></div>
            <div style={{ color: "#9ca3af", fontSize: 13, marginTop: 4 }}>Daily cost: <b style={{ color: "#f59e0b" }}>₹{(+cost / nonSundays).toFixed(2)}</b></div>
          </div>
        )}
        <button onClick={save} style={BTN}>Distribute Cost</button>
      </div>
    </div>
  );
}

// ─── GYM MODAL ────────────────────────────────────────────────────────────────
function GymModal({ modal, close, update, mk }) {
  const [amount, setAmount]       = useState(modal.amount ? String(modal.amount) : "");
  const [payMode, setPayMode]     = useState(modal.payMode || "online");
  const [startMonth, setStartMonth] = useState(mk);
  const save = () => {
    if (!amount || isNaN(+amount)) return;
    const total = parseFloat(amount);
    const perMonth = total / 3;
    const [y, m] = startMonth.split("-");
    update(s => {
      for (let i = 0; i < 3; i++) {
        const mkey = monthKey(new Date(+y, +m - 1 + i, 1));
        ensureMonth(s, mkey);
        const b = s.monthlyBuckets[mkey];
        s.transactions.push({ id: Date.now() + i, date: `${mkey}-01`, amount: parseFloat(perMonth.toFixed(2)), category: "Gym", bucket: "needs", note: "Gym fee (1/3 split)", payMode: i === 0 ? payMode : "split", type: "expense" });
        b.needs = (b.needs || 0) - perMonth;
        if (i === 0) { if (payMode === "cash") b.cash = (b.cash || 0) - total; else b.bank = (b.bank || 0) - total; }
      }
    });
    close();
  };
  return (
    <div style={OVERLAY} onClick={close}>
      <div style={SHEET} onClick={e => e.stopPropagation()}>
        <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 20 }}>💪 Gym Fee (3-month split)</div>
        <div style={{ fontSize: 13, color: "#9ca3af", marginBottom: 6 }}>Total gym fee paid (₹)</div>
        <input style={INP} type="number" placeholder="e.g. 3000" value={amount} onChange={e => setAmount(e.target.value)} />
        {amount && !isNaN(+amount) && +amount > 0 && (
          <div style={{ background: "#0f1117", borderRadius: 10, padding: "10px 14px", marginBottom: 12 }}>
            <div style={{ color: "#9ca3af", fontSize: 13 }}>Per month: <b style={{ color: "#f59e0b" }}>₹{(+amount / 3).toFixed(2)}</b></div>
          </div>
        )}
        <div style={{ fontSize: 13, color: "#9ca3af", marginBottom: 6 }}>Starting month</div>
        <input style={INP} type="month" value={startMonth} onChange={e => setStartMonth(e.target.value)} />
        <div style={{ fontSize: 13, color: "#9ca3af", marginBottom: 8 }}>Payment Mode</div>
        <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
          {["cash", "online"].map(m => (
            <button key={m} onClick={() => setPayMode(m)}
              style={{ flex: 1, background: payMode === m ? "#1e3a5f" : "#0f1117", border: `1px solid ${payMode === m ? "#3b82f6" : "#2a2f45"}`, borderRadius: 10, padding: "8px 0", color: payMode === m ? "#60a5fa" : "#9ca3af", cursor: "pointer", fontSize: 13 }}>
              {m.charAt(0).toUpperCase() + m.slice(1)}
            </button>
          ))}
        </div>
        <button onClick={save} style={BTN}>Split Across 3 Months</button>
      </div>
    </div>
  );
}

// ─── EDIT BUCKET MODAL ────────────────────────────────────────────────────────
function EditBucketModal({ modal, close, update, mk }) {
  const [val, setVal] = useState(String(modal.currentVal));
  const save = () => {
    if (isNaN(+val)) return;
    update(s => { ensureMonth(s, mk); s.monthlyBuckets[mk][modal.bucket] = parseFloat(val); });
    close();
  };
  return (
    <div style={OVERLAY} onClick={close}>
      <div style={SHEET} onClick={e => e.stopPropagation()}>
        <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 20 }}>Edit {modal.bucket.charAt(0).toUpperCase() + modal.bucket.slice(1)} Bucket</div>
        <input style={INP} type="number" value={val} onChange={e => setVal(e.target.value)} />
        <button onClick={save} style={BTN}>Save</button>
      </div>
    </div>
  );
}

// ─── ALLOCATE INCOME MODAL ────────────────────────────────────────────────────
function AllocateModal({ modal, close, state, update, mk }) {
  const b = state.monthlyBuckets[mk] || {};
  const [needs,   setNeeds]   = useState(String(b.needs   || 0));
  const [wants,   setWants]   = useState(String(b.wants   || 0));
  const [savings, setSavings] = useState(String(b.savings || 0));
  const save = () => {
    update(s => { ensureMonth(s, mk); s.monthlyBuckets[mk].needs = +needs; s.monthlyBuckets[mk].wants = +wants; s.monthlyBuckets[mk].savings = +savings; });
    close();
  };
  return (
    <div style={OVERLAY} onClick={close}>
      <div style={SHEET} onClick={e => e.stopPropagation()}>
        <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 20 }}>⚖️ Allocate Buckets</div>
        {[["Needs 🏠", needs, setNeeds], ["Wants 🛍️", wants, setWants], ["Savings 💰", savings, setSavings]].map(([label, val, set]) => (
          <div key={label}>
            <div style={{ fontSize: 13, color: "#9ca3af", marginBottom: 6 }}>{label}</div>
            <input style={INP} type="number" value={val} onChange={e => set(e.target.value)} />
          </div>
        ))}
        <button onClick={save} style={BTN}>Save Allocations</button>
      </div>
    </div>
  );
}

// ─── ADJUST BALANCE MODAL ─────────────────────────────────────────────────────
function AdjustBalanceModal({ modal, close, update, mk }) {
  const [mode,   setMode]   = useState("set");
  const [amount, setAmount] = useState("");
  const acct  = modal.account;
  const label = acct === "cash" ? "Cash" : "Bank";
  const color = modal.color;

  const preview = () => {
    const cur = modal.currentVal;
    const amt = parseFloat(amount) || 0;
    if (mode === "set")      return amt;
    if (mode === "add")      return cur + amt;
    return cur - amt;
  };

  const save = () => {
    const newVal = mode === "set" ? parseFloat(amount) : preview();
    if (isNaN(newVal)) return;
    update(s => {
      ensureMonth(s, mk);
      s.monthlyBuckets[mk][acct] = newVal;
      const diff = newVal - modal.currentVal;
      if (diff !== 0) {
        s.transactions.push({ id: Date.now(), date: today(), amount: Math.abs(diff), category: "Adjustment", bucket: "-", note: `Manual ${label} balance adjustment`, payMode: acct, type: diff > 0 ? "income" : "expense" });
      }
    });
    close();
  };

  const modes = [
    { id: "set",      label: "Set exact",  desc: "Replace" },
    { id: "add",      label: "+ Add",       desc: "Top up"  },
    { id: "subtract", label: "− Subtract",  desc: "Remove"  },
  ];

  return (
    <div style={OVERLAY} onClick={close}>
      <div style={SHEET} onClick={e => e.stopPropagation()}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
          <Icon name={acct === "cash" ? "cash" : "bank"} size={22} color={color} />
          <div style={{ fontSize: 18, fontWeight: 700 }}>Adjust {label} Balance</div>
        </div>
        <div style={{ fontSize: 13, color: "#6b7280", marginBottom: 18 }}>
          Current: <span style={{ color, fontWeight: 700 }}>₹{modal.currentVal.toLocaleString()}</span>
        </div>
        <div style={{ display: "flex", gap: 8, marginBottom: 18 }}>
          {modes.map(o => (
            <button key={o.id} onClick={() => { setMode(o.id); setAmount(""); }}
              style={{ flex: 1, background: mode === o.id ? "#1e3a5f" : "#0f1117", border: `1px solid ${mode === o.id ? color : "#2a2f45"}`, borderRadius: 10, padding: "8px 4px", color: mode === o.id ? color : "#6b7280", cursor: "pointer", fontSize: 12, fontWeight: mode === o.id ? 700 : 400, lineHeight: 1.5 }}>
              <div>{o.label}</div>
              <div style={{ fontSize: 10, color: "#6b7280" }}>{o.desc}</div>
            </button>
          ))}
        </div>
        <div style={{ fontSize: 13, color: "#9ca3af", marginBottom: 6 }}>
          {mode === "set" ? "New balance (₹)" : mode === "add" ? "Amount to add (₹)" : "Amount to subtract (₹)"}
        </div>
        <input style={INP} type="number" placeholder="0" value={amount} onChange={e => setAmount(e.target.value)} />
        {amount !== "" && !isNaN(parseFloat(amount)) && (
          <div style={{ background: "#0f1117", borderRadius: 10, padding: "10px 14px", marginBottom: 14, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ color: "#9ca3af", fontSize: 13 }}>New {label} balance</span>
            <span style={{ color, fontWeight: 800, fontSize: 18 }}>₹{preview().toLocaleString()}</span>
          </div>
        )}
        <div style={{ fontSize: 11, color: "#4b5563", marginBottom: 14 }}>Logged in transactions for audit trail.</div>
        <button onClick={save} style={{ ...BTN, background: `linear-gradient(135deg, ${color}99, ${color})` }}>
          Update {label} Balance
        </button>
      </div>
    </div>
  );
}

// ─── INFO MODAL ───────────────────────────────────────────────────────────────
function InfoModal({ modal, close }) {
  return (
    <div style={OVERLAY} onClick={close}>
      <div style={SHEET} onClick={e => e.stopPropagation()}>
        <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 16, textAlign: "center" }}>✅ Done</div>
        <div style={{ color: "#d1d5db", textAlign: "center", marginBottom: 20 }}>{modal.message}</div>
        <button onClick={close} style={BTN}>OK</button>
      </div>
    </div>
  );
}

// ─── RENDER ───────────────────────────────────────────────────────────────────
const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(React.createElement(App));
