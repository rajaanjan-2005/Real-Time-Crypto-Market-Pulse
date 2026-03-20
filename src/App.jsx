import { useEffect, useMemo, useRef, useState } from "react";

const STORAGE_KEYS = {
  alerts: "mp4_alerts",
  theme: "mp4_th",
  watchlist: "mp4_wl",
};

const PAGE_LABELS = {
  dashboard: "Dashboard",
  portfolio: "Portfolio",
  analytics: "Analytics",
  alerts: "Alerts",
  settings: "Settings",
};

const PAGE_ICONS = {
  dashboard: "📊",
  portfolio: "💼",
  analytics: "📈",
  alerts: "🔔",
  settings: "⚙️",
};

const MARKET_DATA = [
  { id: "btc", name: "Bitcoin", sym: "BTC", e: "₿", price: 67420.55, change: 2.34, mcap: 1327e9, vol: 38.2e9, high: 68100, low: 65800 },
  { id: "eth", name: "Ethereum", sym: "ETH", e: "Ξ", price: 3512.88, change: -1.12, mcap: 422e9, vol: 19.4e9, high: 3590, low: 3440 },
  { id: "bnb", name: "BNB", sym: "BNB", e: "🔶", price: 612.44, change: 3.87, mcap: 89e9, vol: 2.1e9, high: 620, low: 592 },
  { id: "sol", name: "Solana", sym: "SOL", e: "◎", price: 188.92, change: -2.55, mcap: 83e9, vol: 4.8e9, high: 196, low: 184 },
  { id: "xrp", name: "XRP", sym: "XRP", e: "✕", price: 0.6234, change: 0.88, mcap: 34e9, vol: 1.9e9, high: 0.638, low: 0.608 },
  { id: "doge", name: "Dogecoin", sym: "DOGE", e: "🐕", price: 0.1628, change: 4.11, mcap: 23e9, vol: 1.7e9, high: 0.172, low: 0.155 },
  { id: "ada", name: "Cardano", sym: "ADA", e: "🔵", price: 0.458, change: -0.73, mcap: 16e9, vol: 0.5e9, high: 0.472, low: 0.449 },
  { id: "avax", name: "Avalanche", sym: "AVAX", e: "🔺", price: 38.44, change: 5.22, mcap: 15.6e9, vol: 0.8e9, high: 40.2, low: 36.1 },
  { id: "dot", name: "Polkadot", sym: "DOT", e: "⬤", price: 7.82, change: -1.44, mcap: 10.2e9, vol: 0.4e9, high: 8.1, low: 7.6 },
  { id: "shib", name: "Shiba Inu", sym: "SHIB", e: "🐶", price: 0.0000245, change: -0.92, mcap: 14.4e9, vol: 0.62e9, high: 0.0000253, low: 0.0000238 },
];

const HOLDINGS = [
  { id: "btc", qty: 0.18, cost: 52000 },
  { id: "eth", qty: 1.4, cost: 2800 },
  { id: "sol", qty: 12, cost: 140 },
  { id: "bnb", qty: 3.2, cost: 380 },
  { id: "avax", qty: 20, cost: 28 },
  { id: "doge", qty: 5000, cost: 0.08 },
];

const DEFAULT_ALERTS = [
  { id: 1, asset: "BTC", cond: "above", val: 70000, status: "active", time: "2h ago" },
  { id: 2, asset: "ETH", cond: "below", val: 3000, status: "triggered", time: "45m ago" },
  { id: 3, asset: "SOL", cond: "change", val: 5, status: "inactive", time: "1d ago" },
];

const PIE_COLORS = ["#4e8bff", "#a78bfa", "#00e87a", "#f59e0b", "#ff4560"];
const ALLOCATION_COLORS = ["#4e8bff", "#a78bfa", "#00e87a", "#f59e0b", "#ff4560", "#06b6d4"];

