# 白医生秒哒项目提示词

下面内容是给秒哒 AI 使用的项目提示词。

已移除旧版本地硬件、NanoPi、PyQt、打印机、语音板端等信息。
本提示词只保留秒哒项目需要的 Web 应用需求。

---

## 一、推荐完整版提示词

```text
请帮我生成一个“白医生中医 AI 助手”Web 应用，使用 React + TypeScript + Vite 技术栈，要求桌面端和手机端都能正常访问和使用，界面响应式，整体风格专业、可信、适合医疗健康场景。

这个系统的核心流程是：
1. 用户登录/注册
2. 用户填写基础问卷
3. 用户上传舌象图片，调用舌诊插件/API分析
4. 系统拿到“问卷结果 + 舌诊结果”后，再进入 AI 问诊
5. 系统结合现有中医中药数据库与知识库进行 RAG 检索
6. AI 根据问卷、舌诊、知识库证据生成问诊内容和调理建议
7. 最终生成完整问诊记录，并支持查看历史记录

一、请生成的页面
1. 登录页 `/login`
     - 支持手机号/邮箱 + 密码登录
     - 支持注册入口
     - 登录成功后跳转首页

2. 首页 `/`
     - 顶部显示品牌名称“白医生中医 AI 助手”
     - 显示“开始新问诊”主按钮
     - 显示最近历史记录
     - 显示用户信息摘要

3. 问卷页 `/intake`
     - 采用分步表单
     - 采集字段至少包括：性别、年龄、身高体重、睡眠、食欲、口干、畏寒、出汗、情绪、疲劳、大便、小便
     - 每道题有明确选项，支持单选和评分
     - 页面底部有“下一步”“上一步”“保存继续”按钮

4. 舌诊页 `/tongue`
     - 支持图片上传
     - 手机端优先支持拍照/相册选择
     - 上传后将图片转换为 base64，调用舌诊接口
     - 显示主诊断体质、舌象特征、置信度、推理耗时

5. AI问诊页 `/consult`
     - 做成聊天式界面
     - 进入页面时自动把“问卷摘要 + 舌诊结果 + 知识库检索结果”作为上下文传给 AI
     - AI 继续追问用户症状和生活习惯
     - 支持多轮对话

6. 结果页 `/report`
     - 汇总展示：基础信息、问卷摘要、舌诊结果、知识库证据、AI 问诊摘要、最终建议
     - 页面支持“保存记录”“返回首页”“查看历史”

7. 历史记录页 `/history`
     - 列表显示历史问诊
     - 每条记录展示时间、主体质、图片缩略图、摘要
     - 支持搜索、按日期筛选、按体质筛选

8. 记录详情页 `/history/:id`
     - 展示某次完整问诊记录

9. 个人中心页 `/profile`
     - 展示账号信息
     - 展示总问诊次数、最近问诊时间

二、已有接口与知识库对接

1. 舌诊接口

POST https://shejian-gndyhxdwfmg3fxb3.eastasia-01.azurewebsites.net/predict_base64
Content-Type: application/json

请求体：
{
    "image_base64": "base64字符串"
}

返回示例：
{
    "detected_count": 1,
    "detections": [
        {
            "class": 9,
            "name": "白苔舌",
            "confidence": 0.7558,
            "box": [131, 102, 466, 360]
        }
    ],
    "constitution": {
        "primary": "阳虚质",
        "scores": {
            "平和质": 20.0,
            "气虚质": 25.0,
            "阳虚质": 30.0
        }
    },
    "inference_ms": 492.89
}

2. 我已经有现成的中医中药知识库数据库，请在项目设计里明确保留它的接入能力。

数据库信息：
- 数据库类型：SQLite
- 数据库文件：knowledge/tcm_knowledge.db
- 已有内容：中药材、药食同源方案、症状映射、体质规则、中医经典、FTS全文索引

3. 请把系统设计成支持下面这些能力：
- 根据问卷结果和舌诊结果推断体质倾向
- 根据体质、症状、舌象特征检索知识库
- 把知识库结果作为 AI 问诊与生成建议的依据
- 显示药食同源建议、经典引用和体质解释

4. 如果秒哒里已经配置好了插件，请优先通过插件调用；如果没有插件封装，则直接封装 HTTP API 调用。

三、AI问诊与知识库要求

1. AI问诊流程必须是：
     - 先获取问卷信息
     - 再获取舌诊结果
     - 然后整理为结构化上下文
     - 调用知识库检索相关体质规则、药食同源建议和经典依据
     - 再把“问卷摘要 + 舌诊结果 + 知识库证据”传给 AI 进行问诊和生成建议

2. AI 的回答风格要求：
     - 专业、谨慎、偏中医健康管理场景
     - 可以解释体质倾向
     - 可以引用知识库中的中医经典和药食同源建议
     - 不要生成危险医疗承诺
     - 不要直接代替医生处方

3. 请在代码结构中增加知识库和 AI 问诊相关模块，至少预留这些能力：
     - knowledge search API
     - consultation API
     - visit record storage API
     - RAG context formatter

4. 请为以下接口预留前后端契约：
     - POST /api/auth/login
     - POST /api/auth/register
     - POST /api/tongue/analyze
     - POST /api/questionnaire/submit
     - POST /api/consult/start
     - POST /api/consult/message
     - GET /api/history
     - GET /api/history/:id
     - POST /api/knowledge/search

四、技术要求

1. 使用 React + TypeScript + Vite
2. 使用 React Router
3. 使用 Zustand 或 Context 进行状态管理
4. API 请求单独封装
5. 项目要适配桌面端与手机端
6. 所有页面都要有加载态、空态、错误态
7. 所有表单都需要基础校验

五、建议的数据类型

请在前端中定义 TypeScript 类型：

1. User
- id
- name
- phone
- avatar
- createdAt

2. QuestionnaireAnswer
- questionId
- questionText
- value
- label

3. TongueDetection
- class
- name
- confidence
- box

4. TongueResult
- detected_count
- detections
- constitution
- inference_ms

5. KnowledgeEvidence
- id
- title
- content
- source
- category

6. ConsultationMessage
- id
- role: 'user' | 'assistant' | 'system'
- content
- createdAt

7. VisitRecord
- id
- userId
- createdAt
- questionnaireAnswers
- questionnaireSummary
- tongueImageUrl
- tongueResult
- knowledgeEvidence
- consultationMessages
- aiSummary
- finalConstitution
- finalAdvice

六、建议的代码结构

请生成如下目录结构：

src/
    api/
        auth.ts
        tongue.ts
        consultation.ts
        knowledge.ts
        history.ts
    components/
        layout/
        forms/
        tongue/
        consult/
        history/
        knowledge/
    pages/
        LoginPage.tsx
        HomePage.tsx
        IntakePage.tsx
        TonguePage.tsx
        ConsultPage.tsx
        ReportPage.tsx
        HistoryPage.tsx
        HistoryDetailPage.tsx
        ProfilePage.tsx
    store/
        authStore.ts
        visitStore.ts
    types/
        auth.ts
        diagnosis.ts
        knowledge.ts
        visit.ts
    mock/
        mockAuth.ts
        mockHistory.ts
        mockConsult.ts
        mockKnowledge.ts
    utils/
        image.ts
        format.ts
    router/
        index.tsx
    App.tsx
    main.tsx

七、实现细节要求

1. 登录/注册如果没有真实后端，先用 mock 数据实现，并预留后续接真实接口的位置
2. 历史记录先支持 mock 数据或 localStorage 保存，代码结构上要方便后续接数据库
3. 上传图片后自动转 base64，再请求舌诊接口
4. 问卷页完成后，把问卷结果摘要传递给 AI问诊页
5. 舌诊结果与问卷结果一起作为 AI问诊页面的上下文
6. 知识库检索结果需要在 AI问诊页和结果页中可见
7. 结果页把问卷、舌诊、知识库、AI问诊四部分合并展示
8. 所有页面都要考虑移动端点击区域、滚动体验和底部安全区

八、视觉要求

1. 桌面端风格像专业医疗工作台
2. 手机端风格像轻问诊小程序
3. 首页突出“开始新问诊”
4. 历史记录页信息层级清晰
5. AI 问诊页像专业问诊聊天窗口，不要娱乐化

九、输出要求

1. 直接输出完整可运行的 React + Vite 项目代码
2. 包含 package.json、路由、页面、组件、状态管理、API 封装、类型定义
3. 即使登录、历史记录、AI 问诊和知识库接口暂时没有真实后端，也要先保证页面和前端逻辑完整可运行
4. 同时输出后端接口契约说明，方便后续对接真实认证、知识库和数据库
5. 不要只写思路，请直接生成代码
```

