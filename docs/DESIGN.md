## Vibe
- E-Ink Paper × Chinese Ink: clinical healthcare paper surface with subtle Eastern ink-wash restraint; warmth and trust without ornament

## Color
- Primary: #00543D
- On Primary: #FFFFFF
- Accent: #D97706
- On Accent: #0F172A
- Background: #FBFDF6
- Foreground: #0A1D08
- Muted: #F0F4EA
- Border: #D9E3D0
- Secondary: #07819F

## Typography
- Heading: 方正楷体 (family: FZKTK, weight: Regular, url: https://resource-static.bj.bcebos.com/fonts-skill/FZKTK.woff2)
- Body: 资源圆体 (family: ResourceHanRoundedCN, weight: Regular, url: https://resource-static.bj.bcebos.com/fonts-skill/ResourceHanRoundedCN-Regular.ttf)

## Visual Language
- 核心视觉签名：温润的米白纸面配合极淡的墨绿网点纹理，仅在主体质结论处使用朱砂色（Accent）圆点标记，形成“诊笺”式的阅读锚点
- 材质与深度：无投影，以 1px 淡橄榄边框和轻微暖灰底色区分层级；重点卡片使用 Muted 填充
- 容器与按钮：圆角 12px 卡片，Primary 用于主操作按钮，Ghost/Outline 用于次级操作；输入区使用浅色描边无填充
- 布局节奏：移动端单列宽松留白，桌面端固定居中内容区（max-width 1200px）；信息密度由结论→详情逐层递增

## Animation
- 入场：卡片从下方淡入上移 16px，时长 300ms，ease-out
- 交互：按钮按下缩放 0.98，时长 100ms
- 过渡：页面切换 fade 150ms

## Forbidden
- 禁用大面积渐变或纯色铺底
- 禁用 Emoji 作为图标
- 禁用花哨装饰性动效
