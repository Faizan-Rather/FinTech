import { useState, useEffect, useRef } from "react";
import {
  AreaChart, Area, PieChart, Pie, Cell, BarChart, Bar,
  XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line
} from "recharts";

// ─── MOCK DATA ────────────────────────────────────────────────────────────────
const BASE_TREND = [
  { month: "Aug", income: 85000, expenses: 64200 },
  { month: "Sep", income: 85000, expenses: 71000 },
  { month: "Oct", income: 92000, expenses: 68500 },
  { month: "Nov", income: 85000, expenses: 75200 },
  { month: "Dec", income: 105000, expenses: 89000 },
];

const transactions = [
  { id: 1, desc: "Salary - January", category: "income", amount: 85000, date: "Jan 01", type: "income" },
  { id: 2, desc: "Rent Payment", category: "rent", amount: -25000, date: "Jan 02", type: "expense" },
  { id: 3, desc: "Zomato / Swiggy", category: "food", amount: -2400, date: "Jan 05", type: "expense" },
  { id: 4, desc: "Metro Card Recharge", category: "transport", amount: -500, date: "Jan 06", type: "expense" },
  { id: 5, desc: "Netflix + Spotify", category: "entertainment", amount: -1099, date: "Jan 08", type: "expense" },
  { id: 6, desc: "Grocery - BigBasket", category: "food", amount: -3200, date: "Jan 10", type: "expense" },
  { id: 7, desc: "Freelance Project", category: "income", amount: 12000, date: "Jan 12", type: "income" },
  { id: 8, desc: "Pharmacy", category: "healthcare", amount: -850, date: "Jan 14", type: "expense" },
];

// ─── CATEGORY META ────────────────────────────────────────────────────────────
const CAT_META = {
  rent:          { color: "#e8c547", emoji: "🏠", label: "Rent" },
  food:          { color: "#4ade80", emoji: "🍽️", label: "Food" },
  transport:     { color: "#60a5fa", emoji: "🚗", label: "Transport" },
  entertainment: { color: "#f472b6", emoji: "🎮", label: "Entertainment" },
  healthcare:    { color: "#a78bfa", emoji: "💊", label: "Healthcare" },
  education:     { color: "#34d399", emoji: "📚", label: "Education" },
  utilities:     { color: "#fbbf24", emoji: "⚡", label: "Utilities" },
  salary:        { color: "#4ade80", emoji: "💰", label: "Salary" },
  freelance:     { color: "#86efac", emoji: "💼", label: "Freelance" },
  investment:    { color: "#6ee7b7", emoji: "📈", label: "Investment" },
  other:         { color: "#fb923c", emoji: "📦", label: "Other" },
  income:        { color: "#4ade80", emoji: "💰", label: "Income" },
};

// ─── COMPOUND GROWTH HELPER ───────────────────────────────────────────────────
const compoundGrowth = (monthly, annualRate, years) => {
  const r = annualRate / 100 / 12;
  const n = years * 12;
  return Math.round(monthly * ((Math.pow(1 + r, n) - 1) / r));
};

const chatSuggestions = [
  "What is compound interest?",
  "How to improve my savings rate?",
  "Explain the 50/30/20 rule",
  "What is opportunity cost?",
  "How does inflation affect savings?",
];

const INITIAL_CHAT = [
  {
    role: "assistant",
    text: "Hello! I'm **FinSight AI** — your personal financial literacy assistant. I can help you understand economics, budgeting strategies, and how to grow your wealth. What would you like to learn today?",
    time: "now",
  },
];

// ─── HELPERS ──────────────────────────────────────────────────────────────────
const fmt = (n) => "₹" + Math.abs(n).toLocaleString("en-IN");

const GEMINI_SYSTEM = `You are FinSight, a specialized financial literacy assistant. 
STRICT RULES:
- ONLY answer questions about personal finance, budgeting, saving, investing, economics, taxes, insurance, compound interest, inflation, opportunity cost, financial planning, debt management, credit scores, and financial literacy.
- If the question is unrelated to finance/economics, respond EXACTLY with: "I'm FinSight — I specialize only in financial topics. Try asking me about budgeting, saving, or investing!"
- Be friendly, educational, use simple language, and give practical Indian context (use ₹, mention SIPs, PPF, FDs when relevant).
- Keep responses concise (2-4 sentences max unless explaining a complex concept).`;