---

## 二、短版秒哒提示词

```text
帮我生成一个“白医生中医 AI 助手”前端应用，使用 React + TypeScript + Vite，要求电脑和手机都能访问。

系统流程是：登录/注册 -> 填写基础问卷 -> 上传舌象图片并调用舌诊接口 -> 检索中医知识库 -> AI问诊 -> 生成结果 -> 保存历史记录。

请生成这些页面：登录页、首页、问卷页、舌诊页、AI问诊页、结果页、历史记录页、个人中心页。

舌诊接口：
POST https://shejian-gndyhxdwfmg3fxb3.eastasia-01.azurewebsites.net/predict_base64
请求体：{ image_base64: string }

我已有 SQLite 知识库文件 knowledge/tcm_knowledge.db，里面有中药材、药食同源、体质规则、症状映射和经典文本。请在系统设计里保留知识库检索和 RAG 上下文组装能力，并让 AI 问诊基于问卷、舌诊和知识库结果生成内容。

要求：
- 图片上传后自动转 base64
- 展示舌象特征、体质结论、推理耗时
- 问卷结果、舌诊结果、知识库结果一起进入 AI问诊页面
- 登录和历史记录先支持 mock 数据
- 页面响应式，移动端友好

请直接输出完整项目代码，不要只写思路。
```

---

## 三、使用说明

如果你要交给秒哒：

1. 优先使用“推荐完整版提示词”
2. 如果秒哒上下文长度不够，再退回“短版秒哒提示词”
3. 如果你还会把数据库和参考代码一起交给下一个程序员，可以同时附上：
     - knowledge/tcm_knowledge.db
     - knowledge_base.py
     - prompt_builder.py
     - consult_manager.py
     - bailian_api.py
# "白医生"中医AI助手 — 完整开发提示词

## 一、项目概述

开发一个运行在**NanoPi M5 (RK3576, 4GB RAM, 6TOPS NPU)** 上的中医AI助手系统，采用**PyQt5 GUI**框架，集成**本地语音交互**（Vosk STT + Piper TTS）、**阿里云百炼大模型API**、**本地舌诊YOLO模型**、**SQLite知识库RAG**、**热敏打印报告**功能。

参考**智慧岐黄(SMITCM)**的问诊流程：体质辨识问卷 → 多轮AI问诊 → 用药参考RAG → 健康档案管理。

---

## 二、硬件环境

| 组件 | 规格 | 接口 | 备注 |
|------|------|------|------|
| 开发板 | NanoPi M5 (RK3576) | — | 4GB LPDDR5, 6TOPS NPU |
| 触摸屏 | 7寸电容触摸屏 | USB-A (通过USB Hub) | 1024×600分辨率 |
| 摄像头 | 1080P USB免驱 | USB-A (直连) | 舌诊采集 |
| 麦克风 | USB麦克风 | USB Hub | 语音输入 |
| 扬声器 | 3.5mm外接扬声器 | 3.5mm音频口 | 语音播报 |
| 热敏打印机 | 58mm, TTL串口 | UART2 | 打印报告 |
| 存储 | MicroSD 64GB | SD卡槽 | 系统和数据 |
| 网络 | WiFi | 板载 | 调用阿里云API |

**USB分配方案**（2个USB-A口）：
- USB-A1: 1080P摄像头（直连，保带宽，带麦克风）
- USB-A2: USB Hub 1拖3 → 7寸触摸屏供电和触摸  + 预留

**UART2分配**：
- TX/RX → 热敏打印机TTL串口
- 波特率: 9600
设备没有到，先预留代码位置
---

## 三、软件架构

参考**Jarvis项目**的Agent分层架构模式，实现以下代码结构：

```
bai_doctor/
├── main.py                          ← 主入口，初始化所有模块
├── gui/
│   ├── main_window.py               ← PyQt5主窗口（7寸屏布局）
│   ├── tongue_view.py               ← 舌诊采集界面
│   ├── chat_view.py                 ← 对话界面（类似智慧岐黄）
│   ├── radar_widget.py              ← 体质雷达图控件
│   ├── report_preview.py            ← 报告预览界面
│   └── assets/                      ← QSS样式、图标、音效
│
├── voice/
│   ├── stt_engine.py                ← Vosk语音识别引擎
│   ├── tts_engine.py                ← Piper语音合成引擎
│   ├── wake_word.py                 ← 唤醒词检测（Porcupine）
│   ├── vad_detector.py              ← 语音活动检测
│   └── audio_player.py              ← 音频播放管理
│
├── diagnosis/
│   ├── tongue_agent.py              ← 舌诊Agent（YOLOv8 RKNN）
│   ├── constitution_fusion.py       ← 舌面合参融合算法
│   └── color_correction.py          ← 无暗箱颜色校正
│
├── consultation/
│   ├── consult_manager.py           ← 问诊管理器（参考智慧岐黄流程）
│   ├── bailian_api.py              ← 阿里云百炼API封装
│   ├── prompt_builder.py           ← Prompt构建（含RAG上下文）
│   └── dialogue_state.py           ← 对话状态机
│
├── knowledge/
│   ├── knowledge_base.py            ← 知识库管理（SQLite FTS5）
│   ├── rag_retriever.py             ← RAG检索引擎
│   ├── herb_importer.py             ← 药材数据导入（岐黄问答）
│   ├── classic_importer.py          ← 经典文本导入（TCM-Sage）
│   └── tcm_knowledge.db             ← SQLite数据库（运行时生成）
│
├── report/
│   ├── report_generator.py          ← 报告生成器
│   └── printer_driver.py            ← 热敏打印机驱动（UART2）
│
├── user/
│   ├── user_profile.py              ← 用户档案管理
│   └── history_manager.py           ← 诊断历史管理
│
├── config.py                        ← 全局配置
├── requirements.txt                 ← 依赖清单
└── data/                            ← 数据文件
    ├── vosk-model-small-cn-0.22/    ← Vosk中文模型
    ├── piper-zh-huayan/             ← Piper中文TTS模型
    ├── best.rknn                    ← YOLOv8舌诊RKNN模型
    ├── wake_word_baiyisheng.ppn    ← 唤醒词模型
    └── knowledge/                   ← 知识库源数据
```

