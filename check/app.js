/* =========================================================================
   마성의 김프로 · 내 스윙 자가진단 & 드릴 처방기 (v2)
   - 기본 흐름: 6단계 블라인드 A/B 비교 (어드레스 → 백스윙 → 전환 → 하체 → 임팩트 → 피니시)
   - 보조 흐름: 증상 5문항 빠른 진단
   ========================================================================= */

/* =========================================================================
   ▼▼ 관리자 설정 (구글 시트 연동) ▼▼
   구글 시트를 [파일 → 공유 → 웹에 게시 → 전체 공개 → CSV]로 퍼블리시한 뒤,
   아래 따옴표 안에 그 주소(https://docs.google.com/spreadsheets/.../pub?output=csv)를
   붙여넣고 저장(Commit)하면 코드를 더 건드리지 않고 주차별 영상·드릴이 바뀝니다.
   비워 두면 같은 폴더의 drills.json 내용을 그대로 사용합니다.
   시트 열 제목: 주차 | 종류 | 제목 | 출처 | 한줄설명 | 하는법 | 체크포인트 | 유튜브링크
   (종류 = 영상 또는 드릴, 체크포인트는 | 로 구분)
   ※ 진단 문항·단계별 A/B 그림/사진·원인 문구·가격은 drills.json 또는 이 파일에서 수정합니다.
      자세한 방법은 admin-guide.html 을 보세요.
   ========================================================================= */
const SHEET_CSV_URL = "";

const DATA_URL = "drills.json";
const CHECK_URL = "https://jongprogolf-droid.github.io/kim/check/";
const STORE_KEY = "kjp_swing_check_v2";
const FONT = '"Pretendard Variable", Pretendard, -apple-system, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';

const $ = (sel, root) => (root || document).querySelector(sel);
const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const safeUrl = (u) => (/^(https:\/\/|tel:|\/|\.\.\/)/.test(String(u || "")) ? u : "#");

const state = {
  data: null,
  mode: "structure",
  step: 0,
  answers: {},
  flips: {},
  res: null,
  busy: false,
  dtlMode: "ok",
  lines: { hips: true, plane: true, spine: true, hands: true },
  inquiryStage: null,
  inquiryMsg: "",
  cardCanvases: null,
  cardDataUrls: null,
  posterDataUrl: null,
  qrObj: null
};
let toastTimer = null;
let printBackup = null;

document.addEventListener("DOMContentLoaded", init);

async function init() {
  $("#quiz-back").addEventListener("click", goBack);
  $("#quiz-mode-switch").addEventListener("click", () => startQuiz(state.mode === "structure" ? "symptom" : "structure"));
  bindQrModal();
  window.addEventListener("beforeprint", onBeforePrint);
  window.addEventListener("afterprint", onAfterPrint);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !$("#qr-modal").hidden) closeQrModal();
  });
  try {
    state.data = await loadData();
  } catch (err) {
    console.error("데이터 로드 실패", err);
    const box = $("#load-error");
    if (box) box.hidden = false;
    return;
  }
  renderHeroWeeks();
  updateResumeChip();
  const startBtn = $("#start-btn");
  const symBtn = $("#start-symptom-btn");
  startBtn.disabled = false;
  symBtn.disabled = false;
  startBtn.addEventListener("click", () => startQuiz("structure"));
  symBtn.addEventListener("click", () => startQuiz("symptom"));
  const resumeBtn = $("#resume-btn");
  resumeBtn.addEventListener("click", () => {
    const saved = loadSaved();
    if (!saved) { updateResumeChip(); return; }
    state.mode = saved.mode;
    state.answers = saved.answers;
    state.flips = saved.flips || {};
    showResultFromAnswers();
  });
}

/* ---------------- data ---------------- */
async function loadData() {
  const res = await fetch(DATA_URL, { cache: "no-store" });
  if (!res.ok) throw new Error("HTTP " + res.status);
  const data = await res.json();
  if (SHEET_CSV_URL) {
    try {
      const r = await fetch(SHEET_CSV_URL, { cache: "no-store" });
      if (!r.ok) throw new Error("sheet HTTP " + r.status);
      const text = await r.text();
      applySheetCsv(data, text);
      console.info("[자가진단] 구글 시트 CSV의 주차별 영상·드릴을 반영했습니다.");
    } catch (err) {
      console.warn("[자가진단] 구글 시트 CSV를 불러오지 못해 drills.json 원본으로 표시합니다.", err);
    }
  }
  return data;
}

function parseCsv(text) {
  const rows = [];
  let row = [], cur = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') {
        if (text[i + 1] === '"') { cur += '"'; i++; } else { q = false; }
      } else cur += c;
    } else {
      if (c === '"') q = true;
      else if (c === ",") { row.push(cur); cur = ""; }
      else if (c === "\n") { row.push(cur); rows.push(row); row = []; cur = ""; }
      else if (c === "\r") { /* skip */ }
      else cur += c;
    }
  }
  if (cur.length || row.length) { row.push(cur); rows.push(row); }
  return rows.filter((r) => r.some((x) => String(x).trim() !== ""));
}

function applySheetCsv(data, text) {
  const rows = parseCsv(String(text).replace(/^\uFEFF/, ""));
  if (rows.length < 2) throw new Error("CSV에 행이 없습니다");
  const norm = (s) => String(s || "").replace(/\s+/g, "").replace(/_/g, "").toLowerCase();
  const head = rows[0].map(norm);
  const find = (names) => head.findIndex((h) => names.some((n) => h === norm(n) || h.includes(norm(n))));
  const iWeek = find(["주차", "week"]);
  const iKind = find(["종류", "구분", "type", "kind"]);
  const iTitle = find(["제목", "이름", "title", "name"]);
  const iBy = find(["출처", "채널", "by", "channel"]);
  const iSum = find(["한줄설명", "요약", "설명", "summary", "desc"]);
  const iHow = find(["하는법", "방법", "how"]);
  const iChecks = find(["체크포인트", "체크", "checks", "check"]);
  const iUrl = find(["유튜브링크", "영상링크", "링크", "url", "link"]);
  if ([iWeek, iKind, iTitle, iUrl].some((i) => i < 0)) throw new Error("CSV 헤더가 부족합니다 (주차/종류/제목/유튜브링크)");
  const cell = (r, i) => (i >= 0 && i < r.length ? String(r[i] == null ? "" : r[i]).trim() : "");
  const bucket = {};
  for (const r of rows.slice(1)) {
    const wk = parseInt(cell(r, iWeek).replace(/[^0-9]/g, ""), 10);
    const title = cell(r, iTitle);
    const url = cell(r, iUrl);
    if (!wk || !title || !/^https:\/\//.test(url)) continue;
    const kind = cell(r, iKind);
    const b = (bucket[wk] = bucket[wk] || { videos: [], drills: [] });
    if (kind.includes("드릴")) {
      const checks = cell(r, iChecks).split(/[|\n]/).map((s) => s.trim()).filter(Boolean);
      b.drills.push({
        id: "sheet-" + wk + "-d" + b.drills.length,
        name: title,
        by: cell(r, iBy) || "직접 추가",
        summary: cell(r, iSum),
        how: cell(r, iHow),
        checks: checks.length ? checks : ["체크포인트는 영상에서 확인하세요"],
        url: url,
        places: ["home", "range", "screen"]
      });
    } else {
      b.videos.push({ title: title, channel: cell(r, iBy), url: url, main: b.videos.length === 0 });
    }
  }
  let applied = 0;
  data.weeks.forEach((w) => {
    const b = bucket[w.week];
    if (!b) return;
    if (b.videos.length) w.videos = b.videos;
    if (b.drills.length) w.drills = b.drills;
    applied++;
  });
  if (!applied) throw new Error("유효한 주차 행이 없습니다");
  data._sheetApplied = applied;
}

/* ---------------- hero helpers ---------------- */
function renderHeroWeeks() {
  const wrap = $("#hero-weeks");
  if (!wrap || !state.data) return;
  wrap.innerHTML = state.data.weeks.map((w) =>
    `<div class="hw-cell"><b>${esc(w.week)}</b><span>${esc(w.short || w.title)}</span></div>`
  ).join("");
}

function saveProgress() {
  if (!state.data) return;
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify({
      mode: state.mode,
      answers: state.answers,
      flips: state.mode === "structure" ? state.flips : {}
    }));
  } catch (e) { /* ignore */ }
}
function loadSaved() {
  try {
    const s = JSON.parse(localStorage.getItem(STORE_KEY) || "null");
    if (!s || !s.answers || !state.data) return null;
    if (s.mode === "structure") {
      const ok = state.data.stages.every((st) => st.options.some((o) => o.id === s.answers[st.id]));
      return ok ? s : null;
    }
    if (s.mode === "symptom") {
      const ok = state.data.questions.every((q) => q.options.some((o) => o.id === s.answers[q.id]));
      return ok ? s : null;
    }
    return null;
  } catch (e) { return null; }
}
function clearSaved() {
  try { localStorage.removeItem(STORE_KEY); } catch (e) { /* ignore */ }
}
function updateResumeChip() {
  const rb = $("#resume-btn");
  if (rb) rb.hidden = !loadSaved();
}

/* ---------------- views & quiz ---------------- */
function showView(name) {
  ["hero", "quiz", "result"].forEach((v) => { const el = $("#view-" + v); if (el) el.hidden = v !== name; });
  document.body.dataset.view = name;
  window.scrollTo(0, 0);
}

function startQuiz(mode) {
  state.mode = mode === "symptom" ? "symptom" : "structure";
  state.step = 0;
  state.answers = {};
  state.flips = {};
  state.busy = false;
  state.res = null;
  if (state.mode === "structure") {
    state.data.stages.forEach((st) => { state.flips[st.id] = Math.random() < 0.5; });
  }
  showView("quiz");
  renderQuestion();
}

function quizLength() {
  return state.mode === "structure" ? state.data.stages.length : state.data.questions.length;
}

function renderProgress(total, idx) {
  const bar = $("#progress");
  bar.className = "progress" + (total === 6 ? " six" : "");
  bar.innerHTML = Array.from({ length: total }).map((_, i) => {
    const cls = i < idx ? "done" : (i === idx ? "now" : "");
    return `<span class="${cls}"></span>`;
  }).join("");
}

function optionPhoto(stage, opt) {
  const idx = stage.options.indexOf(opt);
  const ph = (opt && opt.photo) || (idx === 0 ? stage.photoA : (idx === 1 ? stage.photoB : "")) || "";
  return String(ph).trim();
}
function isImagePath(ph) {
  return /^https:\/\//i.test(ph) || /^(\.{0,2}\/)?[\w\-./]+\.(png|jpe?g|webp|svg|gif)(\?.*)?$/i.test(ph);
}
function visualHtml(stage, opt) {
  const ph = optionPhoto(stage, opt);
  if (ph && isImagePath(ph)) return `<img class="ab-img" src="${esc(ph)}" alt="" loading="lazy">`;
  const V = window.STAGE_VISUALS || {};
  if (opt && opt.visual && V[opt.visual]) return V[opt.visual];
  return '<svg class="ab-svg" viewBox="0 0 180 200" aria-hidden="true"><rect width="180" height="200" rx="14" fill="#EFF4EE"/><circle cx="62" cy="58" r="16" fill="none" stroke="#8FA39A" stroke-width="4"/><path d="M74 78 Q96 120 78 164" fill="none" stroke="#8FA39A" stroke-width="6" stroke-linecap="round"/></svg>';
}

