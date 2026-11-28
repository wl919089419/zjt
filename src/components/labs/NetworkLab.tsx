import { useState, useEffect, useCallback } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  RotateCcw,
  Database,
  Radio,
  Flame,
  Snowflake,
  Fan,
} from 'lucide-react';
import { calculateSubnet } from '../../lib/itSimulations';
import {
  FLASK_CODE_LINES,
  computeAdcSample,
  evaluateFanCommand,
  buildInitialSqliteRecords,
  appendSqliteRecord,
  buildIoTFlowStages,
  type SqliteRecordRow,
} from '../../lib/iotFlowSimulation';
import { IoTDioramaSvg } from './IoTDioramaSvg';

export function NetworkLab() {
  const [activeStage, setActiveStage] = useState<number>(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState<boolean>(false);
  const [sensorTemp, setSensorTemp] = useState<number>(31.5);
  const [thresholdC, setThresholdC] = useState<number>(30.0);
  const [records, setRecords] = useState<SqliteRecordRow[]>(() =>
    buildInitialSqliteRecords(30.0)
  );
  const [lastInsertedId, setLastInsertedId] = useState<number | null>(null);

  // Right-hand IPv4 Subnet Calculator state (preserved intact)
  const [ipAddr, setIpAddr] = useState<string>('192.168.10.25');
  const [subnetMask, setSubnetMask] = useState<string>('255.255.255.0');
  const [peerIp, setPeerIp] = useState<string>('192.168.10.188');

  const adc = computeAdcSample(sensorTemp);
  const fanCmd = evaluateFanCommand(sensorTemp, thresholdC);
  const stages = buildIoTFlowStages(sensorTemp, thresholdC, ipAddr);
  const currentStage = stages[activeStage] ?? stages[0];
  const fanSpinning = activeStage === 5 && fanCmd === 'FAN_ON';

  const commitDbRow = useCallback(
    (tempVal: number, thVal: number) => {
      setRecords((prev) => {
        const next = appendSqliteRecord(prev, tempVal, thVal, 5);
        const latest = next[next.length - 1];
        if (latest) setLastInsertedId(latest.id);
        return next;
      });
    },
    []
  );

  const goToStage = useCallback(
    (nextIdx: number) => {
      const clamped = Math.max(0, Math.min(stages.length - 1, nextIdx));
      if (clamped === 3 && activeStage !== 3) {
        commitDbRow(sensorTemp, thresholdC);
      }
      setActiveStage(clamped);
    },
    [activeStage, commitDbRow, sensorTemp, stages.length, thresholdC]
  );

  useEffect(() => {
    if (!isAutoPlaying) return;
    if (activeStage >= stages.length - 1) {
      setIsAutoPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => {
      const next = activeStage + 1;
      if (next === 3) {
        commitDbRow(sensorTemp, thresholdC);
      }
      setActiveStage(next);
    }, 1350);
    return () => window.clearTimeout(timer);
  }, [activeStage, commitDbRow, isAutoPlaying, sensorTemp, stages.length, thresholdC]);

  const handleToggleAutoPlay = () => {
    if (isAutoPlaying) {
      setIsAutoPlaying(false);
      return;
    }
    if (activeStage >= stages.length - 1) {
      setActiveStage(0);
    }
    setIsAutoPlaying(true);
  };

  const handlePrevStep = () => {
    setIsAutoPlaying(false);
    goToStage(activeStage - 1);
  };

  const handleNextStep = () => {
    setIsAutoPlaying(false);
    goToStage(activeStage + 1);
  };

  const handleReset = () => {
    setIsAutoPlaying(false);
    setActiveStage(0);
    setSensorTemp(31.5);
    setThresholdC(30.0);
    setRecords(buildInitialSqliteRecords(30.0));
    setLastInsertedId(null);
  };

  const applyPreset = (temp: number) => {
    setSensorTemp(temp);
    setActiveStage(0);
    setIsAutoPlaying(true);
  };

  const subnetResult = calculateSubnet(ipAddr, subnetMask, peerIp);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Interactive IoT & B/S Theater */}
      <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
        {/* Header + Playback Controls */}
        <div className="px-4 sm:px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              物联网与 B/S 信息系统双向通信实景追踪器
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              直观感受数据流闭环：传感采集 → ESP32 打包 → Wi-Fi 路由 → Flask 入库 → B/S 看板 → 反馈控风
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleToggleAutoPlay}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap"
            >
              {isAutoPlaying ? (
                <>
                  <Pause className="w-3.5 h-3.5" />
                  暂停演示
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" />
                  {activeStage >= stages.length - 1 ? '重播全过程' : '自动演示全过程'}
                </>
              )}
            </button>
            <div className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5">
              <button
                type="button"
                onClick={handlePrevStep}
                disabled={activeStage <= 0}
                aria-label="上一步"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-white rounded-md disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <SkipBack className="w-3.5 h-3.5" />
                上一步
              </button>
              <button
                type="button"
                onClick={handleNextStep}
                disabled={activeStage >= stages.length - 1}
                aria-label="下一步"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-white rounded-md disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                下一步
                <SkipForward className="w-3.5 h-3.5" />
              </button>
            </div>
            <button
              type="button"
              onClick={handleReset}
              aria-label="重置通信仿真"
              className="inline-flex items-center gap-1 px-2.5 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              重置
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-5 blueprint-grid space-y-4">
          {/* Interactive Environment Control Strip */}
          <div className="bg-white/95 border border-slate-200 rounded-xl p-3.5 sm:p-4 grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
            <div className="md:col-span-5 space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="iot-temp" className="font-semibold text-slate-700">
                  环境温度（温度计液柱实时联动）
                </label>
                <span
                  className={`font-mono font-bold tabular-nums ${
                    fanCmd === 'FAN_ON' ? 'text-red-600' : 'text-sky-600'
                  }`}
                >
                  {sensorTemp.toFixed(1)} ℃
                </span>
              </div>
              <input
                id="iot-temp"
                type="range"
                min={15}
                max={42}
                step={0.5}
                value={sensorTemp}
                onChange={(e) => setSensorTemp(Number(e.target.value))}
                className="w-full accent-blue-600"
              />
            </div>

            <div className="md:col-span-4 space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="iot-threshold" className="font-semibold text-slate-700">
                  降温阈值 TH
                </label>
                <span className="font-mono font-bold text-amber-700 tabular-nums">
                  {thresholdC.toFixed(1)} ℃
                </span>
              </div>
              <input
                id="iot-threshold"
                type="range"
                min={24}
                max={36}
                step={0.5}
                value={thresholdC}
                onChange={(e) => setThresholdC(Number(e.target.value))}
                className="w-full accent-amber-600"
              />
            </div>

            <div className="md:col-span-3 flex flex-wrap md:flex-col gap-1.5">
              <button
                type="button"
                onClick={() => applyPreset(34.5)}
                className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-lg transition-colors"
              >
                <Flame className="w-3.5 h-3.5 shrink-0" />
                高温触发 (34.5℃)
              </button>
              <button
                type="button"
                onClick={() => applyPreset(25.0)}
                className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold text-sky-700 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-lg transition-colors"
              >
                <Snowflake className="w-3.5 h-3.5 shrink-0" />
                常温待机 (25.0℃)
              </button>
            </div>
          </div>

          {/* Vivid Physical Hardware & Animated Packet Diorama */}
          <IoTDioramaSvg
            activeStage={activeStage}
            sensorTemp={sensorTemp}
            thresholdC={thresholdC}
            serverIp={ipAddr}
            adc={adc}
            fanCmd={fanCmd}
            fanSpinning={fanSpinning}
            records={records}
            currentStageInfo={currentStage}
            onSelectStage={(idx) => {
              setIsAutoPlaying(false);
              goToStage(idx);
            }}
          />

          {/* 6-Stage Interactive Stepper Rail + Live Packet Inspector */}
          <div className="bg-white/95 border border-slate-200 rounded-xl p-4 space-y-3.5">
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
              {stages.map((st) => {
                const isCurr = st.id === activeStage;
                const isDone = st.id < activeStage;
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => {
                      setIsAutoPlaying(false);
                      goToStage(st.id);
                    }}
                    className={`px-2 py-1.5 rounded-lg text-[11px] font-semibold border text-center transition-all ${
                      isCurr
                        ? st.direction === 'downlink'
                          ? 'bg-emerald-600 border-emerald-700 text-white shadow-xs'
                          : 'bg-blue-600 border-blue-700 text-white shadow-xs'
                        : isDone
                          ? 'bg-blue-50 border-blue-200 text-blue-800'
                          : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {st.shortLabel}
                  </button>
                );
              })}
            </div>

            {/* Active Hop Packet Telemetry Box */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Radio
                    className={`w-4 h-4 shrink-0 ${
                      currentStage.direction === 'downlink'
                        ? 'text-emerald-600'
                        : 'text-blue-600'
                    }`}
                  />
                  <span className="text-xs sm:text-sm font-bold text-slate-900">
                    {currentStage.title}
                  </span>
                </div>
                <span
                  className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border ${
                    currentStage.direction === 'downlink'
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      : currentStage.direction === 'internal'
                        ? 'bg-teal-50 text-teal-800 border-teal-200'
                        : 'bg-blue-50 text-blue-800 border-blue-200'
                  }`}
                >
                  {currentStage.layerTag}
                </span>
              </div>

              <div
                className="font-mono text-[11px] sm:text-xs bg-slate-900 text-sky-200 rounded-lg px-3 py-2 whitespace-pre-wrap break-all leading-relaxed"
                style={{ fontVariantLigatures: 'none' }}
              >
                {currentStage.packetPayload}
              </div>

              <p className="text-xs text-slate-700 leading-relaxed">
                {currentStage.description}
              </p>

              <div className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200/80 rounded-lg px-3 py-1.5 leading-relaxed">
                {currentStage.examTip}
              </div>
            </div>
          </div>

          {/* Bottom 2-Column Live Deck: Flask Code + Live SQLite Records Table */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Synchronized Flask Python Code */}
            <div className="bg-slate-900 text-slate-100 rounded-xl p-4 font-mono text-[11px] sm:text-xs leading-6 overflow-x-auto">
              <div className="flex items-center justify-between text-slate-400 mb-2 pb-1.5 border-b border-slate-800">
                <span># Flask 服务端路由代码（同步高亮）</span>
                <span className="text-emerald-300">TH = {thresholdC.toFixed(1)}</span>
              </div>
              <div className="space-y-0.5" style={{ fontVariantLigatures: 'none' }}>
                {FLASK_CODE_LINES.map((line, idx) => {
                  const isHighlighted = currentStage.highlightCodeLines.includes(idx);
                  return (
                    <div
                      key={idx}
                      className={`px-2 py-0.5 rounded transition-colors whitespace-pre ${
                        isHighlighted
                          ? 'bg-blue-600/35 text-sky-200 font-semibold border-l-2 border-sky-400'
                          : 'text-slate-300'
                      }`}
                    >
                      <span className="inline-block w-5 text-slate-500 select-none">
                        {idx + 1}
                      </span>
                      {line}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Live SQLite Database Table */}
            <div className="bg-white/95 border border-slate-200 rounded-xl p-4 flex flex-col justify-between gap-3">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                    <Database className="w-4 h-4 text-emerald-600" />
                    SQLite 实时数据表（records）
                  </div>
                  <span className="text-[11px] font-mono text-slate-500">
                    最新 {records.length} 条
                  </span>
                </div>

                <div className="overflow-x-auto border border-slate-200 rounded-lg">
                  <table className="w-full text-left border-collapse text-[11px]">
                    <thead>
                      <tr className="bg-slate-50 text-slate-500 border-b border-slate-200">
                        <th className="py-1.5 px-2.5 font-semibold">id</th>
                        <th className="py-1.5 px-2.5 font-semibold">时间</th>
                        <th className="py-1.5 px-2.5 font-semibold">温度</th>
                        <th className="py-1.5 px-2.5 font-semibold">执行指令</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-mono">
                      {records.map((row) => {
                        const isJustInserted =
                          row.id === lastInsertedId && activeStage >= 3;
                        return (
                          <tr
                            key={row.id}
                            className={
                              isJustInserted
                                ? 'bg-emerald-50/90 text-emerald-950 font-semibold'
                                : 'text-slate-700'
                            }
                          >
                            <td className="py-1.5 px-2.5">#{row.id}</td>
                            <td className="py-1.5 px-2.5">{row.time}</td>
                            <td
                              className={`py-1.5 px-2.5 font-semibold ${
                                row.temp > thresholdC ? 'text-red-600' : 'text-sky-700'
                              }`}
                            >
                              {row.temp.toFixed(1)}℃
                            </td>
                            <td className="py-1.5 px-2.5">
                              <span
                                className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                  row.fanCmd === 'FAN_ON'
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'bg-slate-100 text-slate-600'
                                }`}
                              >
                                {row.fanCmd}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              <div
                className={`flex items-center justify-between gap-2 text-xs px-3 py-2 rounded-lg border ${
                  fanSpinning
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-slate-50 border-slate-200 text-slate-600'
                }`}
              >
                <div className="flex items-center gap-1.5 font-medium">
                  <Fan
                    className={`w-4 h-4 shrink-0 ${
                      fanSpinning ? 'text-emerald-600 animate-spin' : 'text-slate-400'
                    }`}
                  />
                  <span>
                    {fanSpinning
                      ? `执行器联动：风扇高速降温中（${sensorTemp.toFixed(1)} > ${thresholdC.toFixed(1)}）`
                      : fanCmd === 'FAN_ON'
                        ? '待指令回传至第 6 步后启动风扇'
                        : `温度未超阈值（${sensorTemp.toFixed(1)} <= ${thresholdC.toFixed(1)}），维持待机`}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right IPv4 Subnet Mask Calculator (Preserved intact) */}
      <div className="lg:col-span-4 space-y-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <h4 className="text-sm font-semibold text-slate-900">IPv4 与子网掩码按位与计算器</h4>
          <div className="space-y-3">
            <div>
              <label htmlFor="ip-a" className="block text-xs font-medium text-slate-700 mb-1">
                本机 IPv4 地址（同时作为服务器 IP）
              </label>
              <input
                id="ip-a"
                type="text"
                value={ipAddr}
                onChange={(e) => setIpAddr(e.target.value)}
                className="w-full px-3 py-1.5 text-xs font-mono border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label htmlFor="ip-mask" className="block text-xs font-medium text-slate-700 mb-1">
                子网掩码
              </label>
              <input
                id="ip-mask"
                type="text"
                value={subnetMask}
                onChange={(e) => setSubnetMask(e.target.value)}
                className="w-full px-3 py-1.5 text-xs font-mono border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label htmlFor="ip-peer" className="block text-xs font-medium text-slate-700 mb-1">
                对比主机 IP 地址
              </label>
              <input
                id="ip-peer"
                type="text"
                value={peerIp}
                onChange={(e) => setPeerIp(e.target.value)}
                className="w-full px-3 py-1.5 text-xs font-mono border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          {subnetResult.valid ? (
            <div className="pt-3 border-t border-slate-100 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">按位与网络号：</span>
                <span className="font-mono font-bold text-blue-700">{subnetResult.networkAddress}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">同子网判定：</span>
                <span
                  className={`font-semibold ${
                    subnetResult.sameSubnetWithPeer ? 'text-emerald-700' : 'text-red-700'
                  }`}
                >
                  {subnetResult.sameSubnetWithPeer ? '处于同一子网 ✓' : '不在同一子网 ✕'}
                </span>
              </div>
              <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200 font-mono text-[10px] text-slate-600 space-y-1 overflow-x-auto">
                <div>IP: {subnetResult.ipBinary}</div>
                <div>MK: {subnetResult.maskBinary}</div>
                <div className="text-blue-700 font-semibold">NT: {subnetResult.networkBinary}</div>
              </div>
            </div>
          ) : (
            <div className="text-xs text-red-600">请输入合法的 IPv4 地址格式（如 192.168.10.25）</div>
          )}
        </div>
      </div>
    </div>
  );
}