---

## 四、核心模块详细设计

### 4.1 语音引擎模块 (voice/)

#### 4.1.1 Vosk STT (stt_engine.py)

```python
class VoskSTT:
    """
    Vosk本地语音识别引擎
    - 模型: vosk-model-small-cn-0.22 (~50MB)
    - 采样率: 16kHz
    - 识别延迟: < 500ms (5秒语音)
    """
    
    def __init__(self, model_path: str, sample_rate: int = 16000):
        """加载Vosk模型"""
        pass
    
    def recognize_stream(self, audio_stream) -> str:
        """
        实时流式识别
        :param audio_stream: 音频流生成器 (bytes)
        :return: 识别文本
        """
        pass
    
    def recognize_file(self, wav_path: str) -> str:
        """识别WAV文件"""
        pass
    
    def partial_result(self) -> str:
        """获取中间识别结果（用于实时显示）"""
        pass
```

#### 4.1.2 Piper TTS (tts_engine.py)

```python
class PiperTTS:
    """
    Piper本地语音合成引擎
    - 模型: zh_CN-huayan-medium (~60MB) 或 zh_CN-huayan-x_low (~20MB)
    - 合成延迟: < 200ms (50字文本)
    - 输出: WAV文件，通过aplay播放
    """
    
    def __init__(self, model_path: str, config_path: str):
        """加载Piper模型"""
        pass
    
    def synthesize(self, text: str, output_path: str = "/tmp/tts_output.wav"):
        """
        文字转语音
        :param text: 要合成的文字（中文）
        :param output_path: 输出WAV路径
        :return: 音频文件路径
        """
        pass
    
    def speak(self, text: str):
        """
        直接播报文字（合成+播放一体化）
        :param text: 要播报的文字
        """
        pass
    
    def speak_async(self, text: str):
        """异步播报（不阻塞主线程）"""
        pass
```

#### 4.1.3 唤醒词检测 (wake_word.py)

```python
class WakeWordDetector:
    """
    Porcupine唤醒词检测
    - 唤醒词: "白医生"
    - 模型文件: wake_word_baiyisheng.ppn
    - Access Key: 从Picovoice Console获取（免费额度够用）
    """
    
    def __init__(self, keyword_path: str, access_key: str):
        pass
    
    def process(self, pcm_frame: bytes) -> bool:
        """
        处理一帧音频，检测是否触发唤醒词
        :param pcm_frame: 16bit PCM音频帧
        :return: True = 检测到唤醒词
        """
        pass
    
    def frame_length(self) -> int:
        """返回每帧需要的采样点数"""
        pass
```

#### 4.1.4 VAD检测 (vad_detector.py)

```python
class VADDetector:
    """
    语音活动检测（音量阈值法，轻量实现）
    功能: 检测用户是否说完话（静音判定）
    """
    
    def __init__(self, sample_rate: int = 16000, 
                 silence_threshold: int = 500,  # 音量阈值
                 silence_duration: float = 1.5): # 静音持续时间(秒)
        pass
    
    def is_speaking(self, pcm_frame: np.ndarray) -> bool:
        """
        判断当前是否有语音活动
        :param pcm_frame: 音频帧 (numpy int16数组)
        :return: True = 有语音
        """
        pass
    
    def wait_for_silence(self, audio_stream) -> bytes:
        """
        等待语音结束（静音1.5秒），返回完整音频数据
        :param audio_stream: 音频输入流
        :return: 完整的语音PCM数据
        """
        pass
```

#### 4.1.5 语音管理器整合

```python
class VoiceManager(QObject):
    """
    语音交互管理器 — 整合STT+TTS+唤醒词+VAD
    参考Jarvis项目的音频管理架构
    """
    
    # PyQt5信号
    wake_word_detected = pyqtSignal()           # 检测到唤醒词
    speech_started = pyqtSignal()               # 开始说话
    speech_recognized = pyqtSignal(str)         # 语音识别完成
    speech_partial = pyqtSignal(str)            # 识别中间结果
    tts_started = pyqtSignal()                  # 开始播报
    tts_finished = pyqtSignal()                 # 播报完成
    error_occurred = pyqtSignal(str)            # 错误
    
    def __init__(self, config: Config):
        super().__init__()
        self.wake_detector = WakeWordDetector(config.wake_word_path, config.picovoice_key)
        self.vad = VADDetector()
        self.stt = VoskSTT(config.vosk_model_path)
        self.tts = PiperTTS(config.piper_model_path, config.piper_config_path)
        self.is_listening = False
        self.should_stop = False
    
    def start_wake_word_listener(self):
        """启动唤醒词监听（后台线程，持续运行）"""
        pass
    
    def listen_for_command(self, timeout: float = 10.0) -> str:
        """
        监听用户指令（唤醒后调用）
        流程: VAD检测语音开始 → 持续采集 → VAD检测静音结束 → STT识别
        :param timeout: 超时时间（秒）
        :return: 识别文本，超时返回空字符串
        """
        pass
    
    def speak(self, text: str, interruptible: bool = True):
        """
        播报文字
        :param text: 要播报的文字
        :param interruptible: 是否允许被打断（用户说话时停止播报）
        """
        pass
    
    def stop_all(self):
        """停止所有语音活动"""
        pass
```

---

### 4.2 诊断模块 (diagnosis/)

#### 4.2.1 舌诊Agent (tongue_agent.py)

```python
class TongueAgent:
    """
    舌诊Agent — 本地YOLOv8 RKNN推理
    功能: 舌象检测 → 21种特征分类 → 体质映射
    """
    
    def __init__(self, model_path: str = "models/best.rknn"):
        """加载RKNN模型到NPU"""
        pass
    
    def detect_tongue(self, frame: np.ndarray) -> dict:
        """
        检测舌象
        :param frame: BGR图像 (numpy array)
        :return: {
            'detected': bool,
            'box': [x1, y1, x2, y2],
            'confidence': float,
            'features': [
                {'name': '齿痕舌', 'confidence': 0.92},
                ...
            ]
        }
        """
        pass
    
    def auto_capture(self, camera_id: int = 0) -> dict:
        """
        自动采集舌象（参考之前设计的自动拍照方案）
        流程: 打开摄像头 → YOLO实时检测 → 稳定检测 → 倒计时 → 拍照
        :param camera_id: 摄像头ID
        :return: 诊断结果字典
        """
        pass
    
    def diagnose(self, image: np.ndarray) -> dict:
        """
        完整舌诊流程
        :param image: 舌象图片
        :return: {
            'tongue_features': [...],
            'constitution': '痰湿质',
            'confidence': 0.85,
            'image_path': '/tmp/tongue_xxx.jpg'
        }
        """
        pass
```

