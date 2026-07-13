const path = require("path");
const express = require("express");
const cors = require("cors");
const morgan = require("morgan");
const { init: initDB, Counter } = require("./db");

const logger = morgan("tiny");

const app = express();

app.use(express.urlencoded({ extended: false }));
app.use(express.json());
app.use(cors());
app.use(logger);

// 微信消息推送验证接口
app.get("/wechat/message", (req, res) => {
  const { echostr } = req.query;

  res.set("Content-Type", "text/plain; charset=utf-8");

  // 微信公众平台验证服务器地址时，会带 echostr
  // 必须原样返回 echostr，不能多字、不能 JSON、不能带空格
  if (echostr !== undefined) {
    return res.status(200).send(String(echostr));
  }

  // 方便你在云托管里直接 GET /wechat/message 测试
  return res.status(200).send("wechat message ok");
});

// 微信消息推送接收接口
app.post("/wechat/message", (req, res) => {
  console.log("收到微信消息推送：", req.body);

  res.set("Content-Type", "text/plain; charset=utf-8");

  // 先返回 success，避免微信反复重试
  return res.status(200).send("success");
});

// 首页
app.get("/", async (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

// 更新计数
app.post("/api/count", async (req, res) => {
  const { action } = req.body;

  if (action === "inc") {
    await Counter.create();
  } else if (action === "clear") {
    await Counter.destroy({
      truncate: true,
    });
  }

  res.send({
    code: 0,
    data: await Counter.count(),
  });
});

// 获取计数
app.get("/api/count", async (req, res) => {
  const result = await Counter.count();

  res.send({
    code: 0,
    data: result,
  });
});

// 小程序调用，获取微信 Open ID
app.get("/api/wx_openid", async (req, res) => {
  if (req.headers["x-wx-source"]) {
    return res.send(req.headers["x-wx-openid"]);
  }

  return res.status(400).send("missing x-wx-source");
});

const port = process.env.PORT || 80;

async function bootstrap() {
  await initDB();

  app.listen(port, () => {
    console.log("启动成功", port);
  });
}

bootstrap();
