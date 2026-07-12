const path = require("path");
const crypto = require("crypto");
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

const WECHAT_MESSAGE_TOKEN = "bancaonb2026";

function checkWechatSignature({ signature, timestamp, nonce }) {
  if (!signature || !timestamp || !nonce) return false;

  const str = [WECHAT_MESSAGE_TOKEN, timestamp, nonce].sort().join("");
  const sha1 = crypto.createHash("sha1").update(str).digest("hex");

  return sha1 === signature;
}

// 微信消息推送验证接口
app.get("/wechat/message", async (req, res) => {
  const { signature, timestamp, nonce, echostr } = req.query;

  // 方便你在云托管里直接 GET /wechat/message 测试
  if (!signature && !timestamp && !nonce && !echostr) {
    return res.send("wechat message ok");
  }

  if (checkWechatSignature({ signature, timestamp, nonce })) {
    return res.send(echostr || "success");
  }

  return res.status(403).send("fail");
});

// 微信消息推送接收接口
app.post("/wechat/message", async (req, res) => {
  console.log("收到微信消息推送：", req.body);

  // 先返回 success，避免微信反复重试
  res.send("success");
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
    res.send(req.headers["x-wx-openid"]);
  } else {
    res.status(400).send("missing x-wx-source");
  }
});

const port = process.env.PORT || 80;

async function bootstrap() {
  await initDB();
  app.listen(port, () => {
    console.log("启动成功", port);
  });
}

bootstrap();
