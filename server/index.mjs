import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const DATA_DIR = process.env.SCRIPTBOOK_DATA_DIR
  ? path.resolve(process.env.SCRIPTBOOK_DATA_DIR)
  : path.join(ROOT_DIR, 'data');
const SCRIPTS_DIR = path.join(DATA_DIR, 'scripts');
const BINDINGS_FILE = path.join(DATA_DIR, 'bindings.json');
const RUNTIME_FILE = path.join(DATA_DIR, 'runtime-state.json');
const SETTINGS_FILE = path.join(DATA_DIR, 'settings.json');
const SEED_MARKER = path.join(DATA_DIR, '.initialized');
const DIST_DIR = path.join(ROOT_DIR, 'dist');

const PORT = Number.parseInt(process.env.PORT ?? '3002', 10) || 3002;
const HOST = process.env.HOST ?? '0.0.0.0';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

function ensureDirs() {
  fs.mkdirSync(SCRIPTS_DIR, { recursive: true });
}

function writeJsonAtomic(filePath, data) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const tmpPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf-8');
  fs.renameSync(tmpPath, filePath);
}

function readJsonSafe(filePath, fallback) {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
  } catch {
    return fallback;
  }
}

function sanitizeId(id) {
  return String(id || '').replace(/[^a-zA-Z0-9_-]/g, '');
}

function defaultRuntimeState() {
  return {
    checkedItemIds: {},
    eventStates: {},
    scratchpad: [],
    updatedAt: new Date().toISOString(),
  };
}

function defaultSettings() {
  return {
    vttUrl: 'http://localhost:3001',
    campaignId: '',
    dmPasscode: 'dm2024',
    nickname: 'DM台本副屏',
    autoConnect: true,
    fontScale: 'md',
    layoutMode: 'auto',
    showPassiveBar: true,
  };
}

