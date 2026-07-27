import { readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

// One-time corpus migration. Existing v0.2 prompt packages are preserved unless
// --force is passed; generated prompt content remains a human-review candidate.
const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, "..");
const poemsDir = path.join(repoRoot, "poems");
const dingfengboTemplatePath = path.join(
  repoRoot,
  "templates",
  "theme-prompt-package-v1",
  "dingfengbo.json"
);
const migrationNote =
  "升级至 ROPP 0.2.0，新增 Theme Prompt Package 1.0.0、诗句语义分段、背景图与环境声候选生成提示；所有输出仍须人工审核。";
const force = process.argv.includes("--force");

const soundProfiles = {
  birds: {
    role: "birds",
    label: "疏鸟",
    prompt:
      "生成可无缝循环的疏朗自然鸟声层，鸣叫间隔宽松、距离有层次，不使用热带鸟群、旋律化编排或夸张立体声移动。"
  },
  bell: {
    role: "other",
    label: "远钟",
    prompt:
      "生成可无缝循环的远处单次寺钟余韵层，钟声稀疏、空间自然，不形成旋律，不加入诵经、人声或影视化混响。"
  },
  fire: {
    role: "fire",
    label: "灯火",
    prompt:
      "生成可无缝循环的克制灯火与炭火细响层，近而不突兀，不加入宴饮人声、器乐、爆裂或战场效果。"
  },
  footsteps: {
    role: "footsteps",
    label: "行旅脚步",
    prompt:
      "生成可无缝循环的稀疏行旅脚步层，材质与户外土路或石路相符，节奏不机械，不加入对白、马车或现代交通声。"
  },
  horn: {
    role: "other",
    label: "远角",
    prompt:
      "生成可无缝循环的极远单音号角氛围层，只保留稀疏方向感，不形成旋律，不加入喊杀、人声、兵器碰撞或影视战场音效。"
  },
  insects: {
    role: "insects",
    label: "夜虫",
    prompt:
      "生成可无缝循环的稀疏夜虫底层，密度低、远近克制，不加入现代电流噪声、旋律、人声或夸张环绕移动。"
  },
  rain: {
    role: "rain",
    label: "雨",
    prompt:
      "生成可无缝循环的自然雨声独立层，近处落点与远处雨幕有层次，动态克制，不加入雷暴、音乐、人声或室内影视混响。"
  },
  reeds: {
    role: "wind",
    label: "苇风",
    prompt:
      "生成可无缝循环的风过芦苇独立层，叶片摩擦细密而柔和，不加入人声、音乐、现代机械声或夸张呼啸。"
  },
  room: {
    role: "room-tone",
    label: "静室",
    prompt:
      "生成可无缝循环的安静室内底噪层，保留轻微空气与木质空间感，不加入对白、脚步、器乐或现代设备声。"
  },
  sea: {
    role: "water",
    label: "海潮",
    prompt:
      "生成可无缝循环的开阔海潮独立层，远近浪涌有缓慢层次，不加入海鸥群、船机、音乐、人声或灾难化巨浪。"
  },
  water: {
    role: "water",
    label: "流水",
    prompt:
      "生成可无缝循环的自然流水独立层，水面与岸边细流层次清楚，不加入现代船机、音乐、人声或夸张洪水声。"
  },
  wind: {
    role: "wind",
    label: "风",
    prompt:
      "生成可无缝循环的自然风声独立层，强弱变化缓慢、空间开阔，不加入人声、音乐、现代机械或灾难化风暴效果。"
  }
};