function renderQuestion() {
  const total = quizLength();
  const isStruct = state.mode === "structure";
  const q = isStruct ? state.data.stages[state.step] : state.data.questions[state.step];
  const qid = isStruct ? q.id : q.id;

  $("#step-now").textContent = state.step + 1;
  $("#step-total").textContent = total;
  $("#quiz-brand").textContent = isStruct ? "6단계 블라인드 비교" : "증상 빠른 진단";
  renderProgress(total, state.step);

  const sw = $("#quiz-mode-switch");
  sw.textContent = isStruct ? "증상 하나로 빠르게 진단하기 (5문항) →" : "← 6단계 블라인드 A/B 비교로 정확하게 진단하기";

  $("#q-eyebrow").textContent = isStruct ? (`${q.no} ${q.name} · A/B 블라인드 비교`) : q.eyebrow;
  $("#q-title").textContent = q.question;
  $("#q-hint").textContent = q.hint || "";

  const wrap = $("#options");
  if (isStruct) {
    wrap.className = "ab-grid";
    const order = state.flips[q.id] ? [q.options[1], q.options[0]] : [q.options[0], q.options[1]];
    wrap.innerHTML = order.map((opt, i) => {
      const letter = i === 0 ? "A" : "B";
      const selected = state.answers[q.id] === opt.id;
      return `<div class="ab-card${selected ? " selected" : ""}" data-opt="${esc(opt.id)}">
        <button type="button" class="ab-pick" aria-pressed="${selected ? "true" : "false"}">
          <span class="ab-letter"><i>${letter}</i>타입</span>
          <span class="ab-visual">${visualHtml(q, opt)}</span>
          <span class="ab-cta">내 스윙은 이쪽 <span aria-hidden="true">→</span></span>
        </button>
        <button type="button" class="ab-more" aria-expanded="false">설명 보기 ⌄</button>
        <div class="ab-desc" hidden>${esc(opt.desc || "")}</div>
      </div>`;
    }).join("") + '<p class="ab-hint"><b>블라인드</b> A·B 순서는 매번 무작위로 바뀌어요. 어떤 쪽이 구조형인지는 결과에서 알려 드립니다. 그림이 헷갈리면 <b>설명 보기</b>를 눌러 보세요.</p>';
    $$(".ab-pick", wrap).forEach((btn) => btn.addEventListener("click", () => {
      const card = btn.closest(".ab-card");
      chooseOption(qid, card.dataset.opt, card);
    }));
    $$(".ab-more", wrap).forEach((btn) => btn.addEventListener("click", () => {
      const card = btn.closest(".ab-card");
      const desc = $(".ab-desc", card);
      const open = desc.hidden;
      desc.hidden = !open;
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      btn.textContent = open ? "설명 접기 ⌃" : "설명 보기 ⌄";
    }));
  } else {
    wrap.className = "options";
    wrap.innerHTML = q.options.map((o) => {
      const selected = state.answers[q.id] === o.id;
      return `<button type="button" class="opt${selected ? " selected" : ""}" data-opt="${esc(o.id)}" aria-pressed="${selected ? "true" : "false"}">
        <span class="glyph" aria-hidden="true">${esc(o.glyph || "•")}</span>
        <span class="o-body"><span class="o-label">${esc(o.label)}</span><span class="o-desc">${esc(o.desc || "")}</span></span>
        <span class="o-arrow" aria-hidden="true">→</span>
      </button>`;
    }).join("");
    $$(".opt", wrap).forEach((btn) => btn.addEventListener("click", () => chooseOption(qid, btn.dataset.opt, btn)));
  }

  const body = $("#quiz-body");
  body.classList.remove("in");
  void body.offsetWidth;
  body.classList.add("in");
}