function seedStarterDataIfNeeded() {
  ensureDirs();
  if (fs.existsSync(SEED_MARKER)) return;
  const existingFiles = fs.readdirSync(SCRIPTS_DIR).filter((f) => f.endsWith('.json'));
  if (existingFiles.length > 0) {
    fs.writeFileSync(SEED_MARKER, new Date().toISOString(), 'utf-8');
    return;
  }

  const now = new Date().toISOString();

  const tavernScript = {
    id: 'scr-demo-tavern',
    title: '镀金重击者酒馆 · 初见与暗流',
    summary: '码头区开场场景：玩家碰头、向老巴克打探“飞天盗贼”风波并发现暗影卡座的密信线索。',
    category: 'scene',
    tags: ['示例', '第一幕', '深水城码头区'],
    pinned: true,
    sections: [
      {
        id: 'sec-ra-1',
        type: 'read-aloud',
        title: '场景描写与开场朗读',
        items: [
          {
            id: 'ra-1',
            cue: '初入酒馆 · 夕阳铜钟刚响',
            text: '推开沉重的橡木门，一股混杂着**廉价黑啤、咸湿海风与烤鳕鱼**的热浪扑面而来。油灯在低矮的梁柱间晃动，把水手和码头搬运工的影子拉得很长。\n\n吧台后面，独眼老板**老巴克**正低着头反复擦拭同一只锡杯；靠窗的暗影卡座刚刚空出来，桌面上还留着半杯没喝完的麦酒。',
            atmosphere: ['💡 微光油灯', '🔊 嘈杂喧闹 + 海浪远声', '🎵 建议 BGM：码头酒馆喧闹'],
            dmNote: '提醒：卡座桌底藏着带翼蛇蜡封碎片（对应地图热点）；老巴克其实很紧张。',
          },
          {
            id: 'ra-2',
            cue: '铜钟第二次鸣响 · 夜色沉降',
            text: '远处港口的夕阳铜钟发出低沉的余韵。酒馆里的喧哗短暂停顿了一秒——就在这时，侧门吱呀一声半开，一阵冷风卷着==黑铁砂的气味==吹过地面。',
            atmosphere: ['💨 寒风突至', '🔔 铜钟余音'],
            dmNote: '如果玩家陷入冷场超过 5 分钟，用这段推动节奏，引出盯梢者或后院动静。',
          },
        ],
      },
      {
        id: 'sec-dlg-1',
        type: 'dialogue',
        title: '角色台词',
        groups: [
          {
            id: 'npc-g-1',
            speaker: '老巴克',
            role: '“镀金重击者”酒馆老板 · 散塔林会外围线人',
            voiceCue: '沙哑低沉 · 说话喜欢先叹一口气 · 心虚时一直擦杯子不看对方眼睛',
            lines: [
              {
                id: 'ln-1',
                topic: '开场招呼',
                emotion: '平静',
                text: '“哟，新面孔还是老熟人？先说好，==黑啤两铜币，打听消息另算==——当然，要是马尔斯管事派来的，算我请客。”',
              },
              {
                id: 'ln-2',
                topic: '被问到“飞天盗贼”',
                emotion: '警惕',
                text: '“飞天盗贼？哼，水手喝多了什么鬼话编不出来……**我整晚都在吧台里**，屋顶上有没有飞过什么东西，我一个独眼老头怎么会看见？”',
                note: '此时允许玩家做洞悉 DC 14，若通过可察觉他视线瞟向了后院侧门。',
              },
              {
                id: 'ln-3',
                topic: '被戳穿 / 威吓或游说成功',
                emotion: '慌张',
                text: '“嘘——小声点！三天前有个戴灰斗篷的给了我**五十枚龙币**，只让我今晚铜钟响的时候别锁后院侧门……我发誓我真不知道他要踩着屋顶去北城区！”',
              },
            ],
          },
          {
            id: 'npc-g-2',
            speaker: '“铜钟”马尔斯',
            role: '散塔林会码头区管事',
            voiceCue: '语速不紧不慢 · 习惯用指节敲桌子 · 带着居高临下的幽默感',
            lines: [
              {
                id: 'ln-4',
                topic: '派活儿 / 警告',
                emotion: '嘲讽',
                text: '“码头区的规矩很简单：货丢了，就得有人把货连带小偷的手一起找回来。**天亮之前**，别让我亲自去货栈收拾烂摊子。”',
              },
            ],
          },
        ],
      },
      {
        id: 'sec-evt-1',
        type: 'event-logic',
        title: '事件逻辑与分支',
        events: [
          {
            id: 'ev-1',
            title: '搜查暗影卡座',
            trigger: '玩家主动查看靠窗刚空出来的暗影卡座',
            check: '调查 DC 12',
            onSuccess: '在桌板底部摸到一枚残缺的**带翼蛇蜡封碎片**，蜡还微微发软（半小时内留下的）。',
            onFailure: '只看到桌面上打翻的麦酒渍和几道旧刀痕，没发现桌底玄机。',
            extraBranches: [
              {
                id: 'br-1',
                condition: '若玩家亮出散塔林会身份或询问老巴克刚才谁坐这里',
                outcome: '老巴克支支吾吾说是个披灰斗篷的瘦高个，结账用的是沾着黑铁砂的银币。',
              },
            ],
            linkedScriptId: 'scr-demo-shared',
          },
          {
            id: 'ev-2',
            title: '发现后院脚印与盯梢者',
            trigger: '玩家走出后院侧门，或队内有人被动察觉 ≥ 14',
            check: '被动察觉 ≥ 14 / 求生 DC 13',
            onSuccess: '辨认出木桶旁湿脚印混着**北城区钟楼特有的黑铁砂**，同时注意到对面商船桅杆上有望远镜反光。',
            onFailure: '只看出有人刚从后院翻墙离开，走向货栈方向。',
            extraBranches: [],
            linkedScriptId: 'scr-demo-clocktower',
          },
        ],
      },
      {
        id: 'sec-sec-1',
        type: 'secrets-clues',
        title: '本场秘密与线索',
        items: [
          {
            id: 'cl-1',
            text: '盗贼逃跑时踩过镀金风向标，掉落了一枚银质羽徽在酒馆屋檐槽里。',
            sourceHint: '爬屋顶或逼问老巴克',
          },
          {
            id: 'cl-2',
            text: '灰斗篷斥候其实属于竖琴手同盟，并非盗贼同伙，只是也在追查黑铁砂。',
            sourceHint: '抓住盯梢者 / 洞悉其行动模式',
          },
        ],
      },
      {
        id: 'sec-enc-1',
        type: 'encounter',
        title: '遭遇与场面速查',
        roster: '酒馆内：老巴克（平民，暗藏短棍）、醉酒水手 x4；屋顶/对面商船：竖琴手斥候 x1（不恋战）。',
        tactics: '若玩家在酒馆内贸然动手，老巴克第一时间吹铜哨叫街口城市卫兵（3 轮后赶到）；屋顶斥候一旦暴露立刻丢烟雾弹沿索道撤退。',
        dcs: [
          { id: 'dc-1', label: '撬开后院侧门锁', value: '巧手 DC 13' },
          { id: 'dc-2', label: '翻上酒馆湿滑屋顶', value: '运动/体操 DC 12' },
          { id: 'dc-3', label: '辨认带翼蛇旧版徽记', value: '历史 DC 11' },
        ],
      },
    ],
    createdAt: now,
    updatedAt: now,
  };

  const sharedScript = {
    id: 'scr-demo-shared',
    title: '码头区通用 · 散塔林会暗号与情报池',
    summary: '跨场景共享示例：同时绑定在酒馆与货栈场景，随时查接头暗号、路人台词与全章公共秘密。',
    category: 'shared',
    tags: ['示例', '跨场景共享', '通用话术'],
    pinned: false,
    sections: [
      {
        id: 'sec-sh-dlg',
        type: 'dialogue',
        title: '通用路人与卫兵话术',
        groups: [
          {
            id: 'npc-sh-1',
            speaker: '码头巡夜卫兵',
            role: '深水城城市卫队',
            voiceCue: '懒洋洋但警惕 · 手一直按在警哨上',
            lines: [
              {
                id: 'sh-ln-1',
                topic: '例行盘查',
                emotion: '平静',
                text: '“停步！这么晚提着兵器在码头区晃悠，**报上行会名号**，不然跟我去岗哨喝杯醒酒茶。”',
              },
              {
                id: 'sh-ln-2',
                topic: '被贿赂 / 游说',
                emotion: '警惕',
                text: '“深水城法典可写着贿赂公职要关七天……不过今夜雾太大，我确实什么都没看见，赶紧走。”',
              },
            ],
          },
        ],
      },
      {
        id: 'sec-sh-cl',
        type: 'secrets-clues',
        title: '第一章跨场景公共秘密池（随时投放）',
        items: [
          {
            id: 'sh-cl-1',
            text: '散塔林会内部暗号：问“黑蛇何时蜕皮”，答“铜钟落潮之时”。',
            sourceHint: '任意帮派小弟或马尔斯处得知',
          },
          {
            id: 'sh-cl-2',
            text: '最近三天北城区钟楼在夜间违规试运转，运进去了好几口印有炼金符文的木箱。',
            sourceHint: '酒馆闲聊 / 货栈账本 / 卫兵抱怨',
          },
          {
            id: 'sh-cl-3',
            text: '“飞天盗贼”偷走的不是金币，而是一把能打开地底密室的黄铜星盘钥匙。',
            sourceHint: '货栈二楼密信或审讯头目',
          },
        ],
      },
      {
        id: 'sec-sh-note',
        type: 'free-notes',
        title: '自由备忘 · 码头区即兴 NPC 名字库',
        markdown:
          '- **男名备选**：断指托姆、老渔夫布兰、红胡子加雷斯\n- **女名备选**：铁锚玛莎、雀斑艾琳、金牙薇拉\n- **突发随机事件**：一队运鱼马车翻车堵路；酒鬼水手认错仇家挑衅。',
      },
    ],
    createdAt: now,
    updatedAt: now,
  };

  const draftScript = {
    id: 'scr-demo-clocktower',
    title: '北城区钟楼 · 预备台本（未绑定场景）',
    summary: '提前写好的草稿示例：等以后在 VTT 里建好“北城区钟楼”场景，随时点顶部“绑定场景”一键关联。',
    category: 'chapter',
    tags: ['示例', '第二幕', '待绑定'],
    pinned: false,
    sections: [
      {
        id: 'sec-ct-ra',
        type: 'read-aloud',
        title: '场景描写',
        items: [
          {
            id: 'ct-ra-1',
            cue: '抵达钟楼底层齿轮厅',
            text: '巨大的黄铜齿轮在头顶缓慢咬合，发出沉闷的金属摩擦声。空气中弥漫着**机油与臭氧**的味道，地面散落着细密的黑铁砂。',
            atmosphere: ['⚙️ 齿轮轰鸣', '⚡ 空气微带静电'],
          },
        ],
      },
      {
        id: 'sec-ct-evt',
        type: 'event-logic',
        title: '事件逻辑',
        events: [
          {
            id: 'ct-ev-1',
            title: '钟楼整点报时机关启动',
            trigger: '战斗进入第 3 轮，或有人误触中央拉杆',
            check: '敏捷豁免 DC 13',
            onSuccess: '及时抓住铁链稳住身形，免于滑落。',
            onFailure: '被旋转齿盘甩出 10 尺并倒地。',
            extraBranches: [],
          },
        ],
      },
    ],
    createdAt: now,
    updatedAt: now,
  };

  writeJsonAtomic(path.join(SCRIPTS_DIR, `${tavernScript.id}.json`), tavernScript);
  writeJsonAtomic(path.join(SCRIPTS_DIR, `${sharedScript.id}.json`), sharedScript);
  writeJsonAtomic(path.join(SCRIPTS_DIR, `${draftScript.id}.json`), draftScript);

  const starterBindings = [
    {
      id: 'bind-demo-1',
      scriptId: tavernScript.id,
      campaignId: 'camp-tuba-waterdeep',
      sceneId: 'scene-dock-tavern',
      sceneNameSnapshot: '码头区 · 傍晚酒馆与暗巷',
      isPrimary: true,
      sortOrder: 0,
      createdAt: now,
    },
    {
      id: 'bind-demo-2',
      scriptId: sharedScript.id,
      campaignId: 'camp-tuba-waterdeep',
      sceneId: 'scene-dock-tavern',
      sceneNameSnapshot: '码头区 · 傍晚酒馆与暗巷',
      isPrimary: false,
      sortOrder: 1,
      createdAt: now,
    },
    {
      id: 'bind-demo-3',
      scriptId: sharedScript.id,
      campaignId: 'camp-tuba-waterdeep',
      sceneId: 'scene-dock-warehouse',
      sceneNameSnapshot: '码头区 · 货栈伏击战（战术网格）',
      isPrimary: true,
      sortOrder: 0,
      createdAt: now,
    },
  ];

  writeJsonAtomic(BINDINGS_FILE, starterBindings);
  writeJsonAtomic(RUNTIME_FILE, defaultRuntimeState());
  writeJsonAtomic(SETTINGS_FILE, defaultSettings());
  fs.writeFileSync(SEED_MARKER, now, 'utf-8');
}

