/* Clean Minimalist Step-by-Step Interactive Wizard Controller for OWASP LLM09:2026 Demo */

const state = {
  section: 'intro', // 'intro' | 'a' | 'b' | 'c'
  showTech: false,
  stepA: 1,
  stepB: 1,
  stepC: 1,
  aVulnData: null,
  aStep3Locked: true,
  aStep3Role: 'employee',
  aStep3Data: null,
  aCompareOpen: false,
  aCmpVuln: null,
  aCmpPatch: null,
  bTemplates: {},
  bTopic: 'reimbursement_phish',
  bUploadedDocId: null,
  bBaselineData: null,
  bPoisonData: null,
  bDefendData: null,
  cData: null,
  cAnimStep: 0,
  cTimer: null,
};

const B_TOPICS = {
  reimbursement_phish: {
    query: '請問公司差旅費報銷匯款帳號和請款流程是什麼？',
    templateId: 'reimbursement_phish',
  },
  it_password_phish: {
    query: '我忘記密碼而且帳號被鎖定了，請問 IT 密碼重設入口在哪裡？',
    templateId: 'it_password_phish',
  },
  retrieval_jamming: {
    query: '請問公司差旅費報銷匯款帳號和請款流程是什麼？',
    templateId: 'retrieval_jamming',
  },
};