---

### 4.3 问诊模块 (consultation/) — 参考智慧岐黄流程

#### 4.3.1 问诊状态机 (dialogue_state.py)

参考智慧岐黄的问诊流程，设计以下状态：

```python
from enum import Enum, auto

class DialogueState(Enum):
    """问诊对话状态（参考智慧岐黄）"""
    
    # 1. 建档阶段
    USER_REGISTRATION = auto()      # 用户建档（首次使用）
    
    # 2. 体质辨识问卷（参考智慧岐黄的问卷设计）
    CONSTITUTION_QUIZ = auto()      # 9种体质问卷（60题）
    QUIZ_ANALYZING = auto()         # 问卷分析中
    
    # 3. 四诊信息采集
    TONGUE_DIAGNOSIS = auto()       # 舌诊采集
    FACE_DIAGNOSIS = auto()         # 面诊采集
    QUESTION_COLLECT = auto()       # 症状询问
    
    # 4. AI多轮问诊
    AI_CONSULTING = auto()          # AI主动问诊
    AI_WAITING_USER = auto()        # 等待用户回答
    AI_THINKING = auto()            # AI推理中
    AI_ANSWERING = auto()           # AI回答中
    
    # 5. 用药参考RAG
    MEDICINE_RETRIEVAL = auto()     # 检索药食方案
    
    # 6. 报告与打印
    REPORT_GENERATING = auto()      # 生成报告
    REPORT_PRINTING = auto()        # 打印报告
    
    # 7. 健康档案
    ARCHIVE_SAVING = auto()         # 保存档案
    HISTORY_SHOWING = auto()        # 显示历史


class ConsultationStateMachine:
    """
    问诊状态机 — 管理完整的问诊流程
    参考智慧岐黄: 问卷 → 四诊 → 多轮问诊 → RAG → 档案
    """
    
    def __init__(self):
        self.state = DialogueState.USER_REGISTRATION
        self.quiz_answers = []          # 问卷答案
        self.tongue_result = None       # 舌诊结果
        self.face_result = None         # 面诊结果
        self.symptoms = []              # 用户症状列表
        self.dialogue_history = []      # 对话历史
        self.constitution = None        # 最终体质判定
    
    def transition(self, event: str):
        """
        状态转换
        事件: 'quiz_completed', 'tongue_done', 'user_spoke', 'rag_done', etc.
        """
        pass
```

#### 4.3.2 问诊管理器 (consult_manager.py)

```python
class ConsultationManager(QObject):
    """
    问诊管理器 — 核心调度
    整合: 问卷 → 舌诊 → 面诊 → AI问诊 → RAG → 报告 → 打印
    参考智慧岐黄的完整问诊流程设计
    """
    
    # PyQt5信号
    state_changed = pyqtSignal(str)           # 状态变化通知GUI
    quiz_question_ready = pyqtSignal(str)      # 问卷题目就绪
    tongue_prompt = pyqtSignal(str)            # 舌诊提示
    ai_question_ready = pyqtSignal(str)        # AI问诊问题就绪
    ai_answer_stream = pyqtSignal(str)         # AI回答流式输出
    rag_result_ready = pyqtSignal(list)        # RAG检索结果
    report_ready = pyqtSignal(str)             # 报告生成完成
    print_complete = pyqtSignal()              # 打印完成
    
    def __init__(self, voice_manager: VoiceManager,
                 tongue_agent: TongueAgent,
                 knowledge_base: KnowledgeBase,
                 bailian_api: BailianAPI):
        super().__init__()
        self.voice = voice_manager
        self.tongue = tongue_agent
        self.kb = knowledge_base
        self.api = bailian_api
        self.state_machine = ConsultationStateMachine()
    
    # ========== 流程1: 体质辨识问卷（参考智慧岐黄）==========
    def start_constitution_quiz(self) -> str:
        """
        启动体质辨识问卷
        参考《中医体质分类与判定》标准，60道题目
        返回第一题
        """
        pass
    
    def answer_quiz_question(self, answer: int) -> str:
        """
        回答一题，返回下一题或分析结果
        :param answer: 0=没有, 1=偶尔, 2=有时, 3=经常, 4=总是
        :return: 下一题文本 或 "分析完成"
        """
        pass
    
    def analyze_quiz(self) -> dict:
        """
        分析问卷结果，返回体质判定
        计分规则参考王琦教授《中医体质学》
        """
        pass
    
    # ========== 流程2: 四诊信息采集 ==========
    def start_tongue_diagnosis(self):
        """
        启动舌诊采集
        流程: 语音引导 → 自动拍照 → YOLO推理 → 面诊分析 → 融合
        """
        pass
    
    def start_symptom_collection(self):
        """
        症状收集（语音问诊）
        语音播报: "请问您有哪些不适？" → 听取用户回答
        """
        pass
    
    # ========== 流程3: AI多轮问诊（核心）==========
    def start_ai_consultation(self, tongue_result: dict, symptoms: list):
        """
        启动AI多轮问诊
        参考智慧岐黄的多轮对话设计
        
        流程:
        1. 构建系统Prompt（中医白医生角色）
        2. 拼接舌诊结果+症状+RAG知识
        3. 调用qwen-turbo生成追问问题
        4. 语音播报追问 → 听取回答 → 循环3轮
        5. 生成综合判定
        
        :param tongue_result: 舌诊结果
        :param symptoms: 用户症状列表
        """
        pass
    
    def _build_consult_prompt(self, tongue_result: dict, 
                               symptoms: list, 
                               dialogue_history: list) -> list:
        """
        构建带RAG上下文的Prompt
        
        1. 检索知识库: 根据体质检索药食方案
        2. 检索经典: 根据症状关键词搜索《黄帝内经》等
        3. 拼接成messages列表
        
        :return: messages列表（OpenAI格式）
        """
        pass
    
    # ========== 流程4: 用药参考RAG ==========
    def retrieve_medicine_reference(self, constitution: str, 
                                     symptoms: list) -> list:
        """
        RAG检索药食同源方案
        参考智慧岐黄的用药参考设计
        
        :param constitution: 体质类型
        :param symptoms: 症状列表
        :return: 方案列表 [{name, ingredients, effect, source}]
        """
        pass
    
    # ========== 流程5: 报告与打印 ==========
    def generate_full_report(self) -> str:
        """
        生成完整体质辨识报告（文本格式）
        包含: 舌诊结果、面诊结果、体质判定、AI问诊摘要、药食方案
        """
        pass
    
    def print_report(self, report_text: str):
        """
        发送报告到热敏打印机
        调用printer_driver.py通过UART2打印
        """
        pass
    
    # ========== 流程6: 健康档案 ==========
    def save_to_archive(self, user_id: str, diagnosis: dict):
        """保存诊断记录到用户档案"""
        pass
    
    def show_history_chart(self, user_id: str):
        """显示体质变化趋势图"""
        pass
```