const formatters = {
  price(value) {
    if (value < 0.0001) return `$${value.toFixed(8)}`;
    if (value < 0.01) return `$${value.toFixed(6)}`;
    if (value < 1) return `$${value.toFixed(4)}`;
    if (value >= 1000) return `$${value.toLocaleString("en", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    return `$${value.toFixed(2)}`;
  },
  compactCurrency(value) {
    if (value >= 1e12) return `$${(value / 1e12).toFixed(2)}T`;
    if (value >= 1e9) return `$${(value / 1e9).toFixed(1)}B`;
    if (value >= 1e6) return `$${(value / 1e6).toFixed(1)}M`;
    return `$${value.toFixed(0)}`;
  },
};

function readStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function generateSparkline(basePrice, change) {
  const points = [];
  let current = basePrice * (1 - Math.abs(change) / 200);
  for (let index = 0; index < 14; index += 1) {
    current += (Math.random() - 0.48) * basePrice * 0.015;
    points.push(current);
  }
  points.push(basePrice);
  return points;
}

function createInitialMarketData() {
  return MARKET_DATA.map((asset) => ({ ...asset, spark: generateSparkline(asset.price, asset.change) }));
}

function Sparkline({ points, positive }) {
  const width = 80;
  const height = 26;
  const min = Math.min(...points);
  const max = Math.max(...points);
  const range = max - min || 1;
  const polyline = points
    .map((value, index) => `${(index / (points.length - 1)) * width},${height - ((value - min) / range) * (height - 5) + 2.5}`)
    .join(" ");

  return (
    <svg viewBox={`0 0 ${width} ${height}`} width={width} height={height}>
      <polyline points={polyline} fill="none" stroke={positive ? "var(--green)" : "var(--red)"} strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

function useCanvasWidth(ref, fallbackWidth) {
  const [width, setWidth] = useState(fallbackWidth);

  useEffect(() => {
    const element = ref.current;
    if (!element) return undefined;
    const update = () => setWidth(element.offsetWidth || fallbackWidth);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, [fallbackWidth, ref]);

  return width;
}

function Toggle({ on, onClick }) {
  return <button className={`tog ${on ? "on" : ""}`} onClick={onClick} />;
}

export default function App() {
  const [currentPage, setCurrentPage] = useState("dashboard");
  const [theme, setTheme] = useState("dark");
  const [marketData, setMarketData] = useState(createInitialMarketData);
  const [filters, setFilters] = useState({ active: "all", query: "", sortColumn: null, sortDirection: 1 });
  const [selectedAssetId, setSelectedAssetId] = useState(null);
  const [watchlist, setWatchlist] = useState(() => readStorage(STORAGE_KEYS.watchlist, []));
  const [watchlistOpen, setWatchlistOpen] = useState(false);
  const [alerts, setAlerts] = useState(() => readStorage(STORAGE_KEYS.alerts, DEFAULT_ALERTS));
  const [alertForm, setAlertForm] = useState({ asset: "btc", cond: "above", val: "" });
  const [settingsSection, setSettingsSection] = useState("profile");
  const [settingsToggles, setSettingsToggles] = useState({
    compactTable: false,
    showSparklines: true,
    autoRefresh: true,
    priceAlerts: true,
    marketSummary: false,
    newsFeed: true,
  });
  const [online, setOnline] = useState(() => navigator.onLine);
  const [loading, setLoading] = useState(true);
  const [statusBanner, setStatusBanner] = useState({ mode: "", message: "" });
  const [toasts, setToasts] = useState([]);
  const [lastUpdated, setLastUpdated] = useState("");

  const detailWrapRef = useRef(null);
  const detailCanvasRef = useRef(null);
  const barWrapRef = useRef(null);
  const barCanvasRef = useRef(null);
  const pieCanvasRef = useRef(null);
  const allocCanvasRef = useRef(null);

  const detailWidth = useCanvasWidth(detailWrapRef, 290);
  const barWidth = useCanvasWidth(barWrapRef, 400);

  const selectedAsset = useMemo(
    () => marketData.find((asset) => asset.id === selectedAssetId) ?? null,
    [marketData, selectedAssetId],
  );

  const visibleAssets = useMemo(() => {
    let assets = [...marketData];
    const query = filters.query.toLowerCase();

    if (query) {
      assets = assets.filter((asset) => asset.name.toLowerCase().includes(query) || asset.sym.toLowerCase().includes(query));
    }

    if (filters.active === "gainers") assets = assets.filter((asset) => asset.change > 0).sort((a, b) => b.change - a.change);
    if (filters.active === "losers") assets = assets.filter((asset) => asset.change < 0).sort((a, b) => a.change - b.change);
    if (filters.active === "watchlist") assets = assets.filter((asset) => watchlist.includes(asset.id));

    if (filters.sortColumn) {
      assets.sort((left, right) => {
        const leftValue = filters.sortColumn === "name" ? left.name : left[filters.sortColumn];
        const rightValue = filters.sortColumn === "name" ? right.name : right[filters.sortColumn];
        const result = typeof leftValue === "string" ? leftValue.localeCompare(rightValue) : leftValue - rightValue;
        return result * filters.sortDirection;
      });
    }

    return assets;
  }, [filters, marketData, watchlist]);

  const watchedAssets = useMemo(
    () => marketData.filter((asset) => watchlist.includes(asset.id)),
    [marketData, watchlist],
  );

  const holdingsData = useMemo(
    () =>
      HOLDINGS.map((holding) => {
        const asset = marketData.find((entry) => entry.id === holding.id);
        if (!asset) return null;
        const value = asset.price * holding.qty;
        const cost = holding.cost * holding.qty;
        return { holding, asset, value, pnlPercent: ((value - cost) / cost) * 100 };
      }).filter(Boolean),
    [marketData],
  );

  const topAssets = useMemo(
    () => [...marketData].sort((left, right) => right.mcap - left.mcap).slice(0, 5),
    [marketData],
  );

  const totalTopMarketCap = topAssets.reduce((sum, asset) => sum + asset.mcap, 0);

  const portfolioTotal = holdingsData.reduce((sum, entry) => sum + entry.value, 0);

  function showToast(message) {
    const id = Date.now() + Math.random();
    setToasts((current) => [...current, { id, message }]);
    window.setTimeout(() => {
      setToasts((current) => current.filter((toast) => toast.id !== id));
    }, 3000);
  }

  function refreshMarketData(withLoader = false) {
    if (withLoader) setLoading(true);

    window.setTimeout(() => {
      setMarketData((current) =>
        current.map((asset) => {
          const delta = (Math.random() - 0.49) * 0.7;
          const nextChange = Number((asset.change + delta).toFixed(2));
          const nextPrice = Number((asset.price * (1 + delta / 1000)).toFixed(asset.price < 0.0001 ? 8 : asset.price < 1 ? 5 : 2));
          return { ...asset, change: nextChange, price: nextPrice, spark: generateSparkline(nextPrice, nextChange) };
        }),
      );

      setLastUpdated(new Date().toLocaleTimeString("en", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      }));

      setLoading(false);
      if (withLoader) showToast("✅ Data refreshed");
    }, withLoader ? 900 : 0);
  }

  function toggleWatchlist(assetId) {
    const asset = marketData.find((entry) => entry.id === assetId);
    if (!asset) return;

    setWatchlist((current) => {
      const exists = current.includes(assetId);
      const next = exists ? current.filter((id) => id !== assetId) : [...current, assetId];
      showToast(exists ? `Removed ${asset.name}` : `⭐ ${asset.name} added`);
      return next;
    });
  }

  function addAlert() {
    if (!alertForm.val) {
      showToast("⚠️ Enter a target value");
      return;
    }

    const nextAlert = {
      id: Date.now(),
      asset: alertForm.asset.toUpperCase(),
      cond: alertForm.cond,
      val: Number.parseFloat(alertForm.val),
      status: "active",
      time: "Just now",
    };

    setAlerts((current) => [nextAlert, ...current]);
    setAlertForm((current) => ({ ...current, val: "" }));
    showToast(`✅ Alert created for ${nextAlert.asset}`);
  }

  function toggleSetting(key) {
    setSettingsToggles((current) => ({ ...current, [key]: !current[key] }));
  }

  useEffect(() => {
    const savedTheme = localStorage.getItem(STORAGE_KEYS.theme);
    setTheme(savedTheme || "dark");
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem(STORAGE_KEYS.theme, theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.watchlist, JSON.stringify(watchlist));
  }, [watchlist]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.alerts, JSON.stringify(alerts));
  }, [alerts]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setLoading(false);
      setLastUpdated(new Date().toLocaleTimeString("en", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      }));
    }, 1100);

    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const offlineHandler = () => {
      setOnline(false);
      setStatusBanner({ mode: "off", message: "📡 No internet connection" });
    };

    const onlineHandler = () => {
      setOnline(true);
      setStatusBanner({ mode: "on", message: "✅ Back online" });
      refreshMarketData(true);
      window.setTimeout(() => setStatusBanner({ mode: "", message: "" }), 3000);
    };

    window.addEventListener("offline", offlineHandler);
    window.addEventListener("online", onlineHandler);

    return () => {
      window.removeEventListener("offline", offlineHandler);
      window.removeEventListener("online", onlineHandler);
    };
  }, []);

  useEffect(() => {
    const interval = window.setInterval(() => {
      if (loading || !online || !settingsToggles.autoRefresh) return;
      refreshMarketData(false);
    }, 30000);

    return () => window.clearInterval(interval);
  }, [loading, online, settingsToggles.autoRefresh]);

  useEffect(() => {
    if (!selectedAsset || !detailCanvasRef.current) return;

    const canvas = detailCanvasRef.current;
    const ctx = canvas.getContext("2d");
    const height = 100;
    const min = Math.min(...selectedAsset.spark);
    const max = Math.max(...selectedAsset.spark);
    const range = max - min || 1;
    const points = selectedAsset.spark.map((value, index) => [
      (index / (selectedAsset.spark.length - 1)) * detailWidth,
      height - ((value - min) / range) * (height - 10) + 5,
    ]);
    const positive = selectedAsset.change >= 0;
    const color = positive ? "#00e87a" : "#ff4560";

    canvas.width = detailWidth;
    canvas.height = height;
    ctx.clearRect(0, 0, detailWidth, height);

    const gradient = ctx.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, positive ? "rgba(0,232,122,0.2)" : "rgba(255,69,96,0.2)");
    gradient.addColorStop(1, "rgba(0,0,0,0)");

    ctx.beginPath();
    ctx.moveTo(points[0][0], height);
    points.forEach(([x, y]) => ctx.lineTo(x, y));
    ctx.lineTo(points[points.length - 1][0], height);
    ctx.closePath();
    ctx.fillStyle = gradient;
    ctx.fill();

    ctx.beginPath();
    points.forEach(([x, y], index) => {
      if (index === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.stroke();

    const [lastX, lastY] = points[points.length - 1];
    ctx.beginPath();
    ctx.arc(lastX, lastY, 3.5, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  }, [detailWidth, selectedAsset]);

  useEffect(() => {
    if (!allocCanvasRef.current) return;

    const canvas = allocCanvasRef.current;
    const ctx = canvas.getContext("2d");
    const total = holdingsData.reduce((sum, entry) => sum + entry.value, 0);
    const styles = getComputedStyle(document.documentElement);
    let angle = -Math.PI / 2;

    ctx.clearRect(0, 0, 180, 180);

    holdingsData.forEach((entry, index) => {
      const sweep = (entry.value / total) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(90, 90);
      ctx.arc(90, 90, 70, angle, angle + sweep);
      ctx.closePath();
      ctx.fillStyle = ALLOCATION_COLORS[index];
      ctx.fill();
      angle += sweep;
    });

    ctx.beginPath();
    ctx.arc(90, 90, 44, 0, Math.PI * 2);
    ctx.fillStyle = styles.getPropertyValue("--bg2").trim() || "#111527";
    ctx.fill();

    ctx.fillStyle = styles.getPropertyValue("--t1").trim() || "#e2e8f8";
    ctx.font = "bold 13px Space Grotesk, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Holdings", 90, 86);
    ctx.font = "11px Space Mono, monospace";
    ctx.fillStyle = styles.getPropertyValue("--t2").trim() || "#6b7a99";
    ctx.fillText(`${holdingsData.length} assets`, 90, 102);
  }, [holdingsData, theme]);

  useEffect(() => {
    if (!barCanvasRef.current) return;

    const canvas = barCanvasRef.current;
    const ctx = canvas.getContext("2d");
    const assets = [...marketData].sort((a, b) => b.change - a.change).slice(0, 8);
    const height = 200;
    const midY = height / 2;
    const maxChange = Math.max(...assets.map((asset) => Math.abs(asset.change)));
    const columnWidth = Math.floor((barWidth - 60) / assets.length) - 6;

    canvas.width = barWidth;
    canvas.height = height;
    ctx.clearRect(0, 0, barWidth, height);
    ctx.strokeStyle = "rgba(255,255,255,0.05)";

    [0.25, 0.5, 0.75, 1].forEach((factor) => {
      const topY = midY * (1 - factor);
      const bottomY = midY + midY * factor;
      ctx.beginPath();
      ctx.moveTo(40, topY);
      ctx.lineTo(barWidth - 10, topY);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(40, bottomY);
      ctx.lineTo(barWidth - 10, bottomY);
      ctx.stroke();
    });

    ctx.fillStyle = "rgba(255,255,255,0.15)";
    ctx.font = "9px Space Mono, monospace";
    ctx.textAlign = "right";
    [maxChange / 2, maxChange].forEach((value) => {
      const topY = midY - midY * (value / maxChange);
      const bottomY = midY + midY * (value / maxChange);
      ctx.fillText(`+${value.toFixed(1)}%`, 36, topY + 3);
      ctx.fillText(`-${value.toFixed(1)}%`, 36, bottomY + 3);
    });

    assets.forEach((asset, index) => {
      const x = 44 + index * (columnWidth + 6);
      const barHeight = (Math.abs(asset.change) / maxChange) * (midY - 10);
      const positive = asset.change >= 0;
      const gradient = ctx.createLinearGradient(0, positive ? midY - barHeight : midY, 0, positive ? midY : midY + barHeight);

      gradient.addColorStop(0, positive ? "rgba(0,232,122,0.9)" : "rgba(255,69,96,0.9)");
      gradient.addColorStop(1, positive ? "rgba(0,232,122,0.3)" : "rgba(255,69,96,0.3)");

      ctx.fillStyle = gradient;
      ctx.fillRect(x, positive ? midY - barHeight : midY, columnWidth, barHeight);
      ctx.fillStyle = "rgba(255,255,255,0.55)";
      ctx.textAlign = "center";
      ctx.fillText(asset.sym, x + columnWidth / 2, height - 4);
    });
  }, [barWidth, marketData]);

  useEffect(() => {
    if (!pieCanvasRef.current) return;

    const ctx = pieCanvasRef.current.getContext("2d");
    let angle = -Math.PI / 2;

    ctx.clearRect(0, 0, 160, 160);
    topAssets.forEach((asset, index) => {
      const sweep = (asset.mcap / totalTopMarketCap) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(80, 80);
      ctx.arc(80, 80, 68, angle, angle + sweep);
      ctx.closePath();
      ctx.fillStyle = PIE_COLORS[index];
      ctx.fill();
      angle += sweep;
    });
  }, [topAssets, totalTopMarketCap]);

  const filterButtons = [
    ["all", "All"],
    ["gainers", "🔥 Gainers"],
    ["losers", "🩸 Losers"],
    ["watchlist", "⭐ Watchlist"],
  ];

  const navItems = Object.keys(PAGE_LABELS).map((page) => ({
    page,
    label: PAGE_LABELS[page],
    icon: PAGE_ICONS[page],
  }));

  return (
    <>
      <div className={`sbr ${statusBanner.mode}`.trim()}>{statusBanner.message}</div>

      <div className="topbar">
        <div className="tb-logo"><div className="lm">⚡</div></div>
        <div className="tb-brand">Market <span>Pulse</span></div>
        <div className="tb-page">{PAGE_LABELS[currentPage]}</div>
        <div className="srch-wrap">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.35-4.35" />
          </svg>
          <input
            className="srch"
            type="text"
            placeholder="Search assets..."
            autoComplete="off"
            value={filters.query}
            onChange={(event) => setFilters((current) => ({ ...current, active: "all", query: event.target.value.trim() }))}
          />
        </div>
        <div className="tb-r">
          <button className={`tbtn ${loading ? "spinning" : ""}`} onClick={() => refreshMarketData(true)}>
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
              <path d="M3 3v5h5" />
            </svg>
            Refresh
          </button>
          <button className="tbtn pri"><span className="pls" /> LIVE</button>
          <button className="ibtn" onClick={() => setTheme((current) => (current === "dark" ? "light" : "dark"))}>
            {theme === "light" ? "☀️" : "🌙"}
          </button>
        </div>
      </div>

      <div className="app">
        <div className="sb">
          {navItems.map(({ page, label, icon }) => (
            <button key={page} className={`sbtn ${currentPage === page ? "on" : ""}`} data-tip={label} onClick={() => setCurrentPage(page)}>
              {icon}
            </button>
          ))}
          <div className="sb-div" />
          <div className="sb-sp" />
          <div className="sb-av" title="Profile">R</div>
        </div>

        <div className={`page ${currentPage === "dashboard" ? "active" : ""}`}>
          <div className="pg-title">Real-Time Crypto &amp; Market Pulse</div>
          <div className="stats">
            <div className="sc"><div className="sc-l">Global Market Cap</div><div className="sc-v">$2.41T</div><div className="sc-s" style={{ color: "var(--green)" }}>↑ +1.8% 24h</div></div>
            <div className="sc"><div className="sc-l">24h Volume</div><div className="sc-v">$94.3B</div><div className="sc-s">Across all assets</div></div>
            <div className="sc"><div className="sc-l">BTC Dominance</div><div className="sc-v">52.4%</div><div className="sc-s" style={{ color: "var(--red)" }}>↓ -0.3%</div></div>
            <div className="sc"><div className="sc-l">Active Assets</div><div className="sc-v">{visibleAssets.length}</div><div className="sc-s">{lastUpdated || "—"}</div></div>
          </div>

          <div className="split">
            <div className="lp">
              <div className="fbar">
                {filterButtons.map(([key, label]) => (
                  <button key={key} className={`fb ${filters.active === key ? "act" : ""}`} onClick={() => setFilters((current) => ({ ...current, active: key, sortColumn: null, sortDirection: 1 }))}>
                    {label}
                  </button>
                ))}
                <span className="fc">{visibleAssets.length} assets</span>
              </div>

              <div className="tc">
                <div className="ts">
                  <table>
                    <thead>
                      <tr>
                        <th style={{ width: 34 }} />
                        {[
                          ["name", "Asset"],
                          ["price", "Price"],
                          ["change", "24h Change"],
                          ["mcap", "Market Cap"],
                        ].map(([key, label]) => (
                          <th
                            key={key}
                            className={filters.sortColumn === key ? (filters.sortDirection === 1 ? "sa" : "sd") : ""}
                            onClick={() =>
                              setFilters((current) =>
                                current.sortColumn === key
                                  ? { ...current, sortDirection: current.sortDirection * -1 }
                                  : { ...current, sortColumn: key, sortDirection: 1 },
                              )
                            }
                          >
                            {label}
                          </th>
                        ))}
                        <th>7d</th>
                      </tr>
                    </thead>
                    <tbody>
                      {loading && Array.from({ length: 8 }, (_, index) => (
                        <tr key={index}>
                          <td><div className="sk" style={{ width: 22, height: 22, borderRadius: "50%" }} /></td>
                          <td><div className="sk" style={{ width: 100, height: 30 }} /></td>
                          <td><div className="sk" style={{ width: 78, height: 11 }} /></td>
                          <td><div className="sk" style={{ width: 54, height: 21, borderRadius: 6 }} /></td>
                          <td><div className="sk" style={{ width: 66, height: 11 }} /></td>
                          <td><div className="sk" style={{ width: 80, height: 26 }} /></td>
                        </tr>
                      ))}

                      {!loading && !online && (
                        <tr>
                          <td colSpan="6">
                            <div className="stbox">
                              <div className="ico">📡</div>
                              <p>No connection.</p>
                              <button className="retry" onClick={() => refreshMarketData(true)}>↺ Retry</button>
                            </div>
                          </td>
                        </tr>
                      )}

                      {!loading && online && !visibleAssets.length && (
                        <tr>
                          <td colSpan="6">
                            <div className="stbox">
                              <div className="ico">{filters.active === "watchlist" ? "⭐" : "🔍"}</div>
                              <p>{filters.active === "watchlist" ? "Watchlist is empty." : `No results for "${filters.query}"`}</p>
                            </div>
                          </td>
                        </tr>
                      )}

                      {!loading && online && visibleAssets.map((asset) => {
                        const positive = asset.change >= 0;
                        const watched = watchlist.includes(asset.id);

                        return (
                          <tr key={asset.id} className={selectedAssetId === asset.id ? "sel" : ""} onClick={() => setSelectedAssetId(asset.id)}>
                            <td>
                              <button
                                className={`str ${watched ? "on" : ""}`}
                                onClick={(event) => {
                                  event.stopPropagation();
                                  toggleWatchlist(asset.id);
                                }}
                              >
                                {watched ? "⭐" : "☆"}
                              </button>
                            </td>
                            <td>
                              <div className="ac">
                                <div className="al">{asset.e}</div>
                                <div>
                                  <div className="an">{asset.name}</div>
                                  <div className="as">{asset.sym}</div>
                                </div>
                              </div>
                            </td>
                            <td><span className="pr">{formatters.price(asset.price)}</span></td>
                            <td><span className={`ch ${positive ? "p" : "n"}`}>{positive ? "↑" : "↓"} {Math.abs(asset.change).toFixed(2)}%</span></td>
                            <td><span className="mc">{formatters.compactCurrency(asset.mcap)}</span></td>
                            <td>{settingsToggles.showSparklines ? <Sparkline points={asset.spark} positive={positive} /> : "—"}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <div className="lu">Updated: {lastUpdated || "—"}</div>
              </div>

              <div className="wlc">
                <div className="wlh" onClick={() => setWatchlistOpen((current) => !current)}>
                  <span>⭐</span>
                  <span className="wlt">WATCHLIST</span>
                  <span className="wlbg">{watchedAssets.length}</span>
                  <span className={`wlcv ${watchlistOpen ? "o" : ""}`}>▾</span>
                </div>
                <div className={`wlbd ${watchlistOpen ? "o" : ""}`}>
                  {!watchedAssets.length && <div className="wlem">Star assets above to track them here.</div>}
                  {watchedAssets.map((asset) => (
                    <div key={asset.id} className="wli" onClick={() => setSelectedAssetId(asset.id)}>
                      <div className="wll">{asset.e}</div>
                      <div>
                        <div style={{ fontSize: 11.5, fontWeight: 600 }}>{asset.name}</div>
                        <div style={{ fontSize: 9.5, color: "var(--t3)", fontFamily: "'Space Mono', monospace" }}>{asset.sym}</div>
                      </div>
                      <div style={{ marginLeft: "auto", textAlign: "right" }}>
                        <div style={{ fontFamily: "'Space Mono', monospace", fontSize: 11, fontWeight: 700 }}>{formatters.price(asset.price)}</div>
                        <div style={{ fontFamily: "'Space Mono', monospace", fontSize: 9.5, color: asset.change >= 0 ? "var(--green)" : "var(--red)" }}>
                          {asset.change >= 0 ? "↑" : "↓"} {Math.abs(asset.change).toFixed(2)}%
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="rp">
              {!selectedAsset && (
                <div className="rp-ph">
                  <div className="ico">📊</div>
                  <p>Select any asset to view detailed info</p>
                </div>
              )}
              {selectedAsset && (
                <div style={{ display: "flex", flexDirection: "column", flex: 1, overflow: "hidden" }}>
                  <div className="rph">
                    <div className="rplog">{selectedAsset.e}</div>
                    <div>
                      <div className="rpnm">{selectedAsset.name}</div>
                      <div className="rpsy">{selectedAsset.sym} / USD</div>
                    </div>
                  </div>
                  <div className="rpb">
                    <div className="rp-pr-row">
                      <div className="rp-pr">{formatters.price(selectedAsset.price)}</div>
                      <div className={`rp-ch ${selectedAsset.change >= 0 ? "p" : "n"}`}>{selectedAsset.change >= 0 ? "↑" : "↓"} {Math.abs(selectedAsset.change).toFixed(2)}%</div>
                    </div>
                    <button className={`wltog ${watchlist.includes(selectedAsset.id) ? "rem" : "add"}`} onClick={() => toggleWatchlist(selectedAsset.id)}>
                      {watchlist.includes(selectedAsset.id) ? "✕ Remove from Watchlist" : "⭐ Add to Watchlist"}
                    </button>
                    <div className="hl">
                      24h High / Low <strong>{formatters.price(selectedAsset.high)}</strong>
                      <span style={{ color: "var(--t3)" }}>/</span>
                      <strong>{formatters.price(selectedAsset.low)}</strong>
                    </div>
                    <div className="sg">
                      <div className="mn"><div className="mn-l">Market Cap</div><div className="mn-v">{formatters.compactCurrency(selectedAsset.mcap)}</div></div>
                      <div className="mn"><div className="mn-l">24h Volume</div><div className="mn-v">{formatters.compactCurrency(selectedAsset.vol)}</div></div>
                    </div>
                    <div className="cw" ref={detailWrapRef}>
                      <div className="cl">7-Day Price Chart</div>
                      <canvas className="mc" ref={detailCanvasRef} />
                    </div>
                    <div className="vb">
                      <div className="vbl">
                        <span>Volume Ratio</span>
                        <span>{Math.min(100, (selectedAsset.vol / selectedAsset.mcap) * 100 * 20).toFixed(1)}%</span>
                      </div>
                      <div className="vbt">
                        <div className="vbf" style={{ width: `${Math.min(100, (selectedAsset.vol / selectedAsset.mcap) * 100 * 20)}%` }} />
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className={`page ${currentPage === "portfolio" ? "active" : ""}`}>
          <div className="pg-title">Portfolio</div>
          <div className="port-grid">
            <div className="port-card"><div className="port-card-lbl">Total Value</div><div className="port-card-val">{formatters.compactCurrency(portfolioTotal)}</div><div className="port-card-sub" style={{ color: "var(--green)" }}>Live holdings value</div></div>
            <div className="port-card"><div className="port-card-lbl">Total P&amp;L</div><div className="port-card-val" style={{ color: "var(--green)" }}>+20.4%</div><div className="port-card-sub" style={{ color: "var(--green)" }}>Based on mock cost basis</div></div>
            <div className="port-card"><div className="port-card-lbl">24h Change</div><div className="port-card-val" style={{ color: "var(--green)" }}>+5.26%</div><div className="port-card-sub" style={{ color: "var(--green)" }}>Portfolio trend snapshot</div></div>
          </div>
          <div className="port-split">
            <div className="port-holdings">
              <div className="section-hdr">HOLDINGS <span>{holdingsData.length} assets</span></div>
              <div className="hold-scroll">
                {holdingsData.map(({ holding, asset, value, pnlPercent }) => (
                  <div key={holding.id} className="hold-item">
                    <div className="hold-logo">{asset.e}</div>
                    <div>
                      <div className="hold-name">{asset.name}</div>
                      <div className="hold-sym">{holding.qty} {asset.sym}</div>
                    </div>
                    <div className="hold-right">
                      <div className="hold-val">{formatters.compactCurrency(value)}</div>
                      <div className="hold-qty">{formatters.price(asset.price)}</div>
                      <div className="hold-pnl" style={{ color: pnlPercent >= 0 ? "var(--green)" : "var(--red)" }}>{pnlPercent >= 0 ? "+" : ""}{pnlPercent.toFixed(2)}%</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="alloc-card">
              <div className="section-hdr">ALLOCATION</div>
              <div className="alloc-chart-wrap"><canvas ref={allocCanvasRef} width="180" height="180" /></div>
              <div className="alloc-legend">
                {holdingsData.map(({ asset, value }, index) => (
                  <div key={asset.id} className="alloc-row">
                    <div className="alloc-dot" style={{ background: ALLOCATION_COLORS[index] }} />
                    <div className="alloc-name">{asset.sym}</div>
                    <div className="alloc-pct">{((value / portfolioTotal) * 100).toFixed(1)}%</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className={`page ${currentPage === "analytics" ? "active" : ""}`}>
          <div className="pg-title">Analytics</div>
          <div className="analytics-grid">
            <div className="an-card"><div className="an-lbl">Best Performer</div><div className="an-val">AVAX</div><div className="an-sub" style={{ color: "var(--green)" }}>↑ +5.22% today</div></div>
            <div className="an-card"><div className="an-lbl">Worst Performer</div><div className="an-val">SOL</div><div className="an-sub" style={{ color: "var(--red)" }}>↓ -2.55% today</div></div>
            <div className="an-card"><div className="an-lbl">Market Sentiment</div><div className="an-val">Bullish</div><div className="an-sub" style={{ color: "var(--green)" }}>7 gainers / 3 losers</div></div>
          </div>
          <div className="analytics-charts">
            <div className="chart-card">
              <div className="section-hdr">24h PRICE CHANGE (%)</div>
              <div className="chart-body" ref={barWrapRef}><canvas className="bar-cv" ref={barCanvasRef} /></div>
            </div>
            <div className="chart-card">
              <div className="section-hdr">MARKET CAP DISTRIBUTION</div>
              <div className="chart-body" style={{ alignItems: "center", justifyContent: "center", flexDirection: "row", gap: 20 }}>
                <canvas ref={pieCanvasRef} width="160" height="160" />
                <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                  {topAssets.map((asset, index) => (
                    <div key={asset.id} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11 }}>
                      <div style={{ width: 10, height: 10, borderRadius: 3, background: PIE_COLORS[index], flexShrink: 0 }} />
                      <span>{asset.sym}</span>
                      <span style={{ marginLeft: "auto", fontFamily: "'Space Mono', monospace", fontSize: 10, color: "var(--t2)" }}>
                        {((asset.mcap / totalTopMarketCap) * 100).toFixed(1)}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className={`page ${currentPage === "alerts" ? "active" : ""}`}>
          <div className="pg-title">Price Alerts</div>
          <div className="alerts-layout">
            <div className="alerts-list">
              <div className="section-hdr">ACTIVE ALERTS <span>{alerts.filter((alert) => alert.status === "active").length}</span></div>
              <div className="al-scroll">
                {!alerts.length && <div style={{ padding: 40, textAlign: "center", color: "var(--t3)", fontSize: 12 }}>No alerts yet. Create one →</div>}
                {alerts.map((alert) => {
                  const valueText = alert.cond === "change" ? `${alert.val}%` : `$${Number(alert.val).toLocaleString()}`;
                  const conditionText = alert.cond === "change" ? "24h change above" : `Price ${alert.cond === "above" ? "above" : "below"}`;
                  const description = alert.cond === "above"
                    ? "Triggers when price rises above target"
                    : alert.cond === "below"
                      ? "Triggers when price falls below target"
                      : "Triggers when daily price change exceeds target";

                  return (
                    <div key={alert.id} className="alert-item">
                      <div className={`alert-dot ${alert.status}`} />
                      <div>
                        <div className="alert-title">{alert.asset} - {conditionText} {valueText}</div>
                        <div className="alert-desc">{description}</div>
                        <div className="alert-time">{alert.time}</div>
                      </div>
                      <div className="alert-right">
                        <span className={`alert-badge ${alert.status}`}>{alert.status.charAt(0).toUpperCase() + alert.status.slice(1)}</span>
                        <button className="del-btn" onClick={() => setAlerts((current) => current.filter((item) => item.id !== alert.id))}>✕ Delete</button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 10, alignSelf: "start" }}>
              <div className="new-alert-card">
                <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 2 }}>➕ Create Alert</div>
                <div>
                  <div className="form-lbl">Asset</div>
                  <select className="form-sel" value={alertForm.asset} onChange={(event) => setAlertForm((current) => ({ ...current, asset: event.target.value }))}>
                    <option value="btc">Bitcoin (BTC)</option>
                    <option value="eth">Ethereum (ETH)</option>
                    <option value="bnb">BNB</option>
                    <option value="sol">Solana (SOL)</option>
                    <option value="xrp">XRP</option>
                    <option value="doge">Dogecoin (DOGE)</option>
                    <option value="ada">Cardano (ADA)</option>
                    <option value="avax">Avalanche (AVAX)</option>
                  </select>
                </div>
                <div>
                  <div className="form-lbl">Condition</div>
                  <select className="form-sel" value={alertForm.cond} onChange={(event) => setAlertForm((current) => ({ ...current, cond: event.target.value }))}>
                    <option value="above">Price goes above</option>
                    <option value="below">Price goes below</option>
                    <option value="change">24h Change exceeds (%)</option>
                  </select>
                </div>
                <div>
                  <div className="form-lbl">Target Value</div>
                  <input className="form-inp" type="number" placeholder="e.g. 70000" value={alertForm.val} onChange={(event) => setAlertForm((current) => ({ ...current, val: event.target.value }))} />
                </div>
                <button className="add-alert-btn" onClick={addAlert}>Create Alert</button>
              </div>
            </div>
          </div>
        </div>

        <div className={`page ${currentPage === "settings" ? "active" : ""}`}>
          <div className="pg-title">Settings</div>
          <div className="settings-layout">
            <div className="settings-nav">
              {[
                ["profile", "👤 Profile"],
                ["appearance", "🎨 Appearance"],
                ["data", "📡 Data & Updates"],
                ["notifications", "🔔 Notifications"],
              ].map(([key, label]) => (
                <div key={key} className={`sn-item ${settingsSection === key ? "on" : ""}`} onClick={() => setSettingsSection(key)}>{label}</div>
              ))}
            </div>

            <div className="settings-content">
              <div className={`set-section ${settingsSection === "profile" ? "on" : ""}`}>
                <div className="set-title">Profile</div>
                <div className="profile-header">
                  <div className="profile-av">R</div>
                  <div><div className="profile-name">Ravi Kumar</div><div className="profile-email">ravi@example.com</div></div>
                </div>
                <div className="set-row"><div><div className="set-row-lbl">Display Name</div><div className="set-row-sub">Shown in the app header</div></div><span style={{ fontSize: 12, fontFamily: "'Space Mono', monospace", color: "var(--t2)" }}>Ravi Kumar</span></div>
                <div className="set-row"><div><div className="set-row-lbl">Default Currency</div><div className="set-row-sub">Used for all price display</div></div><select className="set-select"><option>USD</option><option>EUR</option><option>INR</option><option>GBP</option></select></div>
              </div>

              <div className={`set-section ${settingsSection === "appearance" ? "on" : ""}`}>
                <div className="set-title">Appearance</div>
                <div className="set-row"><div><div className="set-row-lbl">Dark Mode</div><div className="set-row-sub">Toggle dark / light theme</div></div><Toggle on={theme === "dark"} onClick={() => setTheme((current) => (current === "dark" ? "light" : "dark"))} /></div>
                <div className="set-row"><div><div className="set-row-lbl">Compact Table</div><div className="set-row-sub">Reduce row padding</div></div><Toggle on={settingsToggles.compactTable} onClick={() => toggleSetting("compactTable")} /></div>
                <div className="set-row"><div><div className="set-row-lbl">Show Sparklines</div><div className="set-row-sub">7-day chart in table rows</div></div><Toggle on={settingsToggles.showSparklines} onClick={() => toggleSetting("showSparklines")} /></div>
              </div>

              <div className={`set-section ${settingsSection === "data" ? "on" : ""}`}>
                <div className="set-title">Data &amp; Updates</div>
                <div className="set-row"><div><div className="set-row-lbl">Auto Refresh</div><div className="set-row-sub">Automatically refresh market data</div></div><Toggle on={settingsToggles.autoRefresh} onClick={() => toggleSetting("autoRefresh")} /></div>
                <div className="set-row"><div><div className="set-row-lbl">Refresh Interval</div><div className="set-row-sub">How often to update prices</div></div><select className="set-select"><option>30s</option><option>1m</option><option>5m</option></select></div>
                <div className="set-row"><div><div className="set-row-lbl">Assets Shown</div><div className="set-row-sub">Number of rows in market table</div></div><select className="set-select"><option>10</option><option>20</option><option>50</option></select></div>
              </div>

              <div className={`set-section ${settingsSection === "notifications" ? "on" : ""}`}>
                <div className="set-title">Notifications</div>
                <div className="set-row"><div><div className="set-row-lbl">Price Alerts</div><div className="set-row-sub">Notify when alert conditions hit</div></div><Toggle on={settingsToggles.priceAlerts} onClick={() => toggleSetting("priceAlerts")} /></div>
                <div className="set-row"><div><div className="set-row-lbl">Market Summary</div><div className="set-row-sub">Daily digest at 8am</div></div><Toggle on={settingsToggles.marketSummary} onClick={() => toggleSetting("marketSummary")} /></div>
                <div className="set-row"><div><div className="set-row-lbl">News Feed</div><div className="set-row-sub">Breaking crypto news alerts</div></div><Toggle on={settingsToggles.newsFeed} onClick={() => toggleSetting("newsFeed")} /></div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="tosts">
        {toasts.map((toast) => (
          <div key={toast.id} className="tst">{toast.message}</div>
        ))}
      </div>

      <div className="mb-nav">
        {navItems.map(({ page, label, icon }) => (
          <button key={page} className={`mb-nav-btn ${currentPage === page ? "on" : ""}`} onClick={() => setCurrentPage(page)} aria-label={label}>
            <span className="mb-nav-ico">{icon}</span>
            <span className="mb-nav-lbl">{label}</span>
          </button>
        ))}
      </div>
    </>
  );
}