const soundProfileIds = {
  "donghan-caocao-guancanghai": ["sea", "wind"],
  "donghan-caocao-guisuishou": ["wind", "room"],
  "dongjin-taoyuanming-yinjiu-jielu-zairenjing": [
    "birds",
    "insects",
    "wind"
  ],
  "qing-gongzizhen-jihai-zashi-haodang-lichou": [
    "wind",
    "footsteps",
    "birds"
  ],
  "song-fanzhongyan-yujiaao-qiusi": ["wind", "horn"],
  "song-liqingzhao-rumengling-changji-xiting-rimu": [
    "water",
    "birds"
  ],
  "song-liqingzhao-shengshengman-xunxun-mimi": [
    "rain",
    "wind",
    "room"
  ],
  "song-liuyong-yulinling-hanchan-qiqie": ["rain", "water", "insects"],
  "song-luyou-you-shanxi-cun": ["birds", "footsteps", "wind"],
  "song-sushi-dingfengbo-moting-chuanlin-dayesheng": [
    "rain",
    "wind",
    "birds"
  ],
  "song-sushi-niannujiao-chibi-huaigu": ["water", "wind"],
  "song-sushi-shuidiaogetou-mingyue-jishiyou": ["wind", "room"],
  "song-xinqiji-pozhenzi-wei-chen-tongfu-fu-zhuangci": [
    "fire",
    "horn",
    "wind"
  ],
  "song-yuefei-manjianghong-nufa-chongguan": ["rain", "wind", "horn"],
  "tang-cencan-baixuege-song-wu-panguan-guijing": [
    "wind",
    "footsteps",
    "horn"
  ],
  "tang-chenziang-deng-youzhou-tai-ge": ["wind"],
  "tang-dufu-chunwang": ["wind", "birds"],
  "tang-dufu-denggao": ["wind", "water", "birds"],
  "tang-libai-jiangjinjiu": ["water", "fire", "room"],
  "tang-libai-jingyesi": ["room", "insects"],
  "tang-libai-zaofa-baidicheng": ["water", "wind", "birds"],
  "tang-liuzongyuan-jiangxue": ["wind", "water"],
  "tang-wangchangling-chusai-qinshi-mingyue": [
    "wind",
    "footsteps",
    "horn"
  ],
  "tang-wangwei-luzhai": ["birds", "wind"],
  "tang-wangwei-shanju-qiuming": ["water", "birds", "wind"],
  "tang-wangzhihuan-deng-guanquelou": ["water", "wind"],
  "tang-zhangji-fengqiao-yebo": ["water", "insects", "bell"],
  "tang-zhangruoxu-chunjiang-huayueye": ["water", "wind", "birds"],
  "xianqin-shijing-guanju": ["water", "birds", "wind"],
  "xianqin-shijing-jianjia": ["water", "reeds", "birds"],
  "xihan-liubang-dafengge": ["wind", "horn"],
  "yuan-mazhiyuan-tianjingsha-qiusi": [
    "wind",
    "footsteps",
    "birds"
  ]
};

async function discoverPoemFiles(directory) {
  const files = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const target = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await discoverPoemFiles(target)));
    } else if (entry.isFile() && entry.name === "poem.json") {
      files.push(target);
    }
  }
  return files.sort();
}

function selectedLines(pkg) {
  const contentLines = pkg.text.lines.filter(
    (line) => line.display_note !== "小序"
  );
  return contentLines.length > 0 ? contentLines : pkg.text.lines;
}

function groupLines(lines) {
  const groupSize = Math.max(1, Math.ceil(lines.length / 6));
  const groups = [];
  for (let index = 0; index < lines.length; index += groupSize) {
    groups.push(lines.slice(index, index + groupSize));
  }
  return groups;
}

function inferEmotion(text, index, count) {
  if (/[愁悲泪恨孤冷凄怆病苦]/u.test(text)) return "低回、凝重";
  if (/[壮豪威烈胜宏阔昂扬]/u.test(text)) return "昂扬、开阔";
  if (/[归乡家相思离别送别]/u.test(text)) return "思念、回望";
  if (/[静清空澄悠然月光明月]/u.test(text)) return "安静、澄明";
  if (/[雨雪霜寒]/u.test(text)) return "清冷、收束";
  if (index === 0) return "进入、铺陈";
  if (index === count - 1) return "收束、余韵";
  return "展开、转折";
}

function inferIntensity(text, index, count) {
  if (/[怒惊涛洪波霹雳壮威烈烽火]/u.test(text)) return 0.82;
  if (/[愁悲泪恨凄怆]/u.test(text)) return 0.68;
  if (/[静清空悠然微冷]/u.test(text)) return 0.34;
  const position = count === 1 ? 0.5 : index / (count - 1);
  return Number((0.44 + Math.sin(position * Math.PI) * 0.16).toFixed(2));
}