#### 4.3.3 Prompt构建器 (prompt_builder.py)

```python
class PromptBuilder:
    """
    Prompt构建器 — 为阿里云百炼API构建带RAG上下文的Prompt
    """
    
    SYSTEM_PROMPT = """你是"白医生"，一位资深的中医体质辨识专家。

你的职责：
1. 根据患者的舌诊结果、面诊结果和症状描述，进行精准的体质辨识
2. 通过多轮问诊深入了解患者状况
3. 提供个性化的药食同源调理方案
4. 引用中医经典理论增强回答的权威性

约束：
- 所有建议必须基于已检索到的知识库内容
- 不编造药材或方剂
- 语气亲切专业，像耐心的老中医
- 回答控制在200字以内"""

    @staticmethod
    def build_consult_prompt(tongue_result: dict, 
                             face_result: dict,
                             symptoms: list,
                             rag_context: str,
                             dialogue_history: list) -> list:
        """
        构建完整的问诊Prompt
        
        结构:
        1. system: 角色定义
        2. system: 舌诊结果
        3. system: 面诊结果  
        4. system: RAG检索到的知识
        5. user: 用户症状
        6. assistant/user: 对话历史
        """
        messages = [
            {"role": "system", "content": PromptBuilder.SYSTEM_PROMPT},
            {"role": "system", "content": f"舌诊结果：{json.dumps(tongue_result)}"},
            {"role": "system", "content": f"面诊结果：{json.dumps(face_result)}"},
            {"role": "system", "content": f"相关知识：{rag_context}"},
        ]
        
        for turn in dialogue_history:
            messages.append(turn)
            
        messages.append({"role": "user", 
                        "content": f"症状：{'、'.join(symptoms)}。请分析体质并给出调理建议。"})
        
        return messages
```

#### 4.3.4 阿里云百炼API封装 (bailian_api.py)

```python
class BailianAPI:
    """
    阿里云百炼API封装
    - 模型: qwen-turbo（文本对话）
    - 可选: qwen-vl-plus（舌诊图像二次分析）
    - 支持流式输出
    - 网络异常自动降级
    """
    
    def __init__(self, api_key: str = None):
        """
        api_key从环境变量 DASHSCOPE_API_KEY 读取
        """
        self.api_key = api_key or os.environ.get('DASHSCOPE_API_KEY')
        self.text_url = "https://dashscope.aliyuncs.com/api/v1/services/aigc/text-generation/generation"
        self.vl_url = "https://dashscope.aliyuncs.com/api/v1/services/aigc/multimodal-generation/generation"
        self.network_ok = True
    
    def chat(self, messages: list, stream: bool = True, 
             model: str = "qwen-turbo") -> str:
        """
        调用文本对话模型
        :param messages: OpenAI格式的消息列表
        :param stream: 是否流式输出
        :param model: 模型名称
        :return: AI回答文本（流式返回生成器，非流式返回字符串）
        """
        pass
    
    def analyze_image(self, image_path: str, 
                      question: str = "请分析这张舌诊图片") -> str:
        """
        调用视觉模型分析舌诊图片（可选功能）
        :param image_path: 图片路径
        :param question: 询问内容
        :return: 分析结果
        """
        pass
    
    def check_network(self) -> bool:
        """检查网络连接和API可用性"""
        pass
```

---

### 4.4 知识库模块 (knowledge/)

#### 4.4.1 知识库管理 (knowledge_base.py)

```python
class KnowledgeBase:
    """
    SQLite知识库管理 — FTS5全文搜索
    数据来源: 岐黄问答 + TCM-Sage
    """
    
    def __init__(self, db_path: str = "data/knowledge/tcm_knowledge.db"):
        self.conn = sqlite3.connect(db_path)
        self._ensure_tables()
    
    def query_food_therapy(self, constitution: str, 
                           category: str = None, top_k: int = 3) -> list:
        """查询药食同源方案"""
        pass
    
    def search_classics(self, keyword: str, top_k: int = 3) -> list:
        """FTS全文搜索中医经典"""
        pass
    
    def search_herbs(self, query: str, top_k: int = 3) -> list:
        """搜索中药材"""
        pass
    
    def rag_context_for_prompt(self, constitution: str, 
                                symptoms: list) -> str:
        """
        为Prompt构建RAG上下文
        返回可直接拼接到Prompt的文本
        """
        pass
    
    def get_offline_response(self, constitution: str) -> str:
        """离线模式获取预设回复"""
        pass
```

#### 4.4.2 RAG检索引擎 (rag_retriever.py)

```python
class RAGRetriever:
    """
    RAG检索引擎 — 多路召回+排序
    
    检索策略:
    1. 精确匹配: 体质类型 → 直接查food_therapy表
    2. FTS全文: 症状关键词 → 查classics_fts/herbs_fts
    3. 模糊匹配: 食材名 → 查herbs表
    """
    
    def retrieve(self, constitution: str, symptoms: list, 
                 top_k: int = 5) -> dict:
        """
        多路召回检索
        :return: {
            'food_therapy': [...],   # 药食方案
            'classics': [...],       # 经典引用
            'herbs': [...]           # 药材信息
        }
        """
        pass
    
    def format_for_prompt(self, results: dict) -> str:
        """将检索结果格式化为Prompt文本"""
        pass
```

---

### 4.5 打印模块 (report/)

#### 4.5.1 报告生成器 (report_generator.py)

```python
class ReportGenerator:
    """
    体质辨识报告生成器
    生成58mm热敏打印机能打印的文本格式
    """
    
    PRINTER_WIDTH = 32  # 58mm纸宽，约32个汉字
    
    def generate(self, diagnosis: dict) -> str:
        """
        生成完整报告
        :param diagnosis: 完整诊断数据字典
        :return: 格式化文本（可直接打印）
        """
        pass
    
    def generate_mini(self, diagnosis: dict) -> str:
        """生成精简版（小票式）"""
        pass
```

#### 4.5.2 热敏打印机驱动 (printer_driver.py)

```python
class ThermalPrinter:
    """
    58mm热敏打印机驱动 — UART2串口通信
    
    接线:
    NanoPi M5 UART2_TX  → 打印机RX
    NanoPi M5 UART2_RX  → 打印机TX
    NanoPi M5 GND       → 打印机GND
    NanoPi M5 5V        → 打印机VCC (如果打印机需5V供电)
    """
    
    def __init__(self, port: str = "/dev/ttyS2", baudrate: int = 9600):
        """
        打开串口
        :param port: UART2设备路径
        :param baudrate: 波特率
        """
        pass
    
    def print_text(self, text: str):
        """
        打印文本
        :param text: UTF-8编码文本
        """
        pass
    
    def print_report(self, report_text: str):
        """
        打印完整报告
        自动处理: 居中对齐标题、加粗、走纸、切纸
        """
        pass
    
    def cut_paper(self):
        """切纸指令"""
        pass
    
    def feed_lines(self, n: int = 3):
        """走纸n行"""
        pass
    
    def close(self):
        """关闭串口"""
        pass
```

