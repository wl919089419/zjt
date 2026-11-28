export type IoTStageDirection = 'uplink' | 'internal' | 'downlink';

export interface AdcSample {
  tempC: number;
  voltageV: number;
  adcInt: number; // 10-bit ADC (0..1023)
  adcBinary: string; // 10-bit binary string
}

export interface SqliteRecordRow {
  id: number;
  time: string;
  temp: number;
  fanCmd: 'FAN_ON' | 'FAN_OFF';
}

export interface IoTFlowStageInfo {
  id: number;
  code: string;
  shortLabel: string;
  title: string;
  layerTag: string;
  direction: IoTStageDirection;
  packetBadge: string;
  packetPayload: string;
  protocolSummary: string;
  description: string;
  examTip: string;
  highlightCodeLines: number[]; // 0-indexed lines in FLASK_CODE_LINES
}

export const FLASK_CODE_LINES: readonly string[] = [
  'from flask import Flask, request',
  '@app.route("/upload")',
  'def upload_data():',
  '    t = float(request.args.get("temp"))',
  '    cmd = "FAN_ON" if t > TH else "FAN_OFF"',
  '    cur.execute("INSERT INTO records VALUES (?,?,?)", (ts, t, cmd))',
  '    conn.commit()',
  '    return {"status": 200, "temp": t, "cmd": cmd}',
];

/**
 * 模拟温度传感器（0~50℃ 线性映射至 0~3.3V）经 10 位 ADC 转换为数字量
 */
export function computeAdcSample(tempC: number): AdcSample {
  const clamped = Math.max(0, Math.min(50, tempC));
  const voltageV = Number(((clamped / 50) * 3.3).toFixed(2));
  const adcInt = Math.round((clamped / 50) * 1023);
  const adcBinary = adcInt.toString(2).padStart(10, '0');
  return {
    tempC: Number(tempC.toFixed(1)),
    voltageV,
    adcInt,
    adcBinary,
  };
}

export function evaluateFanCommand(tempC: number, thresholdC: number): 'FAN_ON' | 'FAN_OFF' {
  return tempC > thresholdC ? 'FAN_ON' : 'FAN_OFF';
}

export function buildInitialSqliteRecords(thresholdC: number): SqliteRecordRow[] {
  const seedTemps = [26.5, 28.0];
  const seedTimes = ['14:00:10', '14:00:25'];
  return seedTemps.map((temp, idx) => ({
    id: idx + 1,
    time: seedTimes[idx],
    temp,
    fanCmd: evaluateFanCommand(temp, thresholdC),
  }));
}