function buildSegments(pkg, lines) {
  const notes = new Map(
    (pkg.interpretation?.line_notes ?? []).map((note) => [
      note.line_id,
      note.text
    ])
  );
  const keyImages = pkg.interpretation?.key_images ?? [];
  const groups = groupLines(lines);
  return groups.map((group, index) => {
    const ids = group.map((line) => line.line_id);
    const texts = group.map((line) => line.zh_hans);
    const meanings = ids.map((id) => notes.get(id)).filter(Boolean);
    const combined = `${texts.join(" ")} ${meanings.join(" ")}`;
    const first = ids[0];
    const last = ids.at(-1);
    return {
      segment_id: first === last ? `segment-${first}` : `segment-${first}-${last}`,
      line_ids: ids,
      phrases: texts,
      meaning:
        meanings
          .map((meaning) => meaning.replace(/[。；;]+$/u, ""))
          .join("；") || `以“${texts.join("；")}”推进本段诗意。`,
      emotion: inferEmotion(combined, index, groups.length),
      scene_cues: [
        ...keyImages.slice(index % Math.max(1, keyImages.length), index % Math.max(1, keyImages.length) + 1),
        ...texts.map((text) => `诗句画面：${text}`)
      ],
      intensity: inferIntensity(combined, index, groups.length)
    };
  });
}

function buildSoundscapePrompts(pkg) {
  const profileIds = soundProfileIds[pkg.package_id];
  if (!profileIds) {
    throw new Error(`Missing sound profile mapping for ${pkg.package_id}`);
  }
  const title = pkg.poem.title;
  const themeName = pkg.scene.themes[0].name;
  return profileIds.map((profileId) => {
    const profile = soundProfiles[profileId];
    return {
      prompt_id: `sound-${profileId}`,
      role: profile.role,
      prompt: `为《${title}》“${themeName}”主题制作现代艺术化环境声候选。${profile.prompt}作为朗读下方的低音量独立分层，不声称复原历史现场。`,
      loopable: true,
      duration_seconds: 45
    };
  });
}

function buildPromptPackage(pkg) {
  const theme = pkg.scene.themes[0];
  const lines = selectedLines(pkg);
  const keyImages = pkg.interpretation?.key_images ?? [];
  const context = pkg.scene.author_context ?? {};
  const palette = theme.palette ?? [];
  const imageSummary = keyImages.join("、");
  const contextSummary = [
    context.time,
    context.place,
    context.life_stage,
    context.event
  ]
    .filter(Boolean)
    .join("；");
  const subject =
    "人物如确有必要只作身份不确定的远景剪影，不出现清晰面孔、作者肖像或未经文本支持的服饰细节";
  const commonNegative =
    "不要文字、书法、印章、Logo、可见水印、现代建筑、现代交通、塑料制品、清晰人脸、影视海报、仙侠奇观、夸张神圣光效或历史复原声明。";
  return {
    prompt_package_id: `prompt-${theme.theme_id.replace(/^theme-/u, "")}`,
    prompt_package_version: "1.0.0",
    prompt_language: "zh-Hans",
    source_line_ids: lines.map((line) => line.line_id),
    creative_direction: {
      concept: `围绕《${pkg.poem.title}》的“${theme.name}”主题展开，以${imageSummary}为视觉锚点。${pkg.scene.mood_interpretation}`,
      historical_boundary: `只采用诗文、已列来源和作者处境中可支持的线索：${contextSummary}。${subject}；画面不得声称复原真实历史现场或提供唯一解释。`,
      visual_style: `采用当代水墨、纸本颗粒与克制的空间分层，主色依据 ${palette.join("、")}。保留足够留白供正文和播放器叠加，动态元素必须可拆分并有静态降级。`,
      emotional_arc:
        pkg.interpretation?.short_summary ?? pkg.scene.mood_interpretation,
      negative_constraints: [
        "不得表现为历史现场复原或诗意唯一解释",
        "不得生成作者真实肖像、虚构文物、史料或学术证据",
        "不得出现现代物件、错误文字、书法、印章、Logo 或可见水印",
        "不得采用影视海报、仙侠、游戏战斗或旅游宣传构图",
        "不得让装饰遮挡诗文、播放器或无障碍控件"
      ]
    },
    semantic_segments: buildSegments(pkg, lines),
    image_prompts: [
      {
        prompt_id: "image-master-wide",
        purpose: "background-master",
        prompt: `为${pkg.poem.author.dynasty}${pkg.poem.author.name}《${pkg.poem.title}》创作“${theme.name}”现代艺术化诗词背景。核心意象为${imageSummary}；环境线索参考${contextSummary}。采用当代水墨、克制矿物色与纸本肌理，色彩依据 ${palette.join("、")}，建立清晰前中远景。${subject}。主体视觉放在左下或边缘，中央至右侧保持安静留白，便于叠加诗文，并允许前端分别控制风、雨、水、雾、光等效果。这是编辑性的现代意境设计，不是历史现场复原。`,
        negative_prompt: commonNegative,
        aspect_ratio: "3:2",
        safe_area: {
          x: 0.42,
          y: 0.08,
          width: 0.5,
          height: 0.84
        }
      },
      {
        prompt_id: "image-mobile",
        purpose: "background-mobile",
        prompt: `沿用《${pkg.poem.title}》“${theme.name}”主题和${imageSummary}，重新设计竖向移动端构图。关键意象集中在中下部并保持层次，上下方为标题、诗文和播放器保留连续安全区域；保持 ${palette.join("、")} 与当代水墨纸本风格，不增加原诗没有的新人物或新事件。这是现代艺术化意境设计。`,
        negative_prompt: `不要把宽图机械裁切；${commonNegative}`,
        aspect_ratio: "4:5",
        safe_area: {
          x: 0.1,
          y: 0.08,
          width: 0.8,
          height: 0.84
        }
      },
      {
        prompt_id: "image-reduced-motion",
        purpose: "reduced-motion",
        prompt: `生成《${pkg.poem.title}》“${theme.name}”主题的静态低动态终帧，以${imageSummary}表达完整诗意。画面边缘清晰、对比克制，不依赖粒子、雨线、闪烁、水波或镜头移动也能成立，并为正文保留稳定留白。`,
        negative_prompt: `不要运动模糊、粒子轨迹、闪烁高光或必须依赖动画才能理解的元素；${commonNegative}`,
        aspect_ratio: "3:2",
        safe_area: {
          x: 0.42,
          y: 0.08,
          width: 0.5,
          height: 0.84
        }
      }
    ],
    soundscape_prompts: buildSoundscapePrompts(pkg),
    generation_policy: {
      mode: "offline-candidate-only",
      human_review_required: true,
      runtime_generation_allowed: false,
      automatic_publication_allowed: false,
      preserve_provenance: true,
      output_label: "AI 辅助生成的现代艺术化意境设计"
    },
    review_checklist: [
      "核对每个语义分段、关键意象和提示词均可追溯到所引用诗句或已列来源",
      "确认画面与环境声没有被表述为历史现场、作者真实形象或诗意唯一解释",
      "检查图片不存在错误文字、可见水印、现代物件、畸变人物和文化误置",
      "检查环境声不含朗读、对白、版权不明旋律、现代机械声或伪造历史音景",
      "保留供应商、模型、请求摘要、输出摘要、内容凭据和人工修改记录",
      "确认桌面、移动、低动态、纯文本和关闭环境声时均可完整使用",
      "由非生成提交人完成视觉、听觉、权利、安全和无障碍审核后再进入发布流程"
    ]
  };
}