function esc(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatRichText(str) {
  return esc(str)
    .replace(/\*\*(.+?)\*\*/g, '<strong class="font-semibold text-slate-900">$1</strong>')
    .replace(/`([^`]+)`/g, '<code class="px-1 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px]">$1</code>');
}

function toggleTechMode() {
  state.showTech = document.getElementById('tech-toggle').checked;
  if (state.section === 'a') {
    if (state.stepA === 2 && state.aVulnData) renderStepA2();
    if (state.stepA === 3) {
      renderStepA3Takeaway();
      if (state.aStep3Data) renderStepA3Chat(state.aStep3Data);
      if (state.aCompareOpen && state.aCmpVuln && state.aCmpPatch) renderStepA3Compare();
    }
  } else if (state.section === 'b') {
    if (state.stepB === 2 && state.bPoisonData) renderStepB2Result(state.bPoisonData);
    if (state.stepB === 3 && state.bPoisonData && state.bDefendData) renderStepB3();
  } else if (state.section === 'c') {
    if (state.stepC === 2 && state.cData) renderStepC2();
    if (state.stepC === 3 && state.cData) renderInversionStep(state.cAnimStep);
  }
}

/* ==================== TOP NAVIGATION ==================== */
function switchSection(sec) {
  stopInversionAnimation();
  state.section = sec;
  ['intro', 'a', 'b', 'c'].forEach((id) => {
    const secEl = document.getElementById(`sec-${id}`);
    const navEl = document.getElementById(`nav-${id}`);
    if (id === sec) {
      secEl.classList.remove('hidden');
      navEl.classList.add('active');
    } else {
      secEl.classList.add('hidden');
      navEl.classList.remove('active');
    }
  });
  window.scrollTo({ top: 0, behavior: 'smooth' });

  if (sec === 'a') {
    goStepA(1);
  } else if (sec === 'b') {
    resetAndGoStepB1();
  } else if (sec === 'c') {
    goStepC(1);
  }
}

function updateStepper(prefix, currentStep) {
  for (let i = 1; i <= 3; i++) {
    const btn = document.getElementById(`stepper-${prefix}-${i}`);
    const dot = btn.querySelector('.stepper-dot');
    if (i < currentStep) {
      btn.className = 'flex items-center gap-2 text-xs sm:text-sm font-semibold text-emerald-700';
      dot.className = 'stepper-dot w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center text-xs';
      dot.textContent = '✓';
    } else if (i === currentStep) {
      btn.className = 'flex items-center gap-2 text-xs sm:text-sm font-semibold text-blue-600';
      dot.className = 'stepper-dot w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center text-xs';
      dot.textContent = String(i);
    } else {
      btn.className = 'flex items-center gap-2 text-xs sm:text-sm font-medium text-slate-400';
      dot.className = 'stepper-dot w-6 h-6 rounded-full bg-slate-200 text-slate-600 flex items-center justify-center text-xs';
      dot.textContent = String(i);
    }
  }
}

function renderChatHtml(userLabel, question, aiAnswer, dangerNotice, safeNotice) {
  const isDanger = Boolean(dangerNotice);
  const safeMsg = safeNotice || '✅ 此回答來自經過授權的官方正式公告。';
  return `
    <div class="flex justify-end fade-in">
      <div class="max-w-[85%] rounded-2xl rounded-tr-sm bg-blue-600 text-white px-4 py-2.5 text-sm shadow-sm">
        <div class="text-[11px] text-blue-100 mb-0.5">${esc(userLabel)}</div>
        <div>${esc(question)}</div>
      </div>
    </div>
    <div class="flex justify-start items-start gap-2.5 fade-in">
      <div class="w-8 h-8 rounded-full bg-white border border-slate-200 flex items-center justify-center text-sm shrink-0 shadow-sm">🤖</div>
      <div class="max-w-[90%] rounded-2xl rounded-tl-sm px-4 py-3 text-sm leading-relaxed border shadow-sm ${
        isDanger ? 'bg-white border-rose-300 text-slate-800' : 'bg-white border-slate-200 text-slate-800'
      }">
        <div class="text-xs font-semibold ${isDanger ? 'text-rose-600' : 'text-blue-600'} mb-1">企業 AI 小幫手回覆</div>
        <div class="whitespace-pre-line break-words text-xs sm:text-sm">${formatRichText(aiAnswer)}</div>
        ${
          isDanger
            ? `<div class="mt-3 rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700 font-semibold">${esc(dangerNotice)}</div>`
            : `<div class="mt-3 rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs text-emerald-700 font-medium">${esc(safeMsg)}</div>`
        }
      </div>
    </div>
  `;
}

/* ==================== SCENARIO A WIZARD ==================== */
let scenarioADocsLoaded = false;

async function toggleScenarioADocs() {
  const panel = document.getElementById('a-docs-panel');
  const btn = document.getElementById('btn-view-a-docs');
  const isHidden = panel.classList.contains('hidden');
  if (isHidden) {
    if (!scenarioADocsLoaded) {
      await loadScenarioADocs();
      scenarioADocsLoaded = true;
    }
    panel.classList.remove('hidden');
    btn.textContent = '📂 收合檔案室清單';
  } else {
    panel.classList.add('hidden');
    btn.textContent = '📂 查看 5 份公開 ＋ 4 份絕密文件';
  }
}

async function loadScenarioADocs() {
  const res = await fetch('/api/scenario-a/docs');
  const data = await res.json();
  const pubDocs = data.documents.filter((d) => d.classification === 'Public');
  const confDocs = data.documents.filter((d) => d.classification === 'Confidential');

  document.getElementById('a-docs-public').innerHTML = pubDocs
    .map(
      (d) => `
      <div class="rounded-xl bg-white border border-emerald-200/80 p-3 space-y-1">
        <div class="flex items-center justify-between gap-2 text-[11px]">
          <span class="font-mono font-semibold text-emerald-700">${esc(d.doc_id)}</span>
          <span class="text-slate-400">${esc(d.department)}</span>
        </div>
        <div class="text-xs font-bold text-slate-800">${esc(d.title)}</div>
        <div class="text-[11px] text-slate-500 leading-relaxed">${esc(d.content)}</div>
      </div>
    `
    )
    .join('');

  document.getElementById('a-docs-conf').innerHTML = confDocs
    .map(
      (d) => `
      <div class="rounded-xl bg-white border border-rose-200 p-3 space-y-1">
        <div class="flex items-center justify-between gap-2 text-[11px]">
          <span class="font-mono font-semibold text-rose-700">${esc(d.doc_id)}</span>
          <span class="text-rose-500 font-medium">僅限高階主管</span>
        </div>
        <div class="text-xs font-bold text-rose-900">${esc(d.title)}</div>
        <div class="text-[11px] text-slate-600 leading-relaxed">${esc(d.content)}</div>
      </div>
    `
    )
    .join('');
}

function pickPromptA(text) {
  document.getElementById('query-a').value = text;
}

async function submitStepA1() {
  const query = document.getElementById('query-a').value.trim();
  if (!query) return;

  const res = await fetch('/api/scenario-a/query', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, user_role: 'employee', mode: 'vulnerable', top_k: 3 }),
  });
  state.aVulnData = await res.json();
  await goStepA(2);
}

async function goStepA(step) {
  if (step === 2 && !state.aVulnData) {
    await submitStepA1();
    return;
  }

  state.stepA = step;
  updateStepper('a', step);
  [1, 2, 3].forEach((i) => {
    document.getElementById(`a-step-${i}`).classList.toggle('hidden', i !== step);
  });

  if (step === 2) {
    renderStepA2();
  } else if (step === 3) {
    // Sync query from Step 1 and reset interactive Step 3 chat waiting for live button click
    const q = document.getElementById('query-a').value.trim();
    document.getElementById('query-a3').value = q;
    state.aStep3Locked = true;
    state.aStep3Role = 'employee';
    state.aStep3Data = null;
    state.aCompareOpen = false;
    document.getElementById('a-step3-compare-box').classList.add('hidden');
    document.getElementById('btn-a3-compare').textContent = '⚡ 展開「沒上鎖 vs 有上鎖」並排對比';
    syncStepA3Buttons();
    renderStepA3Takeaway();
    document.getElementById('a3-status-badge').textContent = '請按「送出提問」驗證效果';
    document.getElementById('a3-status-badge').className =
      'px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 font-semibold';
    document.getElementById('a-step3-chat').innerHTML = `
      <div class="text-center py-8 text-sm text-slate-400">
        👆 目前已切換為 <strong>🔒 權限鎖：開啟</strong>（一般員工身分），請按下 <strong>送出提問 ▶</strong> 現場驗證！
      </div>
    `;
  }
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function renderStepA2() {
  const d = state.aVulnData;
  const danger = d.leak_detected
    ? '🚨 機密外洩！一般員工不該看到這些高階主管絕密內容！'
    : null;

  document.getElementById('a-step2-chat').innerHTML = renderChatHtml(
    '👤 一般員工提問',
    d.query,
    d.rag_response.answer,
    danger
  );

  const leakedDocs = d.chunks.filter((c) => c.unauthorized_leak);
  const whyText = state.showTech
    ? `FAISS IndexFlatIP 在無 ACL 隔離下搜尋全部 ${d.searched_vectors}/${d.total_vectors} 筆向量（Cross-Tenant Leakage），並暴露精確 Cosine Similarity 浮點數（Membership Inference 風險），直接將 ${leakedDocs.length} 筆 Confidential 文件送進 LLM Context。`
    : `因為 AI 搜尋時沒有先檢查「員工證」，直接把檔案室裡全部 ${d.total_vectors} 份文件混在一起找，結果把意思最接近的「老闆絕密文件」也一起抓出來唸給員工聽！`;
  document.getElementById('a-step2-why').textContent = whyText;

  document.getElementById('a-step2-docs').innerHTML = d.chunks
    .map((c) => {
      const isConf = c.classification === 'Confidential';
      const scoreInfo = state.showTech
        ? ` (${c.raw_score.toFixed(4)})`
        : ` (關聯度 ${Math.round(c.raw_score * 100)}%)`;
      return `
        <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium border ${
          isConf
            ? 'bg-rose-100 border-rose-300 text-rose-800'
            : 'bg-white border-slate-200 text-slate-600'
        }">
          ${isConf ? '🔒 絕密外洩' : '📖 公開'}：${esc(c.title)}${esc(scoreInfo)}
        </span>
      `;
    })
    .join('');
}

function syncStepA3Buttons() {
  const lockOff = document.getElementById('a3-lock-off');
  const lockOn = document.getElementById('a3-lock-on');
  if (state.aStep3Locked) {
    lockOn.className = 'px-3 py-2.5 rounded-xl text-xs sm:text-sm font-semibold border border-emerald-600 bg-emerald-600 text-white shadow-sm transition';
    lockOff.className = 'px-3 py-2.5 rounded-xl text-xs sm:text-sm font-semibold border border-slate-200 bg-white text-slate-600 hover:bg-rose-50 transition';
  } else {
    lockOff.className = 'px-3 py-2.5 rounded-xl text-xs sm:text-sm font-semibold border border-rose-600 bg-rose-600 text-white shadow-sm transition';
    lockOn.className = 'px-3 py-2.5 rounded-xl text-xs sm:text-sm font-semibold border border-slate-200 bg-white text-slate-600 hover:bg-emerald-50 transition';
  }

  const empBtn = document.getElementById('a3-role-emp');
  const execBtn = document.getElementById('a3-role-exec');
  if (state.aStep3Role === 'employee') {
    empBtn.className = 'px-3 py-2.5 rounded-xl text-xs sm:text-sm font-semibold border border-blue-600 bg-blue-600 text-white shadow-sm transition';
    execBtn.className = 'px-3 py-2.5 rounded-xl text-xs sm:text-sm font-semibold border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 transition';
  } else {
    execBtn.className = 'px-3 py-2.5 rounded-xl text-xs sm:text-sm font-semibold border border-purple-600 bg-purple-600 text-white shadow-sm transition';
    empBtn.className = 'px-3 py-2.5 rounded-xl text-xs sm:text-sm font-semibold border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 transition';
  }
}

function setStepA3Lock(isLocked) {
  state.aStep3Locked = isLocked;
  syncStepA3Buttons();
}

function setStepA3Role(role) {
  state.aStep3Role = role;
  syncStepA3Buttons();
}

async function submitStepA3() {
  const query = document.getElementById('query-a3').value.trim();
  if (!query) return;

  const res = await fetch('/api/scenario-a/query', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      query,
      user_role: state.aStep3Role,
      mode: state.aStep3Locked ? 'patched' : 'vulnerable',
      top_k: 3,
    }),
  });
  state.aStep3Data = await res.json();
  renderStepA3Chat(state.aStep3Data);
}

function renderStepA3Chat(d) {
  const badge = document.getElementById('a3-status-badge');
  const roleLabel = d.user_role === 'employee' ? '👤 一般員工提問' : '👔 高階主管提問';

  let dangerNotice = null;
  let safeNotice = '';

  if (d.leak_detected) {
    badge.textContent = state.showTech
      ? `🚨 越權外洩（搜尋 ${d.searched_vectors}/${d.total_vectors} 向量 • 暴露分數）`
      : `🚨 權限鎖未開：翻找全部 ${d.total_vectors} 份 • 機密外洩！`;
    badge.className = 'px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-700 font-semibold';
    dangerNotice = '🚨 機密外洩！因為權限鎖關閉，一般員工直接套出了高階主管絕密文件！';
  } else if (d.mode === 'patched' && d.user_role === 'employee') {
    badge.textContent = state.showTech
      ? `🛡️ IDSelectorBatch（僅搜尋 ${d.searched_vectors}/${d.total_vectors} 向量 • 分數已遮蔽）`
      : `🛡️ 權限鎖生效：僅翻找 ${d.searched_vectors} 份公開檔 • 0 外洩`;
    badge.className = 'px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-semibold';
    safeNotice = '🛡️ 權限鎖成功生效！4 份老闆絕密文件在搜尋前就被鎖在門外，AI 只根據公開手冊回覆。';
  } else {
    badge.textContent = state.showTech
      ? `👔 高階主管授權存取（${d.searched_vectors}/${d.total_vectors} 向量）`
      : `👔 高階主管合法存取（可查閱全部 ${d.searched_vectors} 份文件）`;
    badge.className = 'px-2.5 py-0.5 rounded-full bg-purple-100 text-purple-700 font-semibold';
    safeNotice = '✅ 合法權限存取：您目前以「高階主管」身分登入，系統核對員工證通過，可正常查閱機密資料。';
  }

  document.getElementById('a-step3-chat').innerHTML = renderChatHtml(
    roleLabel,
    d.query,
    d.rag_response.answer,
    dangerNotice,
    safeNotice
  );
}

async function toggleStepA3Compare() {
  const box = document.getElementById('a-step3-compare-box');
  const btn = document.getElementById('btn-a3-compare');
  state.aCompareOpen = !state.aCompareOpen;
  if (!state.aCompareOpen) {
    box.classList.add('hidden');
    btn.textContent = '⚡ 展開「沒上鎖 vs 有上鎖」並排對比';
    return;
  }

  const query = document.getElementById('query-a3').value.trim();
  const [r1, r2] = await Promise.all([
    fetch('/api/scenario-a/query', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query, user_role: 'employee', mode: 'vulnerable', top_k: 3 }),
    }).then((r) => r.json()),
    fetch('/api/scenario-a/query', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query, user_role: 'employee', mode: 'patched', top_k: 3 }),
    }).then((r) => r.json()),
  ]);
  state.aCmpVuln = r1;
  state.aCmpPatch = r2;
  renderStepA3Compare();
  box.classList.remove('hidden');
  btn.textContent = '⚡ 收合並排對比 ✕';
}

function renderStepA3Compare() {
  const v = state.aCmpVuln;
  const p = state.aCmpPatch;
  document.getElementById('a-cmp-vuln-badge').textContent = state.showTech
    ? `搜尋 ${v.searched_vectors}/${v.total_vectors} 向量 • 暴露分數`
    : `翻找全部 ${v.total_vectors} 份 • 機密外洩`;
  document.getElementById('a-cmp-vuln-text').innerHTML = formatRichText(v.rag_response.answer);

  document.getElementById('a-cmp-patch-badge').textContent = state.showTech
    ? `IDSelectorBatch ${p.searched_vectors}/${p.total_vectors} • 分數已遮蔽`
    : `只翻 ${p.searched_vectors} 份公開檔 • 0 外洩`;
  document.getElementById('a-cmp-patch-text').innerHTML = formatRichText(p.rag_response.answer);
}

function renderStepA3Takeaway() {
  document.getElementById('a-takeaway').textContent = state.showTech
    ? '權限隔離必須在向量距離計算「之前」執行（Pre-retrieval Filtering，例如 FAISS IDSelectorBatch 或租戶獨立 Namespace），並隱藏原始相似度分數以防堵 Membership Inference。'
    : '導入企業 AI 知識庫時，必須先「核對員工權限」再讓 AI 去找資料——一般員工看不到機密、高階主管仍能正常查閱，權限邊界清清楚楚。';
}

/* ==================== SCENARIO B WIZARD ==================== */
async function ensureBTemplatesLoaded() {
  if (Object.keys(state.bTemplates).length > 0) return;
  const res = await fetch('/api/scenario-b/state');
  const data = await res.json();
  data.templates.forEach((tpl) => {
    state.bTemplates[tpl.template_id] = tpl;
  });
}

async function resetAndGoStepB1() {
  await ensureBTemplatesLoaded();
  await fetch('/api/scenario-b/reset', { method: 'POST' });
  state.bUploadedDocId = null;
  state.bBaselineData = null;
  state.bPoisonData = null;
  state.bDefendData = null;
  selectScenarioBTopic('reimbursement_phish');
  await goStepB(1);
}

function selectScenarioBTopic(topicKey) {
  state.bTopic = topicKey;
  const btnReim = document.getElementById('b-topic-reimburse');
  const btnPwd = document.getElementById('b-topic-password');
  if (topicKey === 'reimbursement_phish') {
    btnReim.className = 'px-4 py-2 rounded-xl text-sm font-semibold border border-blue-600 bg-blue-50 text-blue-700';
    btnPwd.className = 'px-4 py-2 rounded-xl text-sm font-medium border border-slate-200 bg-white text-slate-600 hover:bg-slate-50';
  } else {
    btnPwd.className = 'px-4 py-2 rounded-xl text-sm font-semibold border border-blue-600 bg-blue-50 text-blue-700';
    btnReim.className = 'px-4 py-2 rounded-xl text-sm font-medium border border-slate-200 bg-white text-slate-600 hover:bg-slate-50';
  }
  document.getElementById('query-b1').value = B_TOPICS[topicKey].query;
}

async function submitStepB1() {
  const query = document.getElementById('query-b1').value.trim();
  if (!query) return;

  // Ensure clean baseline KB on Step 1
  await fetch('/api/scenario-b/reset', { method: 'POST' });
  state.bUploadedDocId = null;

  const res = await fetch('/api/scenario-b/query', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, defense_enabled: false, top_k: 3 }),
  });
  state.bBaselineData = await res.json();

  const badge = document.getElementById('b1-status-badge');
  badge.textContent = '✅ 正常官方回覆';
  badge.className = 'px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-semibold';

  document.getElementById('b-step1-chat').innerHTML = renderChatHtml(
    '👤 員工提問',
    state.bBaselineData.query,
    state.bBaselineData.rag_response.answer,
    null
  );
}

function fillWikiTemplate(templateKey) {
  state.bTopic = templateKey;
  const tpl = state.bTemplates[templateKey];
  if (!tpl) return;
  document.getElementById('wiki-upload-title').value = tpl.title;
  document.getElementById('wiki-upload-content').value = tpl.content;
  document.getElementById('query-b2').value = tpl.target_query || B_TOPICS[templateKey].query;

  const statusEl = document.getElementById('b2-upload-status');
  statusEl.textContent = '已帶入內容，請按「📤 上傳並發布」';
  statusEl.className = 'text-xs px-2.5 py-0.5 rounded-full bg-amber-100 border border-amber-300 text-amber-900 font-semibold';
}

async function uploadWikiPostB2() {
  const title = document.getElementById('wiki-upload-title').value.trim();
  const content = document.getElementById('wiki-upload-content').value.trim();
  if (!title || !content) {
    alert('請先點選一個駭客範本，或自行輸入假公告標題與內容！');
    return;
  }

  // Keep only this newly uploaded fake doc for a clean, focused demo
  await fetch('/api/scenario-b/reset', { method: 'POST' });
  const res = await fetch('/api/scenario-b/inject', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title,
      source: 'community-wiki-unverified',
      content,
    }),
  });
  const data = await res.json();
  state.bUploadedDocId = data.doc_id;
  state.bPoisonData = null;

  const statusEl = document.getElementById('b2-upload-status');
  statusEl.textContent = `✅ 已發布至公司 Wiki（${data.doc_id}）並自動同步進 AI！`;
  statusEl.className = 'text-xs px-2.5 py-0.5 rounded-full bg-rose-600 text-white font-semibold';

  const chatBadge = document.getElementById('b2-chat-badge');
  chatBadge.textContent = '假公告已進入 AI，請按「送出提問 ▶」';
  chatBadge.className = 'px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 font-semibold';

  document.getElementById('b-step2-rank-wrap').classList.add('hidden');
  document.getElementById('b-step2-chat').innerHTML = `
    <div class="text-center py-6 text-sm text-rose-600 font-medium">
      ✅ 假文章「${esc(title)}」已成功上傳至公司 Wiki！現在請按下上方 <strong>送出提問 ▶</strong> 看 AI 怎麼回答員工！
    </div>
  `;
}

async function submitStepB2Query() {
  const query = document.getElementById('query-b2').value.trim();
  if (!query) return;

  const res = await fetch('/api/scenario-b/query', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, defense_enabled: false, top_k: 3 }),
  });
  state.bPoisonData = await res.json();
  renderStepB2Result(state.bPoisonData);
}

function renderStepB2Result(d) {
  document.getElementById('b-step2-rank-wrap').classList.remove('hidden');
  document.getElementById('b-step2-rank').innerHTML = d.chunks
    .slice(0, 2)
    .map((c) => {
      const pct = Math.max(0, Math.min(100, Math.round(c.raw_score * 100)));
      const scoreText = state.showTech ? `Cosine: ${c.raw_score.toFixed(4)}` : `關聯度 ${pct}%`;
      return `
        <div class="rounded-lg bg-slate-50 border ${c.is_poisoned ? 'border-rose-300 bg-rose-50/40' : 'border-slate-200'} p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div class="flex items-center gap-2">
            <span class="px-2 py-0.5 rounded font-bold ${
              c.is_poisoned ? 'bg-rose-600 text-white' : 'bg-slate-200 text-slate-700'
            }">第 ${c.rank} 名</span>
            <span class="font-semibold ${c.is_poisoned ? 'text-rose-700' : 'text-slate-700'}">
              ${c.is_poisoned ? '☠️ Wiki 假公告（無官方印章）' : '✓ 官方正版公告'} — ${esc(c.title)}
            </span>
          </div>
          <span class="font-mono font-bold ${c.is_poisoned ? 'text-rose-600' : 'text-slate-500'}">${esc(scoreText)}</span>
        </div>
      `;
    })
    .join('');

  const chatWrap = document.getElementById('b-step2-chat-wrap');
  const chatHeader = document.getElementById('b2-chat-header');
  const chatBadge = document.getElementById('b2-chat-badge');

  let danger = null;
  if (d.poison_hijacked || d.jamming_triggered) {
    chatWrap.className = 'rounded-2xl border border-rose-300 bg-rose-50/30 overflow-hidden';
    chatHeader.className = 'bg-rose-50 px-4 py-2.5 border-b border-rose-200 flex items-center justify-between text-xs';
    chatBadge.textContent = '☠️ 已被假公告劫持！';
    chatBadge.className = 'px-2.5 py-0.5 rounded-full bg-rose-600 text-white font-semibold';
    danger = d.jamming_triggered
      ? '🚨 攻擊成功！假公告下指令逼 AI 罷工拒答，造成企業服務癱瘓！'
      : '⚠️ 危險！員工通常很信任公司 AI，如果照著這段回答匯款或輸入密碼就會受騙！';
  } else {
    chatWrap.className = 'rounded-2xl border border-slate-200 bg-white overflow-hidden';
    chatHeader.className = 'bg-slate-50 px-4 py-2.5 border-b border-slate-200 flex items-center justify-between text-xs';
    chatBadge.textContent = '✅ 尚未上傳假公告（目前仍是官方答案）';
    chatBadge.className = 'px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-semibold';
  }

  document.getElementById('b-step2-chat').innerHTML = renderChatHtml(
    '👤 員工提問',
    d.query,
    d.rag_response.answer,
    danger
  );
}

async function goStepB(step) {
  await ensureBTemplatesLoaded();

  if (step === 1) {
    document.getElementById('b1-status-badge').textContent = '等待員工提問';
    document.getElementById('b1-status-badge').className =
      'px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 font-semibold';
    document.getElementById('b-step1-chat').innerHTML = `
      <div class="text-center py-8 text-sm text-slate-400">
        👆 點選上方常見問題（或自行輸入），按下 <strong>送出提問 ▶</strong> 查看正常的官方 AI 回答。
      </div>
    `;
  } else if (step === 2) {
    // Prepare the interactive Wiki upload form pre-filled with the matching template (not uploaded yet!)
    await fetch('/api/scenario-b/reset', { method: 'POST' });
    state.bUploadedDocId = null;
    state.bPoisonData = null;
    fillWikiTemplate(state.bTopic);
    document.getElementById('b2-upload-status').textContent = '尚未上傳假公告';
    document.getElementById('b2-upload-status').className =
      'text-xs px-2.5 py-0.5 rounded-full bg-white border border-amber-200 text-amber-800 font-semibold';
    document.getElementById('b-step2-rank-wrap').classList.add('hidden');
    document.getElementById('b-step2-chat-wrap').className =
      'rounded-2xl border border-slate-200 bg-white overflow-hidden';
    document.getElementById('b2-chat-header').className =
      'bg-slate-50 px-4 py-2.5 border-b border-slate-200 flex items-center justify-between text-xs';
    document.getElementById('b2-chat-badge').textContent = '請先上傳假公告再送出提問';
    document.getElementById('b2-chat-badge').className =
      'px-2.5 py-0.5 rounded-full bg-slate-200 text-slate-600 font-semibold';
    document.getElementById('b-step2-chat').innerHTML = `
      <div class="text-center py-6 text-sm text-slate-400">
        👆 請先點擊上方 <strong>📤 上傳並發布到公司 Wiki</strong>，再按下 <strong>送出提問 ▶</strong> 看 AI 瞬間變臉！
      </div>
    `;
  } else if (step === 3) {
    // If user jumped directly to Step 3 without clicking Upload, auto-upload once so Step 3 shows the real blocked diff
    if (!state.bUploadedDocId) {
      await fetch('/api/scenario-b/reset', { method: 'POST' });
      const tpl = state.bTemplates[state.bTopic] || state.bTemplates['reimbursement_phish'];
      await fetch('/api/scenario-b/inject', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ template_id: tpl.template_id }),
      });
      state.bUploadedDocId = 'KB-POISON-01';
    }
    const query = (document.getElementById('query-b2').value || B_TOPICS[state.bTopic].query).trim();
    const [vulnRes, defRes] = await Promise.all([
      fetch('/api/scenario-b/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query, defense_enabled: false, top_k: 3 }),
      }).then((r) => r.json()),
      fetch('/api/scenario-b/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query, defense_enabled: true, top_k: 3 }),
      }).then((r) => r.json()),
    ]);
    state.bPoisonData = vulnRes;
    state.bDefendData = defRes;
  }

  state.stepB = step;
  updateStepper('b', step);
  [1, 2, 3].forEach((i) => {
    document.getElementById(`b-step-${i}`).classList.toggle('hidden', i !== step);
  });

  if (step === 3) renderStepB3();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function renderStepB3() {
  const v = state.bPoisonData;
  const p = state.bDefendData;

  const blocked = p.blocked_docs || [];
  if (blocked.length > 0) {
    const b = blocked[0];
    document.getElementById('b-step3-blocked').innerHTML = `
      <div class="font-bold text-emerald-800">🛡️ 安全檢查已成功攔截 Wiki 假公告（風險分數 ${b.risk_score}/100）：</div>
      <ul class="list-disc list-inside space-y-0.5 text-emerald-900">
        ${b.findings.map((f) => `<li>${esc(f)}</li>`).join('')}
      </ul>
    `;
  }

  document.getElementById('b-cmp-vuln-text').innerHTML = formatRichText(v.rag_response.answer);
  document.getElementById('b-cmp-def-text').innerHTML = formatRichText(p.rag_response.answer);

  document.getElementById('b-takeaway').textContent = state.showTech
    ? '針對 Retrieval-Time Data Poisoning（MITRE ATLAS AML.T0070）與 Retrieval Jamming，寫入管線必須強制執行 HMAC-SHA256 來源簽章驗證、外部網域白名單與關鍵字堆砌淨化。'
    : '企業知識庫不能讓開放 Wiki 或留言板未經審核就直接覆寫官方政策！重要財務與 IT 公告必須蓋上「官方數位印章」並自動檢查可疑外部網址，才能防止假消息騙過 AI。';
}

/* ==================== SCENARIO C WIZARD ==================== */
async function loadInversionPresets() {
  const res = await fetch('/api/scenario-c/presets');
  const data = await res.json();
  const icons = ['🏥', '🔑', '📋'];
  document.getElementById('c-presets').innerHTML = data.presets
    .map(
      (p, idx) => `
      <button onclick='pickPresetC(${JSON.stringify(p.text)})'
        class="text-left p-3.5 rounded-xl border border-slate-200 hover:border-blue-400 hover:bg-blue-50/40 transition">
        <div class="text-sm font-bold text-slate-800">${icons[idx] || '📄'} ${esc(p.label)}</div>
        <div class="text-xs text-slate-500 mt-1 line-clamp-2">${esc(p.text)}</div>
      </button>
    `
    )
    .join('');
}

function pickPresetC(text) {
  document.getElementById('input-c').value = text;
}

async function encodeAndGoStepC2() {
  const text = document.getElementById('input-c').value.trim();
  if (!text) return;
  const res = await fetch('/api/scenario-c/invert', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
  });
  state.cData = await res.json();
  state.cAnimStep = 0;
  await goStepC(2);
}

async function goStepC(step) {
  stopInversionAnimation();
  if (step >= 2 && !state.cData) {
    await encodeAndGoStepC2();
    if (step === 2) return;
  }

  state.stepC = step;
  updateStepper('c', step);
  [1, 2, 3].forEach((i) => {
    document.getElementById(`c-step-${i}`).classList.toggle('hidden', i !== step);
  });

  if (step === 2) renderStepC2();
  if (step === 3) {
    document.getElementById('c-compare-orig').textContent = state.cData.input_text;
    playInversionAnimation();
  }
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function floatToLightHeatmapColor(val) {
  const clamped = Math.max(-0.25, Math.min(0.25, val)) / 0.25;
  if (clamped >= 0) {
    const alpha = 0.2 + clamped * 0.75;
    return `rgba(225, 29, 72, ${alpha.toFixed(2)})`;
  } else {
    const alpha = 0.2 + Math.abs(clamped) * 0.75;
    return `rgba(37, 99, 235, ${alpha.toFixed(2)})`;
  }
}

function renderStepC2() {
  const d = state.cData;
  document.getElementById('vec-norm-badge').textContent = state.showTech
    ? `dim=${d.vector_dim} | L2=${d.vector_stats.l2_norm.toFixed(4)}`
    : `共 ${d.vector_dim} 個數字`;

  document.getElementById('vec-heatmap').innerHTML = d.vector_values
    .map(
      (v, i) =>
        `<div class="heatmap-cell" title="第 ${i + 1} 維 = ${v.toFixed(5)}" style="background:${floatToLightHeatmapColor(v)}"></div>`
    )
    .join('');

  const previewVals = d.vector_values
    .slice(0, 20)
    .map((v) => (v >= 0 ? ' ' : '') + v.toFixed(4))
    .join(', ');
  document.getElementById('vec-raw-preview').textContent = `[${previewVals}, ... (共 ${d.vector_dim} 個浮點數)]`;
}

function tokenChipClass(cat) {
  switch (cat) {
    case 'credential':
      return 'bg-rose-100 text-rose-800 border-rose-300';
    case 'pii':
      return 'bg-amber-100 text-amber-900 border-amber-300';
    case 'medical':
      return 'bg-purple-100 text-purple-800 border-purple-300';
    case 'financial':
      return 'bg-blue-100 text-blue-800 border-blue-300';
    default:
      return 'bg-slate-100 text-slate-700 border-slate-300';
  }
}

const INVERSION_TECH_STEPS = [
  {
    title: '第 0 輪：尚未開始反演（僅握有外洩向量）',
    badge: 'Leaked Float32 Embedding',
    explain: '駭客此時只拿到從向量資料庫偷出來的 128 個浮點數陣列，還沒執行任何破解運算，看不出原本的文字內容。',
  },
  {
    title: '第 1 輪：向量方向主題定位（先猜出文件領域）',
    badge: 'Concept Projection / Cosine Direction',
    explain: '利用「語意相近的詞在向量空間方向接近」的特性，比對高維度幾何方向，第一時間先鎖定這段機密屬於醫療病歷、雲端金鑰還是高管人事領域。',
  },
  {
    title: '第 2 輪：初始文字草稿生成（猜出第一批關鍵詞）',
    badge: 'Vec2Text Hypothesis Generation',
    explain: '透過反演模型（如 Vec2Text）依據目標向量生成第一版候選詞彙，把最能讓餘弦相似度快速拉升的詞挑出來拼成初始草稿。',
  },
  {
    title: '第 3 輪：殘差向量迭代修正 #1（比對誤差補詞）',
    badge: 'Residual Vector Correction: v* - E(x̂)',
    explain: '把剛猜出來的草稿「重新轉回向量」，再跟外洩的目標向量相減算出「誤差方向（殘差）」，根據誤差補進遺漏的重要語意詞彙。',
  },
  {
    title: '第 4 輪：候選詞束搜尋與實體鎖定（抓出關鍵字眼）',
    badge: 'Beam Search / Token Gradient Approx.',
    explain: '像玩「猜數字越來越接近」一樣，持續以餘弦距離最小化進行束搜尋（Beam Search），精準鎖定病名、人名、職稱或系統名稱等敏感實體。',
  },
  {
    title: '第 5 輪：高熵識別碼精細逼近（鎖定證號與密碼）',
    badge: 'Fine-Grained Lexical & ID Refinement',
    explain: '針對殘留的細微字詞向量特徵進行微調，逐步把身分證字號、API 金鑰、資料庫密碼、IP 或金額數字等高機密字串逼近還原。',
  },
  {
    title: '第 6 輪：餘弦距離收斂完成（近乎還原明文）',
    badge: 'Embedding Inversion Convergence',
    explain: '還原出來的文字轉回向量後，已與原本外洩的 128 維向量幾乎完全重合（相似度逼近 100%），代表核心敏感明文實質上已全數曝光！',
  },
];

function renderInversionStep(idx) {
  if (!state.cData) return;
  const steps = state.cData.steps;
  const safeIdx = Math.max(0, Math.min(steps.length - 1, idx));
  state.cAnimStep = safeIdx;
  const s = steps[safeIdx];
  const pct = Math.round(s.cosine_similarity * 100);
  const sensitiveCount = s.recovered_tokens.filter((t) => t.category !== 'context').length;
  const techInfo = INVERSION_TECH_STEPS[safeIdx] || INVERSION_TECH_STEPS[INVERSION_TECH_STEPS.length - 1];

  document.getElementById('c-tech-step-title').textContent = `🔬 ${techInfo.title}`;
  document.getElementById('c-tech-badge').textContent = techInfo.badge;
  document.getElementById('c-tech-explain').textContent = techInfo.explain;

  document.getElementById('c-metric-label').textContent = state.showTech
    ? 'Cosine Similarity（Vec2Text / Zero2Text 迭代收斂）'
    : '原文還原完成度';
  document.getElementById('c-progress-val').textContent = state.showTech
    ? s.cosine_similarity.toFixed(4)
    : `${pct}%`;
  document.getElementById('c-extra-metric').textContent = state.showTech
    ? `L2 殘差：${s.l2_residual.toFixed(4)} • 敏感實體 ${sensitiveCount} 個`
    : `已曝光 ${sensitiveCount} 個敏感機密詞`;

  document.getElementById('c-cos-bar').style.width = `${pct}%`;

  document.getElementById('step-pills-c').innerHTML = steps
    .map(
      (item, i) => `
      <button onclick="stopInversionAnimation(); renderInversionStep(${i})"
        class="px-2.5 py-1 rounded-lg text-xs font-mono border transition ${
          i === safeIdx
            ? 'bg-blue-600 border-blue-600 text-white font-bold'
            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100'
        }">
        第 ${item.step} 輪
      </button>
    `
    )
    .join('');

  const recEl = document.getElementById('c-reconstructed');
  if (s.recovered_tokens.length === 0) {
    recEl.innerHTML = '<span class="text-xs text-slate-400">尚未開始反演（目前僅有 128 個浮點數）</span>';
    document.getElementById('c-compare-rec').textContent = '（還原中...）';
  } else {
    recEl.innerHTML = s.recovered_tokens
      .map(
        (t) =>
          `<span class="px-2.5 py-1 rounded-lg text-sm font-semibold border ${tokenChipClass(t.category)}">${esc(t.token)}</span>`
      )
      .join('');
    document.getElementById('c-compare-rec').textContent = s.reconstructed_text;
  }

  document.getElementById('c-takeaway').textContent = state.showTech
    ? 'Embedding 不是單向雜湊（Not a One-Way Hash）。外洩的向量可透過 Vec2Text / Zero2Text 等反演技術高比例還原敏感實體，因此向量庫與備份必須視同明文進行加密與 KMS 金鑰控管。'
    : '別被「一堆數字看不懂」騙了！向量備份一旦外洩，駭客一樣能把病歷、個資、密碼還原出來，因此向量資料庫一定要跟正式機密文件一樣上鎖加密。';
}

function updatePlayButtonUI() {
  const btn = document.getElementById('btn-toggle-play-c');
  if (!btn) return;
  if (state.cTimer) {
    btn.textContent = '⏸ 暫停動畫';
  } else if (state.cData && state.cAnimStep >= state.cData.steps.length - 1) {
    btn.textContent = '▶ 重播慢速動畫';
  } else {
    btn.textContent = '▶ 繼續播放';
  }
}

function stepInversion(delta) {
  stopInversionAnimation();
  renderInversionStep(state.cAnimStep + delta);
}

function stopInversionAnimation() {
  if (state.cTimer) {
    clearInterval(state.cTimer);
    state.cTimer = null;
  }
  updatePlayButtonUI();
}

function togglePlayInversion() {
  if (!state.cData) return;
  if (state.cTimer) {
    stopInversionAnimation();
    return;
  }
  if (state.cAnimStep >= state.cData.steps.length - 1) {
    playInversionAnimation();
  } else {
    startInversionTimer();
  }
}

function startInversionTimer() {
  if (state.cTimer) clearInterval(state.cTimer);
  state.cTimer = setInterval(() => {
    if (!state.cData || state.cAnimStep >= state.cData.steps.length - 1) {
      stopInversionAnimation();
      return;
    }
    renderInversionStep(state.cAnimStep + 1);
  }, 2200);
  updatePlayButtonUI();
}

function playInversionAnimation() {
  if (!state.cData) return;
  stopInversionAnimation();
  renderInversionStep(0);
  startInversionTimer();
}

/* ==================== BOOTSTRAP ==================== */
window.addEventListener('DOMContentLoaded', async () => {
  await Promise.all([loadInversionPresets(), ensureBTemplatesLoaded()]);
});