function listAllScripts() {
  ensureDirs();
  const files = fs.readdirSync(SCRIPTS_DIR).filter((f) => f.endsWith('.json'));
  const scripts = [];
  for (const f of files) {
    const doc = readJsonSafe(path.join(SCRIPTS_DIR, f), null);
    if (doc && typeof doc.id === 'string') {
      scripts.push(doc);
    }
  }
  scripts.sort((a, b) => {
    if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
    return String(b.updatedAt || '').localeCompare(String(a.updatedAt || ''));
  });
  return scripts;
}

function readBodyJson(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > 20 * 1024 * 1024) {
        reject(new Error('请求体过大（上限 20MB）'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf-8').trim();
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('JSON 格式解析失败'));
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, statusCode, payload) {
  const body = Buffer.from(JSON.stringify(payload), 'utf-8');
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': body.length,
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function serveStaticFile(res, filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const ct = MIME_TYPES[ext] || 'application/octet-stream';
  const buf = fs.readFileSync(filePath);
  res.writeHead(200, {
    'Content-Type': ct,
    'Content-Length': buf.length,
    'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=31536000, immutable',
  });
  res.end(buf);
}

seedStarterDataIfNeeded();

const server = http.createServer(async (req, res) => {
  try {
    // Allow local/LAN CORS for dev convenience
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }

    const urlObj = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    const pathname = urlObj.pathname;

    if (pathname === '/api/health' && req.method === 'GET') {
      return sendJson(res, 200, {
        ok: true,
        service: 'dm-scriptbook',
        version: '0.1.0',
        dataDir: DATA_DIR,
        time: new Date().toISOString(),
      });
    }

    if (pathname === '/api/bootstrap' && req.method === 'GET') {
      return sendJson(res, 200, {
        scripts: listAllScripts(),
        bindings: readJsonSafe(BINDINGS_FILE, []),
        runtime: { ...defaultRuntimeState(), ...readJsonSafe(RUNTIME_FILE, {}) },
        settings: { ...defaultSettings(), ...readJsonSafe(SETTINGS_FILE, {}) },
      });
    }

    // Scripts CRUD
    if (pathname === '/api/scripts' && req.method === 'GET') {
      return sendJson(res, 200, { scripts: listAllScripts() });
    }

    if (pathname === '/api/scripts' && req.method === 'POST') {
      const body = await readBodyJson(req);
      const now = new Date().toISOString();
      const id = sanitizeId(body.id) || `scr-${crypto.randomUUID().slice(0, 8)}`;
      const script = {
        id,
        title: String(body.title || '未命名台本').trim() || '未命名台本',
        summary: String(body.summary || ''),
        category: body.category || 'scene',
        tags: Array.isArray(body.tags) ? body.tags.map(String) : [],
        pinned: Boolean(body.pinned),
        sections: Array.isArray(body.sections) ? body.sections : [],
        createdAt: body.createdAt || now,
        updatedAt: now,
      };
      writeJsonAtomic(path.join(SCRIPTS_DIR, `${id}.json`), script);
      return sendJson(res, 201, { script });
    }

    const scriptMatch = pathname.match(/^\/api\/scripts\/([^/]+)$/);
    if (scriptMatch) {
      const id = sanitizeId(decodeURIComponent(scriptMatch[1]));
      if (!id) return sendJson(res, 400, { error: '无效的台本 ID' });
      const filePath = path.join(SCRIPTS_DIR, `${id}.json`);

      if (req.method === 'PUT') {
        const body = await readBodyJson(req);
        const existing = readJsonSafe(filePath, null);
        const now = new Date().toISOString();
        const saved = {
          ...(existing || {}),
          ...body,
          id,
          createdAt: existing?.createdAt || body.createdAt || now,
          updatedAt: now,
        };
        writeJsonAtomic(filePath, saved);
        return sendJson(res, 200, { script: saved });
      }

      if (req.method === 'DELETE') {
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }
        // Clean up bindings pointing to deleted script
        const bindings = readJsonSafe(BINDINGS_FILE, []);
        const nextBindings = bindings.filter((b) => b.scriptId !== id);
        if (nextBindings.length !== bindings.length) {
          writeJsonAtomic(BINDINGS_FILE, nextBindings);
        }
        return sendJson(res, 200, { ok: true, bindings: nextBindings });
      }
    }

    // Bindings
    if (pathname === '/api/bindings' && req.method === 'PUT') {
      const body = await readBodyJson(req);
      const bindings = Array.isArray(body.bindings) ? body.bindings : [];
      writeJsonAtomic(BINDINGS_FILE, bindings);
      return sendJson(res, 200, { bindings });
    }

    // Runtime Progress & Scratchpad
    if (pathname === '/api/runtime' && req.method === 'PUT') {
      const body = await readBodyJson(req);
      const next = {
        ...defaultRuntimeState(),
        ...body,
        updatedAt: new Date().toISOString(),
      };
      writeJsonAtomic(RUNTIME_FILE, next);
      return sendJson(res, 200, { runtime: next });
    }

    // Settings
    if (pathname === '/api/settings' && req.method === 'PUT') {
      const body = await readBodyJson(req);
      const next = {
        ...defaultSettings(),
        ...readJsonSafe(SETTINGS_FILE, {}),
        ...body,
      };
      writeJsonAtomic(SETTINGS_FILE, next);
      return sendJson(res, 200, { settings: next });
    }

    // Full JSON Backup Export / Import (safety net for DM)
    if (pathname === '/api/backup/export' && req.method === 'GET') {
      const bundle = {
        format: 'dm-scriptbook-backup-v1',
        exportedAt: new Date().toISOString(),
        scripts: listAllScripts(),
        bindings: readJsonSafe(BINDINGS_FILE, []),
        runtime: readJsonSafe(RUNTIME_FILE, defaultRuntimeState()),
      };
      const buf = Buffer.from(JSON.stringify(bundle, null, 2), 'utf-8');
      const stamp = new Date().toISOString().slice(0, 10);
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Disposition': `attachment; filename="dm-scriptbook-backup-${stamp}.json"`,
        'Content-Length': buf.length,
      });
      res.end(buf);
      return;
    }

    if (pathname === '/api/backup/import' && req.method === 'POST') {
      const body = await readBodyJson(req);
      if (!Array.isArray(body.scripts)) {
        return sendJson(res, 400, { error: '备份文件格式无效：缺少 scripts 数组' });
      }
      ensureDirs();
      let importedCount = 0;
      for (const s of body.scripts) {
        const id = sanitizeId(s?.id) || `scr-${crypto.randomUUID().slice(0, 8)}`;
        writeJsonAtomic(path.join(SCRIPTS_DIR, `${id}.json`), { ...s, id });
        importedCount += 1;
      }
      if (Array.isArray(body.bindings)) {
        const existing = readJsonSafe(BINDINGS_FILE, []);
        const byId = new Map(existing.map((b) => [b.id, b]));
        for (const b of body.bindings) {
          if (b && b.id) byId.set(b.id, b);
        }
        writeJsonAtomic(BINDINGS_FILE, Array.from(byId.values()));
      }
      return sendJson(res, 200, {
        ok: true,
        importedCount,
        scripts: listAllScripts(),
        bindings: readJsonSafe(BINDINGS_FILE, []),
      });
    }

    if (pathname.startsWith('/api/')) {
      return sendJson(res, 404, { error: 'API 路由不存在' });
    }

    // Static frontend serving (production dist/)
    if (fs.existsSync(DIST_DIR)) {
      const safeRel = path.normalize(pathname).replace(/^(\.\.(\/|\\|$))+/, '');
      let candidate = path.join(DIST_DIR, safeRel === '/' ? 'index.html' : safeRel);
      if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
        return serveStaticFile(res, candidate);
      }
      const fallback = path.join(DIST_DIR, 'index.html');
      if (fs.existsSync(fallback)) {
        return serveStaticFile(res, fallback);
      }
    }

    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('DM Scriptbook API running. Run `npm run build` or `npm run dev` to open the web UI.');
  } catch (err) {
    console.error('[dm-scriptbook] Request error:', err);
    sendJson(res, 500, { error: err instanceof Error ? err.message : '服务端内部错误' });
  }
});

server.listen(PORT, HOST, () => {
  console.log(`[dm-scriptbook] Server listening on http://${HOST}:${PORT}`);
  console.log(`[dm-scriptbook] Data directory: ${DATA_DIR}`);
});
