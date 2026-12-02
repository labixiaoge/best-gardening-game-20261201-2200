# 四季菜圃 · 晨光小院 — 28天 · 6种作物 · 4个季节 · 500金币修温室

[![make.fun](https://make.fun/badge.svg)](https://make.fun/c/best-gardening-game-20261201-2200)
[![gardening](https://make.fun/badge-gardening.svg)](https://make.fun/c/best-gardening-game-20261201-2200)
[![html5](https://make.fun/badge-html5.svg)](https://make.fun/c/best-gardening-game-20261201-2200)

一座晨光里的小院，6 块苗床，28 天，4 个季节。播种、浇水、收获、卖菜，
攒够 500 金币修好温室就通关。原创美术、原创玩法、零外部依赖。

## 玩法

- **6 块苗床，4–5 个生长阶段**：空地 → 播种 → 发芽 → 生长 → 成熟，每阶段外形都不同。
- **6 种作物，回报周期拉开**：萝卜 1 天、生菜 2 天、胡萝卜 2 天、向日葵 2 天、番茄 3 天、南瓜 4 天。
- **季节抉择**：当季作物售价 +50%，非当季长得慢还便宜；冬天冻土更难种。现在种什么，要看日历。
- **水与土壤跨天保留**：土壤湿度每天 -1，浇水 +1；雨天全场湿润免浇水；收获一次肥力 -30，堆肥恢复。
- **一天循环**：白天种/浇/收 → 日落结算（篮子自动卖出，显示每笔收入）→ 下一天。
- **轻量随机事件**：害虫（点掉）、蜜蜂访花（向日葵成熟 +2 金币）。
- **园丁小人手持浇水壶**：浇水有水花粒子，收获有金币弹出，全部 WebAudio 合成音效。

## 操作

鼠标点苗床使用当前工具；工具栏：`1` 播种 `2` 浇水 `3` 收获 `4` 堆肥；
`Q` 切换种子，`R` 水井补水，`N` 结束一天，`M` 静音，`Enter` 开始/继续。
点种子槽切换种子，再点一次买一颗。

## 本地运行

```sh
node serve.ts
# 打开 http://localhost:8080/game/
```

截图：`shots.json` 的四张（封面/播种/收获/结算）用 `?shot=cover|plant|harvest|settle&seed=1` 摆拍，
跑满 12 帧后画面定格，两次截图逐字节相同。

## 结构

```
game/index.html          入口（1280×480 画布）
game/src/main.js         启动、主循环、一天流程
game/src/config.js       尺寸、布局、配色、目标
game/src/crops.js        6 种作物表、季节售价、生长天数
game/src/calendar.js     四季 7 天 ×4、28 天天气序列（种子确定）
game/src/garden.js       苗床状态机：湿度、肥力、害虫
game/src/inventory.js    种子、收获篮、金币、日落结算
game/src/input.js        鼠标 + 键盘
game/src/render.js       全部手绘：苗床、园丁、水井、界面
game/src/audio.js        WebAudio 合成音效
game/src/particles.js    水花、金币、星星粒子
game/src/shots.js        四张截图的确定性摆拍
game/src/save.js         整局状态、快照与恢复
```

Ref: j11gmnzr