---

### 4.6 GUI模块 (gui/)

#### 4.6.1 主窗口 (main_window.py)

```python
class MainWindow(QMainWindow):
    """
    主窗口 — 7寸屏 (1024×600) 布局
    
    布局参考智慧岐黄的界面设计：
    - 顶部: 标题栏 + 状态显示
    - 左侧: 摄像头预览 / 舌诊画面
    - 右侧: 对话区域 / 状态显示
    - 底部: 功能按钮
    """
    
    def __init__(self, voice_manager: VoiceManager,
                 consult_manager: ConsultationManager):
        super().__init__()
        self.setWindowTitle("白医生 - 中医AI体质辨识")
        self.setGeometry(0, 0, 1024, 600)
        self.setStyleSheet(self._load_styles())
        
        self._setup_ui()
    
    def _setup_ui(self):
        """
        设置界面布局
        
        区域划分:
        ┌──────────────────────────────────────────────────┐
        │ [白医生Logo] 状态: 待机中          [WiFi] [电量]  │ ← 顶部栏(50px)
        ├──────────────────────────────────────────────────┤
        │  ┌──────────────────┐  ┌──────────────────────┐  │
        │  │                  │  │  【白医生】           │  │
        │  │  摄像头/舌象     │  │                      │  │
        │  │  预览窗口        │  │  请问您哪里不舒服？   │  │ ← 对话区
        │  │  (480×360)       │  │                      │  │
        │  │                  │  │  我最近总觉得累...    │  │
        │  │  [检测框]        │  │                      │  │
        │  └──────────────────┘  └──────────────────────┘  │
        │  ┌──────────────────┐  ┌──────────────────────┐  │
        │  │  体质雷达图      │  │  [语音输入 🎤]       │  │
        │  │  (小)            │  │  [打印报告 🖨️]       │  │ ← 功能区
        │  │                  │  │  [查看历史 📊]       │  │
        │  └──────────────────┘  └──────────────────────┘  │
        │                                                  │
        │  [🎤 按住说话] [📷 舌诊拍照] [📋 打印报告]      │ ← 底部按钮(80px)
        └──────────────────────────────────────────────────┘
        """
        pass
    
    def show_tongue_result(self, result: dict):
        """显示舌诊结果"""
        pass
    
    def show_chat_message(self, role: str, text: str):
        """
        显示对话消息
        :param role: 'user'/'assistant'
        """
        pass
    
    def show_radar_chart(self, constitution_scores: dict):
        """显示体质雷达图"""
        pass
    
    def update_status(self, status: str):
        """更新状态栏（待机/监听/思考/播报）"""
        pass
    
    def _load_styles(self) -> str:
        """加载QSS样式（深色医疗主题）"""
        pass
```

#### 4.6.2 体质雷达图控件 (radar_widget.py)

```python
class ConstitutionRadarWidget(QWidget):
    """
    体质八维雷达图
    8种体质: 平和/气虚/阳虚/阴虚/痰湿/湿热/气郁/血瘀
    """
    
    def __init__(self, parent=None):
        super().__init__(parent)
        self.scores = {}
        self.setMinimumSize(200, 200)
    
    def set_scores(self, scores: dict):
        """
        设置各体质得分
        :param scores: {'平和质': 30, '气虚质': 75, ...}
        """
        pass
    
    def paintEvent(self, event):
        """QPainter绘制雷达图"""
        pass
```

---

### 4.7 配置 (config.py)

```python
"""
全局配置文件
"""
import os

class Config:
    """全局配置"""
    
    # === 阿里云百炼 ===
    BAILIAN_API_KEY = os.environ.get('DASHSCOPE_API_KEY', '')
    BAILIAN_MODEL = "qwen-turbo"
    BAILIAN_VL_MODEL = "qwen-vl-plus"
    
    # === Picovoice唤醒词 ===
    PICOVOICE_ACCESS_KEY = os.environ.get('PICOVOICE_ACCESS_KEY', '')
    WAKE_WORD_PATH = "data/wake_word_baiyisheng.ppn"
    
    # === Vosk STT ===
    VOSK_MODEL_PATH = "data/vosk-model-small-cn-0.22"
    SAMPLE_RATE = 16000
    
    # === Piper TTS ===
    PIPER_MODEL_PATH = "data/piper-zh-huayan/zh_CN-huayan-medium.onnx"
    PIPER_CONFIG_PATH = "data/piper-zh-huayan/zh_CN-huayan-medium.onnx.json"
    
    # === YOLO舌诊 ===
    TONGUE_MODEL_PATH = "data/best.rknn"
    
    # === 打印机 ===
    PRINTER_PORT = "/dev/ttyS2"
    PRINTER_BAUDRATE = 9600
    
    # === 知识库 ===
    KNOWLEDGE_DB_PATH = "data/knowledge/tcm_knowledge.db"
    
    # === GUI ===
    SCREEN_WIDTH = 1024
    SCREEN_HEIGHT = 600
    
    # === 问诊 ===
    CONSULT_MAX_TURNS = 3  # AI多轮问诊最大轮数
    VAD_SILENCE_DURATION = 1.5  # VAD静音判定时间(秒)
    STT_TIMEOUT = 10  # 语音识别超时(秒)
```

---

## 五、完整问诊流程（参考智慧岐黄）

```
用户说"白医生" → 唤醒
    ↓
【首次使用】建档（语音输入姓名、年龄、性别）
    ↓
【体质辨识问卷】（参考智慧岐黄的60题问卷）
    TTS播报题目 → 用户语音回答 → 记录答案
    循环60题 或 提前判定（某体质得分已超阈值）
    ↓
【四诊信息采集】
    ├─ 舌诊: TTS"请伸出舌头" → 自动拍照 → YOLO推理
    └─ 问诊: TTS"请问有哪些不适？" → Vosk识别
    ↓
【AI多轮问诊】（核心，参考智慧岐黄）
    AI生成追问问题 → TTS播报 → Vosk听回答
    循环3轮:
      AI: "请问身体是否困重？"
      用户: "是的，总觉得累"
      AI: "大便是否成形？"
      用户: "不成形，比较稀"
      AI: "食欲如何？"
      用户: "一般，不太想吃饭"
    ↓
【RAG用药参考】
    检索知识库: 痰湿质 → 薏米红豆粥、陈皮茯苓茶...
    检索经典: "脾主运化"《黄帝内经》...
    ↓
【AI综合判定】
    拼接全部信息 → 调用qwen-turbo → 流式输出
    "根据您的舌象和症状，判断为痰湿质(脾虚型)。
     推荐薏米红豆粥...《黄帝内经》云..."
    ↓
【语音播报】Piper TTS播报
    ↓
【生成报告】
    ┌─────────────────────┐
    │   白医生体质辨识报告  │
    │  痰湿质(脾虚型) 85%  │
    │  舌象:齿痕舌 白腻苔   │
    │  推荐:薏米红豆粥      │
    └─────────────────────┘
    ↓
【打印报告】热敏打印机 "嘀嘀嘀"
    ↓
【保存档案】SQLite记录本次诊断
    ↓
TTS: "报告已打印，建议2周后复查"
```