export function appendSqliteRecord(
  records: SqliteRecordRow[],
  tempC: number,
  thresholdC: number,
  maxRows = 5
): SqliteRecordRow[] {
  const nextId = records.length > 0 ? records[records.length - 1].id + 1 : 1;
  const totalSec = 25 + nextId * 15;
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  const time = `14:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  const nextRow: SqliteRecordRow = {
    id: nextId,
    time,
    temp: Number(tempC.toFixed(1)),
    fanCmd: evaluateFanCommand(tempC, thresholdC),
  };
  const updated = [...records, nextRow];
  return updated.length > maxRows ? updated.slice(updated.length - maxRows) : updated;
}

/**
 * 构建浙江选考《信息系统与社会》物联网 + B/S 架构 6 步闭环通信追踪数据
 */
export function buildIoTFlowStages(
  sensorTemp: number,
  thresholdC: number,
  serverIp: string
): IoTFlowStageInfo[] {
  const safeIp = serverIp.trim() || '192.168.10.25';
  const tempStr = sensorTemp.toFixed(1);
  const thStr = thresholdC.toFixed(1);
  const adc = computeAdcSample(sensorTemp);
  const fanCmd = evaluateFanCommand(sensorTemp, thresholdC);
  const isHot = fanCmd === 'FAN_ON';

  return [
    {
      id: 0,
      code: 'SENSE',
      shortLabel: '1. 感知采集',
      title: '感知层 · 温度传感与 ADC 模数转换',
      layerTag: '感知层 / 模拟 → 数字',
      direction: 'uplink',
      packetBadge: `${adc.voltageV.toFixed(2)}V → ADC ${adc.adcInt}`,
      packetPayload: `模拟电压 ${adc.voltageV.toFixed(2)}V 经 10 位 ADC 采样 -> 二进制 ${adc.adcBinary} -> 换算 ${tempStr}℃`,
      protocolSummary: '模拟引脚 GPIO(ADC) -> 10-bit 数字量',
      description: `温度传感器实时感知环境为 ${tempStr}℃，输出连续模拟电压 ${adc.voltageV.toFixed(2)}V；经智能终端内置 ADC 转换为 10 位二进制数 ${adc.adcBinary}（十进制 ${adc.adcInt}）。`,
      examTip: '选考高频：传感器输出多为连续模拟信号，需经模数转换（ADC）变为离散数字信号才能被单片机处理。',
      highlightCodeLines: [],
    },
    {
      id: 1,
      code: 'TERMINAL',
      shortLabel: '2. 终端打包',
      title: '终端层 · ESP32 组装 HTTP GET 请求报文',
      layerTag: '应用层 / HTTP 请求',
      direction: 'uplink',
      packetBadge: `GET /upload?temp=${tempStr}`,
      packetPayload: `GET http://${safeIp}:5000/upload?temp=${tempStr} HTTP/1.1\nHost: ${safeIp}:5000  |  Src: ESP32(192.168.10.88)`,
      protocolSummary: 'HTTP GET 协议 · URL 查询参数传递 temp',
      description: `智能终端（ESP32 / micro:bit）将数字温度 ${tempStr} 拼接到 URL 查询字符串 ?temp=${tempStr} 中，封装为标准 HTTP GET 请求准备发送。`,
      examTip: '选考高频：GET 请求参数直接附在 URL 的 “?” 之后，如 /upload?temp=31.5，服务端用 request.args.get("temp") 读取。',
      highlightCodeLines: [1, 3],
    },
    {
      id: 2,
      code: 'NETWORK',
      shortLabel: '3. 无线路由',
      title: '网络层 · Wi-Fi 无线传输与 TCP/IP 路由转发',
      layerTag: '网络层 + 传输层 / TCP/IP',
      direction: 'uplink',
      packetBadge: `TCP -> ${safeIp}:5000`,
      packetPayload: `IP头 [192.168.10.88 -> ${safeIp}]  |  TCP目标端口: 5000  |  负载: /upload?temp=${tempStr}`,
      protocolSummary: 'Wi-Fi (802.11) -> IPv4 寻址 -> TCP 端口 5000',
      description: `数据包通过 Wi-Fi 无线电波发往路由器，经 TCP/IP 协议栈添加源/目的 IP 与端口号 5000，准确路由至局域网内的 Flask Web 服务器。`,
      examTip: '选考高频：IP 协议负责主机定位与路由寻址，TCP 协议负责可靠传输并通过端口号（Flask 默认 5000）定位具体服务程序。',
      highlightCodeLines: [0, 1],
    },
    {
      id: 3,
      code: 'SERVER',
      shortLabel: '4. 路由入库',
      title: '服务层 · Flask 路由解析并写入 SQLite 数据库',
      layerTag: '服务端 / Flask + SQLite',
      direction: 'internal',
      packetBadge: `INSERT (${tempStr}, ${fanCmd})`,
      packetPayload: `SQL: INSERT INTO records(time, temp, fan_cmd) VALUES (ts, ${tempStr}, "${fanCmd}")`,
      protocolSummary: 'Flask @app.route("/upload") -> SQLite commit()',
      description: `Flask 服务器匹配路由 "/upload"，读取 t = ${tempStr}，判定 ${tempStr} ${isHot ? '>' : '<='} 阈值 ${thStr}℃，生成指令 ${fanCmd} 并将本条记录持久化写入 SQLite 数据表。`,
      examTip: '选考高频：request.args.get("temp") 返回的是字符串类型，必须用 float() 转换后才能与数值阈值比较！',
      highlightCodeLines: [1, 2, 3, 4, 5, 6],
    },
    {
      id: 4,
      code: 'BROWSER',
      shortLabel: '5. B/S 展示',
      title: '应用层 · B/S 浏览器实时拉取并刷新看板',
      layerTag: 'B/S 架构 / HTTP 200 OK',
      direction: 'uplink',
      packetBadge: `200 OK · ${tempStr}℃`,
      packetPayload: `HTTP/1.1 200 OK  |  JSON: {"status": 200, "temp": ${tempStr}, "cmd": "${fanCmd}"}`,
      protocolSummary: 'B/S 模式 · 无需安装客户端，浏览器直接访问',
      description: `Web 服务器返回状态码 200 OK 与最新 JSON 数据，用户只需打开浏览器访问 http://${safeIp}:5000/ 即可实时查看温度趋势曲线与告警状态。`,
      examTip: '选考高频：B/S（Browser/Server）架构客户端只需浏览器，维护升级集中在服务器端，跨平台便捷。',
      highlightCodeLines: [7],
    },
    {
      id: 5,
      code: 'ACTUATOR',
      shortLabel: '6. 反馈执行',
      title: '执行反馈 · 回传智能终端 → 终端 GPIO 驱动风扇',
      layerTag: '闭环反馈 / 终端控执行器',
      direction: 'downlink',
      packetBadge: `回传 ${fanCmd} → ESP32 → GPIO`,
      packetPayload: `① 网络回传: Flask -> 路由器 -> ESP32 收到 "${fanCmd}"\n② 硬件驱动: ESP32 GPIO 输出${isHot ? '高电平 -> 继电器吸合（风扇运转）' : '低电平 -> 继电器断开（风扇待机）'}`,
      protocolSummary: `服务器先回传至智能终端，再由终端 GPIO 控制执行器（${fanCmd}）`,
      description: isHot
        ? `Flask 将控制指令 ${fanCmd} 经 Wi-Fi 路由器原路返回给智能终端（ESP32）；ESP32 解析后再通过 GPIO 引脚输出控制电平驱动散热风扇高速旋转降温！`
        : `Flask 将待机指令 ${fanCmd} 经路由器返回给智能终端（ESP32）；ESP32 保持 GPIO 低电平，散热风扇维持待机停止状态。`,
      examTip: '选考易错：服务器不能直接连执行器！执行器本身无联网功能，必须由服务器经网络发给智能终端（ESP32/micro:bit），再由智能终端输出电信号控制执行器。',
      highlightCodeLines: [4, 7],
    },
  ];
}
