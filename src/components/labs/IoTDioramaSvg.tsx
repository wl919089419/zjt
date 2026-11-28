import type { AdcSample, IoTFlowStageInfo, SqliteRecordRow } from '../../lib/iotFlowSimulation';

interface IoTDioramaSvgProps {
  activeStage: number; // -1 = idle, 0..5 = active stage
  sensorTemp: number;
  thresholdC: number;
  serverIp: string;
  adc: AdcSample;
  fanCmd: 'FAN_ON' | 'FAN_OFF';
  fanSpinning: boolean;
  records: SqliteRecordRow[];
  currentStageInfo: IoTFlowStageInfo | null;
  onSelectStage: (stageIdx: number) => void;
}

export function IoTDioramaSvg({
  activeStage,
  sensorTemp,
  thresholdC,
  serverIp,
  adc,
  fanCmd,
  fanSpinning,
  records,
  currentStageInfo,
  onSelectStage,
}: IoTDioramaSvgProps) {
  const isHot = fanCmd === 'FAN_ON';
  const safeIp = serverIp.trim() || '192.168.10.25';
  const browserLatestTemp =
    records.length > 0 ? records[records.length - 1].temp : sensorTemp;
  const browserIsHot = browserLatestTemp > thresholdC;

  // Thermometer mercury math: tube inner y from 140 (15°C) up to 64 (42°C)
  const tempRatio = Math.max(0, Math.min(1, (sensorTemp - 15) / (42 - 15)));
  const mercuryTopY = 138 - tempRatio * 72;
  const thresholdRatio = Math.max(0, Math.min(1, (thresholdC - 15) / (42 - 15)));
  const thresholdY = 138 - thresholdRatio * 72;

  // Browser mini sparkline math inside x=692..794, y=118..164
  const chartMin = 15;
  const chartMax = 42;
  const chartPoints = records.map((row, idx) => {
    const x =
      records.length <= 1
        ? 743
        : 696 + (idx / (records.length - 1)) * 94;
    const ratio = Math.max(0, Math.min(1, (row.temp - chartMin) / (chartMax - chartMin)));
    const y = 162 - ratio * 40;
    return { x, y, temp: row.temp };
  });
  const sparkPath = chartPoints
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ');
  const chartThresholdY = 162 - thresholdRatio * 40;

  // Exact wire paths reused for both strokes and <animateMotion> traveling packet envelopes
  const wireSenseToEsp = 'M 150 118 C 168 118, 168 148, 186 148';
  const wireEspToRouter = 'M 318 158 L 366 158';
  const wireRouterToFlask = 'M 464 158 C 488 158, 488 118, 512 118';
  const wireFlaskToDb = 'M 576 184 L 576 220';
  const wireFlaskToBrowser = 'M 640 124 L 680 124';

  // Downlink control path (physically accurate):
  // 1) Network response: Flask -> Router -> ESP32 Smart Terminal
  // 2) Hardware electrical control: ESP32 GPIO pin -> Cooling Fan Actuator
  const wireDownFlaskToRouter = 'M 512 168 C 490 168, 490 206, 468 206';
  const wireDownRouterToEsp = 'M 362 206 L 318 206';
  const wireDownNetFull = 'M 512 168 C 490 168, 490 206, 468 206 L 362 206 L 318 206';
  const wireDownEspToFan = 'M 186 226 C 168 226, 168 268, 150 268';

  const isStagePassed = (idx: number) => activeStage > idx;
  const isStageCurrent = (idx: number) => activeStage === idx;

  // Determine active packet motion path & badge text
  const activeMotion = (() => {
    if (activeStage === 0) return { path: wireSenseToEsp, color: '#2563eb', dur: '1.25s' };
    if (activeStage === 1) return { path: wireEspToRouter, color: '#2563eb', dur: '1.05s' };
    if (activeStage === 2) return { path: wireRouterToFlask, color: '#2563eb', dur: '1.15s' };
    if (activeStage === 3) return { path: wireFlaskToDb, color: '#059669', dur: '0.95s' };
    if (activeStage === 4) return { path: wireFlaskToBrowser, color: '#2563eb', dur: '1.0s' };
    if (activeStage === 5)
      return { path: wireDownNetFull, color: isHot ? '#d97706' : '#059669', dur: '1.45s' };
    return null;
  })();

  const renderCalloutBadge = () => {
    if (!currentStageInfo || activeStage < 0) return null;
    const text = currentStageInfo.packetBadge;
    const estWidth = Math.max(124, Math.min(238, text.length * 8.2 + 26));
    const isDown = activeStage === 5;
    const isDb = activeStage === 3;
    const accentBg = isDown
      ? isHot
        ? '#fffbeb'
        : '#ecfdf5'
      : isDb
        ? '#ecfdf5'
        : '#eff6ff';
    const accentStroke = isDown
      ? isHot
        ? '#f59e0b'
        : '#10b981'
      : isDb
        ? '#10b981'
        : '#3b82f6';
    const accentText = isDown
      ? isHot
        ? '#b45309'
        : '#047857'
      : isDb
        ? '#047857'
        : '#1d4ed8';

    // Non-overlapping coordinates tailored to each stage
    let cx = 252;
    let cy = 47;
    let targetX = 168;
    let targetY = 126;

    if (activeStage === 0) {
      cx = 252;
      cy = 47;
      targetX = 168;
      targetY = 122;
    } else if (activeStage === 1) {
      cx = 314;
      cy = 47;
      targetX = 342;
      targetY = 152;
    } else if (activeStage === 2) {
      cx = 418;
      cy = 47;
      targetX = 486;
      targetY = 138;
    } else if (activeStage === 3) {
      cx = 728;
      cy = 294;
      targetX = 626;
      targetY = 264;
    } else if (activeStage === 4) {
      cx = 668;
      cy = 47;
      targetX = 660;
      targetY = 120;
    } else if (activeStage === 5) {
      cx = 340;
      cy = 312;
      targetX = 280;
      targetY = 246;
    }

    const x = cx - estWidth / 2;
    const y = cy - 13;

    return (
      <g className="animate-packet-bob" style={{ pointerEvents: 'none' }}>
        <line
          x1={cx}
          y1={activeStage === 3 ? cy : activeStage === 5 ? cy - 13 : cy + 13}
          x2={targetX}
          y2={targetY}
          stroke={accentStroke}
          strokeWidth={1.3}
          strokeDasharray="3 3"
          opacity={0.75}
        />
        <rect
          x={x}
          y={y}
          width={estWidth}
          height={26}
          rx={13}
          fill={accentBg}
          stroke={accentStroke}
          strokeWidth={1.6}
        />
        <text
          x={cx}
          y={cy + 4}
          textAnchor="middle"
          fontSize={10.5}
          fontWeight={700}
          fill={accentText}
          className="font-mono"
        >
          {text}
        </text>
      </g>
    );
  };

  return (
    <div className="bg-white/95 border border-slate-200 rounded-xl p-3 sm:p-4 overflow-hidden">
      <svg
        viewBox="0 0 820 356"
        className="w-full h-auto block select-none"
        role="img"
        aria-label="物联网与 B/S 信息系统双向数据通信实景仿真图"
      >
        <defs>
          <marker id="iot-arrow-blue" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#2563eb" />
          </marker>
          <marker id="iot-arrow-slate" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto">
            <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#94a3b8" />
          </marker>
          <marker id="iot-arrow-emerald" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#059669" />
          </marker>
          <marker id="iot-arrow-amber" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#d97706" />
          </marker>
          <linearGradient id="pcb-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1e293b" />
            <stop offset="100%" stopColor="#0f172a" />
          </linearGradient>
          <linearGradient id="db-grad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#f8fafc" />
            <stop offset="50%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="#e2e8f0" />
          </linearGradient>
          <linearGradient id="db-grad-active" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#d1fae5" />
            <stop offset="50%" stopColor="#ecfdf5" />
            <stop offset="100%" stopColor="#a7f3d0" />
          </linearGradient>
        </defs>

        {/* Top Legend Bar */}
        <g>
          <line x1={16} y1={17} x2={38} y2={17} stroke="#2563eb" strokeWidth={2.2} markerEnd="url(#iot-arrow-blue)" />
          <text x={45} y={21} fontSize={10} fontWeight={600} fill="#334155">
            上行传感（传感器 → 终端 → 路由 → 服务器 → 浏览器）
          </text>
          <line
            x1={322}
            y1={17}
            x2={344}
            y2={17}
            stroke={isHot ? '#d97706' : '#059669'}
            strokeWidth={2.2}
            strokeDasharray="4 3"
            markerEnd={isHot ? 'url(#iot-arrow-amber)' : 'url(#iot-arrow-emerald)'}
          />
          <text x={351} y={21} fontSize={10} fontWeight={600} fill="#334155">
            下行控制（服务器 → 路由 → 终端 → GPIO → 风扇）
          </text>
          <text x={806} y={21} textAnchor="end" fontSize={10} fill="#64748b">
            点击任意设备可直达该环节
          </text>
        </g>

        {/* ===================== SIGNAL WIRES ===================== */}
        {/* Wire 0: Thermometer -> ESP32 */}
        <path
          d={wireSenseToEsp}
          fill="none"
          stroke={isStageCurrent(0) || isStagePassed(0) ? '#2563eb' : '#cbd5e1'}
          strokeWidth={isStageCurrent(0) ? 3 : 2}
          className={isStageCurrent(0) ? 'animate-signal-flow' : ''}
          markerEnd={isStageCurrent(0) || isStagePassed(0) ? 'url(#iot-arrow-blue)' : 'url(#iot-arrow-slate)'}
        />

        {/* Wire 1: ESP32 -> Router (Wireless) */}
        <path
          d={wireEspToRouter}
          fill="none"
          stroke={isStageCurrent(1) || isStageCurrent(2) || isStagePassed(1) ? '#2563eb' : '#cbd5e1'}
          strokeWidth={isStageCurrent(1) || isStageCurrent(2) ? 3 : 2}
          strokeDasharray="5 4"
          className={isStageCurrent(1) || isStageCurrent(2) ? 'animate-signal-flow' : ''}
          markerEnd={isStageCurrent(1) || isStagePassed(1) ? 'url(#iot-arrow-blue)' : 'url(#iot-arrow-slate)'}
        />
        <text x={342} y={149} textAnchor="middle" fontSize={9.5} fontWeight={600} fill="#64748b">
          Wi-Fi
        </text>

        {/* Wire 2: Router -> Flask */}
        <path
          d={wireRouterToFlask}
          fill="none"
          stroke={isStageCurrent(2) || isStagePassed(2) ? '#2563eb' : '#cbd5e1'}
          strokeWidth={isStageCurrent(2) ? 3 : 2}
          className={isStageCurrent(2) ? 'animate-signal-flow' : ''}
          markerEnd={isStageCurrent(2) || isStagePassed(2) ? 'url(#iot-arrow-blue)' : 'url(#iot-arrow-slate)'}
        />

        {/* Wire 3: Flask -> SQLite DB */}
        <path
          d={wireFlaskToDb}
          fill="none"
          stroke={isStageCurrent(3) || isStagePassed(3) ? '#059669' : '#cbd5e1'}
          strokeWidth={isStageCurrent(3) ? 3 : 2}
          className={isStageCurrent(3) ? 'animate-signal-flow' : ''}
          markerEnd={isStageCurrent(3) || isStagePassed(3) ? 'url(#iot-arrow-emerald)' : 'url(#iot-arrow-slate)'}
        />
        <text x={586} y={205} fontSize={9.5} fontWeight={600} fill={isStageCurrent(3) ? '#047857' : '#64748b'}>
          SQL 写入
        </text>

        {/* Wire 4: Flask -> B/S Browser */}
        <path
          d={wireFlaskToBrowser}
          fill="none"
          stroke={isStageCurrent(4) || isStagePassed(4) ? '#2563eb' : '#cbd5e1'}
          strokeWidth={isStageCurrent(4) ? 3 : 2}
          className={isStageCurrent(4) ? 'animate-signal-flow' : ''}
          markerEnd={isStageCurrent(4) || isStagePassed(4) ? 'url(#iot-arrow-blue)' : 'url(#iot-arrow-slate)'}
        />

        {/* Wire 5A: Downlink Network Response (Flask -> Router) */}
        <path
          d={wireDownFlaskToRouter}
          fill="none"
          stroke={isStageCurrent(5) ? (isHot ? '#d97706' : '#059669') : '#cbd5e1'}
          strokeWidth={isStageCurrent(5) ? 2.8 : 1.7}
          strokeDasharray="5 4"
          className={isStageCurrent(5) ? 'animate-signal-flow' : ''}
          markerEnd={
            isStageCurrent(5)
              ? isHot
                ? 'url(#iot-arrow-amber)'
                : 'url(#iot-arrow-emerald)'
              : 'url(#iot-arrow-slate)'
          }
        />

        {/* Wire 5B: Downlink Wi-Fi Response (Router -> ESP32 Smart Terminal) */}
        <path
          d={wireDownRouterToEsp}
          fill="none"
          stroke={isStageCurrent(5) ? (isHot ? '#d97706' : '#059669') : '#cbd5e1'}
          strokeWidth={isStageCurrent(5) ? 2.8 : 1.7}
          strokeDasharray="5 4"
          className={isStageCurrent(5) ? 'animate-signal-flow' : ''}
          markerEnd={
            isStageCurrent(5)
              ? isHot
                ? 'url(#iot-arrow-amber)'
                : 'url(#iot-arrow-emerald)'
              : 'url(#iot-arrow-slate)'
          }
        />
        <text
          x={340}
          y={220}
          textAnchor="middle"
          fontSize={8.5}
          fontWeight={600}
          fill={isStageCurrent(5) ? (isHot ? '#b45309' : '#047857') : '#94a3b8'}
        >
          指令回传
        </text>

        {/* Wire 5C: Physical GPIO Electrical Control (ESP32 -> Cooling Fan Actuator) */}
        <path
          d={wireDownEspToFan}
          fill="none"
          stroke={isStageCurrent(5) ? (isHot ? '#059669' : '#475569') : '#cbd5e1'}
          strokeWidth={isStageCurrent(5) ? 3 : 1.8}
          className={isStageCurrent(5) && isHot ? 'animate-signal-flow' : ''}
          markerEnd={
            isStageCurrent(5)
              ? isHot
                ? 'url(#iot-arrow-emerald)'
                : 'url(#iot-arrow-slate)'
              : 'url(#iot-arrow-slate)'
          }
        />
        <text
          x={170}
          y={290}
          textAnchor="middle"
          fontSize={8.5}
          fontWeight={700}
          fill={isStageCurrent(5) && isHot ? '#047857' : '#94a3b8'}
          className="font-mono"
        >
          GPIO电平
        </text>

        {activeStage !== 5 && (
          <text x={340} y={316} textAnchor="middle" fontSize={10} fill="#94a3b8">
            下行控制链路：服务器 → 路由器 → 智能终端（收网络指令）→ GPIO 输出电平驱动风扇
          </text>
        )}

        {/* ===================== STATION 1A: THERMOMETER SENSOR ===================== */}
        <g
          role="button"
          tabIndex={0}
          aria-label="感知层：温度传感器"
          onClick={() => onSelectStage(0)}
          onKeyDown={(e) => e.key === 'Enter' && onSelectStage(0)}
          className="cursor-pointer"
        >
          <rect
            x={14}
            y={42}
            width={136}
            height={142}
            rx={12}
            fill={isStageCurrent(0) ? (isHot ? '#fef2f2' : '#eff6ff') : '#ffffff'}
            stroke={isStageCurrent(0) ? (isHot ? '#ef4444' : '#2563eb') : '#cbd5e1'}
            strokeWidth={isStageCurrent(0) ? 2.2 : 1.3}
          />
          {/* Thermometer glass tube */}
          <rect x={34} y={58} width={14} height={84} rx={7} fill="#f1f5f9" stroke="#94a3b8" strokeWidth={1.3} />
          {/* Mercury column */}
          <rect
            x={37}
            y={mercuryTopY}
            width={8}
            height={Math.max(4, 146 - mercuryTopY)}
            rx={4}
            fill={isHot ? '#ef4444' : '#0ea5e9'}
          />
          {/* Thermometer bulb */}
          <circle cx={41} cy={148} r={11.5} fill={isHot ? '#ef4444' : '#0ea5e9'} stroke="#ffffff" strokeWidth={1.8} />
          <circle cx={38} cy={145} r={3} fill="#ffffff" opacity={0.45} />
          {/* Scale ticks + Threshold line */}
          <line x1={50} y1={66} x2={55} y2={66} stroke="#94a3b8" strokeWidth={1} />
          <line x1={50} y1={102} x2={54} y2={102} stroke="#94a3b8" strokeWidth={1} />
          <line x1={50} y1={136} x2={55} y2={136} stroke="#94a3b8" strokeWidth={1} />
          <line x1={30} y1={thresholdY} x2={56} y2={thresholdY} stroke="#ef4444" strokeWidth={1.4} strokeDasharray="2 2" />

          {/* Readouts */}
          <text x={61} y={65} fontSize={11} fontWeight={700} fill="#0f172a">
            温度传感器
          </text>
          <text
            x={61}
            y={91}
            fontSize={17.5}
            fontWeight={800}
            fill={isHot ? '#dc2626' : '#0284c7'}
            className="font-mono"
          >
            {sensorTemp.toFixed(1)}℃
          </text>
          {/* Analog sine wave */}
          <path
            d="M 62 113 Q 69 103 76 113 T 90 113 T 104 113 T 118 113"
            fill="none"
            stroke={isHot ? '#f87171' : '#38bdf8'}
            strokeWidth={1.8}
          />
          <text x={61} y={131} fontSize={9} fontWeight={600} fill="#475569" className="font-mono">
            {adc.voltageV.toFixed(2)}V 模拟
          </text>
          <text x={61} y={147} fontSize={9.2} fill="#64748b">
            阈值 {thresholdC.toFixed(1)}℃
          </text>
          <rect x={24} y={162} width={116} height={16} rx={4} fill="#f1f5f9" />
          <text x={82} y={173} textAnchor="middle" fontSize={9.5} fontWeight={600} fill="#475569">
            1. 感知层 · 环境采集
          </text>
        </g>

        {/* ===================== STATION 1B: COOLING FAN ACTUATOR ===================== */}
        <g
          role="button"
          tabIndex={0}
          aria-label="执行反馈：智能散热风扇"
          onClick={() => onSelectStage(5)}
          onKeyDown={(e) => e.key === 'Enter' && onSelectStage(5)}
          className="cursor-pointer"
        >
          <rect
            x={14}
            y={210}
            width={136}
            height={128}
            rx={12}
            fill={
              fanSpinning
                ? '#ecfdf5'
                : isStageCurrent(5)
                  ? '#f8fafc'
                  : '#ffffff'
            }
            stroke={
              fanSpinning
                ? '#10b981'
                : isStageCurrent(5)
                  ? '#475569'
                  : '#cbd5e1'
            }
            strokeWidth={fanSpinning || isStageCurrent(5) ? 2.2 : 1.3}
          />

          {/* Fan housing + rotating blades */}
          <circle
            cx={45}
            cy={262}
            r={22}
            fill={fanSpinning ? '#d1fae5' : '#f1f5f9'}
            stroke={fanSpinning ? '#059669' : '#94a3b8'}
            strokeWidth={1.8}
          />
          <g className={fanSpinning ? 'animate-fan-spin' : ''}>
            <path d="M 45 262 C 40 248, 51 244, 53 251 C 55 256, 50 260, 45 262 Z" fill={fanSpinning ? '#059669' : '#64748b'} />
            <path d="M 45 262 C 59 257, 63 268, 56 270 C 51 272, 47 267, 45 262 Z" fill={fanSpinning ? '#059669' : '#64748b'} />
            <path d="M 45 262 C 50 276, 39 280, 37 273 C 35 268, 40 264, 45 262 Z" fill={fanSpinning ? '#059669' : '#64748b'} />
            <path d="M 45 262 C 31 267, 27 256, 34 254 C 39 252, 43 257, 45 262 Z" fill={fanSpinning ? '#059669' : '#64748b'} />
            <circle cx={45} cy={262} r={4.2} fill="#ffffff" stroke={fanSpinning ? '#047857' : '#475569'} strokeWidth={1.4} />
          </g>

          {/* Animated breeze lines when spinning */}
          {fanSpinning && (
            <g stroke="#10b981" strokeWidth={1.5} strokeLinecap="round" fill="none" className="animate-wifi-wave">
              <path d="M 71 251 Q 76 248 81 251" />
              <path d="M 72 262 Q 77 259 83 262" />
              <path d="M 71 273 Q 76 270 81 273" />
            </g>
          )}

          <text x={87} y={238} fontSize={11} fontWeight={700} fill="#0f172a">
            散热风扇
          </text>
          <text
            x={87}
            y={263}
            fontSize={10.5}
            fontWeight={700}
            fill={fanSpinning ? '#047857' : '#64748b'}
          >
            {fanSpinning ? '降温运转' : '待机停止'}
          </text>
          <text x={87} y={283} fontSize={9.2} fontWeight={600} fill={fanSpinning ? '#059669' : '#94a3b8'} className="font-mono">
            {fanSpinning ? 'FAN_ON' : 'FAN_OFF'}
          </text>
          <rect x={24} y={314} width={116} height={16} rx={4} fill={fanSpinning ? '#d1fae5' : '#f1f5f9'} />
          <text x={82} y={325} textAnchor="middle" fontSize={9.5} fontWeight={600} fill={fanSpinning ? '#047857' : '#475569'}>
            6. 执行器 · 闭环反馈
          </text>
        </g>

        {/* ===================== STATION 2: ESP32 / MICRO:BIT PCB ===================== */}
        <g
          role="button"
          tabIndex={0}
          aria-label="终端层：ESP32 智能终端"
          onClick={() => onSelectStage(1)}
          onKeyDown={(e) => e.key === 'Enter' && onSelectStage(1)}
          className="cursor-pointer"
        >
          <rect
            x={186}
            y={82}
            width={132}
            height={164}
            rx={12}
            fill="url(#pcb-grad)"
            stroke={
              isStageCurrent(5)
                ? isHot
                  ? '#f59e0b'
                  : '#10b981'
                : isStageCurrent(1)
                  ? '#3b82f6'
                  : isStageCurrent(0)
                    ? '#38bdf8'
                    : '#334155'
            }
            strokeWidth={isStageCurrent(1) || isStageCurrent(0) || isStageCurrent(5) ? 2.6 : 1.5}
          />
          {/* Top RF shield & LED */}
          <rect x={198} y={92} width={34} height={14} rx={3} fill="#475569" stroke="#64748b" strokeWidth={0.8} />
          <text x={215} y={102} textAnchor="middle" fontSize={8} fontWeight={700} fill="#e2e8f0" className="font-mono">
            Wi-Fi
          </text>
          <text x={240} y={102} fontSize={9.5} fontWeight={700} fill="#e2e8f0">
            ESP32
          </text>
          <circle
            cx={304}
            cy={99}
            r={4}
            fill={isStageCurrent(5) ? '#10b981' : isStageCurrent(1) || isStageCurrent(0) ? '#38bdf8' : '#475569'}
          />

          {/* Embedded OLED Mini Screen */}
          <rect x={198} y={114} width={108} height={66} rx={6} fill="#051b26" stroke="#0284c7" strokeWidth={1.2} />
          <text x={205} y={130} fontSize={9} fill="#38bdf8" className="font-mono">
            ADC: {adc.adcInt} (10b)
          </text>
          <text x={205} y={146} fontSize={10} fontWeight={700} fill="#e0f2fe" className="font-mono">
            temp = {sensorTemp.toFixed(1)}C
          </text>
          <text
            x={205}
            y={163}
            fontSize={8.8}
            fontWeight={600}
            fill={activeStage === 5 ? '#34d399' : '#7dd3fc'}
            className="font-mono"
          >
            {activeStage === 5 ? `CMD: ${fanCmd}` : 'GET /upload?temp'}
          </text>
          <text x={205} y={175} fontSize={7.8} fill="#64748b" className="font-mono">
            {adc.adcBinary}
          </text>

          {/* ADC + GPIO sub-chips */}
          <rect x={198} y={189} width={50} height={24} rx={4} fill="#1e293b" stroke="#475569" strokeWidth={1} />
          <text x={223} y={204} textAnchor="middle" fontSize={8.5} fontWeight={600} fill="#cbd5e1">
            ADC 转换
          </text>
          <rect x={256} y={189} width={50} height={24} rx={4} fill="#1e293b" stroke="#475569" strokeWidth={1} />
          <text x={281} y={204} textAnchor="middle" fontSize={8.5} fontWeight={600} fill="#cbd5e1">
            HTTP 封装
          </text>

          {/* Gold edge connector pins */}
          {[202, 222, 242, 262, 282, 300].map((px) => (
            <rect key={px} x={px} y={229} width={8} height={12} rx={1.5} fill="#fbbf24" opacity={0.9} />
          ))}

          <text x={252} y={262} textAnchor="middle" fontSize={11} fontWeight={700} fill="#1e293b">
            2. 智能终端（主控板）
          </text>
        </g>

        {/* ===================== STATION 3: WI-FI ROUTER & TCP/IP ===================== */}
        <g
          role="button"
          tabIndex={0}
          aria-label="网络层：无线路由器与 TCP/IP 协议栈"
          onClick={() => onSelectStage(2)}
          onKeyDown={(e) => e.key === 'Enter' && onSelectStage(2)}
          className="cursor-pointer"
        >
          <rect
            x={362}
            y={94}
            width={106}
            height={144}
            rx={12}
            fill={isStageCurrent(2) ? '#eff6ff' : isStageCurrent(5) ? (isHot ? '#fffbeb' : '#ecfdf5') : '#ffffff'}
            stroke={
              isStageCurrent(2)
                ? '#2563eb'
                : isStageCurrent(5)
                  ? isHot
                    ? '#d97706'
                    : '#059669'
                  : '#cbd5e1'
            }
            strokeWidth={isStageCurrent(2) || isStageCurrent(5) ? 2.2 : 1.3}
          />

          {/* Concentric Wi-Fi Waves */}
          <g
            fill="none"
            stroke={
              isStageCurrent(5)
                ? isHot
                  ? '#d97706'
                  : '#059669'
                : isStageCurrent(2) || isStageCurrent(1)
                  ? '#2563eb'
                  : '#94a3b8'
            }
            strokeWidth={1.8}
            strokeLinecap="round"
            className={isStageCurrent(2) || isStageCurrent(1) || isStageCurrent(5) ? 'animate-wifi-wave' : ''}
          >
            <path d="M 404 126 A 14 14 0 0 1 426 126" />
            <path d="M 398 119 A 22 22 0 0 1 432 119" opacity={0.75} />
            <path d="M 392 112 A 30 30 0 0 1 438 112" opacity={0.45} />
          </g>

          {/* Dual Antennas */}
          <line x1={386} y1={144} x2={379} y2={112} stroke="#475569" strokeWidth={2.6} strokeLinecap="round" />
          <line x1={444} y1={144} x2={451} y2={112} stroke="#475569" strokeWidth={2.6} strokeLinecap="round" />

          {/* Router Chassis */}
          <rect x={375} y={142} width={80} height={34} rx={7} fill="#f8fafc" stroke="#475569" strokeWidth={1.5} />
          <circle cx={390} cy={159} r={3} fill="#10b981" />
          <circle cx={402} cy={159} r={3} fill={isStageCurrent(2) ? '#2563eb' : '#94a3b8'} />
          <circle cx={414} cy={159} r={3} fill={isStageCurrent(2) ? '#38bdf8' : '#94a3b8'} />
          <rect x={428} y={155} width={18} height={8} rx={2} fill="#e2e8f0" />

          {/* TCP/IP Stack Pill */}
          <rect x={374} y={187} width={82} height={38} rx={6} fill="#f1f5f9" stroke="#cbd5e1" strokeWidth={1} />
          <text x={415} y={203} textAnchor="middle" fontSize={10} fontWeight={700} fill="#1e293b">
            TCP/IP 路由
          </text>
          <text x={415} y={217} textAnchor="middle" fontSize={9} fill="#2563eb" className="font-mono">
            端口 :5000
          </text>

          <text x={415} y={254} textAnchor="middle" fontSize={11} fontWeight={700} fill="#1e293b">
            3. 无线路由网络
          </text>
        </g>

        {/* ===================== STATION 4: FLASK SERVER + SQLITE DB ===================== */}
        <g
          role="button"
          tabIndex={0}
          aria-label="服务层：Flask 服务器与 SQLite 数据库"
          onClick={() => onSelectStage(3)}
          onKeyDown={(e) => e.key === 'Enter' && onSelectStage(3)}
          className="cursor-pointer"
        >
          {/* Flask Server Rack */}
          <rect
            x={512}
            y={68}
            width={128}
            height={116}
            rx={12}
            fill={isStageCurrent(3) ? '#eff6ff' : '#ffffff'}
            stroke={isStageCurrent(3) ? '#2563eb' : '#cbd5e1'}
            strokeWidth={isStageCurrent(3) ? 2.2 : 1.3}
          />
          <text x={576} y={86} textAnchor="middle" fontSize={11} fontWeight={700} fill="#0f172a">
            4. Flask Web 服务器
          </text>

          {/* 2 Server Blades */}
          <rect x={523} y={94} width={106} height={24} rx={5} fill="#1e293b" />
          <circle cx={534} cy={106} r={3} fill="#10b981" />
          <circle cx={544} cy={106} r={3} fill={isStageCurrent(3) ? '#38bdf8' : '#475569'} />
          <text x={556} y={109} fontSize={8.5} fill="#e2e8f0" className="font-mono">
            /upload
          </text>

          <rect x={523} y={124} width={106} height={24} rx={5} fill="#1e293b" />
          <circle cx={534} cy={136} r={3} fill={isHot ? '#f59e0b' : '#10b981'} />
          <text x={545} y={139} fontSize={8.5} fill={isHot ? '#fde68a' : '#a7f3d0'} className="font-mono">
            {isHot ? 't > TH -> ON' : 't <= TH -> OFF'}
          </text>

          <text x={576} y={168} textAnchor="middle" fontSize={9} fill="#64748b" className="font-mono">
            {safeIp}:5000
          </text>

          {/* SQLite Cylinder */}
          <path
            d="M 530 234 L 530 288 A 46 11 0 0 0 622 288 L 622 234 Z"
            fill={isStageCurrent(3) ? 'url(#db-grad-active)' : 'url(#db-grad)'}
            stroke={isStageCurrent(3) ? '#059669' : '#64748b'}
            strokeWidth={isStageCurrent(3) ? 2 : 1.3}
          />
          <ellipse
            cx={576}
            cy={234}
            rx={46}
            ry={11}
            fill={isStageCurrent(3) ? '#a7f3d0' : '#f1f5f9'}
            stroke={isStageCurrent(3) ? '#059669' : '#64748b'}
            strokeWidth={isStageCurrent(3) ? 2 : 1.3}
          />
          <path
            d="M 530 260 A 46 10 0 0 0 622 260"
            fill="none"
            stroke={isStageCurrent(3) ? '#10b981' : '#94a3b8'}
            strokeWidth={1.1}
          />
          <text x={576} y={256} textAnchor="middle" fontSize={10} fontWeight={700} fill="#0f172a">
            SQLite 数据库
          </text>
          <text
            x={576}
            y={281}
            textAnchor="middle"
            fontSize={9.5}
            fontWeight={700}
            fill={isStageCurrent(3) ? '#047857' : '#475569'}
            className="font-mono"
          >
            records ({records.length} 条)
          </text>
        </g>

        {/* ===================== STATION 5: B/S BROWSER CLIENT ===================== */}
        <g
          role="button"
          tabIndex={0}
          aria-label="应用层：B/S 浏览器客户端"
          onClick={() => onSelectStage(4)}
          onKeyDown={(e) => e.key === 'Enter' && onSelectStage(4)}
          className="cursor-pointer"
        >
          <rect
            x={680}
            y={68}
            width={126}
            height={184}
            rx={12}
            fill="#ffffff"
            stroke={isStageCurrent(4) ? '#2563eb' : '#cbd5e1'}
            strokeWidth={isStageCurrent(4) ? 2.2 : 1.3}
          />
          {/* Browser chrome header */}
          <path d="M 680 80 A 12 12 0 0 1 692 68 L 794 68 A 12 12 0 0 1 806 80 L 806 94 L 680 94 Z" fill="#f1f5f9" />
          <circle cx={692} cy={81} r={3} fill="#ef4444" />
          <circle cx={702} cy={81} r={3} fill="#f59e0b" />
          <circle cx={712} cy={81} r={3} fill="#10b981" />
          <rect x={722} y={74} width={76} height={14} rx={4} fill="#ffffff" stroke="#cbd5e1" strokeWidth={0.8} />
          <text x={760} y={84} textAnchor="middle" fontSize={8} fill="#475569" className="font-mono">
            http://:5000/
          </text>

          {/* Mini live sparkline chart */}
          <text x={692} y={110} fontSize={9.5} fontWeight={700} fill="#1e293b">
            温度曲线 (B/S)
          </text>
          <rect x={690} y={116} width={106} height={54} rx={5} fill="#f8fafc" stroke="#e2e8f0" strokeWidth={1} />
          <line
            x1={692}
            y1={chartThresholdY}
            x2={794}
            y2={chartThresholdY}
            stroke="#ef4444"
            strokeWidth={1}
            strokeDasharray="3 2"
          />
          {chartPoints.length >= 2 && (
            <path d={sparkPath} fill="none" stroke="#2563eb" strokeWidth={2} strokeLinejoin="round" />
          )}
          {chartPoints.map((pt, idx) => (
            <circle
              key={idx}
              cx={pt.x}
              cy={pt.y}
              r={idx === chartPoints.length - 1 ? 3.5 : 2.3}
              fill={pt.temp > thresholdC ? '#ef4444' : '#2563eb'}
              stroke="#ffffff"
              strokeWidth={1}
            />
          ))}

          {/* Live browser status card */}
          <rect
            x={690}
            y={178}
            width={106}
            height={42}
            rx={6}
            fill={browserIsHot ? '#fef2f2' : '#ecfdf5'}
            stroke={browserIsHot ? '#fecaca' : '#a7f3d0'}
            strokeWidth={1}
          />
          <text
            x={743}
            y={195}
            textAnchor="middle"
            fontSize={11}
            fontWeight={800}
            fill={browserIsHot ? '#dc2626' : '#047857'}
            className="font-mono"
          >
            {browserLatestTemp.toFixed(1)} ℃
          </text>
          <text
            x={743}
            y={211}
            textAnchor="middle"
            fontSize={9}
            fontWeight={600}
            fill={browserIsHot ? '#b91c1c' : '#047857'}
          >
            {browserIsHot ? '告警：已开启风机' : '正常：风机待机'}
          </text>

          <text x={743} y={240} textAnchor="middle" fontSize={9} fill="#64748b">
            免安装 · 浏览器直连
          </text>
          <text x={743} y={268} textAnchor="middle" fontSize={11} fontWeight={700} fill="#1e293b">
            5. B/S 浏览器端
          </text>
        </g>

        {/* ===================== ANIMATED MOVING DATA PACKET ENVELOPE ===================== */}
        {activeMotion && (
          <g style={{ pointerEvents: 'none' }}>
            <g>
              <rect
                x={-11}
                y={-8}
                width={22}
                height={16}
                rx={4}
                fill={activeMotion.color}
                stroke="#ffffff"
                strokeWidth={1.6}
              />
              <path
                d="M -8 -5 L 0 1 L 8 -5"
                fill="none"
                stroke="#ffffff"
                strokeWidth={1.5}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <animateMotion dur={activeMotion.dur} repeatCount="indefinite" path={activeMotion.path} />
            </g>
          </g>
        )}

        {/* Stage 5 Secondary Electrical Pulse on GPIO Wire (ESP32 -> Cooling Fan) */}
        {activeStage === 5 && (
          <g style={{ pointerEvents: 'none' }}>
            <circle
              r={5}
              fill={isHot ? '#10b981' : '#64748b'}
              stroke="#ffffff"
              strokeWidth={1.5}
            >
              <animateMotion dur="0.95s" repeatCount="indefinite" path={wireDownEspToFan} />
            </circle>
          </g>
        )}

        {/* ===================== FLOATING LIVE PACKET PAYLOAD CALLOUT ===================== */}
        {renderCalloutBadge()}
      </svg>
    </div>
  );
}