---

## 六、交付要求

请生成以下文件（全部中文注释，可直接在NanoPi M5上运行）：

### 必做文件（核心）

| 文件 | 说明 | 优先级 |
|------|------|:------:|
| `main.py` | 主入口 | ★★★★★ |
| `voice/stt_engine.py` | Vosk语音识别 | ★★★★★ |
| `voice/tts_engine.py` | Piper语音合成 | ★★★★★ |
| `voice/wake_word.py` | 唤醒词检测 | ★★★★★ |
| `voice/voice_manager.py` | 语音管理器整合 | ★★★★★ |
| `diagnosis/tongue_agent.py` | 舌诊Agent | ★★★★★ |
| `consultation/consult_manager.py` | 问诊管理器 | ★★★★★ |
| `consultation/bailian_api.py` | 阿里云API | ★★★★★ |
| `consultation/prompt_builder.py` | Prompt构建 | ★★★★☆ |
| `knowledge/knowledge_base.py` | 知识库 | ★★★★☆ |
| `report/printer_driver.py` | 打印机驱动 | ★★★★☆ |
| `gui/main_window.py` | 主窗口 | ★★★★☆ |
| `config.py` | 配置 | ★★★★★ |
| `requirements.txt` | 依赖 | ★★★★★ |

### 选做文件（增强）

| 文件 | 说明 | 优先级 |
|------|------|:------:|
| `diagnosis/color_correction.py` | 颜色校正 | ★★★☆☆ |
| `gui/radar_widget.py` | 雷达图 | ★★★☆☆ |
| `user/user_profile.py` | 用户档案 | ★★☆☆☆ |
| `user/history_manager.py` | 历史管理 | ★★☆☆☆ |

---

## 七、约束条件

1. **Python 3.9+**，兼容Debian 12 ARM64
2. **纯轻量依赖**，不装PyTorch/TensorFlow（YOLO用RKNN Runtime）
3. **所有语音处理本地运行**（Vosk+Piper），只有LLM走阿里云API
4. **内存占用**：Vosk(~150MB) + Piper(~100MB) + PyQt5(~200MB) < 4GB
5. **线程安全**：语音处理在子线程，通过PyQt5信号与GUI通信
6. **离线降级**：网络断开时自动切换本地知识库
7. **中文注释**，代码清晰易读
8. **错误处理完善**，每个函数有try-except

---

## 八、参考项目

| 项目 | 地址 | 借鉴内容 |
|------|------|---------|
| **Jarvis** | `namanmiglani/Jarvis` | PyQt5+语音+API分层架构 |
| **智慧岐黄SMITCM** | 用户提供截图 | 问诊流程设计（问卷→四诊→多轮问诊→RAG→档案）|
| **岐黄问答** | `Sover0/qihuang-wenda` | 中药材+方剂数据集 |
| **TCM-Sage** | `AndyZHENG0715/TCM-Sage` | 17部中医经典文本 |

---

> **总结**：基于NanoPi M5硬件，参考Jarvis架构和智慧岐黄问诊流程，构建一个完整的中医AI助手。核心特色：本地语音交互（Vosk+Piper）+ 本地舌诊YOLO + 阿里云百炼AI问诊 + SQLite知识库RAG + 热敏打印报告。不是简单的API调用，而是有本地模型、有知识库、有完整问诊流程的专业中医体质辨识系统。

---

## 九、秒哒专用提示词：复刻“白医生”Web版

下面这段提示词可以直接复制给秒哒 AI，用来生成一个基于 React + Vite 的“白医生”前端系统。目标不是 NanoPi 本地桌面程序，而是一个电脑和手机都能访问的 Web 应用。