function chooseOption(qid, optId, el) {
  if (state.busy) return;
  state.busy = true;
  state.answers[qid] = optId;
  saveProgress();
  const wrap = $("#options");
  if (state.mode === "structure") {
    $$(".ab-card", wrap).forEach((card) => {
      const on = card === el;
      card.classList.toggle("selected", on);
      const pick = $(".ab-pick", card);
      if (pick) pick.setAttribute("aria-pressed", on ? "true" : "false");
    });
  } else {
    $$(".opt", wrap).forEach((b) => {
      const on = b === el;
      b.classList.toggle("selected", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
  }
  setTimeout(() => {
    state.busy = false;
    if (state.step >= quizLength() - 1) {
      showResultFromAnswers();
    } else {
      state.step += 1;
      renderQuestion();
    }
  }, 190);
}

function goBack() {
  if (state.busy) return;
  if (state.step <= 0) { showView("hero"); return; }
  state.step -= 1;
  renderQuestion();
}

/* ---------------- week helpers ---------------- */
function buildPathText(startWeek, focus) {
  const arr = [];
  for (let n = startWeek; n <= 8; n++) arr.push(n + "주차");
  const before = (focus || []).filter((w) => w.week < startWeek).map((w) => w.week + "주차");
  return "추천 경로: " + (arr.length ? arr.join(" → ") : "8주차") + (before.length ? " · 먼저 보강: " + before.join(" · ") : "");
}
function buildWeekCells(data, startWeek, focus) {
  return data.weeks.map((w) => {
    const n = w.week;
    let st = "later";
    if (n === startWeek) st = "start";
    else if ((focus || []).some((f) => f.week === n)) st = "focus";
    else if (n < startWeek) st = "before";
    return { n: n, short: w.short || w.title, state: st };
  });
}
function weekKeyToNo(data, key) {
  const w = data.weeks.find((x) => x.key === key);
  return w ? w.week : null;
}

/* ---------------- diagnosis engine: 6-stage structure ---------------- */
function chooseStructureDrills(data, mixed, startWeek) {
  const byNo = new Map(data.weeks.map((w) => [w.week, w]));
  const out = [], used = new Set(), usedWeeks = new Set();
  const addFrom = (weekNo, role, stageNo) => {
    const wk = byNo.get(weekNo);
    if (!wk || !Array.isArray(wk.drills)) return false;
    for (const d of wk.drills) {
      if (used.has(d.id)) continue;
      used.add(d.id);
      usedWeeks.add(weekNo);
      out.push(Object.assign({}, d, {
        weekNo: weekNo,
        weekTitle: wk.title,
        weekPass: (wk.pass || []).slice(),
        role: role,
        stageNo: stageNo || null
      }));
      return true;
    }
    return false;
  };
  if (!mixed.length) {
    const plan = [[5, "05 임팩트 정밀 조정 드릴"], [7, "07 피니시 정밀 조정 드릴"], [8, "08 자립 루틴 드릴"]];
    plan.forEach((p) => { if (out.length < 3) addFrom(p[0], p[1], null); });
    return out;
  }
  mixed.slice(0, 3).forEach((r) => {
    const st = r.stage;
    const firstKey = (st.weekKeys || [])[0];
    const wkNo = weekKeyToNo(data, firstKey) || st.week;
    addFrom(wkNo, st.no + " " + st.name + " 교정 드릴", st.no);
  });
  if (mixed.some((r) => r.stage.id === "finish") && out.length < 3) {
    addFrom(7, "06 피니시 보강 드릴", "06");
  }
  const order = [];
  for (let n = startWeek; n <= 8; n++) order.push(n);
  for (let n = startWeek - 1; n >= 1; n--) order.push(n);
  [true, false].forEach((freshOnly) => {
    order.forEach((n) => {
      if (out.length >= 3) return;
      if (freshOnly && usedWeeks.has(n)) return;
      addFrom(n, "보강 드릴", null);
    });
  });
  return out.slice(0, 3);
}

function buildStructurePrescription(mixed, drills, startWeek) {
  const items = [];
  mixed.slice(0, 3).forEach((r) => {
    const st = r.stage;
    const mine = drills.filter((d) => d.stageNo === st.no);
    items.push({
      label: st.no + " " + st.name,
      tag: "보상형",
      causeLine: r.chosen.cause,
      fixLine: r.chosen.fix || "",
      drills: mine.map((d) => d.name + " · " + (d.by || "")),
      check: (mine[0] && mine[0].checks && mine[0].checks[0]) || ""
    });
  });
  const usedNames = new Set();
  items.forEach((it) => it.drills.forEach((d) => usedNames.add(d)));
  for (const d of drills) {
    if (items.length >= 2) break;
    const nm = d.name + " · " + (d.by || "");
    if (usedNames.has(nm)) continue;
    items.push({
      label: d.weekNo + "주차 · " + d.weekTitle,
      tag: mixed.length ? "보강" : "정밀 조정",
      causeLine: mixed.length ? "같은 주차의 짝 드릴로 몸에 완전히 익히세요." : "기본 구조가 잡혀 있으니 정밀 조정으로 마무리하세요.",
      fixLine: "추천 시작 주차: " + startWeek + "주차",
      drills: [nm],
      check: (d.checks && d.checks[0]) || ""
    });
    usedNames.add(nm);
  }
  return items.slice(0, 3);
}

function computeStructureResult(data, answers) {
  const counts = { structure: 0, compensation: 0 };
  const stageResults = data.stages.map((st) => {
    const chosen = st.options.find((o) => o.id === answers[st.id]) || st.options[0];
    const type = chosen.type === "compensation" ? "compensation" : "structure";
    counts[type] += 1;
    return { stage: st, chosen: chosen, type: type };
  });
  const mixed = stageResults.filter((r) => r.type === "compensation");
  const byKey = new Map(data.weeks.map((w) => [w.key, w]));
  const byNo = new Map(data.weeks.map((w) => [w.week, w]));
  const focusKeys = [];
  mixed.forEach((r) => {
    (r.stage.weekKeys || ["w" + r.stage.week]).forEach((k) => {
      if (byKey.has(k) && !focusKeys.includes(k)) focusKeys.push(k);
    });
  });

  let startWeek, overridden = false, startReason;
  if (mixed.length === 0) {
    ["w5", "w7", "w8"].forEach((k) => { if (!focusKeys.includes(k)) focusKeys.push(k); });
    startWeek = 5;
    overridden = true;
    startReason = "6단계 모두 구조형입니다. 기본 구조가 이미 잡혀 있으니 5주차 임팩트·릴리즈부터 정밀 조정으로 마무리하면 가장 빠릅니다.";
  } else if (mixed.length >= 4) {
    startWeek = 1;
    overridden = true;
    startReason = "보상형이 " + mixed.length + "곳이라 하나씩 따로 고치기보다, 1주차 어드레스·그립부터 기준을 다시 잡는 게 가장 빠릅니다. 약점 단계는 아래 처방 드릴로 바로 확인하세요.";
  } else {
    const first = mixed[0];
    const firstKey = (first.stage.weekKeys || [])[0];
    startWeek = weekKeyToNo(data, firstKey) || first.stage.week;
    const tail = mixed.length > 1
      ? " 이어서 " + mixed.slice(1).map((m) => m.stage.no + " " + m.stage.name).join(" · ") + " 순서로 고치면 가장 빠릅니다."
      : " 여기부터 잡고 " + (startWeek < 8 ? (startWeek + 1) + "주차로 이어가면" : "8주를 마무리하면") + " 가장 빠릅니다.";
    startReason = first.stage.no + " " + first.stage.name + " 단계에서 보상형이 나왔습니다." + tail;
  }
  ["w5", "w7", "w8", "w6", "w4", "w3", "w2", "w1"].forEach((k) => {
    if (focusKeys.length < 3 && !focusKeys.includes(k)) focusKeys.push(k);
  });
  const focus = focusKeys.slice(0, 3).map((k) => byKey.get(k)).filter(Boolean);
  const startWk = byNo.get(startWeek) || data.weeks[0];
  const drills = chooseStructureDrills(data, mixed, startWeek);

  let lead, causeSum, causeList;
  if (mixed.length) {
    lead = mixed.slice(0, 3).map((m) => m.stage.no + " " + m.stage.name).join(" · ") + "에 손 보상이 섞여 있습니다.";
    causeSum = mixed.slice(0, 2).map((r) => r.chosen.detail).join(" ") + (mixed.length > 2 ? " 나머지 보상형 단계도 손으로 동작을 맞추려는 같은 원리에서 나옵니다." : "");
    causeList = mixed.map((r) => ({
      key: r.stage.no + " " + r.stage.name,
      val: r.chosen.cause,
      fix: r.chosen.fix || ""
    }));
  } else {
    lead = "6단계 모두 구조형 — 기본 구조가 잡혀 있습니다.";
    causeSum = "어드레스부터 피니시까지 6단계가 모두 구조형입니다. 손으로 동작을 맞추는 대신 몸의 회전과 클럽 헤드 무게로 스윙하는 기본이 잡혀 있어, 임팩트·피니시 정밀 조정만 얹으면 스코어가 바뀝니다.";
    causeList = [{
      key: "전 단계 구조형",
      val: "지금 구조를 유지하면서 임팩트·피니시 정밀 조정에 집중하세요.",
      fix: "추천 시작 주차: 5주차 임팩트 & 릴리즈"
    }];
  }

  const lineFocus = [];
  mixed.forEach((r) => (r.chosen.lines || []).forEach((l) => { if (!lineFocus.includes(l)) lineFocus.push(l); }));
  if (!lineFocus.length) { lineFocus.push("spine", "hips"); }

  const headline = "구조형 " + counts.structure + " · 보상형 " + counts.compensation;
  const cardsRows = stageResults.map((r) => ({
    no: r.stage.no,
    name: r.stage.name,
    status: r.type === "structure" ? "구조" : "보상(섞임)",
    type: r.type,
    sub: r.chosen.title
  }));
  const routine = {
    title: "오늘의 연습 루틴",
    tag: "6단계 처방 기준",
    items: [
      "처방 드릴 1번을 빈 스윙으로 천천히 10회",
      "같은 드릴로 실제 공 10구 — 체크포인트 1가지만 의식하기",
      "폰을 측면(DTL)에 두고 스윙 1회 촬영 → 아래 4개 기준선과 비교"
    ],
    tip: "영상은 한 번만 찍어도 충분합니다. 내 답변과 관련된 기준선(점 표시)부터 확인하세요.",
    homework: startWk.homework || ""
  };

  return {
    mode: "structure",
    stageResults: stageResults,
    counts: counts,
    mixedStages: mixed,
    cardsRows: cardsRows,
    headline: headline,
    lead: lead,
    chips: ["6단계 A/B 비교", "구조형 " + counts.structure, "보상형 " + counts.compensation],
    causeSum: causeSum,
    causeList: causeList,
    startWeek: startWeek,
    startWk: startWk,
    overridden: overridden,
    startReason: startReason,
    focus: focus,
    drills: drills,
    lineFocus: lineFocus,
    routine: routine,
    prescription: buildStructurePrescription(mixed, drills, startWeek),
    shareLabel: headline,
    inquiryDefaultStage: mixed.length ? mixed[0].stage.id : null,
    pathText: buildPathText(startWeek, focus),
    weekCells: buildWeekCells(data, startWeek, focus)
  };
}

/* ---------------- diagnosis engine: symptom quick check ---------------- */
function chooseSymptomDrills(data, startWeek, focus, place) {
  const byNo = new Map(data.weeks.map((w) => [w.week, w]));
  const out = [], used = new Set();
  const compat = (d) => (Array.isArray(d.places) && d.places.includes(place) ? 1 : 0);
  const pick = (weekNo, role) => {
    const wk = byNo.get(weekNo);
    if (!wk || !Array.isArray(wk.drills)) return false;
    const cands = wk.drills.map((d, i) => ({ d: d, i: i }))
      .sort((a, b) => compat(b.d) - compat(a.d) || a.i - b.i)
      .map((x) => x.d);
    for (const d of cands) {
      if (used.has(d.id)) continue;
      used.add(d.id);
      out.push(Object.assign({}, d, { weekNo: weekNo, weekTitle: wk.title, weekPass: (wk.pass || []).slice(), role: role }));
      return true;
    }
    return false;
  };
  const f0 = focus[0].week;
  const f1 = focus[1] ? focus[1].week : null;
  const f2 = focus[2] ? focus[2].week : null;
  const order = [];
  if (startWeek === f0) {
    order.push([startWeek, "이번 주 시작 드릴"], [startWeek, "같이 하는 핵심 드릴"], [f1 || startWeek, "보강 드릴"], [f2 || startWeek, "추가 보강 드릴"]);
  } else {
    order.push([startWeek, "기초 시작 드릴"], [f0, "핵심 교정 드릴"], [(f1 && f1 !== startWeek && f1 !== f0) ? f1 : f0, "보강 드릴"], [startWeek, "추가 기본기 드릴"]);
  }
  order.forEach((pair) => { if (out.length < 3) pick(pair[0], pair[1]); });
  if (out.length < 3) data.weeks.forEach((w) => { if (out.length < 3) pick(w.week, "추가 보강 드릴"); });
  return out.slice(0, 3);
}

function computeSymptomResult(data, answers) {
  const selected = {};
  data.questions.forEach((q) => { selected[q.id] = q.options.find((o) => o.id === answers[q.id]) || q.options[0]; });
  const scores = {};
  data.weeks.forEach((w) => { scores[w.key] = 0; });
  data.questions.forEach((q) => {
    const o = selected[q.id];
    if (!o) return;
    Object.keys(o.weights || {}).forEach((k) => { if (k in scores) scores[k] += o.weights[k]; });
  });
  const ranked = data.weeks.map((w) => ({ w: w, score: scores[w.key] || 0 }))
    .sort((a, b) => b.score - a.score || a.w.week - b.w.week);
  const positives = ranked.filter((x) => x.score > 0);
  const pool = positives.length ? positives : ranked;
  const focus = pool.slice(0, 3).map((x) => x.w);
  const byNo = new Map(data.weeks.map((w) => [w.week, w]));
  const level = selected.level || {};
  let startWeek = focus[0].week;
  let overridden = false;
  const cap = Number(level.startWeekOverride || 0);
  if (cap && startWeek > cap) { startWeek = cap; overridden = true; }
  if (!byNo.has(startWeek)) startWeek = data.weeks[0].week;
  const startWk = byNo.get(startWeek);
  const placeId = selected.place ? selected.place.id : "screen";
  const drills = chooseSymptomDrills(data, startWeek, focus, placeId);
  const top = focus[0], second = focus[1];
  const bf = selected.ballflight, ms = selected.miss, fe = selected.feel, lv = selected.level, pl = selected.place;

  const causeList = [bf, ms, fe].filter((o) => o && o.cause).map((o) => ({ key: o.label, val: o.cause, fix: "" }));
  const causeSum = [top.rootCause, (second && second.week !== top.week ? second.rootCause : "")].filter(Boolean).join(" ");
  const startReason = overridden
    ? ((lv && lv.advice) || "") + " 약점 주차(" + focus.slice(0, 2).map((w) => w.week + "주차").join(" · ") + ")는 아래 처방 드릴로 먼저 맛보세요."
    : "답변에서 가장 많이 겹친 약점이 " + startWeek + "주차(" + startWk.title + ")입니다. 여기부터 잡고 " + (startWeek < 8 ? (startWeek + 1) + "주차로 이어가면" : "8주를 마무리하면") + " 가장 빠릅니다.";

  const lineFocus = [];
  [bf, ms, fe].forEach((o) => ((o && o.lines) || []).forEach((l) => { if (!lineFocus.includes(l)) lineFocus.push(l); }));
  if (!lineFocus.length) lineFocus.push("spine");

  const headline = bf.label + " · " + ms.label;
  const cardsRows = [
    { no: "01", name: "주된 구질", status: bf.label, type: "neutral", sub: bf.desc },
    { no: "02", name: "스트레스 미스", status: ms.label, type: "neutral", sub: ms.desc },
    { no: "03", name: "스윙 느낌", status: fe.label, type: "neutral", sub: fe.desc },
    { no: "04", name: "구력 · 타수", status: lv.label, type: "neutral", sub: lv.desc },
    { no: "05", name: "연습 장소", status: pl.label, type: "neutral", sub: pl.desc }
  ];

  const orderedWeeks = [];
  focus.forEach((w) => { if (drills.some((d) => d.weekNo === w.week) && !orderedWeeks.includes(w.week)) orderedWeeks.push(w.week); });
  drills.forEach((d) => { if (!orderedWeeks.includes(d.weekNo)) orderedWeeks.push(d.weekNo); });
  const prescription = orderedWeeks.slice(0, 3).map((n) => {
    const w = byNo.get(n);
    const dl = drills.filter((d) => d.weekNo === n);
    return {
      label: w.week + "주차 · " + w.title,
      tag: "핵심 약점",
      causeLine: w.headline || w.rootCause,
      fixLine: w.subtitle || "",
      drills: dl.map((d) => d.name + " · " + (d.by || "")),
      check: (dl[0] && dl[0].checks && dl[0].checks[0]) || (w.pass && w.pass[0]) || ""
    };
  });

  const routine = {
    title: "오늘의 연습 루틴",
    tag: pl.label,
    items: Array.isArray(pl.routine) ? pl.routine : [],
    tip: pl.tip || "",
    homework: startWk.homework || ""
  };

  return {
    mode: "symptom",
    selected: selected,
    stageResults: null,
    counts: null,
    mixedStages: null,
    cardsRows: cardsRows,
    headline: headline,
    lead: top.headline,
    chips: [bf, ms, fe, lv, pl].filter(Boolean).map((o) => o.label),
    causeSum: causeSum,
    causeList: causeList,
    startWeek: startWeek,
    startWk: startWk,
    overridden: overridden,
    startReason: startReason,
    focus: focus,
    drills: drills,
    lineFocus: lineFocus,
    routine: routine,
    prescription: prescription,
    shareLabel: headline,
    inquiryDefaultStage: null,
    pathText: buildPathText(startWeek, focus),
    weekCells: buildWeekCells(data, startWeek, focus)
  };
}

/* ---------------- result flow ---------------- */
function showResultFromAnswers() {
  state.res = state.mode === "structure"
    ? computeStructureResult(state.data, state.answers)
    : computeSymptomResult(state.data, state.answers);
  state.dtlMode = "ok";
  state.lines = { hips: true, plane: true, spine: true, hands: true };
  state.inquiryStage = null;
  state.inquiryMsg = "";
  state.cardCanvases = null;
  state.cardDataUrls = null;
  renderResult(state.res);
  showView("result");
  if (state.res.inquiryDefaultStage) selectInquiryStage(state.res.inquiryDefaultStage);
  prepareCards(state.res);
  updateResumeChip();
}

function shortYt(url) {
  const m = String(url || "").match(/(?:v=|shorts\/|youtu\.be\/)([A-Za-z0-9_-]{11})/);
  return m ? "youtu.be/" + m[1] : String(url || "");
}
function todayStr() {
  const n = new Date();
  const p = (x) => String(x).padStart(2, "0");
  return n.getFullYear() + "." + p(n.getMonth() + 1) + "." + p(n.getDate());
}
function todayCompact() {
  return todayStr().replace(/\./g, "");
}

function dtlSvgHtml() {
  const hatches = [];
  for (let y = 70; y <= 290; y += 18) hatches.push("M78 " + y + " L88 " + (y - 8));
  return `
  <svg class="dtl-svg" viewBox="0 0 360 344" role="img" aria-label="측면 DTL 기준선 체크 다이어그램. 어드레스 기준선 4개와 임팩트 자세 OK와 NG를 비교합니다.">
    <defs>
      <marker id="arrRed" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M0 0 L10 5 L0 10 z" fill="#C94836"/>
      </marker>
    </defs>
    <rect x="0" y="0" width="360" height="344" rx="18" fill="#F0F5EF"/>
    <line x1="14" y1="304" x2="346" y2="304" stroke="#B4C2BA" stroke-width="2" stroke-linecap="round"/>
    <text x="344" y="326" text-anchor="end" class="svg-small">목표 방향 →</text>
    <text x="16" y="326" class="svg-small">측면(DTL) 뷰 · 임팩트 비교</text>

    <g class="pose-address" fill="#B3C2BA" stroke="#B3C2BA" stroke-linecap="round" stroke-linejoin="round">
      <path d="M104 230 L96 303" fill="none" stroke-width="13"/>
      <path d="M134 232 L146 303" fill="none" stroke-width="13"/>
      <path d="M84 305 L104 305" fill="none" stroke-width="7"/>
      <path d="M140 305 L166 305" fill="none" stroke-width="7"/>
      <path d="M100 214 L138 222 L142 238 L98 230 Z" stroke-width="4"/>
      <path d="M122 148 L168 134 L140 224 L100 216 Z" stroke-width="4"/>
      <circle cx="152" cy="116" r="17" stroke-width="4" fill="#F0F5EF"/>
      <path d="M150 142 L176 170 L204 198" fill="none" stroke-width="9"/>
      <path d="M140 148 L166 176 L200 200" fill="none" stroke-width="8"/>
      <path d="M204 198 L246 288" fill="none" stroke-width="5"/>
      <path d="M244 290 L266 296" fill="none" stroke-width="7"/>
    </g>

    <g class="line-el" data-line="hips">
      <path d="${hatches.join(" ")}" stroke="#B9C8C0" stroke-width="1.2" opacity=".8"/>
      <line x1="88" y1="52" x2="88" y2="304" stroke="#0F4C3A" stroke-width="1.8" stroke-dasharray="5 5" opacity=".62"/>
      <g class="svg-tag">
        <rect x="14" y="24" width="86" height="24" rx="8"/>
        <text x="20" y="40" class="svg-label">① 힙 벽선</text>
        <text x="92" y="40" text-anchor="end" class="tag-ok only-ok">OK</text>
        <text x="92" y="40" text-anchor="end" class="tag-ng only-ng">NG</text>
      </g>
    </g>

    <g class="line-el" data-line="spine">
      <line x1="110" y1="252" x2="164" y2="86" stroke="#0F4C3A" stroke-width="1.8" stroke-dasharray="5 5" opacity=".62"/>
      <g class="svg-tag">
        <rect x="104" y="24" width="90" height="24" rx="8"/>
        <text x="110" y="40" class="svg-label">③ 척추각선</text>
        <text x="186" y="40" text-anchor="end" class="tag-ok only-ok">OK</text>
        <text x="186" y="40" text-anchor="end" class="tag-ng only-ng">NG</text>
      </g>
    </g>

    <g class="line-el" data-line="plane">
      <line x1="144" y1="70" x2="252" y2="302" stroke="#0F4C3A" stroke-width="1.8" stroke-dasharray="5 5" opacity=".62"/>
      <g class="svg-tag">
        <rect x="202" y="24" width="94" height="24" rx="8"/>
        <text x="208" y="40" class="svg-label">② 호젤선</text>
        <text x="288" y="40" text-anchor="end" class="tag-ok only-ok">OK</text>
        <text x="288" y="40" text-anchor="end" class="tag-ng only-ng">NG</text>
      </g>
    </g>

    <g class="line-el" data-line="hands">
      <line x1="204" y1="58" x2="204" y2="304" stroke="#0F4C3A" stroke-width="1.8" stroke-dasharray="5 5" opacity=".62"/>
      <g class="svg-tag">
        <rect x="238" y="52" width="94" height="24" rx="8"/>
        <text x="244" y="68" class="svg-label">④ 손 위치선</text>
        <text x="324" y="68" text-anchor="end" class="tag-ok only-ok">OK</text>
        <text x="324" y="68" text-anchor="end" class="tag-ng only-ng">NG</text>
      </g>
    </g>

    <g class="pose pose-ok">
      <path d="M106 228 L108 303" fill="none" stroke="#0F4C3A" stroke-width="13" stroke-linecap="round"/>
      <path d="M142 230 L148 303" fill="none" stroke="#0F4C3A" stroke-width="13" stroke-linecap="round"/>
      <path d="M98 305 L116 305 M144 305 L170 305" fill="none" stroke="#0A3227" stroke-width="7" stroke-linecap="round"/>
      <path d="M102 214 L142 222 L146 238 L104 230 Z" fill="#0F4C3A" stroke="#0F4C3A" stroke-width="3" stroke-linejoin="round"/>
      <path d="M126 146 L172 132 L146 222 L106 214 Z" fill="#0F4C3A" stroke="#0F4C3A" stroke-width="4" stroke-linejoin="round"/>
      <circle cx="156" cy="114" r="17" fill="#F0F5EF" stroke="#0F4C3A" stroke-width="6"/>
      <path d="M154 140 L182 166 L208 196" fill="none" stroke="#0F4C3A" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M144 146 L170 172 L202 198" fill="none" stroke="#2C6B57" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="206" cy="197" r="6.5" fill="#0F4C3A"/>
      <path d="M206 197 L248 286" fill="none" stroke="#B5851F" stroke-width="5" stroke-linecap="round"/>
      <path d="M246 288 L268 294" fill="none" stroke="#8A6410" stroke-width="7" stroke-linecap="round"/>
      <circle cx="272" cy="296" r="5.5" fill="#FFFFFF" stroke="#0F4C3A" stroke-width="2.5"/>
      <g>
        <rect x="212" y="82" width="118" height="22" rx="11" fill="#E1F3E8" stroke="#8CC7A4"/>
        <text x="271" y="97" text-anchor="middle" class="ok-text">✓ 어드레스 자세 유지</text>
      </g>
    </g>

    <g class="pose pose-ng">
      <path d="M112 228 L114 303" fill="none" stroke="#C94836" stroke-width="13" stroke-linecap="round"/>
      <path d="M150 232 L158 303" fill="none" stroke="#C94836" stroke-width="13" stroke-linecap="round"/>
      <path d="M104 305 L122 305 M154 305 L180 305" fill="none" stroke="#9E3224" stroke-width="7" stroke-linecap="round"/>
      <path d="M120 212 L158 220 L162 236 L118 228 Z" fill="#C94836" stroke="#C94836" stroke-width="3" stroke-linejoin="round"/>
      <path d="M146 136 L192 124 L160 226 L122 216 Z" fill="#C94836" stroke="#C94836" stroke-width="4" stroke-linejoin="round"/>
      <circle cx="178" cy="106" r="17" fill="#F0F5EF" stroke="#C94836" stroke-width="6"/>
      <path d="M178 134 L202 160 L226 188" fill="none" stroke="#C94836" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M168 138 L190 164 L220 192" fill="none" stroke="#D96A57" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="226" cy="189" r="6.5" fill="#C94836"/>
      <path d="M226 189 L240 286" fill="none" stroke="#B5851F" stroke-width="5" stroke-linecap="round"/>
      <path d="M238 288 L260 294" fill="none" stroke="#8A6410" stroke-width="7" stroke-linecap="round"/>
      <circle cx="272" cy="296" r="5.5" fill="#FFFFFF" stroke="#C94836" stroke-width="2.5"/>
      <path d="M90 240 L114 234" fill="none" stroke="#C94836" stroke-width="2.4" marker-end="url(#arrRed)"/>
      <text x="90" y="258" class="ng-text">밀림</text>
      <path d="M168 80 L182 92" fill="none" stroke="#C94836" stroke-width="2.4" marker-end="url(#arrRed)"/>
      <text x="198" y="78" text-anchor="end" class="ng-text">일어섬</text>
      <path d="M262 170 L232 184" fill="none" stroke="#C94836" stroke-width="2.4" marker-end="url(#arrRed)"/>
      <text x="232" y="164" class="ng-text">몸-손 멀어짐</text>
      <path d="M272 228 L246 246" fill="none" stroke="#C94836" stroke-width="2.4" marker-end="url(#arrRed)"/>
      <text x="266" y="224" class="ng-text">아웃-인</text>
    </g>
  </svg>`;
}

function renderResult(res) {
  const d = state.data;
  const ct = d.contact, off = d.offers.offline, rem = d.offers.remote, brand = d.brand;
  const startWk = res.startWk;
  const isStruct = res.mode === "structure";

  const chips = res.chips.map((c) => `<span class="chip">${esc(c)}</span>`).join("");

  const causeItems = res.causeList.map((it) => {
    if (isStruct) {
      return `<li><span class="cl-key">${esc(it.key)}</span><span class="cl-val"><b>${esc(it.val)}</b>${it.fix ? `<span class="fix">→ ${esc(it.fix)}</span>` : ""}</span></li>`;
    }
    return `<li><span class="cl-key">${esc(it.key)}</span><span class="cl-val">${esc(it.val)}</span></li>`;
  }).join("");

  const stageRows = isStruct ? res.stageResults.map((r) => {
    const cls = r.type === "structure" ? "struct" : "comp";
    const label = r.type === "structure" ? "구조" : "보상(섞임)";
    return `<div class="stage-row">
      <span class="sr-no">${esc(r.stage.no)}</span>
      <div><div class="sr-name">${esc(r.stage.name)}</div><span class="sr-sub">${esc(r.chosen.title)}</span></div>
      <span class="sr-pill ${cls}">${label}</span>
    </div>`;
  }).join("") : "";

  const wbar = res.weekCells.map((c) => {
    const wn = c.state === "before" ? "✓" : String(c.n);
    return `<div class="wcell ${c.state}" title="${esc(c.short)}"><span class="wn">${wn}</span><span class="wl">${esc(c.short)}</span></div>`;
  }).join("");

  const drillCards = res.drills.map((dr, i) => `
    <article class="drill">
      <div class="drill-top">
        <span class="role-tag"><b>${i + 1}</b>${esc(dr.role)}</span>
        <span class="week-tag">${dr.weekNo}주차 · ${esc(dr.weekTitle)}</span>
      </div>
      <div>
        <h4>${esc(dr.name)}</h4>
        <p class="by">출처 · ${esc(dr.by || "마성의 김프로")}</p>
      </div>
      ${dr.summary ? `<p class="summary">${esc(dr.summary)}</p>` : ""}
      ${dr.how ? `<p class="how"><b>이렇게 해보세요</b>${esc(dr.how)}</p>` : ""}
      <ul class="checks">
        ${(dr.checks || []).map((c) => `<li><span class="ck" aria-hidden="true">✓</span><span>${esc(c)}</span></li>`).join("")}
      </ul>
      ${(dr.weekPass && dr.weekPass.length) ? `<p class="pass"><b>통과 기준</b> · ${esc(dr.weekPass.join(" / "))}</p>` : ""}
      <a class="yt-btn" href="${esc(safeUrl(dr.url))}" target="_blank" rel="noopener noreferrer">
        <span class="yt-left"><span class="yt-play" aria-hidden="true">▶</span>유튜브 영상 보기</span>
        <span aria-hidden="true">↗</span>
      </a>
      <span class="yt-url">${esc(shortYt(dr.url))}</span>
    </article>`).join("");

  const lchips = d.lineGuides.map((g) => {
    const rec = res.lineFocus.includes(g.id);
    return `<button type="button" class="lchip" data-line="${esc(g.id)}" aria-pressed="true" title="${rec ? "내 답변과 관련이 큰 기준선" : g.name + " 표시 켜기/끄기"}">${rec ? '<span class="rec-dot" aria-hidden="true"></span>' : ""}${esc(g.no)} ${esc(g.name)}</button>`;
  }).join("");

  const ltable = d.lineGuides.map((g) => `
    <li>
      <div class="dl-name"><i>${esc(g.no)}</i>${esc(g.name)}</div>
      <div>
        <p class="ok-line"><b>OK</b>${esc(g.ok)}</p>
        <p class="ng-line"><b>NG</b>${esc(g.ng)}</p>
      </div>
    </li>`).join("");

  const routineHtml = (res.routine.items || []).map((s) => `<li><span>${esc(s)}</span></li>`).join("");

  const currItems = d.weeks.map((w) => {
    const vids = (w.videos || []).map((v) => `<a href="${esc(safeUrl(v.url))}" target="_blank" rel="noopener noreferrer"><span>▶</span>${esc(v.title)}${v.channel ? ` <span>· ${esc(v.channel)}</span>` : ""}</a>`).join("");
    return `<div class="wk-item">
      <div class="wk-head"><span class="wk-badge">${esc(w.week)}</span><div><h4>${esc(w.title)}<span class="wk-sub">${esc(w.subtitle || "")}</span></h4></div></div>
      <p class="princ">${esc(w.principle || "")}</p>
      <div class="wk-vids">${vids}</div>
      <p class="wk-pass">통과 기준 · ${esc((w.pass || []).join(" / "))}${w.homework ? " · 숙제: " + esc(w.homework) : ""}</p>
    </div>`;
  }).join("");

  const stagePills = d.stages.map((st) => `<button type="button" class="stage-pill" data-stage="${esc(st.id)}">${esc(st.no)} ${esc(st.name)}</button>`).join("");

  const html = `
    <div class="print-header print-only">
      <span class="ph-brand">⛳ ${esc(brand.pro)} · 내 스윙 자가진단 결과표</span>
      <span class="ph-date">${esc(todayStr())}</span>
    </div>

    <header class="res-head">
      <p class="eyebrow">${isStruct ? "6단계 구조 진단 결과" : "빠른 증상 진단 결과"}</p>
      <div class="ans-chips">${chips}</div>
      <h2 class="res-title">${esc(res.headline)}</h2>
      <p class="res-lead">${esc(res.lead)}</p>
      <div class="philosophy">
        <span><span class="x">✕</span> ${esc(brand.philosophy[0])}</span><span class="ar">→</span>
        <span>${esc(brand.philosophy[1])}</span><span class="ar">→</span>
        <span>${esc(brand.philosophy[2])}</span>
      </div>
      <p class="phi-note">${esc(brand.philosophyNote || "")}</p>
    </header>

    ${isStruct ? `<section class="card stage-card">
      <h3>6단계 체크 결과</h3>
      <div class="stage-list">${stageRows}</div>
      <p class="stage-note">A·B 순서는 매번 무작위였고, 결과에서 <b>구조</b>와 <b>보상(섞임)</b>을 정리했습니다.</p>
    </section>` : ""}

    <section class="card cause-card">
      <h3>왜 이런 진단이 나왔나</h3>
      <p class="cause-sum">${esc(res.causeSum)}</p>
      <ul class="cause-list">${causeItems}</ul>
    </section>

    <section class="card start-card">
      <div class="start-top">
        <div class="start-num"><b>${esc(res.startWeek)}</b><span>주차 시작</span></div>
        <div class="start-title">
          <h3>${esc(startWk.title)}</h3>
          <p>${esc(startWk.subtitle || "")}</p>
        </div>
      </div>
      <p class="start-reason">${esc(res.startReason)}</p>
      <div class="wbar" aria-label="8주 커리큘럼에서 추천 시작 주차">${wbar}</div>
      <p class="wlegend"><span><i style="background:#0F4C3A"></i>추천 시작 주차</span><span><i style="background:#C9F26B;border:1px solid #A9D45C"></i>보강 추천 주차</span><span><i style="background:#DDE7E0"></i>✓ 시작 전 기본 점검</span></p>
      <p class="wpath">${esc(res.pathText)}</p>
    </section>

    <div class="sec-head">
      <h3>오늘 바로 할 처방 드릴 <span>${res.drills.length}개</span></h3>
      <p>카드마다 '이렇게 해보세요'와 체크포인트만 보면서 따라 해 보세요.</p>
    </div>
    <section class="drill-grid" aria-label="처방 드릴">${drillCards}</section>

    <section class="card cards-sec no-print">
      <h3>결과 카드 저장 <span class="tag-pill">1080×1350 · 4:5</span></h3>
      <p class="cards-sub">인스타·스토리·카톡에 바로 올릴 수 있는 깔끔한 PNG 2장입니다. 아래 미리보기 그대로 저장돼요.</p>
      <div class="card-previews">
        <figure class="card-prev"><img id="prev-c1" alt="요약 카드 미리보기"><figcaption>Card 01 · 요약</figcaption></figure>
        <figure class="card-prev"><img id="prev-c2" alt="교정 처방 카드 미리보기"><figcaption>Card 02 · 교정 처방</figcaption></figure>
      </div>
      <div class="card-btns">
        <button type="button" id="btn-card1" class="btn primary small">요약 카드 저장</button>
        <button type="button" id="btn-card2" class="btn primary small">처방 카드 저장</button>
        <button type="button" id="btn-card-all" class="btn lime small span2">2장 한 번에 저장 (PNG)</button>
        <button type="button" id="btn-print" class="btn ghost small">1장 결과표 PDF 저장 / 인쇄</button>
        <button type="button" id="btn-copy" class="btn ghost small">요약 텍스트 복사</button>
        <button type="button" id="btn-retry" class="btn ghost small span2">다시 진단하기</button>
      </div>
      <p class="print-hint">아이폰은 저장 버튼 → 공유 시트에서 '이미지 저장'을 누르면 사진첩에 들어갑니다.<br>PDF는 인쇄 창에서 'PDF로 저장'을 선택하세요.</p>
    </section>

    <section class="card dtl-card dtl" id="dtl" data-mode="ok">
      <h3>측면(DTL) 기준선 체크 가이드</h3>
      <p class="dtl-intro">내 스윙 영상을 측면(DTL)으로 찍어 아래 4개 선만 그어 보세요. <b>회색 = 어드레스 기준 자세</b>, <b>초록·빨강 = 임팩트 순간</b>입니다. 어드레스에서 그은 선과 임팩트 자세가 얼마나 벗어났는지 보면 미스의 원인이 바로 보입니다.</p>
      <div class="dtl-wrap">
        <div class="dtl-legend"><span><i style="background:#B3C2BA"></i>어드레스 기준(회색)</span><span><i style="background:#0F4C3A"></i>OK 임팩트(초록)</span><span><i style="background:#C94836"></i>NG 임팩트(빨강)</span></div>
        <div class="dtl-stage">${dtlSvgHtml()}</div>
        <div class="dtl-controls no-print">
          <div class="seg" role="group" aria-label="OK·NG 예시 전환">
            <button type="button" data-mode="ok" class="on" aria-pressed="true">✓ OK 기준 자세</button>
            <button type="button" data-mode="ng" aria-pressed="false">✗ NG 무너진 자세</button>
          </div>
          <div class="line-chips" role="group" aria-label="기준선 표시 켜기·끄기">${lchips}</div>
        </div>
        <ul class="dtl-table">${ltable}</ul>
      </div>
    </section>

    <section class="card routine-card">
      <h3>${esc(res.routine.title)} <span class="tag-pill">${esc(res.routine.tag)}</span></h3>
      <ol>${routineHtml}</ol>
      ${res.routine.tip ? `<p class="tip">${esc(res.routine.tip)}</p>` : ""}
      <p class="homework"><b>이번 주 숙제</b>${esc(res.routine.homework || "")}</p>
    </section>

    <section class="card share-card no-print">
      <h3>친구에게 비교 한 줄 · 연습장 QR</h3>
      <p class="share-note" style="margin-top:-4px;margin-bottom:10px">스윙 고민인 친구에게 비교 문구를 보내거나, 연습장·레슨실에서 크게 띄워 스캔하게 하세요.</p>
      <div class="share-btns">
        <button type="button" id="btn-share-copy" class="btn lime small">카톡 · 인스타 DM 비교 한 줄 복사</button>
        <button type="button" id="btn-open-qr" class="btn ghost small">연습장 · 레슨실 QR 크게 보기</button>
      </div>
    </section>

    <details class="card curr-card no-print">
      <summary><span>8주 전체 커리큘럼 보기</span><span class="plus" aria-hidden="true">+</span></summary>
      <div class="curr-body">${currItems}</div>
    </details>

    <section class="cta-sec" aria-label="레슨 안내">
      <div class="cta-head no-print">
        <p class="eyebrow">다음 단계</p>
        <h3>혼자보다 훨씬 빠르게,<br>내 스윙을 끝까지 바꾸는 방법</h3>
        <p>진단은 시작입니다. 8주 커리큘럼으로 순서를 잡고 매주 피드백을 받으면, 2주 만에 원래 스윙으로 돌아가지 않습니다.</p>
      </div>

      <div class="inquiry-box no-print" id="inquiry-box">
        <h4>특히 헷갈리는 단계를 고르고 바로 문의하세요</h4>
        <p class="inq-sub">단계를 고르면 프로님께 보낼 문의 문구가 준비되고, 아래 레슨 안내가 강조됩니다.</p>
        <div class="stage-pills" id="stage-pills">${stagePills}</div>
        <div class="inquiry-msg" id="inquiry-msg" hidden>
          <small>이 문구가 준비됐어요</small>
          <div class="msg-text" id="inquiry-msg-text"></div>
        </div>
        <div class="inquiry-actions" id="inquiry-actions" hidden>
          <button type="button" id="btn-inquiry-copy" class="btn primary small">문의 문구 복사</button>
          <a class="btn ghost small" href="${esc(safeUrl(ct.phoneHref))}">전화 ${esc(ct.phone)}</a>
        </div>
      </div>

      <article class="offer offline" id="offer-offline">
        <span class="badge">${esc(off.badge)}</span>
        <h4>${esc(off.title)}</h4>
        <p class="tagline">${esc(off.tagline)}</p>
        <p class="price-line">${esc(off.priceLine)}</p>
        <p class="price-sub">${esc(off.priceSub)}</p>
        <p class="price-total">${esc(off.priceTotal)}</p>
        <p class="inquiry-label">${esc(off.inquiryLabel)}</p>
        <div class="offer-btns">
          <a class="btn-lime" href="${esc(safeUrl(ct.phoneHref))}">전화 ${esc(ct.phone)}</a>
          <a class="btn-outline" href="${esc(safeUrl(ct.youtube))}" target="_blank" rel="noopener noreferrer">유튜브 ${esc(ct.youtubeLabel)} ↗</a>
        </div>
      </article>

      <article class="offer remote" id="offer-remote">
        <span class="badge">${esc(rem.badge)}</span>
        <h4>${esc(rem.title)}</h4>
        <p class="price-old">${esc(rem.priceOld)}</p>
        <p class="price-main">${esc(rem.priceMain)}</p>
        <a class="btn-emerald" href="${esc(safeUrl(rem.url))}" target="_blank" rel="noopener noreferrer">${esc(rem.cta)} →</a>
      </article>
    </section>

    <footer class="site-foot">
      <div class="foot-links no-print">
        <a href="${esc(safeUrl(ct.youtube))}" target="_blank" rel="noopener noreferrer">유튜브 ${esc(ct.youtubeLabel)} ↗</a>
        <a href="${esc(safeUrl(ct.studio))}">스윙 보이스 스튜디오 ↗</a>
        <a href="admin-guide.html">관리자 안내</a>
      </div>
      <p class="foot-note no-print">본 진단은 골프 스윙 연습을 돕는 참고용 가이드입니다. 통증이 있으면 운동을 멈추고 전문가와 상담하세요.</p>
      <p class="print-footer print-only">${esc(brand.pro)} · ${esc(brand.name)} | 문의 ${esc(ct.phone)} · youtube.com/@jonghyun_pro | 8주 오프라인 자립 프로그램: 회당 30분 정가 80,000원(스튜디오비 3만 원 포함) · 8주 64만 원 / 월 32만 원 × 2개월</p>
    </footer>
  `;

  $("#result-content").innerHTML = html;
  bindResult(res);
  syncDtl();
}

function bindResult(res) {
  $("#btn-print").addEventListener("click", () => window.print());
  $("#btn-copy").addEventListener("click", () => copySummary(res));
  $("#btn-retry").addEventListener("click", () => {
    clearSaved();
    const mode = state.mode;
    state.answers = {};
    updateResumeChip();
    startQuiz(mode);
  });
  const btnC1 = $("#btn-card1"), btnC2 = $("#btn-card2"), btnAll = $("#btn-card-all");
  if (btnC1) btnC1.addEventListener("click", () => saveCard("c1"));
  if (btnC2) btnC2.addEventListener("click", () => saveCard("c2"));
  if (btnAll) btnAll.addEventListener("click", saveAllCards);

  const btnShare = $("#btn-share-copy");
  if (btnShare) btnShare.addEventListener("click", () => {
    const txt = res.mode === "structure"
      ? `나 마성의 김프로 6단계 스윙 진단 해보니까 [${res.headline}] 나왔어! 너는 뭐 나와? ${CHECK_URL}`
      : `나 마성의 김프로 스윙 자가진단 해보니까 [${res.headline}] 나왔어! 너는 뭐 나와? ${CHECK_URL}`;
    copyText(txt, "비교 문구를 복사했어요 — 카톡·인스타 DM에 붙여넣기", "복사에 실패했어요");
  });
  const btnQr = $("#btn-open-qr");
  if (btnQr) btnQr.addEventListener("click", openQrModal);

  const dtl = $("#dtl");
  $$(".seg button", dtl).forEach((b) => b.addEventListener("click", () => setDtlMode(b.dataset.mode)));
  $$(".lchip", dtl).forEach((b) => b.addEventListener("click", () => {
    const id = b.dataset.line;
    state.lines[id] = !state.lines[id];
    syncDtl();
  }));

  $$("#stage-pills .stage-pill").forEach((b) => b.addEventListener("click", () => selectInquiryStage(b.dataset.stage)));
  const btnInq = $("#btn-inquiry-copy");
  if (btnInq) btnInq.addEventListener("click", () => {
    if (!state.inquiryMsg) { toast("먼저 헷갈리는 단계를 골라 주세요"); return; }
    copyText(state.inquiryMsg, "문의 문구를 복사했어요 — 카톡·문자에 붙여넣기", "복사에 실패했어요");
  });
}

/* ---------------- inquiry funnel ---------------- */
function selectInquiryStage(stageId) {
  const res = state.res;
  if (!res || !state.data) return;
  const st = state.data.stages.find((s) => s.id === stageId);
  if (!st) return;
  state.inquiryStage = stageId;
  const msg = "프로님, 자가진단에서 [" + st.no + " " + st.name + "] 단계가 헷갈려서 문의드립니다!\n내 결과는 " + res.headline + " 나왔어요.";
  state.inquiryMsg = msg;
  $$(".stage-pill").forEach((b) => b.classList.toggle("on", b.dataset.stage === stageId));
  const box = $("#inquiry-msg"), txt = $("#inquiry-msg-text"), acts = $("#inquiry-actions");
  if (txt) txt.textContent = msg;
  if (box) box.hidden = false;
  if (acts) acts.hidden = false;
  const o1 = $("#offer-offline"), o2 = $("#offer-remote");
  if (o1) o1.classList.add("hot");
  if (o2) o2.classList.add("hot");
}

/* ---------------- DTL guide ---------------- */
function setDtlMode(mode) {
  state.dtlMode = mode;
  syncDtl();
}
function syncDtl() {
  const dtl = $("#dtl");
  if (!dtl) return;
  dtl.dataset.mode = state.dtlMode;
  $$(".seg button", dtl).forEach((b) => {
    const on = b.dataset.mode === state.dtlMode;
    b.classList.toggle("on", on);
    b.setAttribute("aria-pressed", on ? "true" : "false");
  });
  $$(".lchip", dtl).forEach((b) => {
    const on = !!state.lines[b.dataset.line];
    b.setAttribute("aria-pressed", on ? "true" : "false");
  });
  $$(".line-el", dtl).forEach((g) => g.classList.toggle("off", !state.lines[g.dataset.line]));
}

function onBeforePrint() {
  const qrModal = $("#qr-modal");
  if (qrModal && !qrModal.hidden) return; /* QR만 인쇄하는 중 */
  if (!state.res || !$("#dtl")) return;
  printBackup = { mode: state.dtlMode, lines: Object.assign({}, state.lines) };
  state.dtlMode = "ok";
  Object.keys(state.lines).forEach((k) => { state.lines[k] = true; });
  syncDtl();
}
function onAfterPrint() {
  document.body.classList.remove("print-qr");
  if (!printBackup) return;
  state.dtlMode = printBackup.mode;
  state.lines = printBackup.lines;
  printBackup = null;
  syncDtl();
}

/* =========================================================================
   CANVAS CARDS (1080×1350 · 4:5 PNG)
   ========================================================================= */
function rr(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}
function fitText(ctx, text, maxW) {
  let s = String(text == null ? "" : text);
  if (ctx.measureText(s).width <= maxW) return s;
  while (s.length > 1 && ctx.measureText(s + "…").width > maxW) s = s.slice(0, -1);
  return s + "…";
}
function wrapLines(ctx, text, maxW, maxLines) {
  const raw = String(text == null ? "" : text).split("\n");
  let lines = [];
  raw.forEach((para) => {
    const tokens = para.split(" ");
    let cur = "";
    tokens.forEach((orig) => {
      let t = orig;
      const cand = cur ? cur + " " + t : t;
      if (ctx.measureText(cand).width <= maxW) { cur = cand; return; }
      if (cur) { lines.push(cur); cur = ""; }
      while (ctx.measureText(t).width > maxW) {
        let cut = t.length;
        while (cut > 1 && ctx.measureText(t.slice(0, cut)).width > maxW) cut -= 1;
        lines.push(t.slice(0, cut));
        t = t.slice(cut);
      }
      cur = t;
    });
    if (cur) lines.push(cur);
  });
  if (lines.length > maxLines) {
    lines = lines.slice(0, maxLines);
    let last = lines[maxLines - 1];
    while (last.length > 1 && ctx.measureText(last + "…").width > maxW) last = last.slice(0, -1);
    lines[maxLines - 1] = last + "…";
  }
  return lines;
}
function drawGolfMark(ctx, x, y, s, color) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(3, s * 0.11);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(x, y + s);
  ctx.lineTo(x, y);
  ctx.lineTo(x + s * 0.72, y + s * 0.3);
  ctx.lineTo(x, y + s * 0.58);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + s * 0.92, y + s * 0.86, Math.max(2.5, s * 0.11), 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

function drawCard01(res) {
  const W = 1080, H = 1350;
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const x = c.getContext("2d");
  x.textBaseline = "alphabetic";

  x.fillStyle = "#F4F6F2"; x.fillRect(0, 0, W, H);

  /* header */
  const g = x.createLinearGradient(0, 0, W, 330);
  g.addColorStop(0, "#115843"); g.addColorStop(.5, "#0F4C3A"); g.addColorStop(1, "#0A3227");
  x.fillStyle = g; x.fillRect(0, 0, W, 330);
  x.strokeStyle = "rgba(201,242,107,.25)"; x.lineWidth = 3;
  [210, 290, 370].forEach((r) => { x.beginPath(); x.arc(1040, 0, r, 0, Math.PI * 2); x.stroke(); });

  drawGolfMark(x, 64, 62, 36, "#C9F26B");
  x.fillStyle = "rgba(201,242,107,.15)";
  rr(x, 122, 58, 480, 50, 25); x.fill();
  x.strokeStyle = "rgba(201,242,107,.38)"; x.lineWidth = 2;
  rr(x, 122, 58, 480, 50, 25); x.stroke();
  x.fillStyle = "#DDFA95"; x.font = "800 25px " + FONT; x.textAlign = "left";
  x.fillText(res.mode === "structure" ? "마성의 김프로 · 6단계 스윙 구조 진단" : "마성의 김프로 · 스윙 증상 자가진단", 142, 90);

  x.fillStyle = "#FFFFFF"; x.font = "900 74px " + FONT;
  x.fillText(res.mode === "structure" ? "내 스윙 구조 진단" : "내 스윙 자가진단", 64, 192);

  x.fillStyle = "#C9F26B";
  const big = res.headline;
  let ts = 62;
  x.font = "900 " + ts + "px " + FONT;
  while (x.measureText(big).width > 940 && ts > 38) { ts -= 2; x.font = "900 " + ts + "px " + FONT; }
  x.fillText(big, 64, 274);

  /* rows */
  let y = 362;
  x.fillStyle = "#13241E"; x.font = "900 29px " + FONT;
  x.fillText(res.mode === "structure" ? "6단계 체크 결과" : "내 답변 요약", 64, y + 6);
  if (res.mode === "structure") {
    x.fillStyle = "#5C6E67"; x.font = "600 20px " + FONT; x.textAlign = "right";
    x.fillText("A/B 순서는 무작위 · 결과 기준", 1016, y + 4); x.textAlign = "left";
  }
  y += 24;

  const rows = res.cardsRows || [];
  const areaBottom = 1008;
  const rowGap = 12;
  let rowH = Math.floor((areaBottom - y - rowGap * (rows.length - 1)) / Math.max(rows.length, 1));
  rowH = Math.max(72, Math.min(96, rowH));
  rows.forEach((r) => {
    x.fillStyle = "#FFFFFF"; rr(x, 64, y, 952, rowH, 24); x.fill();
    x.strokeStyle = "#DCE4DD"; x.lineWidth = 2; rr(x, 64, y, 952, rowH, 24); x.stroke();

    const chip = Math.min(48, rowH - 30);
    x.fillStyle = "#E4EFEA"; rr(x, 84, y + (rowH - chip) / 2, chip, chip, 14); x.fill();
    x.fillStyle = "#0F4C3A"; x.font = "900 " + Math.round(chip * 0.46) + "px " + FONT; x.textAlign = "center";
    x.fillText(r.no, 84 + chip / 2, y + rowH / 2 + 2);

    x.textAlign = "left"; x.fillStyle = "#13241E"; x.font = "800 28px " + FONT;
    const hasSub = !!r.sub;
    x.fillText(fitText(x, r.name, 470), 150, y + rowH / 2 + (hasSub ? -6 : 3));
    if (hasSub) {
      x.fillStyle = "#5C6E67"; x.font = "500 17px " + FONT;
      x.fillText(fitText(x, r.sub, 500), 150, y + rowH / 2 + 22);
    }

    let bg = "#E4F4EA", fg = "#1E7A4B";
    if (r.type === "compensation") { bg = "#FBEAE6"; fg = "#B83A2B"; }
    else if (r.type === "neutral") { bg = "#E8EFEA"; fg = "#0F4C3A"; }
    x.font = "800 22px " + FONT;
    const label = r.status;
    const pw = Math.min(360, x.measureText(label).width + 34);
    const ph = 42;
    const px = 992 - pw;
    x.fillStyle = bg; rr(x, px, y + (rowH - ph) / 2, pw, ph, 21); x.fill();
    x.fillStyle = fg; x.textAlign = "center";
    x.fillText(fitText(x, label, pw - 24), px + pw / 2, y + rowH / 2 + 1);
    x.textAlign = "left";
    y += rowH + rowGap;
  });

  /* start week card */
  const cardY = Math.min(1092, Math.max(1004, y + 8));
  const cardH = 198;
  x.fillStyle = "#E4EFEA"; rr(x, 64, cardY, 952, cardH, 30); x.fill();
  x.strokeStyle = "#BFD8CB"; x.lineWidth = 2; rr(x, 64, cardY, 952, cardH, 30); x.stroke();

  x.fillStyle = "#0F4C3A"; rr(x, 92, cardY + 38, 122, 122, 28); x.fill();
  x.fillStyle = "#C9F26B"; x.font = "900 62px " + FONT; x.textAlign = "center";
  x.fillText(String(res.startWeek), 153, cardY + 110);
  x.fillStyle = "#FFFFFF"; x.font = "700 20px " + FONT;
  x.fillText("주차", 153, cardY + 140);
  x.textAlign = "left";

  x.fillStyle = "#0F4C3A"; x.font = "800 23px " + FONT;
  x.fillText("추천 시작 주차 · 8주 자립 커리큘럼", 240, cardY + 50);
  x.fillStyle = "#13241E"; x.font = "900 34px " + FONT;
  x.fillText(fitText(x, res.startWeek + "주차 · " + res.startWk.title, 740), 240, cardY + 94);

  const cells = res.weekCells || [];
  const cw = 76, cg = 8, cx0 = 240, cy = cardY + 120, ch = 44;
  cells.forEach((cell, i) => {
    const cx = cx0 + i * (cw + cg);
    let bg = "#D6E4DC", fg = "#5C6E67";
    if (cell.state === "start") { bg = "#0F4C3A"; fg = "#C9F26B"; }
    else if (cell.state === "focus") { bg = "#EEF9D2"; fg = "#0A3227"; }
    else if (cell.state === "before") { bg = "#DDE7E0"; fg = "#9BAEA5"; }
    x.fillStyle = bg; rr(x, cx, cy, cw, ch, 12); x.fill();
    x.fillStyle = fg; x.font = "900 19px " + FONT; x.textAlign = "center";
    x.fillText(cell.state === "before" ? "✓" : String(cell.n), cx + cw / 2, cy + 29);
  });
  x.textAlign = "left";

  /* footer */
  x.fillStyle = "#0F4C3A"; x.font = "800 22px " + FONT;
  x.fillText("@jonghyun_pro · 마성의 김프로", 64, 1298);
  x.fillStyle = "#5C6E67"; x.font = "500 19px " + FONT; x.textAlign = "right";
  x.fillText("jongprogolf-droid.github.io/kim/check/", 1016, 1298);
  x.textAlign = "left";
  return c;
}

function drawCard02(res) {
  const W = 1080, H = 1350;
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const x = c.getContext("2d");

  x.fillStyle = "#F4F6F2"; x.fillRect(0, 0, W, H);

  /* header */
  const g = x.createLinearGradient(0, 0, W, 250);
  g.addColorStop(0, "#115843"); g.addColorStop(.5, "#0F4C3A"); g.addColorStop(1, "#0A3227");
  x.fillStyle = g; x.fillRect(0, 0, W, 250);
  x.strokeStyle = "rgba(201,242,107,.25)"; x.lineWidth = 3;
  [160, 230, 300].forEach((r) => { x.beginPath(); x.arc(1040, 0, r, 0, Math.PI * 2); x.stroke(); });

  drawGolfMark(x, 56, 44, 32, "#C9F26B");
  x.fillStyle = "#DDFA95"; x.font = "800 24px " + FONT;
  x.fillText("교정 처방", 100, 72);
  x.fillStyle = "#FFFFFF"; x.font = "900 66px " + FONT;
  x.fillText("내 스윙 교정 처방", 56, 162);
  x.fillStyle = "rgba(255,255,255,.82)"; x.font = "600 27px " + FONT;
  const sub = res.mode === "structure"
    ? (res.mixedStages && res.mixedStages.length
      ? (res.mixedStages.length > 3 ? "보상형 " + res.mixedStages.length + "곳 중 먼저 고칠 3곳의 순서" : "보상형 " + res.mixedStages.length + "곳을 구조형으로 바꾸는 순서")
      : "6단계 모두 구조형 — 정밀 조정으로 마무리")
    : "핵심 약점을 8주 커리큘럼으로 고치는 순서";
  x.fillText(sub, 56, 216);

  /* prescription cards */
  const items = (res.prescription || []).slice(0, 3);
  const startY = 286, gap = 16;
  let cardH = 300;
  if (items.length <= 2) cardH = 330;
  else cardH = Math.min(292, Math.floor((1180 - startY - gap * (items.length - 1)) / items.length));
  let y = startY;

  items.forEach((it) => {
    x.fillStyle = "#FFFFFF"; rr(x, 56, y, 968, cardH, 28); x.fill();
    x.strokeStyle = "#DCE4DD"; x.lineWidth = 2; rr(x, 56, y, 968, cardH, 28); x.stroke();

    const isWarn = it.tag === "보상형" || it.tag === "핵심 약점";
    const pillTxt = it.label + " · " + it.tag;
    x.font = "800 23px " + FONT;
    const pw = Math.min(720, x.measureText(pillTxt).width + 34);
    x.fillStyle = isWarn ? "#FBEAE6" : "#E4EFEA"; rr(x, 80, y + 22, pw, 42, 21); x.fill();
    x.fillStyle = isWarn ? "#B83A2B" : "#0F4C3A"; x.textAlign = "left";
    x.fillText(fitText(x, pillTxt, pw - 26), 97, y + 51);

    /* cause line (max 2 lines) */
    x.fillStyle = "#13241E"; x.font = "900 30px " + FONT;
    const cl = wrapLines(x, it.causeLine, 914, 2);
    let ty = y + 104;
    cl.forEach((line) => { x.fillText(line, 80, ty); ty += 39; });

    /* fix line (max 1 line) */
    if (it.fixLine) {
      x.fillStyle = "#0F4C3A"; x.font = "800 24px " + FONT;
      x.fillText(fitText(x, "→ " + it.fixLine, 914), 80, ty + 1);
      ty += 35;
    }

    /* drills (max 1 line) */
    const dTxt = "처방 드릴 · " + (it.drills && it.drills.length ? it.drills.join(" / ") : "8주 커리큘럼에서 함께 다룹니다");
    x.fillStyle = "#3D5049"; x.font = "700 22px " + FONT;
    x.fillText(fitText(x, dTxt, 914), 80, ty + 3);
    ty += 31;

    /* check line */
    if (it.check) {
      x.fillStyle = "#5C6E67"; x.font = "500 21px " + FONT;
      x.fillText(fitText(x, "체크 · " + it.check, 914), 80, ty + 3);
    }
    y += cardH + gap;
  });

  /* path box when room remains */
  if (y + 110 < 1190 && items.length <= 2) {
    const py = Math.max(y + 4, 990), ph = 124;
    x.fillStyle = "#E4EFEA"; rr(x, 56, py, 968, ph, 26); x.fill();
    x.strokeStyle = "#BFD8CB"; x.lineWidth = 2; rr(x, 56, py, 968, ph, 26); x.stroke();
    x.fillStyle = "#0F4C3A"; x.font = "800 22px " + FONT;
    x.fillText("추천 시작 주차 · 추천 경로", 84, py + 42);
    x.fillStyle = "#13241E"; x.font = "800 27px " + FONT;
    const pathTxt = res.pathText.replace("추천 경로: ", "");
    const pl2 = wrapLines(x, pathTxt, 900, 2);
    pl2.forEach((line, i) => x.fillText(line, 84, py + 82 + i * 32));
  }

  /* subtle branding footer */
  x.textAlign = "center";
  x.fillStyle = "#0F4C3A"; x.font = "900 30px " + FONT;
  x.fillText("@jonghyun_pro", 540, 1268);
  x.fillStyle = "#5C6E67"; x.font = "500 21px " + FONT;
  x.fillText("마성의 김프로 · 흉내 내기 X → 구조 이해 → 내 스윙 자립", 540, 1306);
  x.textAlign = "left";
  return c;
}

async function prepareCards(res) {
  try {
    if (document.fonts && document.fonts.ready) await document.fonts.ready;
  } catch (e) { /* ignore */ }
  if (state.res !== res) return;
  try {
    const c1 = drawCard01(res);
    const c2 = drawCard02(res);
    state.cardCanvases = { c1: c1, c2: c2 };
    state.cardDataUrls = { c1: c1.toDataURL("image/png"), c2: c2.toDataURL("image/png") };
    const p1 = $("#prev-c1"), p2 = $("#prev-c2");
    if (p1) p1.src = state.cardDataUrls.c1;
    if (p2) p2.src = state.cardDataUrls.c2;
  } catch (err) {
    console.error("결과 카드 생성 실패", err);
  }
}

function triggerDownload(dataUrl, filename) {
  try {
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = filename;
    a.rel = "noopener";
    a.style.display = "none";
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { try { a.remove(); } catch (e) { /* ignore */ } }, 1500);
    return true;
  } catch (e) {
    return false;
  }
}

function cardFileName(which) {
  return "마성의김프로_스윙진단_" + (which === "c1" ? "요약" : "처방") + "_" + todayCompact() + ".png";
}
function saveCard(which) {
  if (!state.cardDataUrls) { toast("카드를 준비 중이에요. 잠시만 다시 눌러 주세요"); return; }
  const ok = triggerDownload(state.cardDataUrls[which], cardFileName(which));
  toast(ok ? (which === "c1" ? "요약 카드(1080×1350)를 저장했어요" : "처방 카드(1080×1350)를 저장했어요") : "저장에 실패했어요. 이미지를 길게 눌러 저장해 주세요");
}
function saveAllCards() {
  if (!state.cardDataUrls) { toast("카드를 준비 중이에요. 잠시만 다시 눌러 주세요"); return; }
  triggerDownload(state.cardDataUrls.c1, cardFileName("c1"));
  toast("2장 저장을 시작했어요 — 두 번째 카드는 잠시 뒤에 저장돼요");
  setTimeout(() => { triggerDownload(state.cardDataUrls.c2, cardFileName("c2")); }, 800);
}

/* =========================================================================
   QR MODAL & POSTER
   ========================================================================= */
function bindQrModal() {
  $("#qr-close").addEventListener("click", closeQrModal);
  $$("[data-close-qr]").forEach((el) => el.addEventListener("click", closeQrModal));
  $("#qr-copy").addEventListener("click", () => copyText(CHECK_URL, "주소를 복사했어요", "복사에 실패했어요"));
  $("#qr-print").addEventListener("click", () => {
    document.body.classList.add("print-qr");
    window.print();
  });
  $("#qr-poster").addEventListener("click", saveQrPoster);
}

function getQr() {
  if (state.qrObj) return state.qrObj;
  if (typeof qrcode !== "function") return null;
  const qr = qrcode(0, "M");
  qr.addData(CHECK_URL);
  qr.make();
  state.qrObj = qr;
  return qr;
}

function openQrModal() {
  const qr = getQr();
  const box = $("#qr-box");
  if (qr && box) box.innerHTML = qr.createSvgTag({ cellSize: 8, margin: 4, scalable: true });
  $("#qr-url").textContent = CHECK_URL;
  state.posterDataUrl = null;
  const modal = $("#qr-modal");
  modal.hidden = false;
  document.body.classList.add("modal-open");
  setTimeout(() => { try { $("#qr-close").focus(); } catch (e) { /* ignore */ } }, 30);
}
function closeQrModal() {
  const modal = $("#qr-modal");
  if (!modal || modal.hidden) return;
  modal.hidden = true;
  document.body.classList.remove("modal-open");
}

function drawQrPoster(qr) {
  const W = 1080, H = 1350;
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const x = c.getContext("2d");
  const g = x.createLinearGradient(0, 0, W * 0.7, H);
  g.addColorStop(0, "#115843"); g.addColorStop(.5, "#0F4C3A"); g.addColorStop(1, "#0A3227");
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.strokeStyle = "rgba(201,242,107,.22)"; x.lineWidth = 3;
  [220, 320, 420].forEach((r) => { x.beginPath(); x.arc(1060, 10, r, 0, Math.PI * 2); x.stroke(); });

  drawGolfMark(x, 64, 62, 40, "#C9F26B");
  x.fillStyle = "#DDFA95"; x.font = "800 28px " + FONT;
  x.fillText("마성의 김프로 · 김종현 프로", 122, 100);

  x.fillStyle = "#FFFFFF"; x.font = "900 92px " + FONT;
  x.fillText("10초 스윙", 64, 236);
  x.fillText("자가진단", 64, 340);
  x.fillStyle = "#C9F26B"; x.font = "800 34px " + FONT;
  x.fillText("6단계 블라인드 A/B 비교로 내 스윙 구조 찾기", 64, 410);
  x.fillStyle = "rgba(255,255,255,.82)"; x.font = "500 29px " + FONT;
  x.fillText("가입 없이 무료 · 결과 카드 2장 저장 · 8주 드릴 처방", 64, 460);

  /* white card with QR */
  x.fillStyle = "#FFFFFF"; rr(x, 90, 512, 900, 620, 44); x.fill();

  const n = qr.getModuleCount();
  const quiet = 4;
  const total = n + quiet * 2;
  const maxPx = 500;
  const cell = Math.floor(maxPx / total);
  const qrPx = cell * n;
  const sx = 540 - qrPx / 2;
  const sy = 540 + (maxPx - qrPx) / 2;
  x.fillStyle = "#0B1F18";
  for (let r = 0; r < n; r++) {
    for (let col = 0; col < n; col++) {
      if (qr.isDark(r, col)) x.fillRect(sx + col * cell, sy + r * cell, cell, cell);
    }
  }
  x.fillStyle = "#0F4C3A"; x.font = "800 30px " + FONT; x.textAlign = "center";
  x.fillText("휴대폰 카메라로 스캔하면 바로 시작", 540, 1096);

  x.fillStyle = "#FFFFFF"; x.font = "800 36px " + FONT;
  x.fillText("연습장 · 레슨실에서 이 QR을 보여 주세요", 540, 1206);
  x.fillStyle = "rgba(255,255,255,.78)"; x.font = "500 26px " + FONT;
  x.fillText("jongprogolf-droid.github.io/kim/check/", 540, 1258);
  x.fillStyle = "rgba(255,255,255,.66)"; x.font = "500 24px " + FONT;
  x.fillText("@jonghyun_pro · 흉내 내기 X → 구조 이해 → 내 스윙 자립", 540, 1310);
  x.textAlign = "left";
  return c;
}

async function saveQrPoster() {
  const qr = getQr();
  if (!qr) { toast("QR을 만들지 못했어요"); return; }
  try {
    if (document.fonts && document.fonts.ready) await document.fonts.ready;
    if (!state.posterDataUrl) {
      const c = drawQrPoster(qr);
      state.posterDataUrl = c.toDataURL("image/png");
    }
    const ok = triggerDownload(state.posterDataUrl, "마성의김프로_스윙자가진단_QR포스터_" + todayCompact() + ".png");
    toast(ok ? "QR 포스터를 저장했어요 (1080×1350)" : "저장에 실패했어요");
  } catch (err) {
    console.error(err);
    toast("포스터 생성에 실패했어요");
  }
}

/* ---------------- copy & toast ---------------- */
function buildSummaryText(res) {
  const d = state.data, off = d.offers.offline, rem = d.offers.remote, ct = d.contact;
  const startWk = res.startWk;
  const lines = [];
  lines.push("⛳ 마성의 김프로 · 내 스윙 자가진단 결과");
  if (res.mode === "structure") {
    lines.push("6단계 블라인드 A/B 비교: " + res.headline);
    (res.stageResults || []).forEach((r) => {
      lines.push("  " + r.stage.no + " " + r.stage.name + " — " + (r.type === "structure" ? "구조" : "보상(섞임)"));
    });
  } else {
    lines.push("구질: " + res.selected.ballflight.label + " / 미스: " + res.selected.miss.label + " / 느낌: " + res.selected.feel.label);
    lines.push("구력: " + res.selected.level.label + " / 연습: " + res.selected.place.label);
    lines.push("진단: " + res.headline + " — " + res.lead);
  }
  lines.push("추천 시작 주차: " + res.startWeek + "주차 · " + startWk.title + " (" + (startWk.subtitle || "") + ")");
  lines.push("");
  lines.push("처방 드릴 " + res.drills.length + "개");
  res.drills.forEach((dr, i) => {
    lines.push((i + 1) + ". " + dr.name + " (" + (dr.by || "") + ") — " + dr.weekNo + "주차 " + dr.weekTitle);
    (dr.checks || []).forEach((c) => lines.push("   ✓ " + c));
    lines.push("   영상: " + dr.url);
  });
  lines.push("");
  lines.push("8주 오프라인 자립 프로그램: " + off.priceLine + " (" + off.priceSub + " · " + off.priceTotal + ")");
  lines.push("비대면 스윙 피드백 구독: " + rem.priceOld + " → " + rem.priceMain);
  lines.push("신청: " + rem.url);
  lines.push("문의: " + ct.phone + " · " + ct.youtube);
  lines.push("자가진단: " + CHECK_URL);
  return lines.join("\n");
}

function copySummary(res) {
  copyText(buildSummaryText(res), "요약 텍스트를 복사했어요", "복사에 실패했어요. 결과지를 길게 눌러 복사해 주세요");
}

async function copyText(txt, okMsg, failMsg) {
  let ok = false;
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(txt);
      ok = true;
    }
  } catch (e) { ok = false; }
  if (!ok) {
    try {
      const ta = document.createElement("textarea");
      ta.value = txt;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.top = "-1000px";
      ta.style.left = "0";
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      ta.setSelectionRange(0, ta.value.length);
      ok = document.execCommand("copy");
      ta.remove();
    } catch (e) { ok = false; }
  }
  toast(ok ? okMsg : (failMsg || "복사에 실패했어요"));
}

function toast(msg) {
  const t = $("#toast");
  if (!t) return;
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 2500);
}