// ─── MAIN COMPONENT ────────────────────────────────────────────────────────────
export default function FinSight() {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [chatMessages, setChatMessages] = useState(INITIAL_CHAT);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [showAddTx, setShowAddTx] = useState(false);
  const [newTx, setNewTx] = useState({ desc: "", amount: "", category: "food", type: "expense" });
  const [deletingId, setDeletingId] = useState(null);

  const deleteTransaction = (id) => {
    setDeletingId(id);
    setTimeout(() => {
      setTxList(prev => prev.filter(t => t.id !== id));
      setDeletingId(null);
    }, 300);
  };
  const [txList, setTxList] = useState(transactions);
  const [animIn, setAnimIn] = useState(false);
  const chatEndRef = useRef(null);

  useEffect(() => {
    setTimeout(() => setAnimIn(true), 100);
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages]);

  useEffect(() => {
    setAnimIn(false);
    setTimeout(() => setAnimIn(true), 80);
  }, [activeTab]);

  const totalIncome = txList.filter(t => t.type === "income").reduce((s, t) => s + t.amount, 0);
  const totalExpenses = Math.abs(txList.filter(t => t.type === "expense").reduce((s, t) => s + t.amount, 0));
  const netSavings = totalIncome - totalExpenses;
  const savingsRate = totalIncome > 0 ? ((netSavings / totalIncome) * 100).toFixed(1) : "0.0";

  // ── Dynamic Category Breakdown ──────────────────────────────────────────────
  const expenseOnly = txList.filter(t => t.type === "expense");
  const catTotals = expenseOnly.reduce((acc, t) => {
    const key = t.category === "income" ? "other" : t.category;
    acc[key] = (acc[key] || 0) + Math.abs(t.amount);
    return acc;
  }, {});
  const categoryData = Object.entries(catTotals)
    .filter(([, v]) => v > 0)
    .sort(([, a], [, b]) => b - a)
    .map(([key, value]) => {
      const meta = CAT_META[key] || CAT_META.other;
      return { name: meta.label, value, color: meta.color, emoji: meta.emoji,
               percent: totalExpenses > 0 ? Math.round((value / totalExpenses) * 100) : 0 };
    });

  // ── Dynamic Trend Data (last 5 months static + current Jan live) ───────────
  const trendData = [
    ...BASE_TREND,
    { month: "Jan", income: totalIncome, expenses: totalExpenses },
  ];

  // ── Dynamic Insights Engine ─────────────────────────────────────────────────
  const insights = [];
  const topCat = categoryData[0];

  // Savings rate insight
  const savingsNum = parseFloat(savingsRate);
  if (savingsNum >= 20) {
    const future = compoundGrowth(netSavings, 8, 20);
    insights.push({
      icon: "✦", color: "#4ade80", bg: "rgba(74,222,128,0.08)", border: "rgba(74,222,128,0.2)",
      title: `Savings Rate: ${savingsRate}%`,
      desc: `Excellent! You're above the 20% benchmark. Your ${fmt(netSavings)} saved this month compounds to ${fmt(future)} over 20 years at 8% returns.`,
    });
  } else if (savingsNum > 0) {
    const gap = Math.round(totalIncome * 0.20 - netSavings);
    insights.push({
      icon: "⚠", color: "#f87171", bg: "rgba(248,113,113,0.08)", border: "rgba(248,113,113,0.2)",
      title: `Low Savings: ${savingsRate}%`,
      desc: `You're saving below the 20% target. Cutting expenses by ${fmt(gap)}/month would bring you to the recommended savings rate.`,
    });
  } else if (savingsNum <= 0) {
    insights.push({
      icon: "🔴", color: "#f87171", bg: "rgba(248,113,113,0.08)", border: "rgba(248,113,113,0.2)",
      title: "Spending Exceeds Income!",
      desc: `Your expenses are ${fmt(totalExpenses - totalIncome)} more than your income this month. Review and reduce your biggest spending categories immediately.`,
    });
  }

  // Top category overspending insight
  if (topCat && totalIncome > 0) {
    const pct = topCat.percent;
    const recommended = topCat.name === "Rent" ? 30 : 30;
    if (pct > recommended) {
      const excess = Math.round(topCat.value - totalIncome * (recommended / 100));
      const future10 = compoundGrowth(excess, 8, 10);
      insights.push({
        icon: "⚡", color: "#e8c547", bg: "rgba(232,197,71,0.08)", border: "rgba(232,197,71,0.2)",
        title: `${topCat.name} at ${pct}% of Income`,
        desc: `${topCat.name} is your top expense at ${pct}%. Redirecting ${fmt(excess)}/month into investments at 8% could grow to ${fmt(future10)} in 10 years.`,
      });
    } else {
      insights.push({
        icon: "✓", color: "#4ade80", bg: "rgba(74,222,128,0.08)", border: "rgba(74,222,128,0.2)",
        title: `${topCat.name} Within Budget`,
        desc: `Your top category (${topCat.name}) is at ${pct}% — within healthy limits. Keep maintaining this discipline!`,
      });
    }
  }

  // 50/30/20 score insight
  const needsCats = ["rent", "food", "transport", "healthcare", "utilities", "education"];
  const wantsCats = ["entertainment", "other"];
  const needsAmt = expenseOnly.filter(t => needsCats.includes(t.category)).reduce((s,t) => s + Math.abs(t.amount), 0);
  const wantsAmt = expenseOnly.filter(t => wantsCats.includes(t.category)).reduce((s,t) => s + Math.abs(t.amount), 0);
  const needsPct = totalIncome > 0 ? Math.round((needsAmt / totalIncome) * 100) : 0;
  const wantsPct = totalIncome > 0 ? Math.round((wantsAmt / totalIncome) * 100) : 0;
  const savingsPct = totalIncome > 0 ? Math.round((netSavings / totalIncome) * 100) : 0;
  const budgetScore = Math.min(100, Math.max(0,
    (needsPct <= 50 ? 34 : Math.max(0, 34 - (needsPct - 50))) +
    (wantsPct <= 30 ? 33 : Math.max(0, 33 - (wantsPct - 30) * 2)) +
    (savingsPct >= 20 ? 33 : Math.round((savingsPct / 20) * 33))
  ));
  insights.push({
    icon: "◈", color: "#60a5fa", bg: "rgba(96,165,250,0.08)", border: "rgba(96,165,250,0.2)",
    title: `50/30/20 Health: ${budgetScore}/100`,
    desc: `Needs: ${needsPct}% · Wants: ${wantsPct}% · Savings: ${savingsPct}%. ${budgetScore >= 70 ? "Well balanced budget! Consider boosting SIP investments." : "Adjust spending to get closer to the 50/30/20 ideal."}`,
  });

  const sendChat = async (msg) => {
    const text = msg || chatInput.trim();
    if (!text) return;
    setChatInput("");
    setChatMessages(prev => [...prev, { role: "user", text, time: "now" }]);
    setChatLoading(true);

    try {
      const history = chatMessages.map(m => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.text }],
      }));

      const GEMINI_API_KEY = "AIzaSyC8fUWLpg1UwOvuN8VajAzgzpKSi3EQD9Q";
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_API_KEY}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            system_instruction: { parts: [{ text: GEMINI_SYSTEM }] },
            contents: [...history, { role: "user", parts: [{ text }] }],
            generationConfig: { maxOutputTokens: 1000, temperature: 0.7 },
          }),
        }
      );
      const data = await res.json();
    
      const reply = data.candidates?.[0]?.content?.parts?.[0]?.text || "Sorry, I couldn't process that.";
      setChatMessages(prev => [...prev, { role: "assistant", text: reply, time: "now" }]);
    } catch {
      setChatMessages(prev => [...prev, { role: "assistant", text: "Connection error. Please try again.", time: "now" }]);
    }
    setChatLoading(false);
  };

  const addTransaction = () => {
    if (!newTx.desc || !newTx.amount) return;
    const amount = newTx.type === "expense" ? -Math.abs(parseFloat(newTx.amount)) : Math.abs(parseFloat(newTx.amount));
    setTxList(prev => [{ id: Date.now(), ...newTx, amount, date: "Jan " + new Date().getDate() }, ...prev]);
    setNewTx({ desc: "", amount: "", category: "food", type: "expense" });
    setShowAddTx(false);
  };

  const renderMarkdown = (text) => {
    return text
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.*?)\*/g, '<em>$1</em>');
  };

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Serif+Display:ital@0;1&family=DM+Mono:wght@400;500&family=Outfit:wght@300;400;500;600;700&display=swap');

        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

        :root {
          --bg: #080c10;
          --surface: #0d1117;
          --surface2: #141b24;
          --surface3: #1a2332;
          --border: rgba(255,255,255,0.06);
          --border2: rgba(255,255,255,0.1);
          --gold: #e8c547;
          --gold2: #f0d060;
          --green: #4ade80;
          --blue: #60a5fa;
          --pink: #f472b6;
          --text: #e8edf3;
          --text2: #8b99aa;
          --text3: #4a5568;
        }

        body { background: var(--bg); color: var(--text); font-family: 'Outfit', sans-serif; overflow-x: hidden; }

        .app { display: flex; min-height: 100vh; }

        /* SIDEBAR */
        .sidebar {
          width: 72px;
          background: var(--surface);
          border-right: 1px solid var(--border);
          display: flex;
          flex-direction: column;
          align-items: center;
          padding: 20px 0;
          gap: 8px;
          position: fixed;
          top: 0; left: 0; bottom: 0;
          z-index: 100;
        }

        .sidebar-logo {
          font-family: 'DM Serif Display', serif;
          font-size: 22px;
          color: var(--gold);
          margin-bottom: 24px;
          letter-spacing: -1px;
        }

        .nav-item {
          width: 44px; height: 44px;
          border-radius: 12px;
          display: flex; align-items: center; justify-content: center;
          cursor: pointer;
          transition: all 0.2s;
          color: var(--text3);
          font-size: 18px;
          background: transparent;
          border: none;
          position: relative;
        }

        .nav-item:hover { background: var(--surface2); color: var(--text2); }
        .nav-item.active { background: rgba(232,197,71,0.12); color: var(--gold); }
        .nav-item.active::before {
          content: '';
          position: absolute;
          left: -8px;
          width: 3px; height: 24px;
          background: var(--gold);
          border-radius: 0 3px 3px 0;
        }

        .nav-tooltip {
          position: absolute;
          left: 60px;
          background: var(--surface3);
          color: var(--text);
          padding: 5px 10px;
          border-radius: 8px;
          font-size: 12px;
          font-weight: 500;
          white-space: nowrap;
          opacity: 0;
          pointer-events: none;
          transition: opacity 0.15s;
          border: 1px solid var(--border2);
        }
        .nav-item:hover .nav-tooltip { opacity: 1; }

        /* MAIN */
        .main { margin-left: 72px; flex: 1; display: flex; flex-direction: column; min-height: 100vh; }

        /* TOPBAR */
        .topbar {
          height: 64px;
          background: rgba(8,12,16,0.8);
          backdrop-filter: blur(20px);
          border-bottom: 1px solid var(--border);
          display: flex;
          align-items: center;
          padding: 0 32px;
          justify-content: space-between;
          position: sticky; top: 0; z-index: 50;
        }

        .topbar-title {
          font-family: 'DM Serif Display', serif;
          font-size: 20px;
          color: var(--text);
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .topbar-title span { color: var(--gold); }

        .topbar-right { display: flex; align-items: center; gap: 16px; }

        .date-badge {
          font-family: 'DM Mono', monospace;
          font-size: 11px;
          color: var(--text3);
          background: var(--surface2);
          padding: 4px 10px;
          border-radius: 6px;
          border: 1px solid var(--border);
        }

        .avatar {
          width: 36px; height: 36px;
          border-radius: 10px;
          background: linear-gradient(135deg, var(--gold) 0%, #c8983a 100%);
          display: flex; align-items: center; justify-content: center;
          font-weight: 700; font-size: 14px; color: #080c10;
          cursor: pointer;
        }

        /* CONTENT */
        .content {
          padding: 28px 32px;
          flex: 1;
          opacity: 0;
          transform: translateY(12px);
          transition: all 0.35s cubic-bezier(0.4,0,0.2,1);
        }

        .content.visible { opacity: 1; transform: translateY(0); }

        /* SECTION TITLE */
        .section-header {
          display: flex;
          align-items: baseline;
          gap: 12px;
          margin-bottom: 24px;
        }

        .section-title {
          font-family: 'DM Serif Display', serif;
          font-size: 26px;
          color: var(--text);
        }

        .section-sub {
          font-size: 13px;
          color: var(--text3);
          font-family: 'DM Mono', monospace;
        }

        /* STAT CARDS */
        .stats-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 16px;
          margin-bottom: 24px;
        }

        .stat-card {
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: 16px;
          padding: 20px 22px;
          position: relative;
          overflow: hidden;
          transition: border-color 0.2s, transform 0.2s;
          cursor: default;
        }

        .stat-card:hover { border-color: var(--border2); transform: translateY(-2px); }

        .stat-card::before {
          content: '';
          position: absolute;
          top: 0; left: 0; right: 0;
          height: 2px;
          background: var(--accent-color, var(--gold));
          opacity: 0.6;
        }

        .stat-label {
          font-size: 11px;
          color: var(--text3);
          text-transform: uppercase;
          letter-spacing: 0.08em;
          font-weight: 600;
          margin-bottom: 10px;
        }

        .stat-value {
          font-family: 'DM Serif Display', serif;
          font-size: 28px;
          color: var(--text);
          line-height: 1;
          margin-bottom: 8px;
        }

        .stat-change {
          font-size: 12px;
          color: var(--text3);
          display: flex;
          align-items: center;
          gap: 4px;
        }

        .stat-change.up { color: var(--green); }
        .stat-change.down { color: #f87171; }

        .stat-icon {
          position: absolute;
          top: 18px; right: 18px;
          font-size: 20px;
          opacity: 0.4;
        }

        /* CHARTS GRID */
        .charts-grid {
          display: grid;
          grid-template-columns: 1.6fr 1fr;
          gap: 16px;
          margin-bottom: 24px;
        }

        .chart-card {
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: 16px;
          padding: 22px;
        }

        .chart-title {
          font-size: 13px;
          font-weight: 600;
          color: var(--text2);
          text-transform: uppercase;
          letter-spacing: 0.06em;
          margin-bottom: 20px;
          display: flex;
          align-items: center;
          justify-content: space-between;
        }

        .chart-badge {
          font-family: 'DM Mono', monospace;
          font-size: 10px;
          padding: 3px 8px;
          border-radius: 4px;
          background: rgba(232,197,71,0.1);
          color: var(--gold);
          border: 1px solid rgba(232,197,71,0.2);
        }

        /* DONUT LEGEND */
        .donut-legend {
          display: flex;
          flex-direction: column;
          gap: 8px;
          margin-top: 16px;
        }

        .legend-item {
          display: flex;
          align-items: center;
          justify-content: space-between;
          font-size: 12px;
        }

        .legend-left { display: flex; align-items: center; gap: 8px; }

        .legend-dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }

        .legend-name { color: var(--text2); }

        .legend-bar-wrap {
          flex: 1;
          margin: 0 10px;
          height: 3px;
          background: var(--surface3);
          border-radius: 3px;
          overflow: hidden;
        }

        .legend-bar { height: 100%; border-radius: 3px; transition: width 1s ease; }

        .legend-val { color: var(--text3); font-family: 'DM Mono', monospace; font-size: 11px; }

        /* BOTTOM GRID */
        .bottom-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 16px;
        }

        /* INSIGHTS */
        .insight-card {
          border-radius: 12px;
          padding: 14px 16px;
          margin-bottom: 10px;
          border: 1px solid;
          display: flex;
          gap: 12px;
          align-items: flex-start;
          transition: transform 0.2s;
          cursor: default;
        }

        .insight-card:hover { transform: translateX(3px); }

        .insight-icon {
          width: 32px; height: 32px;
          border-radius: 8px;
          display: flex; align-items: center; justify-content: center;
          font-size: 14px;
          flex-shrink: 0;
        }

        .insight-title { font-size: 13px; font-weight: 600; margin-bottom: 3px; }

        .insight-desc { font-size: 12px; color: var(--text2); line-height: 1.5; }

        /* TRANSACTIONS */
        .tx-list { display: flex; flex-direction: column; gap: 8px; }

        .tx-item {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 10px 12px;
          border-radius: 10px;
          background: var(--surface2);
          border: 1px solid var(--border);
          transition: background 0.15s;
        }

        .tx-item:hover { background: var(--surface3); }

        .tx-icon {
          width: 36px; height: 36px;
          border-radius: 9px;
          display: flex; align-items: center; justify-content: center;
          font-size: 15px;
          background: var(--surface3);
          flex-shrink: 0;
        }

        .tx-desc { font-size: 13px; font-weight: 500; color: var(--text); }
        .tx-date { font-size: 11px; color: var(--text3); font-family: 'DM Mono', monospace; }

        .tx-amount {
          margin-left: auto;
          font-family: 'DM Mono', monospace;
          font-size: 14px;
          font-weight: 500;
        }

        .tx-amount.income { color: var(--green); }
        .tx-amount.expense { color: #f87171; }

        .tx-delete {
          width: 28px; height: 28px;
          border-radius: 7px;
          border: 1px solid transparent;
          background: transparent;
          color: var(--text3);
          font-size: 13px;
          cursor: pointer;
          display: flex; align-items: center; justify-content: center;
          transition: all 0.15s;
          flex-shrink: 0;
          opacity: 0;
        }

        .tx-item:hover .tx-delete { opacity: 1; }
        .tx-delete:hover { background: rgba(248,113,113,0.12); border-color: rgba(248,113,113,0.25); color: #f87171; }

        .tx-item.deleting {
          animation: txDelete 0.3s cubic-bezier(0.4,0,0.2,1) forwards;
        }

        @keyframes txDelete {
          0% { opacity: 1; transform: translateX(0); max-height: 60px; margin-bottom: 0; }
          50% { opacity: 0; transform: translateX(16px); }
          100% { opacity: 0; transform: translateX(16px); max-height: 0; padding: 0; margin-bottom: -8px; }
        }

        /* CHAT */
        .chat-layout { display: flex; gap: 16px; height: calc(100vh - 180px); }

        .chat-main {
          flex: 1;
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: 16px;
          display: flex;
          flex-direction: column;
          overflow: hidden;
        }

        .chat-header {
          padding: 16px 20px;
          border-bottom: 1px solid var(--border);
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .chat-avatar {
          width: 36px; height: 36px;
          border-radius: 10px;
          background: linear-gradient(135deg, var(--gold) 0%, #c8983a 100%);
          display: flex; align-items: center; justify-content: center;
          font-size: 16px;
        }

        .chat-name { font-size: 14px; font-weight: 600; }
        .chat-status { font-size: 11px; color: var(--green); display: flex; align-items: center; gap: 4px; }
        .status-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--green); animation: pulse 2s infinite; }

        @keyframes pulse { 0%,100% { opacity: 1; } 50% { opacity: 0.3; } }

        .chat-messages {
          flex: 1;
          overflow-y: auto;
          padding: 20px;
          display: flex;
          flex-direction: column;
          gap: 14px;
          scrollbar-width: thin;
          scrollbar-color: var(--surface3) transparent;
        }

        .msg-wrap { display: flex; gap: 10px; max-width: 78%; }
        .msg-wrap.user { align-self: flex-end; flex-direction: row-reverse; }
        .msg-wrap.assistant { align-self: flex-start; }

        .msg-icon {
          width: 28px; height: 28px;
          border-radius: 8px;
          display: flex; align-items: center; justify-content: center;
          font-size: 12px;
          flex-shrink: 0;
          margin-top: 2px;
        }

        .msg-icon.ai { background: linear-gradient(135deg, var(--gold) 0%, #c8983a 100%); }
        .msg-icon.user { background: var(--surface3); color: var(--text2); }

        .msg-bubble {
          padding: 10px 14px;
          border-radius: 12px;
          font-size: 13px;
          line-height: 1.6;
        }

        .msg-bubble.assistant {
          background: var(--surface2);
          border: 1px solid var(--border);
          color: var(--text);
          border-top-left-radius: 4px;
        }

        .msg-bubble.user {
          background: rgba(232,197,71,0.12);
          border: 1px solid rgba(232,197,71,0.2);
          color: var(--text);
          border-top-right-radius: 4px;
        }

        .typing-dots {
          display: flex; gap: 4px; padding: 4px 0;
        }

        .typing-dots span {
          width: 6px; height: 6px;
          border-radius: 50%;
          background: var(--text3);
          animation: bounce 1.2s infinite;
        }

        .typing-dots span:nth-child(2) { animation-delay: 0.2s; }
        .typing-dots span:nth-child(3) { animation-delay: 0.4s; }

        @keyframes bounce { 0%,80%,100% { transform: translateY(0); } 40% { transform: translateY(-6px); } }

        .chat-input-wrap {
          padding: 16px 20px;
          border-top: 1px solid var(--border);
          display: flex;
          gap: 10px;
        }

        .chat-input {
          flex: 1;
          background: var(--surface2);
          border: 1px solid var(--border2);
          border-radius: 10px;
          padding: 10px 14px;
          color: var(--text);
          font-family: 'Outfit', sans-serif;
          font-size: 13px;
          outline: none;
          transition: border-color 0.2s;
        }

        .chat-input::placeholder { color: var(--text3); }
        .chat-input:focus { border-color: rgba(232,197,71,0.4); }

        .send-btn {
          width: 40px; height: 40px;
          background: var(--gold);
          border: none;
          border-radius: 10px;
          color: #080c10;
          font-size: 16px;
          cursor: pointer;
          display: flex; align-items: center; justify-content: center;
          transition: all 0.2s;
          flex-shrink: 0;
        }

        .send-btn:hover { background: var(--gold2); transform: scale(1.05); }
        .send-btn:disabled { opacity: 0.4; cursor: not-allowed; }

        /* CHAT SIDEBAR */
        .chat-sidebar {
          width: 240px;
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: 16px;
          padding: 20px;
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        .sidebar-section-title {
          font-size: 11px;
          text-transform: uppercase;
          letter-spacing: 0.08em;
          color: var(--text3);
          font-weight: 600;
          margin-bottom: 8px;
        }

        .suggestion-chip {
          background: var(--surface2);
          border: 1px solid var(--border);
          border-radius: 8px;
          padding: 8px 10px;
          font-size: 12px;
          color: var(--text2);
          cursor: pointer;
          transition: all 0.15s;
          line-height: 1.4;
        }

        .suggestion-chip:hover {
          background: rgba(232,197,71,0.08);
          border-color: rgba(232,197,71,0.2);
          color: var(--gold);
        }

        /* ADD TRANSACTION MODAL */
        .modal-overlay {
          position: fixed;
          inset: 0;
          background: rgba(0,0,0,0.7);
          backdrop-filter: blur(4px);
          z-index: 200;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .modal {
          background: var(--surface);
          border: 1px solid var(--border2);
          border-radius: 20px;
          padding: 28px;
          width: 380px;
          animation: modalIn 0.25s cubic-bezier(0.4,0,0.2,1);
        }

        @keyframes modalIn {
          from { opacity: 0; transform: scale(0.95) translateY(10px); }
          to { opacity: 1; transform: scale(1) translateY(0); }
        }

        .modal-title {
          font-family: 'DM Serif Display', serif;
          font-size: 20px;
          margin-bottom: 20px;
          display: flex;
          align-items: center;
          justify-content: space-between;
        }

        .modal-close {
          background: var(--surface2);
          border: 1px solid var(--border);
          border-radius: 8px;
          width: 28px; height: 28px;
          display: flex; align-items: center; justify-content: center;
          cursor: pointer;
          color: var(--text2);
          font-size: 14px;
          transition: all 0.15s;
        }

        .modal-close:hover { background: var(--surface3); color: var(--text); }

        .form-group { margin-bottom: 14px; }

        .form-label {
          font-size: 11px;
          text-transform: uppercase;
          letter-spacing: 0.06em;
          color: var(--text3);
          font-weight: 600;
          margin-bottom: 6px;
          display: block;
        }

        .form-input, .form-select {
          width: 100%;
          background: var(--surface2);
          border: 1px solid var(--border2);
          border-radius: 10px;
          padding: 10px 14px;
          color: var(--text);
          font-family: 'Outfit', sans-serif;
          font-size: 13px;
          outline: none;
          transition: border-color 0.2s;
        }

        .form-select option { background: var(--surface2); }
        .form-input:focus, .form-select:focus { border-color: rgba(232,197,71,0.4); }

        .type-toggle {
          display: flex;
          gap: 8px;
          margin-bottom: 14px;
        }

        .type-btn {
          flex: 1;
          padding: 8px;
          border-radius: 8px;
          border: 1px solid var(--border);
          background: var(--surface2);
          color: var(--text2);
          cursor: pointer;
          font-size: 13px;
          font-family: 'Outfit', sans-serif;
          font-weight: 500;
          transition: all 0.15s;
        }

        .type-btn.active.expense { background: rgba(248,113,113,0.1); border-color: rgba(248,113,113,0.3); color: #f87171; }
        .type-btn.active.income { background: rgba(74,222,128,0.1); border-color: rgba(74,222,128,0.3); color: var(--green); }

        .submit-btn {
          width: 100%;
          padding: 12px;
          background: var(--gold);
          border: none;
          border-radius: 10px;
          color: #080c10;
          font-family: 'Outfit', sans-serif;
          font-size: 14px;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.2s;
          margin-top: 6px;
        }

        .submit-btn:hover { background: var(--gold2); transform: translateY(-1px); }

        /* FAB */
        .fab {
          position: fixed;
          bottom: 28px;
          right: 28px;
          width: 52px; height: 52px;
          border-radius: 16px;
          background: var(--gold);
          border: none;
          color: #080c10;
          font-size: 22px;
          cursor: pointer;
          display: flex; align-items: center; justify-content: center;
          box-shadow: 0 8px 24px rgba(232,197,71,0.35);
          transition: all 0.2s;
          z-index: 90;
        }

        .fab:hover { transform: scale(1.08) rotate(10deg); box-shadow: 0 12px 32px rgba(232,197,71,0.45); }

        /* SCORE RING */
        .score-section {
          display: flex;
          align-items: center;
          gap: 20px;
          padding: 16px 0;
          border-top: 1px solid var(--border);
          margin-top: 12px;
        }

        .score-ring-wrap { position: relative; width: 72px; height: 72px; flex-shrink: 0; }

        .score-ring-label {
          position: absolute;
          inset: 0;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
        }

        .score-number {
          font-family: 'DM Serif Display', serif;
          font-size: 20px;
          color: var(--gold);
          line-height: 1;
        }

        .score-text { font-size: 9px; color: var(--text3); text-transform: uppercase; letter-spacing: 0.04em; }

        .score-desc { font-size: 12px; color: var(--text2); line-height: 1.5; }
        .score-desc strong { color: var(--text); }

        /* CUSTOM TOOLTIP */
        .custom-tooltip {
          background: var(--surface3);
          border: 1px solid var(--border2);
          border-radius: 10px;
          padding: 10px 14px;
          font-size: 12px;
        }

        .tooltip-label { color: var(--text3); margin-bottom: 4px; font-family: 'DM Mono', monospace; font-size: 11px; }
        .tooltip-row { display: flex; align-items: center; gap: 8px; margin-bottom: 3px; }
        .tooltip-dot { width: 6px; height: 6px; border-radius: 50%; }
        .tooltip-name { color: var(--text2); }
        .tooltip-val { margin-left: auto; color: var(--text); font-family: 'DM Mono', monospace; font-weight: 500; }

        /* OVERVIEW PAGE FULL TABLE */
        .tx-full {
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: 16px;
          padding: 22px;
        }

        .tx-filters {
          display: flex;
          gap: 8px;
          margin-bottom: 16px;
          flex-wrap: wrap;
        }

        .filter-pill {
          padding: 5px 14px;
          border-radius: 20px;
          border: 1px solid var(--border);
          background: var(--surface2);
          color: var(--text2);
          font-size: 12px;
          cursor: pointer;
          transition: all 0.15s;
        }

        .filter-pill:hover, .filter-pill.active {
          background: rgba(232,197,71,0.1);
          border-color: rgba(232,197,71,0.3);
          color: var(--gold);
        }

        /* LEARN PAGE */
        .learn-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 16px;
        }

        .learn-card {
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: 16px;
          padding: 22px;
          transition: all 0.2s;
          cursor: pointer;
        }

        .learn-card:hover {
          border-color: rgba(232,197,71,0.25);
          transform: translateY(-3px);
          box-shadow: 0 12px 32px rgba(0,0,0,0.3);
        }

        .learn-emoji { font-size: 28px; margin-bottom: 12px; }
        .learn-title { font-size: 15px; font-weight: 600; margin-bottom: 6px; }
        .learn-desc { font-size: 12px; color: var(--text2); line-height: 1.5; }
        .learn-tag {
          display: inline-block;
          margin-top: 12px;
          font-size: 10px;
          padding: 3px 8px;
          border-radius: 4px;
          background: rgba(232,197,71,0.08);
          color: var(--gold);
          border: 1px solid rgba(232,197,71,0.15);
          text-transform: uppercase;
          letter-spacing: 0.05em;
          font-weight: 600;
        }

        /* SCROLLBAR */
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: var(--surface3); border-radius: 4px; }
      `}</style>

      <div className="app">
        {/* SIDEBAR */}
        <div className="sidebar">
          <div className="sidebar-logo">F</div>
          {[
            { id: "dashboard", icon: "⬡", label: "Dashboard" },
            { id: "transactions", icon: "↕", label: "Transactions" },
            { id: "chat", icon: "◎", label: "AI Chat" },
            { id: "learn", icon: "◈", label: "Learn" },
          ].map(item => (
            <button
              key={item.id}
              className={`nav-item ${activeTab === item.id ? "active" : ""}`}
              onClick={() => setActiveTab(item.id)}
            >
              {item.icon}
              <span className="nav-tooltip">{item.label}</span>
            </button>
          ))}
        </div>

        {/* MAIN */}
        <div className="main">
          {/* TOPBAR */}
          <div className="topbar">
            <div className="topbar-title">
              Fin<span>Sight</span> AI
            </div>
            <div className="topbar-right">
              <div className="date-badge">JAN 2025 · MONTHLY VIEW</div>
              <div className="avatar">A</div>
            </div>
          </div>

          {/* CONTENT */}
          <div className={`content ${animIn ? "visible" : ""}`}>

            {/* ── DASHBOARD ─────────────────────────────────────── */}
            {activeTab === "dashboard" && (
              <>
                <div className="section-header">
                  <div className="section-title">Financial Overview</div>
                  <div className="section-sub">January 2025</div>
                </div>

                {/* Stat Cards */}
                <div className="stats-grid">
                  {[
                    { label: "Total Income", value: fmt(totalIncome), change: `${txList.filter(t=>t.type==="income").length} sources`, dir: "up", icon: "💰", accent: "#4ade80" },
                    { label: "Total Expenses", value: fmt(totalExpenses), change: `${txList.filter(t=>t.type==="expense").length} transactions`, dir: "up", icon: "💸", accent: "#f87171" },
                    { label: "Net Savings", value: fmt(netSavings), change: `${savingsRate}% rate`, dir: netSavings >= 0 ? "up" : "down", icon: "📈", accent: "#e8c547" },
                    { label: "Budget Health", value: `${budgetScore}/100`, change: budgetScore >= 70 ? "Good standing" : budgetScore >= 40 ? "Needs attention" : "Critical", dir: "up", icon: "⚡", accent: "#60a5fa" },
                  ].map((s, i) => (
                    <div key={i} className="stat-card" style={{ "--accent-color": s.accent }}>
                      <div className="stat-icon">{s.icon}</div>
                      <div className="stat-label">{s.label}</div>
                      <div className="stat-value">{s.value}</div>
                      <div className={`stat-change ${s.dir}`}>↑ {s.change}</div>
                    </div>
                  ))}
                </div>

                {/* Charts */}
                <div className="charts-grid">
                  {/* Area Chart */}
                  <div className="chart-card">
                    <div className="chart-title">
                      Income vs Expenses — 6 Month Trend
                      <span className="chart-badge">LIVE</span>
                    </div>
                    <ResponsiveContainer width="100%" height={200}>
                      <AreaChart data={trendData} margin={{ top: 5, right: 5, bottom: 0, left: -20 }}>
                        <defs>
                          <linearGradient id="incomeGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#4ade80" stopOpacity={0.2} />
                            <stop offset="95%" stopColor="#4ade80" stopOpacity={0} />
                          </linearGradient>
                          <linearGradient id="expenseGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#e8c547" stopOpacity={0.2} />
                            <stop offset="95%" stopColor="#e8c547" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <XAxis dataKey="month" tick={{ fill: "#4a5568", fontSize: 11 }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fill: "#4a5568", fontSize: 11 }} axisLine={false} tickLine={false}
                          tickFormatter={v => `₹${(v / 1000).toFixed(0)}k`} />
                        <Tooltip content={({ active, payload, label }) => {
                          if (!active || !payload?.length) return null;
                          return (
                            <div className="custom-tooltip">
                              <div className="tooltip-label">{label}</div>
                              {payload.map((p, i) => (
                                <div key={i} className="tooltip-row">
                                  <div className="tooltip-dot" style={{ background: p.color }} />
                                  <span className="tooltip-name">{p.name}</span>
                                  <span className="tooltip-val">{fmt(p.value)}</span>
                                </div>
                              ))}
                            </div>
                          );
                        }} />
                        <Area type="monotone" dataKey="income" stroke="#4ade80" strokeWidth={2}
                          fill="url(#incomeGrad)" name="Income" dot={false} />
                        <Area type="monotone" dataKey="expenses" stroke="#e8c547" strokeWidth={2}
                          fill="url(#expenseGrad)" name="Expenses" dot={false} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>

                  {/* Donut */}
                  <div className="chart-card">
                    <div className="chart-title">Category Breakdown</div>
                    <ResponsiveContainer width="100%" height={130}>
                      <PieChart>
                        <Pie data={categoryData} cx="50%" cy="50%" innerRadius={42} outerRadius={58}
                          dataKey="value" paddingAngle={3} startAngle={90} endAngle={-270}>
                          {categoryData.map((entry, i) => (
                            <Cell key={i} fill={entry.color} stroke="transparent" />
                          ))}
                        </Pie>
                        <Tooltip content={({ active, payload }) => {
                          if (!active || !payload?.length) return null;
                          const d = payload[0].payload;
                          return (
                            <div className="custom-tooltip">
                              <div className="tooltip-row">
                                <div className="tooltip-dot" style={{ background: d.color }} />
                                <span className="tooltip-name">{d.name}</span>
                                <span className="tooltip-val">{fmt(d.value)}</span>
                              </div>
                            </div>
                          );
                        }} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="donut-legend">
                      {categoryData.map((c, i) => (
                        <div key={i} className="legend-item">
                          <div className="legend-left">
                            <div className="legend-dot" style={{ background: c.color }} />
                            <span className="legend-name">{c.emoji} {c.name}</span>
                          </div>
                          <div className="legend-bar-wrap">
                            <div className="legend-bar" style={{ width: `${c.percent}%`, background: c.color }} />
                          </div>
                          <span className="legend-val">{c.percent}%</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Bottom Grid */}
                <div className="bottom-grid">
                  {/* Insights */}
                  <div className="chart-card">
                    <div className="chart-title">
                      AI Insights
                      <span className="chart-badge">POWERED BY AI</span>
                    </div>
                    {insights.map((ins, i) => (
                      <div key={i} className="insight-card"
                        style={{ background: ins.bg, borderColor: ins.border }}>
                        <div className="insight-icon" style={{ background: ins.bg, border: `1px solid ${ins.border}`, color: ins.color }}>
                          {ins.icon}
                        </div>
                        <div>
                          <div className="insight-title" style={{ color: ins.color }}>{ins.title}</div>
                          <div className="insight-desc">{ins.desc}</div>
                        </div>
                      </div>
                    ))}
                    {/* Score */}
                    <div className="score-section">
                      <div className="score-ring-wrap">
                        <svg width="72" height="72" viewBox="0 0 72 72">
                          <circle cx="36" cy="36" r="28" fill="none" stroke="#1a2332" strokeWidth="6" />
                          <circle cx="36" cy="36" r="28" fill="none" stroke="#e8c547" strokeWidth="6"
                            strokeDasharray={`${2 * Math.PI * 28 * (budgetScore / 100)} ${2 * Math.PI * 28 * (1 - budgetScore / 100)}`}
                            strokeLinecap="round" transform="rotate(-90 36 36)" strokeOpacity="0.85" />
                        </svg>
                        <div className="score-ring-label">
                          <div className="score-number">{budgetScore}</div>
                          <div className="score-text">score</div>
                        </div>
                      </div>
                      <div className="score-desc">
                        <strong>50/30/20 Budget Score</strong><br />
                        Needs: {needsPct}% · Wants: {wantsPct}% · Savings: {savingsPct}%<br />
                        <span style={{ color: savingsPct >= 20 ? "#4ade80" : "#f87171" }}>
                          {savingsPct >= 20 ? "Savings target exceeded ✓" : `${fmt(Math.round(totalIncome * 0.2 - netSavings))} more needed to hit 20%`}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Recent Transactions */}
                  <div className="chart-card">
                    <div className="chart-title">Recent Transactions</div>
                    <div className="tx-list">
                      {txList.slice(0, 6).map((tx) => (
                        <div key={tx.id} className={`tx-item ${deletingId === tx.id ? "deleting" : ""}`}>
                          <div className="tx-icon">
                            {tx.category === "food" ? "🍽️" :
                              tx.category === "rent" ? "🏠" :
                              tx.category === "transport" ? "🚗" :
                              tx.category === "entertainment" ? "🎮" :
                              tx.category === "healthcare" ? "💊" :
                              tx.type === "income" ? "💰" : "📦"}
                          </div>
                          <div>
                            <div className="tx-desc">{tx.desc}</div>
                            <div className="tx-date">{tx.date}</div>
                          </div>
                          <div className={`tx-amount ${tx.type}`}>{tx.type === "income" ? "+" : ""}{fmt(tx.amount)}</div>
                          <button className="tx-delete" onClick={() => deleteTransaction(tx.id)} title="Delete">✕</button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* ── TRANSACTIONS ──────────────────────────────────── */}
            {activeTab === "transactions" && (
              <>
                <div className="section-header">
                  <div className="section-title">Transactions</div>
                  <div className="section-sub">{txList.length} records</div>
                </div>
                <div className="tx-full">
                  <div className="tx-filters">
                    {["All", "Income", "Expense", "Food", "Transport", "Entertainment"].map(f => (
                      <div key={f} className="filter-pill">{f}</div>
                    ))}
                  </div>
                  <div className="tx-list">
                    {txList.map((tx) => (
                      <div key={tx.id} className={`tx-item ${deletingId === tx.id ? "deleting" : ""}`}>
                        <div className="tx-icon">
                          {tx.category === "food" ? "🍽️" :
                            tx.category === "rent" ? "🏠" :
                            tx.category === "transport" ? "🚗" :
                            tx.category === "entertainment" ? "🎮" :
                            tx.category === "healthcare" ? "💊" :
                            tx.type === "income" ? "💰" : "📦"}
                        </div>
                        <div style={{ flex: 1 }}>
                          <div className="tx-desc">{tx.desc}</div>
                          <div className="tx-date">{tx.date} · {tx.category}</div>
                        </div>
                        <div className={`tx-amount ${tx.type}`}>{tx.type === "income" ? "+" : ""}{fmt(tx.amount)}</div>
                        <button className="tx-delete" onClick={() => deleteTransaction(tx.id)} title="Delete">✕</button>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}

            {/* ── CHAT ─────────────────────────────────────────── */}
            {activeTab === "chat" && (
              <>
                <div className="section-header">
                  <div className="section-title">AI Finance Assistant</div>
                  <div className="section-sub">Finance topics only</div>
                </div>
                <div className="chat-layout">
                  <div className="chat-main">
                    <div className="chat-header">
                      <div className="chat-avatar">✦</div>
                      <div>
                        <div className="chat-name">FinSight AI</div>
                        <div className="chat-status">
                          <div className="status-dot" />
                          Online · Finance Expert
                        </div>
                      </div>
                    </div>
                    <div className="chat-messages">
                      {chatMessages.map((msg, i) => (
                        <div key={i} className={`msg-wrap ${msg.role}`}>
                          <div className={`msg-icon ${msg.role === "assistant" ? "ai" : "user"}`}>
                            {msg.role === "assistant" ? "✦" : "A"}
                          </div>
                          <div className={`msg-bubble ${msg.role}`}
                            dangerouslySetInnerHTML={{ __html: renderMarkdown(msg.text) }} />
                        </div>
                      ))}
                      {chatLoading && (
                        <div className="msg-wrap assistant">
                          <div className="msg-icon ai">✦</div>
                          <div className="msg-bubble assistant">
                            <div className="typing-dots">
                              <span /><span /><span />
                            </div>
                          </div>
                        </div>
                      )}
                      <div ref={chatEndRef} />
                    </div>
                    <div className="chat-input-wrap">
                      <input
                        className="chat-input"
                        placeholder="Ask about budgeting, investing, economics..."
                        value={chatInput}
                        onChange={e => setChatInput(e.target.value)}
                        onKeyDown={e => e.key === "Enter" && !e.shiftKey && sendChat()}
                      />
                      <button className="send-btn" onClick={() => sendChat()} disabled={chatLoading}>
                        ➤
                      </button>
                    </div>
                  </div>
                  <div className="chat-sidebar">
                    <div>
                      <div className="sidebar-section-title">Quick Questions</div>
                      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                        {chatSuggestions.map((s, i) => (
                          <div key={i} className="suggestion-chip" onClick={() => sendChat(s)}>{s}</div>
                        ))}
                      </div>
                    </div>
                    <div style={{ marginTop: "auto" }}>
                      <div className="sidebar-section-title">Your Snapshot</div>
                      {[
                        { label: "Savings Rate", val: `${savingsRate}%`, color: parseFloat(savingsRate) >= 20 ? "#4ade80" : "#f87171" },
                        { label: "Monthly Income", val: fmt(totalIncome), color: "#e8c547" },
                        { label: "Top Category", val: categoryData[0] ? `${categoryData[0].name} ${categoryData[0].percent}%` : "—", color: "#f472b6" },
                      ].map((s, i) => (
                        <div key={i} style={{ display: "flex", justifyContent: "space-between", marginBottom: 8, fontSize: 12 }}>
                          <span style={{ color: "var(--text3)" }}>{s.label}</span>
                          <span style={{ color: s.color, fontFamily: "'DM Mono', monospace" }}>{s.val}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* ── LEARN ────────────────────────────────────────── */}
            {activeTab === "learn" && (
              <>
                <div className="section-header">
                  <div className="section-title">Financial Literacy Hub</div>
                  <div className="section-sub">10 core concepts</div>
                </div>
                <div className="learn-grid">
                  {[
                    { emoji: "📈", title: "Compound Interest", desc: "The 8th wonder of the world. Learn how reinvesting returns creates exponential wealth growth over time.", tag: "Fundamentals" },
                    { emoji: "🏦", title: "50/30/20 Rule", desc: "Allocate 50% to needs, 30% to wants, 20% to savings. The simplest framework for budget balance.", tag: "Budgeting" },
                    { emoji: "💹", title: "Inflation & Purchasing Power", desc: "How rising prices erode the real value of money, and why keeping cash idle is actually losing money.", tag: "Economics" },
                    { emoji: "🎯", title: "Opportunity Cost", desc: "Every financial decision has a hidden cost — the best alternative you gave up. Master this to make smarter choices.", tag: "Economics" },
                    { emoji: "🔄", title: "SIP & Mutual Funds", desc: "Systematic Investment Plans: invest small amounts regularly to build wealth through rupee-cost averaging.", tag: "Investing" },
                    { emoji: "🛡️", title: "Emergency Fund", desc: "3–6 months of expenses in liquid savings. Your financial safety net before any investment strategy.", tag: "Planning" },
                    { emoji: "📊", title: "Asset Allocation", desc: "Diversify across equity, debt, gold, and real estate based on risk tolerance and time horizon.", tag: "Investing" },
                    { emoji: "🏠", title: "Rent vs Buy", desc: "A nuanced calculation involving EMIs, opportunity cost, appreciation, and time in city.", tag: "Real Estate" },
                    { emoji: "💳", title: "Credit Score", desc: "Your CIBIL score (300–900) determines loan eligibility and interest rates. Learn what moves the needle.", tag: "Credit" },
                    { emoji: "🧾", title: "Tax Planning", desc: "Use 80C, 80D, HRA, and NPS deductions to legally reduce taxable income by up to ₹2L+.", tag: "Taxation" },
                  ].map((c, i) => (
                    <div key={i} className="learn-card" onClick={() => { setActiveTab("chat"); setTimeout(() => sendChat(`Explain ${c.title} in simple terms`), 200); }}>
                      <div className="learn-emoji">{c.emoji}</div>
                      <div className="learn-title">{c.title}</div>
                      <div className="learn-desc">{c.desc}</div>
                      <span className="learn-tag">{c.tag}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* FAB */}
      {activeTab !== "chat" && (
        <button className="fab" onClick={() => setShowAddTx(true)} title="Add Transaction">+</button>
      )}

      {/* ADD TRANSACTION MODAL */}
      {showAddTx && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowAddTx(false)}>
          <div className="modal">
            <div className="modal-title">
              Add Transaction
              <div className="modal-close" onClick={() => setShowAddTx(false)}>✕</div>
            </div>
            <div className="type-toggle">
              <button className={`type-btn ${newTx.type === "expense" ? "active expense" : ""}`}
                onClick={() => setNewTx(p => ({ ...p, type: "expense" }))}>↓ Expense</button>
              <button className={`type-btn ${newTx.type === "income" ? "active income" : ""}`}
                onClick={() => setNewTx(p => ({ ...p, type: "income" }))}>↑ Income</button>
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <input className="form-input" placeholder="e.g. Swiggy order"
                value={newTx.desc} onChange={e => setNewTx(p => ({ ...p, desc: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Amount (₹)</label>
              <input className="form-input" placeholder="0" type="number"
                value={newTx.amount} onChange={e => setNewTx(p => ({ ...p, amount: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Category</label>
              <select className="form-select" value={newTx.category}
                onChange={e => setNewTx(p => ({ ...p, category: e.target.value }))}>
                <option value="food">🍽️ Food</option>
                <option value="rent">🏠 Rent</option>
                <option value="transport">🚗 Transport</option>
                <option value="entertainment">🎮 Entertainment</option>
                <option value="healthcare">💊 Healthcare</option>
                <option value="salary">💰 Salary</option>
                <option value="freelance">💼 Freelance</option>
                <option value="other">📦 Other</option>
              </select>
            </div>
            <button className="submit-btn" onClick={addTransaction}>Add Transaction</button>
          </div>
        </div>
      )}
    </>
  );
}