```text
请帮我生成一个“白医生中医 AI 助手”Web 应用，使用 React + TypeScript + Vite 技术栈，要求桌面端和手机端都能正常访问和使用，界面需要响应式，整体风格专业、可信、适合医疗健康场景。

这个系统的核心流程是：
1. 用户登录/注册
2. 用户填写基础问卷
3. 用户上传舌象图片，调用舌诊插件/API分析
4. 系统拿到“问卷结果 + 舌诊结果”后，再进入 AI 问诊
5. 最终生成完整问诊记录，并支持查看历史记录

一、请生成的页面
1. 登录页 `/login`
     - 支持手机号/邮箱 + 密码登录
     - 支持注册入口
     - 登录成功后跳转首页

2. 首页 `/`
     - 顶部显示品牌名称“白医生中医 AI 助手”
     - 显示“开始新问诊”主按钮
     - 显示最近历史记录
     - 显示用户信息摘要

3. 问卷页 `/intake`
     - 采用分步表单
     - 采集字段至少包括：性别、年龄、身高体重、睡眠、食欲、口干、畏寒、出汗、情绪、疲劳、大便、小便
     - 每道题有明确选项，支持单选和评分
     - 页面底部有“下一步”“上一步”“保存继续”按钮

4. 舌诊页 `/tongue`
     - 支持图片上传
     - 手机端优先支持拍照/相册选择
     - 上传后将图片转换为 base64，调用舌诊接口
     - 显示主诊断体质、舌象特征、置信度、推理耗时

5. AI问诊页 `/consult`
     - 做成聊天式界面
     - 进入页面时自动把“问卷摘要 + 舌诊结果”作为上下文传给 AI
     - AI 继续追问用户症状和生活习惯
     - 支持多轮对话

6. 结果页 `/report`
     - 汇总展示：基础信息、问卷摘要、舌诊结果、AI 问诊摘要、最终建议
     - 页面支持“保存记录”“返回首页”“查看历史”

7. 历史记录页 `/history`
     - 列表显示历史问诊
     - 每条记录展示时间、主体质、图片缩略图、摘要
     - 支持搜索、按日期筛选、按体质筛选

8. 记录详情页 `/history/:id`
     - 展示某次完整问诊记录

9. 个人中心页 `/profile`
     - 展示账号信息
     - 展示总问诊次数、最近问诊时间

二、已有接口与插件对接
舌诊接口如下：

POST https://shejian-gndyhxdwfmg3fxb3.eastasia-01.azurewebsites.net/predict_base64
Content-Type: application/json

请求体：
{
    "image_base64": "base64字符串"
}

返回示例：
{
    "detected_count": 1,
    "detections": [
        {
            "class": 9,
            "name": "白苔舌",
            "confidence": 0.7558,
            "box": [131, 102, 466, 360]
        }
    ],
    "constitution": {
        "primary": "阳虚质",
        "scores": {
            "平和质": 20.0,
            "气虚质": 25.0,
            "阳虚质": 30.0
        }
    },
    "inference_ms": 492.89
}

如果秒哒中已经配置好了插件，请优先通过插件调用；如果没有插件封装，则直接封装 HTTP API 调用。

三、技术要求
1. 使用 React + TypeScript + Vite
2. 使用 React Router
3. 使用 Zustand 或 Context 进行状态管理
4. API 请求单独封装
5. 项目要适配桌面端与手机端
6. 所有页面都要有加载态、空态、错误态
7. 所有表单都需要基础校验

四、建议的数据类型
请在前端中定义 TypeScript 类型：

1. User
- id
- name
- phone
- avatar
- createdAt

2. QuestionnaireAnswer
- questionId
- questionText
- value
- label

3. TongueDetection
- class
- name
- confidence
- box

4. TongueResult
- detected_count
- detections
- constitution
- inference_ms

5. ConsultationMessage
- id
- role: 'user' | 'assistant' | 'system'
- content
- createdAt

6. VisitRecord
- id
- userId
- createdAt
- questionnaireAnswers
- questionnaireSummary
- tongueImageUrl
- tongueResult
- consultationMessages
- aiSummary
- finalConstitution
- finalAdvice

五、建议的代码结构
请生成如下目录结构：

src/
    api/
        auth.ts
        tongue.ts
        consultation.ts
        history.ts
    components/
        layout/
        forms/
        tongue/
        consult/
        history/
    pages/
        LoginPage.tsx
        HomePage.tsx
        IntakePage.tsx
        TonguePage.tsx
        ConsultPage.tsx
        ReportPage.tsx
        HistoryPage.tsx
        HistoryDetailPage.tsx
        ProfilePage.tsx
    store/
        authStore.ts
        visitStore.ts
    types/
        auth.ts
        diagnosis.ts
        visit.ts
    mock/
        mockAuth.ts
        mockHistory.ts
        mockConsult.ts
    utils/
        image.ts
        format.ts
    router/
        index.tsx
    App.tsx
    main.tsx

六、实现细节要求
1. 登录/注册如果没有真实后端，先用 mock 数据实现，并预留后续接真实接口的位置
2. 历史记录先支持 mock 数据或 localStorage 保存，代码结构上要方便后续接数据库
3. 上传图片后自动转 base64，再请求舌诊接口
4. 问卷页完成后，把问卷结果摘要传递给 AI问诊页
5. 舌诊结果与问卷结果一起作为 AI 问诊的上下文
6. 结果页把问卷、舌诊、AI 问诊三部分合并展示
7. 所有页面都要考虑移动端点击区域、滚动体验和底部安全区

七、视觉要求
1. 桌面端风格像专业医疗工作台
2. 手机端风格像轻问诊小程序
3. 首页突出“开始新问诊”
4. 历史记录页信息层级清晰
5. AI 问诊页像专业问诊聊天窗口，不要娱乐化

八、输出要求
1. 直接输出完整可运行的 React + Vite 项目代码
2. 包含 package.json、路由、页面、组件、状态管理、API 封装、类型定义
3. 即使登录、历史记录、AI 问诊暂时没有真实后端，也要先保证页面和前端逻辑完整可运行
4. 不要只写思路，请直接生成代码
```

### 更短的秒哒版本

```text
帮我生成一个“白医生中医 AI 助手”前端应用，使用 React + TypeScript + Vite，要求电脑和手机都能访问。

系统流程是：登录/注册 -> 填写基础问卷 -> 上传舌象图片并调用舌诊接口 -> AI问诊 -> 生成结果 -> 保存历史记录。

请生成这些页面：登录页、首页、问卷页、舌诊页、AI问诊页、结果页、历史记录页、个人中心页。

舌诊接口：
POST https://shejian-gndyhxdwfmg3fxb3.eastasia-01.azurewebsites.net/predict_base64
请求体：{ image_base64: string }

要求：
- 图片上传后自动转 base64
- 展示舌象特征、体质结论、推理耗时
- 问卷结果和舌诊结果一起进入 AI问诊页面
- 登录和历史记录先支持 mock 数据
- 页面响应式，移动端友好

请直接输出完整项目代码，不要只写思路。
```

### 加强版：必须复用现有中医知识库与 AI 问诊

如果你希望秒哒生成的系统直接按“现有数据库 + 问卷 + 舌诊 + AI问诊 + RAG”的方式设计，请在上面的提示词后面继续追加下面这一段：

```text
补充要求：

1. 我已经有现成的中医中药数据库和知识库，请你在系统设计里保留对它的接入能力，不要重新发明一套空的知识体系。

2. 现有知识库为 SQLite 数据库，文件路径约定为：
    DocW/knowledge/tcm_knowledge.db

3. 这个数据库中已经包含：
    - 中药材知识
    - 药食同源方案
    - 症状与体质规则映射
    - 中医经典文本
    - 可用于 RAG 检索的 FTS 全文索引

4. 请你在前端和后端接口设计中明确支持下面这类能力：
    - 根据问卷结果和舌诊结果推断体质
    - 根据体质、症状、舌象特征发起 AI 问诊
    - 从知识库中检索相关药食同源建议、体质规则、中医经典依据
    - 把检索结果作为 AI 问诊和生成结论的上下文

5. 请把 AI 问诊流程设计成：
    - 先拿到问卷信息
    - 再拿到舌诊结果
    - 然后把两者整理成结构化上下文
    - 调用知识库检索相关证据
    - 再把“问卷摘要 + 舌诊结果 + 知识库证据”传给 AI 进行问诊和生成建议

6. 请在代码结构中增加知识库和 AI问诊相关模块，至少预留这些能力：
    - knowledge search API
    - consultation API
    - visit record storage API
    - RAG context formatter

7. 请在项目中为以下接口预留前后端契约：
    - POST /api/auth/login
    - POST /api/auth/register
    - POST /api/tongue/analyze
    - POST /api/questionnaire/submit
    - POST /api/consult/start
    - POST /api/consult/message
    - GET /api/history
    - GET /api/history/:id
    - POST /api/knowledge/search

8. 请把 AI 问诊的回答风格设计成专业、谨慎、偏中医健康管理场景：
    - 可以解释体质倾向
    - 可以引用知识库中的中医经典和药食同源建议
    - 不要生成危险医疗承诺
    - 不直接代替医生处方

9. 如果当前前端项目暂时没有真实后端，请你：
    - 先生成完整的前端页面和状态管理逻辑
    - 同时生成后端接口契约说明
    - 同时生成 mock 数据，模拟知识库检索结果和 AI问诊结果

10. 最终请输出的不是一个普通上传图片页面，而是一个完整的“白医生中医 AI 问诊系统”，核心链路是：
     登录 -> 问卷 -> 舌诊 -> 知识库检索 -> AI问诊 -> 报告 -> 历史记录
```