const dingfengboTemplate = JSON.parse(
  await readFile(dingfengboTemplatePath, "utf8")
);
const poemFiles = await discoverPoemFiles(poemsDir);
let skippedCount = 0;
let updatedCount = 0;

for (const poemFile of poemFiles) {
  const pkg = JSON.parse(await readFile(poemFile, "utf8"));
  if (pkg.scene?.themes?.length !== 1) {
    throw new Error(
      `${path.relative(repoRoot, poemFile)} must contain exactly one theme`
    );
  }
  if (
    !force &&
    pkg.schema_version === "0.2.0" &&
    pkg.scene.themes[0].prompt_package?.prompt_package_version === "1.0.0"
  ) {
    console.log(`SKIP ${path.relative(repoRoot, poemFile)}`);
    skippedCount += 1;
    continue;
  }

  pkg.schema_version = "0.2.0";
  pkg.package_version = "0.2.0";
  pkg.scene.themes[0].prompt_package =
    pkg.package_id === "song-sushi-dingfengbo-moting-chuanlin-dayesheng"
      ? structuredClone(dingfengboTemplate)
      : buildPromptPackage(pkg);
  pkg.provenance.updated_at = "2026-07-27T00:00:00+08:00";
  if (!pkg.provenance.change_note?.includes("ROPP 0.2.0")) {
    pkg.provenance.change_note = [pkg.provenance.change_note, migrationNote]
      .filter(Boolean)
      .join(" ");
  }

  await writeFile(poemFile, `${JSON.stringify(pkg, null, 2)}\n`, "utf8");
  console.log(`UPDATED ${path.relative(repoRoot, poemFile)}`);
  updatedCount += 1;
}

console.log(
  `ROPP 0.2 migration complete: ${updatedCount} updated, ${skippedCount} skipped.`
);
