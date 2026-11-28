export type SubjectCategory = 'it' | 'gt';

export type LabId =
  | 'encoding'
  | 'python'
  | 'algorithms'
  | 'datastructures'
  | 'binarytree'
  | 'network'
  | 'two_pointers_window_interval'
  | 'recursion_statemachine_tournament'
  | 'string_crypto_data'
  | 'pandas'
  | 'threeview'
  | 'mechanics'
  | 'control'
  | 'electronics'
  | 'logic';

export interface SyllabusModule {
  id: LabId;
  subject: SubjectCategory;
  subjectLabel: string;
  book: string;
  title: string;
  shortTitle: string;
  summary: string;
  examWeight: string;
  keypoints: string[];
  isSkeleton?: boolean;
}

export const SYLLABUS_MODULES: SyllabusModule[] = [
  {
    id: 'encoding',
    subject: 'it',
    subjectLabel: '信息技术',
    book: '必修1《数据与计算》',
    title: '进制转换与多媒体编码计算',
    shortTitle: '进制与编码',
    summary: '点击 8 位二进制开关直观感受位权累加，实时探究图像位深、音频采样率与存储容量换算规律。',
    examWeight: '高频必考 · 选择题 2~4 分',
    keypoints: [
      '二进制转十六进制采用“四位合一”法（8421 权值），十进制转二进制用“除2取余逆序”。',
      '1 字节 (Byte) = 8 位 (bit)；ASCII 码占 1 字节，GB2312 汉字编码占 2 字节。',
      '未经压缩的位图容量 = 水平像素 × 垂直像素 × 颜色位深 ÷ 8（单位：Byte）。',
      '未经压缩的音频容量 = 采样频率 × 量化位数 × 声道数 × 时间 ÷ 8（单位：Byte）。',
    ],
  },
  {
    id: 'network',
    subject: 'it',
    subjectLabel: '信息技术',
    book: '必修2《信息系统与社会》',
    title: '信息系统架构与网络通信追踪',
    shortTitle: '信息系统网络',
    summary: '交互触发物联网传感与 Flask Web 请求，动态展示数据流闭环、TCP/IP 协议栈与 IPv4 子网掩码按位与计算。',
    examWeight: '必考模块 · 选择与综合题 6~10 分',
    keypoints: [
      'B/S 架构只需浏览器即可访问，维护升级集中在服务器端；C/S 架构需安装专用客户端。',
      'Flask Web 路由通过 @app.route("/path") 响应客户端 HTTP GET/POST 请求并读写数据库。',
      '判断两台主机是否在同一局域网：将各自 IP 与子网掩码逐位进行逻辑“与”运算，比较网络号是否相同。',
    ],
  },
  {
    id: 'python',
    subject: 'it',
    subjectLabel: '信息技术',
    book: '必修1 & 选必1《Python 编程核心》',
    title: 'Python 语法与核心数据结构可视化实验台',
    shortTitle: 'Python 语法',
    summary: '专为攻克信息技术最大难点打造：可视化拆解切片正负下标、// 与 % 易错运算、list/tuple/dict/set 四大容器、浅拷贝陷阱、二维列表遍历、循环控制与递归调用栈。',
    examWeight: '全卷基石 · 渗透选择与编程 20+ 分',
    keypoints: [
      '切片 s[start:end:step] 遵循“含头不含尾”，step < 0 时从右向左切（如 s[::-1] 实现倒序）；正下标 0..n-1 与负下标 -n..-1 对应同一位置。',
      'Python 整数除法 // 向负无穷方向向下取整（-7 // 2 == -4），取余满足 a == (a // b) * b + (a % b)（故 -7 % 2 == 1）。',
      '列表 list 可变（赋值 b = a 共享同一内存，需用 a[:] 或 copy() 拷贝），元组 tuple 不可变（单元素需写 (5,)），字典 dict 适合 O(1) 计数统计，集合 set 自动去重。',
      '二维列表初始化切忌 [[0]*3]*2（各行指向同一列表），应使用列表推导式 [[0]*3 for _ in range(2)]；递归函数必须具备明确的结束条件（基线条件）防止无限压栈。',
    ],
  },
  {
    id: 'pandas',
    subject: 'it',
    subjectLabel: '信息技术',
    book: '必修1 & 选必1《数据处理与可视化》',
    title: 'Pandas 数据分析与 Matplotlib 可视化实验台',
    shortTitle: 'Pandas 分析',
    summary:
      '专为攻克选考数据分析综合题打造：可视化拆解 Series/DataFrame 结构、df[1:3] 与 df.loc[1:3] 切片陷阱、& / | 布尔掩码组合筛选、groupby 分组聚合排序、dropna/fillna/drop_duplicates 清洗，并与 Matplotlib 折线图/柱形图实时联动。',
    examWeight: '选考必考 · 数据分析综合题 6~10 分',
    keypoints: [
      'Series 带行索引 index 与值 values；DataFrame 由多个共享行索引的 Series 列组成，df["列"] 返回 Series，df[["列"]] 返回 DataFrame。',
      '切片核心陷阱：df[1:3] 按位置左闭右开（取第 1、2 行），而 df.loc[1:3] 按行标签双闭区间（包含标签 1、2、3 共 3 行）！',
      '复合布尔筛选必须用 &（且）或 |（或），且每个子条件必须加小括号，如 df[(df["类型"] == "PM2.5") & (df["均值"] > 34.6)]，严禁写 Python 关键字 and/or。',
      'groupby("分组列", as_index=False).mean() 保留分组列为普通列；sort_values("列", ascending=False) 降序排列；drop("列", axis=1) 删列、axis=0 删行。',
    ],
  },
  {
    id: 'string_crypto_data',
    subject: 'it',
    subjectLabel: '信息技术',
    book: '必修1 & 选必1《文本与数据分析》',
    title: '字符串处理、加解密与数据分析',
    shortTitle: '字符串与数据',
    summary: '整合子序列分段标记与逆向原地扩容加密、定长滑动分词词频排行、模运算加解密及 Pandas 布尔筛选与折线图统计。',
    examWeight: '高频必考 · 学考核心 + 选考综合',
    keypoints: [
      '定长分词循环起点为 range(len(line) - wlen + 1)，子串为 line[i:i+wlen]。',
      '数组多点插入标记采用“先离线记录分段 segs、再末尾扩容并倒序回填”防止覆盖未读数据。',
      'Pandas 布尔筛选语法为 df[df["列名"] == "值"]，配合 .mean() 与 plt.plot() 完成可视化。',
    ],
  },
  {
    id: 'algorithms',
    subject: 'it',
    subjectLabel: '信息技术',
    book: '必修1 & 选必1',
    title: 'Python 经典算法步进剧场',
    shortTitle: '查找与排序',
    summary: '逐行同步高亮浙江选考标准 Python 代码与数组指针，动态追踪对分查找区间收缩与排序交换轨迹。',
    examWeight: '核心拉分 · 选择与综合题 6~12 分',
    keypoints: [
      '对分查找前提是数据必须有序；中点公式 m = (i + j) // 2，循环条件为 i <= j。',
      '在长度为 n 的有序序列中对分查找，最多比较次数为 ⌊log₂n⌋ + 1 次。',
      '冒泡排序每趟通过相邻元素两两比较交换将最值冒出；选择排序每趟只记录最值下标 k，趟末最多交换 1 次。',
    ],
  },
  {
    id: 'binarytree',
    subject: 'it',
    subjectLabel: '信息技术',
    book: '选必1《数据与数据结构》',
    title: '二叉树构造、划线法与三种遍历',
    shortTitle: '二叉树遍历',
    summary: '自由开关节点构建二叉树，独创“划线法（绕树轮廓一笔画）”动态红笔轨迹演示，秒懂左前、下中、右后遍历规律与顺序存储下标公式。',
    examWeight: '高频必考 · 选择题 4~6 分',
    keypoints: [
      '划线法秒杀口诀：从根节点左侧出发逆时针紧贴树外轮廓画一圈，经过节点左侧记前序、正下方记中序、右侧记后序。',
      '若根节点下标为 0，则节点 i 的左孩子为 2i+1，右孩子为 2i+2，父节点为 (i-1)//2。',
      '任意非空二叉树都满足：叶子节点数 n₀ = 度为2的节点数 n₂ + 1；前/后序与中序结合可唯一还原二叉树。',
    ],
  },
  {
    id: 'recursion_statemachine_tournament',
    subject: 'it',
    subjectLabel: '信息技术',
    book: '选必1《算法思想与建模》',
    title: '递归、状态机与擂台法',
    shortTitle: '递归与状态机',
    summary: '专攻分叉递归调用树计数、递归回溯逆序拼接、擂台法不等式边界推理及物联网传感器连续 k 次防抖状态机。',
    examWeight: '中高频必考 · 每卷稳定 1~2 题',
    keypoints: [
      '递归总调用次数等于递归调用树总节点数（含最外层初次调用）。',
      '擂台法维护全局最大值下标 m 与末次落败位 r，则 r 之后元素必然均 >= a[m] > a[r]。',
      '传感器防抖状态机需同时维护 last、cnt 与 sent，仅当 cnt == k 且 code != sent 时触发发送。',
    ],
  },
  {
    id: 'two_pointers_window_interval',
    subject: 'it',
    subjectLabel: '信息技术',
    book: '选必1《算法与程序进阶》',
    title: '双指针、滑动窗口与区间调度',
    shortTitle: '滑动窗口调度',
    summary: '覆盖 2024–2026 选考压轴与学考大题高频模型：变长/定长滑动窗口、实验室预约动态时间轴冲突检测与贪心活动选择区间图。',
    examWeight: '高频压轴 · 2024-2026 选考大题主力',
    keypoints: [
      '变长滑动窗口双指针均单向移动，长度 n 的序列最坏执行 2n-1 次循环体，复杂度 O(n)。',
      '贪心活动选择按结束时间升序遍历，满足起点 f >= 上一选中终点 t 即入选。',
      '动态时间轴维护 [时间点, 并发占用数]，先插结束点再插开始点以避免下标偏移误判。',
    ],
  },
  {
    id: 'datastructures',
    subject: 'it',
    subjectLabel: '信息技术',
    book: '选必1《数据与数据结构》',
    title: '数组模拟链表六大考点模板、栈与队列',
    shortTitle: '链表栈队列',
    summary: '全覆盖浙江选考链表六大核心题型（有序插入、节点删除、有序去重、相同数据合并计数、有序归并、链表排序）标准 Python 模板与步进动画，兼含自由演练、栈与循环队列。',
    examWeight: '选考压轴 · 综合编程题 8~14 分',
    keypoints: [
      '链表插入节点顺序口诀：“先连后，再断前”（a[k][1] = p，再改前驱 next 指向 k），并注意插在链表头更新 head。',
      '有序去重与相同数据合并计数核心陷阱：合并计数时先累加 a[p][1] += a[nxt][1] 再断链 a[p][2] = a[nxt][2]，且指针 p 绝不能立刻后移，以防漏掉连续 3 个以上相同值！',
      '双有序链表归并采用双指针 p、q 与虚拟表头/尾指针 tail 串接，循环结束后直接拼接未走完的残余链表。',
      '栈遵循“后进先出 (LIFO)”，循环队列常用 (tail + 1) % n == head 判满，tail == head 判空。',
    ],
  },
  {
    id: 'threeview',
    subject: 'gt',
    subjectLabel: '通用技术',
    book: '必修《技术与设计1》',
    title: '3D 正投影与选考三视图（方体 + 圆与圆柱）联动台',
    shortTitle: '三视图投影',
    summary: '覆盖 9 个基础/进阶/选考压轴几何体（贯通方孔、背面暗槽、倒 T 槽，以及法兰圆柱通孔、半圆拱通孔耳座、开槽穿孔圆柱），支持 360° 旋转、补线自测与点画线中心线教学。',
    examWeight: '必考画图大题 · 6~8 分',
    keypoints: [
      '投影规律铁律：主俯长对正、主左高平齐、俯左宽相等（借助 45° 辅助线逐条核对宽度）。',
      '可见轮廓线画粗实线，被实体遮挡的通孔、背槽画细虚线；圆心与对称轴画细点画线。',
      '圆相关标注与切线规则：整圆或 >180° 圆弧标直径 Φ，半圆弧或 ≤180° 圆弧标半径 R；圆弧与直线平滑相切处不画交线。',
    ],
  },
  {
    id: 'mechanics',
    subject: 'gt',
    subjectLabel: '通用技术',
    book: '必修《技术与设计2》',
    title: '机械结构构件受力仿真台',
    shortTitle: '结构与受力',
    summary: '改变外力大小与方向，动态观察连杆、悬臂梁、销轴与转轴的弹性变形，秒懂受拉、受压、弯曲、剪切与扭转。',
    examWeight: '高频必考 · 选择题 4~6 分',
    keypoints: [
      '二力杆（两端铰接、中间不受力且不计自重）只可能受拉或受压，绝不会受弯曲。',
      '铰接处的销轴/铆钉主要受剪切；承受垂直于轴线横向力的悬臂梁主要受弯曲。',
      '外力方向反向时，连杆的受拉与受压状态往往会发生互换。',
    ],
  },
  {
    id: 'control',
    subject: 'gt',
    subjectLabel: '通用技术',
    book: '必修《技术与设计2》',
    title: '开环与闭环控制系统动态仿真',
    shortTitle: '控制系统仿真',
    summary: '实时调节设定值并注入外界干扰信号，通过动态方框图与响应曲线直观对比闭环与开环的抗干扰差异。',
    examWeight: '核心大题 · 6~10 分',
    keypoints: [
      '闭环控制核心特征：具备检测装置和反馈通道，输出量反向参与控制过程，能够克服干扰。',
      '开环控制没有反馈回路，输入量单向决定输出量，无法自动修正外界干扰带来的偏差。',
      '干扰因素一定是“除输入量之外、引起被控量变化的各种因素”，输入量改变本身不是干扰！',
    ],
  },
  {
    id: 'electronics',
    subject: 'gt',
    subjectLabel: '通用技术',
    book: '选必1《电子控制技术》',
    title: '二极管、NPN/PNP 三极管与复杂电路电流/电平分析',
    shortTitle: '二极管与三极管',
    summary: '一站式攻克电子控制压轴难点：二极管单向导电与钳位、NPN/PNP 结构与三态曲线、复杂多级电路动态电流走向与高低电平探针推理及继电器实战。',
    examWeight: '通用技术压轴大题 · 8~12 分',
    keypoints: [
      '普通硅二极管正向导通压降约 0.7V，LED 约 1.8~2.2V；稳压二极管必须“反向接入”并串联限流电阻。',
      'NPN 管箭头向外、高电位导通（电流由 B/C 流入，经 E 流向 GND）；PNP 管箭头向内、低电位导通（电流由 +Vcc 经 E 流入，从 B/C 流出）。',
      '三极管三态口诀：截止（两结反偏，C-E 断开）、放大（发正集反，Ic=βIb）、饱和（两结正偏，C-E 近似短路，|Vce|≈0.2V）。',
      '复杂电路判电平与电流走向：先找 +Vcc→GND 导通路径，再判二极管钳位与前级 NPN(高入低出)/后级 PNP(低入高出)电位传递。',
    ],
  },
  {
    id: 'logic',
    subject: 'gt',
    subjectLabel: '通用技术',
    book: '选必1《电子控制技术》',
    title: 'NE555 零基础解剖、双阈值控制与数字逻辑门',
    shortTitle: '逻辑门与555',
    summary: '从零拆解 NE555 芯片（三个 5kΩ 分压电阻、8 个引脚功能与内部结构）、动态演练 555 上下限区间保持控制，并交互验证常见数字逻辑门。',
    examWeight: '选考高频压轴 · 6~10 分',
    keypoints: [
      '555 芯片内部由三个 5kΩ 电阻串联分出 2/3 Vcc（6 脚上限）与 1/3 Vcc（2 脚下限）两个基准电压，配合比较器与触发器构成区间开关。',
      '浙江选考 555 铁律：4 脚为低电平强制复位（接 0V 时 3 脚强制输出 0）；6 脚>2/3 且 2 脚>1/3 时 3 脚出 0 且 7 脚导通接地；2 脚<1/3 时 3 脚出 1 且 7 脚悬空；介于两者之间保持原态。',
      '与非门两输入端短接（或一端接高电平 1）可等效为非门；区间控制可有效防止执行器在临界点附近频繁启停。',
    ],
  },
];
