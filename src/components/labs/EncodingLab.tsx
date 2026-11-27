import { useState } from 'react';
import {
  convertFromDecimal,
  toggleBitAt,
  calculateImageStorage,
  calculateAudioStorage,
} from '../../lib/itSimulations';

type SubMode = 'base' | 'media' | 'char';

export function EncodingLab() {
  const [subMode, setSubMode] = useState<SubMode>('base');
  const [decimalValue, setDecimalValue] = useState<number>(197);

  // Media storage controls
  const [mediaKind, setMediaKind] = useState<'image' | 'audio'>('image');
  const [imgWidth, setImgWidth] = useState<number>(1024);
  const [imgHeight, setImgHeight] = useState<number>(768);
  const [colorDepth, setColorDepth] = useState<number>(24);

  const [sampleRate, setSampleRate] = useState<number>(44100);
  const [bitDepth, setBitDepth] = useState<number>(16);
  const [channels, setChannels] = useState<number>(2);
  const [duration, setDuration] = useState<number>(10);

  // Character probe
  const [probeText, setProbeText] = useState<string>('ZJ2026浙');

  const conv = convertFromDecimal(decimalValue);
  const imgResult = calculateImageStorage(imgWidth, imgHeight, colorDepth);
  const audioResult = calculateAudioStorage(sampleRate, bitDepth, channels, duration);

  const charEntries = Array.from(probeText.slice(0, 8)).map((ch) => {
    const code = ch.charCodeAt(0);
    const isAscii = code < 128;
    const utf8Bytes = new TextEncoder().encode(ch).length;
    const gbBytes = isAscii ? 1 : 2;
    return {
      ch,
      code,
      hex: code.toString(16).toUpperCase().padStart(isAscii ? 2 : 4, '0'),
      bin: isAscii ? code.toString(2).padStart(8, '0') : code.toString(2).padStart(16, '0'),
      isAscii,
      gbBytes,
      utf8Bytes,
    };
  });

  const totalGbBytes = charEntries.reduce((acc, item) => acc + item.gbBytes, 0);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Interactive Stage */}
      <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-slate-900">数据编码动态实验台</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              点击二进制位开关或拖动编码参数，观察底层比特流与存储容量变化
            </p>
          </div>
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg" role="tablist" aria-label="编码实验子模式">
            <button
              type="button"
              role="tab"
              aria-selected={subMode === 'base'}
              onClick={() => setSubMode('base')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                subMode === 'base'
                  ? 'bg-white text-blue-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              进制与位权
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={subMode === 'media'}
              onClick={() => setSubMode('media')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                subMode === 'media'
                  ? 'bg-white text-blue-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              图像/音频容量
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={subMode === 'char'}
              onClick={() => setSubMode('char')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                subMode === 'char'
                  ? 'bg-white text-blue-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              字符编码探针
            </button>
          </div>
        </div>

        <div className="p-6 blueprint-grid min-h-[380px] flex flex-col justify-between">
          {subMode === 'base' && (
            <div className="space-y-6">
              {/* 8-bit Interactive Toggle Row */}
              <div>
                <div className="flex items-center justify-between text-xs text-slate-500 mb-3">
                  <span>高四位（十六进制高位：{conv.hex[0]}H）</span>
                  <span>低四位（十六进制低位：{conv.hex[1]}H）</span>
                </div>
                <div className="grid grid-cols-4 sm:grid-cols-8 gap-2.5">
                  {conv.bits.map((bit, idx) => {
                    const power = 7 - idx;
                    const weight = 1 << power;
                    const isHighGroup = idx < 4;
                    return (
                      <button
                        key={power}
                        type="button"
                        onClick={() => setDecimalValue((prev) => toggleBitAt(prev, idx))}
                        aria-label={`切换第 ${power} 位（权值 ${weight}），当前值 ${bit}`}
                        className={`flex flex-col items-center justify-between py-3 px-2 rounded-lg border transition-all ${
                          bit === 1
                            ? isHighGroup
                              ? 'bg-blue-600 border-blue-700 text-white shadow-xs'
                              : 'bg-teal-600 border-teal-700 text-white shadow-xs'
                            : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                        }`}
                      >
                        <span
                          className={`text-[11px] font-mono tabular-nums ${
                            bit === 1 ? 'text-white/80' : 'text-slate-400'
                          }`}
                        >
                          2^{power}
                        </span>
                        <span className="text-2xl font-mono font-semibold tabular-nums my-1.5">
                          {bit}
                        </span>
                        <span
                          className={`text-xs font-mono tabular-nums ${
                            bit === 1 ? 'text-white/90 font-medium' : 'text-slate-400'
                          }`}
                        >
                          {weight}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Four-bit grouping visual bridge */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-white/95 border border-slate-200 rounded-lg p-4">
                  <div className="text-xs text-slate-500 mb-1">高四位 · 8421 四位合一</div>
                  <div className="flex items-baseline justify-between font-mono tabular-nums">
                    <span className="text-lg font-semibold text-blue-700">
                      {conv.binary.slice(0, 4)}
                    </span>
                    <span className="text-slate-400">→</span>
                    <span className="text-xl font-bold text-slate-900">
                      {parseInt(conv.binary.slice(0, 4), 2)} (Hex: {conv.hex[0]})
                    </span>
                  </div>
                </div>
                <div className="bg-white/95 border border-slate-200 rounded-lg p-4">
                  <div className="text-xs text-slate-500 mb-1">低四位 · 8421 四位合一</div>
                  <div className="flex items-baseline justify-between font-mono tabular-nums">
                    <span className="text-lg font-semibold text-teal-700">
                      {conv.binary.slice(4, 8)}
                    </span>
                    <span className="text-slate-400">→</span>
                    <span className="text-xl font-bold text-slate-900">
                      {parseInt(conv.binary.slice(4, 8), 2)} (Hex: {conv.hex[1]})
                    </span>
                  </div>
                </div>
              </div>

              {/* Weight Expansion Formula */}
              <div className="bg-white/95 border border-slate-200 rounded-lg p-4">
                <div className="text-xs text-slate-500 mb-1.5">按权展开式（D = Σ bᵢ × 2ⁱ）</div>
                <div className="font-mono text-sm text-slate-800 break-all tabular-nums">
                  {conv.decimal} = {conv.weightsSum}
                </div>
              </div>
            </div>
          )}

          {subMode === 'media' && (
            <div className="space-y-6">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setMediaKind('image')}
                  className={`px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                    mediaKind === 'image'
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  位图图像容量仿真
                </button>
                <button
                  type="button"
                  onClick={() => setMediaKind('audio')}
                  className={`px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                    mediaKind === 'audio'
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  波形音频采样仿真
                </button>
              </div>

              {mediaKind === 'image' ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                  {/* Visual Pixel Grid representing color depth */}
                  <div className="bg-white border border-slate-200 rounded-lg p-4">
                    <div className="text-xs text-slate-500 mb-3 flex items-center justify-between">
                      <span>局部像素量化示意（{colorDepth} 位色深）</span>
                      <span className="font-mono tabular-nums">
                        2^{colorDepth} = {colorDepth === 24 ? '1677万' : Math.pow(2, colorDepth)} 色
                      </span>
                    </div>
                    <div className="grid grid-cols-8 gap-1 aspect-square max-w-[210px] mx-auto">
                      {Array.from({ length: 64 }).map((_, idx) => {
                        const row = Math.floor(idx / 8);
                        const col = idx % 8;
                        let bg = '#0f172a';
                        if (colorDepth === 1) {
                          bg = (row + col) % 2 === 0 ? '#0f172a' : '#f8fafc';
                        } else if (colorDepth === 8) {
                          const gray = Math.round(((row * 8 + col) / 63) * 235);
                          bg = `rgb(${gray}, ${gray}, ${gray})`;
                        } else {
                          const r = Math.round((col / 7) * 220 + 25);
                          const g = Math.round((row / 7) * 180 + 50);
                          const b = Math.round(((14 - row - col) / 14) * 210 + 35);
                          bg = `rgb(${r}, ${g}, ${b})`;
                        }
                        return (
                          <div
                            key={idx}
                            className="rounded-[2px] border border-slate-200/60"
                            style={{ backgroundColor: bg }}
                          />
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-3 bg-white border border-slate-200 rounded-lg p-5">
                    <div className="text-xs text-slate-500">未压缩 BMP 文件理论大小</div>
                    <div className="text-3xl font-mono font-bold text-blue-700 tabular-nums">
                      {imgResult.mb >= 1
                        ? `${imgResult.mb.toFixed(2)} MB`
                        : `${imgResult.kb.toFixed(2)} KB`}
                    </div>
                    <div className="text-xs font-mono text-slate-600 pt-2 border-t border-slate-100 leading-relaxed tabular-nums">
                      {imgResult.formulaText}
                    </div>
                    <div className="text-xs text-slate-500">
                      总像素：{(imgWidth * imgHeight).toLocaleString()} px · 总字节：
                      {imgResult.totalBytes.toLocaleString()} Byte
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Audio Sampling SVG Visualizer */}
                  <div className="bg-white border border-slate-200 rounded-lg p-4">
                    <div className="text-xs text-slate-500 mb-2 flex items-center justify-between">
                      <span>模拟声波 → 离散采样点（采样频率越高、采样点越密集）</span>
                      <span className="font-mono tabular-nums">{sampleRate} Hz · {bitDepth} bit</span>
                    </div>
                    <svg viewBox="0 0 560 140" className="w-full h-36" role="img" aria-label="音频采样波形图">
                      <line x1="10" y1="70" x2="550" y2="70" stroke="#cbd5e1" strokeWidth="1" />
                      {/* Smooth analog sine wave */}
                      <path
                        d={Array.from({ length: 110 })
                          .map((_, i) => {
                            const x = 15 + i * 4.8;
                            const y = 70 - Math.sin((i / 110) * Math.PI * 4) * 46;
                            return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
                          })
                          .join(' ')}
                        fill="none"
                        stroke="#94a3b8"
                        strokeWidth="1.5"
                        strokeDasharray="4 3"
                      />
                      {/* Discrete sample stems based on sampleRate */}
                      {Array.from({
                        length: sampleRate <= 11025 ? 12 : sampleRate <= 22050 ? 22 : 36,
                      }).map((_, i, arr) => {
                        const t = i / (arr.length - 1);
                        const x = 15 + t * 525;
                        const rawY = Math.sin(t * Math.PI * 4) * 46;
                        const levels = bitDepth === 8 ? 6 : 24;
                        const quantY = Math.round((rawY / 46) * levels) * (46 / levels);
                        const y = 70 - quantY;
                        return (
                          <g key={i}>
                            <line x1={x} y1="70" x2={x} y2={y} stroke="#2563eb" strokeWidth="1.5" />
                            <circle cx={x} cy={y} r="3" fill="#1d4ed8" />
                          </g>
                        );
                      })}
                    </svg>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <div className="text-xs text-slate-500">未压缩 WAV 音频理论容量</div>
                      <div className="text-2xl font-mono font-bold text-blue-700 tabular-nums mt-0.5">
                        {audioResult.mb >= 1
                          ? `${audioResult.mb.toFixed(2)} MB`
                          : `${audioResult.kb.toFixed(2)} KB`}
                      </div>
                    </div>
                    <div className="text-xs font-mono text-slate-600 tabular-nums">
                      {audioResult.formulaText}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {subMode === 'char' && (
            <div className="space-y-4">
              <div className="bg-white border border-slate-200 rounded-lg p-4">
                <label htmlFor="char-probe-input" className="block text-xs font-medium text-slate-700 mb-2">
                  输入待分析文本（支持英文字母、数字与汉字，最多取前 8 个字符）
                </label>
                <input
                  id="char-probe-input"
                  type="text"
                  value={probeText}
                  onChange={(e) => setProbeText(e.target.value)}
                  maxLength={12}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:border-blue-600"
                  placeholder="例如：ZJ2026浙"
                />
              </div>

              <div className="bg-white border border-slate-200 rounded-lg overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <tr>
                      <th className="py-2.5 px-3 font-medium">字符</th>
                      <th className="py-2.5 px-3 font-medium">编码类型</th>
                      <th className="py-2.5 px-3 font-medium">十六进制</th>
                      <th className="py-2.5 px-3 font-medium">二进制位流</th>
                      <th className="py-2.5 px-3 font-medium">GB2312 字节</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                    {charEntries.map((item, i) => (
                      <tr key={`${item.ch}-${i}`} className="hover:bg-slate-50/70">
                        <td className="py-2 px-3 text-sm font-bold text-slate-900">{item.ch}</td>
                        <td className="py-2 px-3 font-sans text-slate-600">
                          {item.isAscii ? 'ASCII 英文/数字' : '双字节汉字'}
                        </td>
                        <td className="py-2 px-3 text-blue-700">0x{item.hex}</td>
                        <td className="py-2 px-3 text-slate-700">{item.bin}</td>
                        <td className="py-2 px-3 font-semibold text-slate-900">{item.gbBytes} B</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="text-xs text-slate-600 bg-white border border-slate-200 rounded-lg px-4 py-3 flex items-center justify-between">
                <span>按浙江选考标准（ASCII 1 字节，GB2312 汉字 2 字节）统计总占用空间：</span>
                <span className="font-mono font-bold text-blue-700 text-sm tabular-nums">
                  {totalGbBytes} Byte ({totalGbBytes * 8} bit)
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Right Control & Telemetry Deck */}
      <div className="lg:col-span-4 space-y-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
          <h4 className="text-sm font-semibold text-slate-900">实时参数调节与换算结果</h4>

          {subMode === 'base' && (
            <>
              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <label htmlFor="dec-slider" className="font-medium text-slate-700">
                    十进制数值 (D)
                  </label>
                  <span className="font-mono font-bold text-blue-700 tabular-nums">
                    {conv.decimal}
                  </span>
                </div>
                <input
                  id="dec-slider"
                  type="range"
                  min={0}
                  max={255}
                  value={decimalValue}
                  onChange={(e) => setDecimalValue(Number(e.target.value))}
                  className="w-full accent-blue-600"
                />
                <div className="flex justify-between text-[11px] font-mono text-slate-400 mt-1">
                  <span>0</span>
                  <span>128</span>
                  <span>255</span>
                </div>
              </div>

              <div className="divide-y divide-slate-100 border-t border-slate-100 text-sm">
                <div className="py-2.5 flex items-center justify-between">
                  <span className="text-slate-500">二进制 (B)</span>
                  <span className="font-mono font-semibold text-slate-900 tabular-nums">
                    {conv.binary}B
                  </span>
                </div>
                <div className="py-2.5 flex items-center justify-between">
                  <span className="text-slate-500">十六进制 (H)</span>
                  <span className="font-mono font-semibold text-blue-700 tabular-nums">
                    {conv.hex}H
                  </span>
                </div>
                <div className="py-2.5 flex items-center justify-between">
                  <span className="text-slate-500">十进制 (D)</span>
                  <span className="font-mono font-semibold text-slate-900 tabular-nums">
                    {conv.decimal}D
                  </span>
                </div>
                <div className="py-2.5 flex items-center justify-between">
                  <span className="text-slate-500">八进制 (O)</span>
                  <span className="font-mono font-semibold text-slate-900 tabular-nums">
                    {conv.octal}O
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                {[197, 42, 128, 255].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setDecimalValue(preset)}
                    className="px-2.5 py-1 text-xs font-mono border border-slate-200 rounded-md hover:border-blue-500 hover:text-blue-700 transition-colors"
                  >
                    设为 {preset}
                  </button>
                ))}
              </div>
            </>
          )}

          {subMode === 'media' && mediaKind === 'image' && (
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <label htmlFor="img-w" className="text-slate-700 font-medium">水平分辨率</label>
                  <span className="font-mono text-blue-700 tabular-nums">{imgWidth} px</span>
                </div>
                <input
                  id="img-w"
                  type="range"
                  min={256}
                  max={2048}
                  step={128}
                  value={imgWidth}
                  onChange={(e) => setImgWidth(Number(e.target.value))}
                  className="w-full accent-blue-600"
                />
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <label htmlFor="img-h" className="text-slate-700 font-medium">垂直分辨率</label>
                  <span className="font-mono text-blue-700 tabular-nums">{imgHeight} px</span>
                </div>
                <input
                  id="img-h"
                  type="range"
                  min={256}
                  max={1536}
                  step={128}
                  value={imgHeight}
                  onChange={(e) => setImgHeight(Number(e.target.value))}
                  className="w-full accent-blue-600"
                />
              </div>
              <div>
                <div className="text-xs font-medium text-slate-700 mb-2">颜色位深</div>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { bits: 1, label: '1位 黑白' },
                    { bits: 8, label: '8位 灰度' },
                    { bits: 24, label: '24位 真彩' },
                  ].map((opt) => (
                    <button
                      key={opt.bits}
                      type="button"
                      onClick={() => setColorDepth(opt.bits)}
                      className={`py-2 px-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                        colorDepth === opt.bits
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {subMode === 'media' && mediaKind === 'audio' && (
            <div className="space-y-4">
              <div>
                <div className="text-xs font-medium text-slate-700 mb-1.5">采样频率</div>
                <div className="grid grid-cols-3 gap-2">
                  {[11025, 22050, 44100].map((sr) => (
                    <button
                      key={sr}
                      type="button"
                      onClick={() => setSampleRate(sr)}
                      className={`py-1.5 text-xs font-mono rounded-lg border transition-colors ${
                        sampleRate === sr
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-white text-slate-700 border-slate-200'
                      }`}
                    >
                      {sr}Hz
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="text-xs font-medium text-slate-700 mb-1.5">量化位数</div>
                  <div className="flex gap-2">
                    {[8, 16].map((bd) => (
                      <button
                        key={bd}
                        type="button"
                        onClick={() => setBitDepth(bd)}
                        className={`flex-1 py-1.5 text-xs font-mono rounded-lg border ${
                          bitDepth === bd
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'bg-white text-slate-700 border-slate-200'
                        }`}
                      >
                        {bd}bit
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="text-xs font-medium text-slate-700 mb-1.5">声道数</div>
                  <div className="flex gap-2">
                    {[1, 2].map((ch) => (
                      <button
                        key={ch}
                        type="button"
                        onClick={() => setChannels(ch)}
                        className={`flex-1 py-1.5 text-xs rounded-lg border ${
                          channels === ch
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'bg-white text-slate-700 border-slate-200'
                        }`}
                      >
                        {ch === 1 ? '单声道' : '双声道'}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <label htmlFor="audio-dur" className="text-slate-700 font-medium">录音时长</label>
                  <span className="font-mono text-blue-700 tabular-nums">{duration} 秒</span>
                </div>
                <input
                  id="audio-dur"
                  type="range"
                  min={5}
                  max={60}
                  step={5}
                  value={duration}
                  onChange={(e) => setDuration(Number(e.target.value))}
                  className="w-full accent-blue-600"
                />
              </div>
            </div>
          )}

          {subMode === 'char' && (
            <div className="space-y-3 text-xs text-slate-600 leading-relaxed">
              <p>
                浙江选考真题常考「UltraEdit 十六进制内码观察」：
              </p>
              <ul className="list-disc pl-4 space-y-1.5">
                <li>最高位为 0（首字节 &lt; 80H）的是单字节 ASCII 码。</li>
                <li>连续两个大于等于 A0H 的字节组成一个 GB2312 汉字编码。</li>
                <li>数字 '0' 的 ASCII 码为 48 (30H)，'A' 为 65 (41H)，'a' 为 97 (61H)。</li>
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
