// =============================================
// data.js — All dashboard data (update weekly)
// =============================================

const DB = {

  // --- DXY & Market Metrics ---
  metrics: {
    dxy:   { value: 104.32, change: +0.31, pct: +0.30, weekly: +0.82 },
    vix:   { value: 18.45,  change: -1.23,  pct: -6.24 },
    gold:  { value: 3247,   change: +18.4,  pct: +0.57 },
    crude: { value: 78.14,  change: -0.92,  pct: -1.16 },
    us10y: { value: 4.62,   change: +0.04 },
    fedRate: 5.25,
    riskSentiment: 65  // 0=extreme risk-off, 100=extreme risk-on
  },

  // --- COT Data (CFTC, week ending May 13, 2026) ---
  // net = Leverage Fund net contracts, chg = week-over-week change
  // assetMgr = Asset Manager net, comm = Commercials net, cotIndex = 52w %ile
  cot: {
    EUR: { net: 42350, chg: +3200, assetMgr: 28000, comm: -58000, cotIndex: 72, signal: 'bull',   strength: 78 },
    GBP: { net: 18500, chg: +1800, assetMgr: 12000, comm: -28000, cotIndex: 65, signal: 'bull',   strength: 65 },
    JPY: { net:-85000, chg:-4500,  assetMgr:-32000, comm: 110000, cotIndex: 18, signal: 'bear',   strength: 80 },
    CHF: { net: 5200,  chg: +400,  assetMgr:  3800, comm: -8000,  cotIndex: 55, signal: 'neutral',strength: 50 },
    CAD: { net:-22000, chg:-1200,  assetMgr:-14000, comm: 35000,  cotIndex: 28, signal: 'bear',   strength: 62 },
    AUD: { net: -9500, chg: +800,  assetMgr: -5000, comm: 16000,  cotIndex: 38, signal: 'bear',   strength: 42 },
    NZD: { net: -4800, chg: +300,  assetMgr: -2500, comm:  7500,  cotIndex: 42, signal: 'neutral',strength: 38 },
  },

  // COT historical (last 12 weeks) for chart
  cotHistory: {
    labels: ['Feb 18','Feb 25','Mar 4','Mar 11','Mar 18','Mar 25','Apr 1','Apr 8','Apr 15','Apr 22','Apr 29','May 6','May 13'],
    EUR: [28000,31000,33000,35000,38000,37000,36000,38000,40000,41000,39000,40500,42350],
    GBP: [12000,13000,14000,15000,16000,17000,16500,17000,17500,18000,17800,18200,18500],
    JPY: [-70000,-72000,-75000,-78000,-80000,-81000,-82000,-83000,-84000,-83500,-84000,-84500,-85000],
    CAD: [-18000,-19000,-20000,-21000,-21500,-22000,-21800,-22000,-22200,-22000,-21800,-21900,-22000],
  },

  // --- Central Banks ---
  centralBanks: [
    { bank: 'Federal Reserve', currency: 'USD', rate: 5.25, stance: 'neutral',  next: 'Jun 11',  inflation: 3.4, gdp: 2.8, unemployment: 3.9, color: '#3b82f6' },
    { bank: 'ECB',             currency: 'EUR', rate: 3.50, stance: 'dovish',   next: 'Jun 5',   inflation: 2.4, gdp: 0.6, unemployment: 6.5, color: '#6366f1' },
    { bank: 'Bank of England', currency: 'GBP', rate: 5.00, stance: 'neutral',  next: 'Jun 19',  inflation: 3.2, gdp: 0.7, unemployment: 4.3, color: '#a855f7' },
    { bank: 'Bank of Japan',   currency: 'JPY', rate: 0.50, stance: 'hawkish',  next: 'Jun 13',  inflation: 2.8, gdp: 1.1, unemployment: 2.5, color: '#ef4444' },
    { bank: 'SNB',             currency: 'CHF', rate: 1.50, stance: 'dovish',   next: 'Jun 19',  inflation: 1.0, gdp: 0.5, unemployment: 2.5, color: '#14b8a6' },
    { bank: 'Bank of Canada',  currency: 'CAD', rate: 4.75, stance: 'dovish',   next: 'Jun 4',   inflation: 2.9, gdp: 1.2, unemployment: 6.2, color: '#f97316' },
    { bank: 'RBA',             currency: 'AUD', rate: 4.10, stance: 'neutral',  next: 'Jun 17',  inflation: 3.6, gdp: 1.5, unemployment: 4.1, color: '#22c55e' },
    { bank: 'RBNZ',            currency: 'NZD', rate: 5.25, stance: 'dovish',   next: 'May 28',  inflation: 4.0, gdp: 0.2, unemployment: 4.4, color: '#eab308' },
  ],

  // --- Multi-Timeframe Bias ---
  // score: -2=strong bear, -1=bear, 0=neutral, 1=bull, 2=strong bull
  bias: {
    USD: { daily:  1, weekly:  1, shortTerm:  2, longTerm:  1, cotSignal: 'bear(pairs)', macroScore: 8.2, drivers: ['High rates', 'Strong labor', 'DXY bullish COT'] },
    EUR: { daily:  1, weekly:  0, shortTerm:  1, longTerm: -1, cotSignal: 'bull',        macroScore: 5.1, drivers: ['ECB pivot risk', 'Weak GDP', 'COT long buildup'] },
    GBP: { daily:  1, weekly:  1, shortTerm:  1, longTerm:  0, cotSignal: 'bull',        macroScore: 6.3, drivers: ['BOE hold', 'Sticky inflation', 'COT positive'] },
    JPY: { daily: -2, weekly: -2, shortTerm: -2, longTerm: -1, cotSignal: 'strong bear', macroScore: 4.2, drivers: ['Ultra-low rates', 'BOJ hesitation', 'Extreme short COT'] },
    CHF: { daily:  0, weekly:  0, shortTerm:  0, longTerm: -1, cotSignal: 'neutral',     macroScore: 5.5, drivers: ['SNB easing', 'Low inflation', 'Risk-on reduces demand'] },
    CAD: { daily: -1, weekly: -1, shortTerm: -1, longTerm: -1, cotSignal: 'bear',        macroScore: 4.8, drivers: ['Oil weakness', 'BOC dovish', 'COT net short'] },
    AUD: { daily:  0, weekly: -1, shortTerm: -1, longTerm:  0, cotSignal: 'bear',        macroScore: 5.0, drivers: ['China slowdown', 'RBA uncertain', 'Commodity softness'] },
    NZD: { daily: -1, weekly: -1, shortTerm: -1, longTerm: -1, cotSignal: 'neutral',     macroScore: 4.2, drivers: ['RBNZ dovish pivot', 'Weak exports', 'Rate cuts priced'] },
  },

  // --- Pair Recommendations ---
  pairRecs: {
    daily: [
      { pair: 'EUR/JPY', dir: 'long',  score: 87, entry: '168.20', sl: '167.50', tp: '170.00', confs: ['EUR COT long', 'JPY extreme short', 'Risk-on sentiment', 'DXY neutral day'] },
      { pair: 'GBP/JPY', dir: 'long',  score: 84, entry: '196.50', sl: '195.80', tp: '198.50', confs: ['GBP bullish COT', 'JPY bear fundamentals', 'BOJ dovish', 'Strong pair momentum'] },
      { pair: 'USD/JPY', dir: 'long',  score: 82, entry: '155.00', sl: '154.20', tp: '157.50', confs: ['USD strong rates', 'JPY COT extreme short', 'Yield differential', 'Risk-on'] },
      { pair: 'GBP/USD', dir: 'long',  score: 74, entry: '1.2550', sl: '1.2500', tp: '1.2680', confs: ['GBP COT positive', 'Sticky UK CPI', 'BOE hawkish hold'] },
      { pair: 'USD/CAD', dir: 'long',  score: 71, entry: '1.3650', sl: '1.3590', tp: '1.3800', confs: ['Oil weakness → CAD bearish', 'BOC dovish', 'USD rates bullish'] },
    ],
    weekly: [
      { pair: 'USD/JPY', dir: 'long',  score: 91, entry: '154.50', sl: '152.80', tp: '160.00', confs: ['Massive rate differential (4.75%)', 'JPY COT 52w extreme short', 'BOJ reluctant', 'DXY bullish weekly'] },
      { pair: 'EUR/JPY', dir: 'long',  score: 88, entry: '167.00', sl: '165.50', tp: '172.00', confs: ['EUR COT 72 index', 'JPY bear macro', 'Cross carry positive', 'Weekly breakout'] },
      { pair: 'EUR/GBP', dir: 'short', score: 78, entry: '0.8620', sl: '0.8660', tp: '0.8500', confs: ['GBP bullish COT', 'EUR net neutral COT', 'BOE vs ECB divergence'] },
      { pair: 'NZD/CAD', dir: 'short', score: 62, entry: '0.8250', sl: '0.8320', tp: '0.8050', confs: ['Both bear biased', 'NZD weaker macro', 'Risk environment mixed'] },
    ],
    shortterm: [
      { pair: 'USD/JPY', dir: 'long',  score: 93, sl: 'ST structure low', tp: '5:1 RR', confs: ['Rate differential widening', 'Lev funds adding JPY shorts', 'Asset mgrs long USD', 'Momentum'] },
      { pair: 'EUR/GBP', dir: 'short', score: 72, sl: 'Resistance zone', tp: '2:1 RR', confs: ['GBP COT stronger than EUR', 'BOE hold vs ECB cut', 'EUR weak GDP'] },
      { pair: 'AUD/NZD', dir: 'long',  score: 61, sl: 'Range low', tp: '2:1 RR', confs: ['AUD slightly better COT', 'RBA vs RBNZ divergence', 'Narrow range setup'] },
    ],
    longterm: [
      { pair: 'USD/JPY', dir: 'long',  score: 88, sl: 'Monthly structure', tp: '8:1 RR', confs: ['Structural rate differential', 'BOJ far from normalization', 'Carry trade demand', 'COT historical extreme'] },
      { pair: 'EUR/USD', dir: 'bear',  score: 70, sl: 'Monthly resistance', tp: '5:1 RR', confs: ['ECB cutting vs Fed holding', 'EU growth lagging', 'EUR COT index may peak'] },
      { pair: 'GBP/JPY', dir: 'long',  score: 82, sl: 'Monthly swing low', tp: '6:1 RR', confs: ['BOE high rates', 'JPY structural bear', 'Carry attractive', 'Long-term breakout'] },
    ],
  },

  // --- CME Futures OI ---
  cme: [
    { pair: 'EUR/USD', oi: 726000, oiChg: +8200,  vol: 412000, pcr: 0.82, maxPain: 1.0850, keyStrike1: 1.0800, keyStrike2: 1.0900 },
    { pair: 'GBP/USD', oi: 248000, oiChg: +3100,  vol: 156000, pcr: 0.91, maxPain: 1.2550, keyStrike1: 1.2500, keyStrike2: 1.2600 },
    { pair: 'USD/JPY', oi: 198000, oiChg: -2400,  vol: 138000, pcr: 1.24, maxPain: 155.00, keyStrike1: 154.00, keyStrike2: 156.00 },
    { pair: 'USD/CHF', oi:  58000, oiChg: +400,   vol:  32000, pcr: 0.78, maxPain: 0.9050, keyStrike1: 0.9000, keyStrike2: 0.9100 },
    { pair: 'USD/CAD', oi: 118000, oiChg: -1800,  vol:  72000, pcr: 1.12, maxPain: 1.3700, keyStrike1: 1.3600, keyStrike2: 1.3800 },
    { pair: 'AUD/USD', oi: 156000, oiChg: +1200,  vol:  96000, pcr: 1.08, maxPain: 0.6450, keyStrike1: 0.6400, keyStrike2: 0.6500 },
    { pair: 'NZD/USD', oi:  38000, oiChg: +200,   vol:  22000, pcr: 1.03, maxPain: 0.5950, keyStrike1: 0.5900, keyStrike2: 0.6000 },
  ],

  // --- Geopolitical Risks ---
  geopolitical: [
    { title: 'US-China Trade Tensions', risk: 'high-risk',   impact: 'AUD, NZD bearish | Safe havens JPY/CHF bid', desc: 'New tariff rounds announced. Dampens commodity demand and risk appetite.' },
    { title: 'Middle East Conflict',    risk: 'high-risk',   impact: 'Oil spike risk | USD, CHF, Gold safe haven bid', desc: 'Ongoing tensions keep oil price premium elevated, boosting USD safe-haven flows.' },
    { title: 'BOJ Intervention Risk',   risk: 'medium-risk', impact: 'JPY volatility risk — watch 160 level on USD/JPY', desc: 'MoF has intervened before at extreme yen weakness. Risk of sudden JPY spike.' },
    { title: 'UK Post-Brexit Trade',    risk: 'low-risk',    impact: 'Mild GBP headwind on trade deals', desc: 'UK-EU trade normalization ongoing. Long-term GBP stabilizer.' },
    { title: 'Eurozone Energy',         risk: 'medium-risk', impact: 'EUR bearish on energy shock risk', desc: 'Dependency on LNG alternatives remains. Energy shock could weaken EUR.' },
    { title: 'Canada Elections',        risk: 'medium-risk', impact: 'CAD policy uncertainty', desc: 'Fiscal policy uncertainty may increase CAD volatility near-term.' },
  ],

  // --- High-Impact Events This Week ---
  events: [
    { day: 'Mon May 19', time: '08:30 GMT', title: 'US Empire Manufacturing', currency: 'USD', impact: 'medium', prev: '11.8', forecast: '9.0' },
    { day: 'Tue May 20', time: '09:00 GMT', title: 'Eurozone CPI Final',       currency: 'EUR', impact: 'high',   prev: '2.4%', forecast: '2.3%' },
    { day: 'Wed May 21', time: '12:30 GMT', title: 'FOMC Meeting Minutes',     currency: 'USD', impact: 'high',   prev: '—',    forecast: '—' },
    { day: 'Wed May 21', time: '09:30 GMT', title: 'UK CPI YoY',              currency: 'GBP', impact: 'high',   prev: '3.2%', forecast: '3.0%' },
    { day: 'Thu May 22', time: '12:30 GMT', title: 'Canada Retail Sales',     currency: 'CAD', impact: 'high',   prev: '0.7%', forecast: '0.4%' },
    { day: 'Thu May 22', time: '14:00 GMT', title: 'US Existing Home Sales',  currency: 'USD', impact: 'medium', prev: '4.02M', forecast: '4.05M' },
    { day: 'Fri May 23', time: '12:30 GMT', title: 'Canada CPI YoY',          currency: 'CAD', impact: 'high',   prev: '2.9%', forecast: '2.7%' },
    { day: 'Fri May 23', time: '14:00 GMT', title: 'US PMI Flash',            currency: 'USD', impact: 'high',   prev: '52.1', forecast: '51.8' },
    { day: 'Fri May 23', time: '00:30 GMT', title: 'Japan CPI YoY',          currency: 'JPY', impact: 'high',   prev: '2.7%', forecast: '2.8%' },
  ],

  // --- CME Resources ---
  cmeResources: [
    { name: 'CME FX Futures Quotes',   desc: 'Live quotes, settlements, and volume for all FX futures contracts.', url: 'https://www.cmegroup.com/markets/fx.html' },
    { name: 'CME Direct',             desc: 'Professional trading interface with real-time CME data, OI, and order flow.', url: 'https://www.cmedirect.com' },
    { name: 'COT Reports (CFTC)',      desc: 'Weekly Commitments of Traders data — Disaggregated futures and options.', url: 'https://www.cftc.gov/MarketReports/CommitmentsofTraders/index.htm' },
    { name: 'CME FX Options Tool',    desc: 'Options analytics: implied vol, delta, max pain, key strikes.', url: 'https://www.cmegroup.com/tools-information/quikstrike/options-calculator.html' },
    { name: 'CME QuikStrike',         desc: 'Advanced options analytics, P&L calculator, and scenario analysis tool.', url: 'https://www.cmegroup.com/tools-information/quikstrike.html' },
    { name: 'CME Open Interest Tool', desc: 'Track open interest changes across expirations and strikes.', url: 'https://www.cmegroup.com/tools-information/quikstrike/open-interest-profile.html' },
    { name: 'BIS Data Portal',        desc: 'Bank for International Settlements — FX turnover and interbank data.', url: 'https://data.bis.org' },
    { name: 'Macro Axis',             desc: 'GDP, inflation, employment dashboards for all G10 economies.', url: 'https://www.macroaxis.com' },
  ],

  // --- Macro Quick Items (for risk panel) ---
  macroQuick: [
    { label: 'Fed-ECB Spread', value: '+1.75%', dir: 'bull', note: '→ USD+ vs EUR-' },
    { label: 'Fed-BOJ Spread', value: '+4.75%', dir: 'bull', note: '→ Massive carry for USD/JPY' },
    { label: 'US Jobs (NFP)',  value: '+177K',  dir: 'bull', note: '→ USD supportive' },
    { label: 'EU GDP QoQ',    value: '+0.6%',  dir: 'bear', note: '→ EUR headwind' },
    { label: 'China PMI',     value: '50.4',   dir: 'neutral', note: '→ AUD/NZD mixed' },
    { label: 'UK CPI',        value: '3.2%',   dir: 'bull', note: '→ GBP hawkish case' },
  ],
};
