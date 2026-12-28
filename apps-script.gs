/**
 * [마성의 김프로] 스윙 분석 기록장 — Google Apps Script 웹 앱 (스윙 스튜디오 v2.2용)
 * 스프레드시트: https://docs.google.com/spreadsheets/d/15SAjz4JcptHQD9NfFEtlX0p8qpUmiG-xGRtfQ3K6txo/edit
 *
 * ■ 설치·연결 방법 (5분)
 *  1. 위 구글 시트를 연다. (소유 계정: jongpro.golf@gmail.com)
 *  2. 메뉴 [확장 프로그램(Extensions)] → [Apps Script]를 연다.
 *  3. 기본 코드를 모두 지우고 이 파일(apps-script.gs) 내용 전체를 붙여넣고 저장(Ctrl+S / ⌘+S).
 *     ※ 프로젝트 이름은 자유(예: 스윙 분석 저장).
 *  4. 오른쪽 위 [배포(Deploy)] → [새 배포(New deployment)] →
 *     - 유형(Select type): 웹 앱(Web app)
 *     - 설명: 스윙 스튜디오 v2.2
 *     - 실행 계정(Execute as): 나(Me)
 *     - 액세스 권한(Who has access): 모든 사용자(Anyone)
 *     → [배포]. 처음이면 [액세스 승인]에서 같은 구글 계정을 선택 → 고급 → "이 앱은 Google에서 확인하지 않았습니다" → 이동 → 허용.
 *  5. 배포가 끝나면 나오는 웹 앱 URL(https://script.google.com/macros/s/…/exec)을 복사.
 *  6. 스윙 스튜디오(https://jongprogolf-droid.github.io/kim/)를 열어
 *     [📊 분석 기록 저장 (구글 시트)] 카드의 [⚙️ 시트 연결 설정]에 URL을 붙여넣기 → [URL 저장] → [테스트 전송].
 *  7. 구글 시트 [분석기록] 탭 맨 아래에 "연결 테스트" 행이 새로 생기면 연결 성공!
 *     (그 테스트 행은 지워도 됩니다. 회원요약 탭에는 추가되지 않아요.)
 *
 * ■ 동작
 *  - doPost: 스튜디오가 보낸 JSON(text/plain 본문)을 받아 [분석기록] 탭에 appendRow.
 *      payload 필드: date, memberName, lessonType, club, angle, issue, drill, memo, durationSec, fileName, registeredAt
 *  - 날짜(date)와 등록시각(registeredAt)은 반드시 "문자열"이 아닌 실제 Date 객체(Asia/Seoul 기준)로 저장한다.
 *      → [회원요약] 탭의 MAXIFS(최근분석일)가 날짜로 인식하도록. 문자열로 넣으면 1899-12-30 같은 값이 나와요.
 *  - [회원요약] 탭 A열에 아직 없는 회원이면 새 행에 회원이름 + 기존 2행과 같은 수식(COUNTIF, MAXIFS, FILTER/COUNTA/INDEX)을 자동으로 채운다.
 *  - memberName이 "연결 테스트"인 행(테스트 전송)은 [분석기록]에만 쓰고 [회원요약]에는 회원을 추가하지 않는다.
 *
 * ※ 스튜디오는 mode:'no-cors'로 보내기 때문에 응답을 읽지 못한다. 전송 성공 여부는 시트에서 새 행을 확인하는 것으로 판단한다.
 * ※ 이 스크립트는 "나(Me)" 권한으로 실행되므로 시트 자체는 비공개 그대로 둬도 된다. (웹 앱 URL은 아는 사람만 호출 가능)
 */

const SPREADSHEET_ID = '15SAjz4JcptHQD9NfFEtlX0p8qpUmiG-xGRtfQ3K6txo';
const LOG_SHEET = '분석기록';
const SUMMARY_SHEET = '회원요약';
const KST_OFFSET_HOURS = 9;
const TEST_MEMBER = '연결 테스트';

function doGet() {
  return json_({ ok: true, service: 'swing-analysis-sheet', version: '2.2', now: formatNowKst_() });
}

function doPost(e) {
  try {
    const payload = parsePayload_(e);
    if (!payload) return json_({ ok: false, error: 'empty or invalid payload' });
    const lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try {
      return json_(appendAnalysis_(payload));
    } finally {
      lock.releaseLock();
    }
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message ? err.message : err) });
  }
}

function parsePayload_(e) {
  // text/plain 본문(JSON 문자열)을 우선 처리하고, 폼 전송(e.parameter.payload)도 허용
  if (e && e.postData && e.postData.contents) {
    try { return JSON.parse(e.postData.contents); } catch (err) {}
  }
  if (e && e.parameter && e.parameter.payload) {
    try { return JSON.parse(e.parameter.payload); } catch (err) {}
  }
  return null;
}

function appendAnalysis_(p) {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  const log = ss.getSheetByName(LOG_SHEET);
  if (!log) throw new Error('"' + LOG_SHEET + '" 탭을 찾을 수 없어요.');

  const memberName = toText_(p.memberName);
  const isTest = memberName.indexOf(TEST_MEMBER) === 0;
  const now = new Date();
  // date·registeredAt은 실제 Date 객체(Asia/Seoul 기준)로 변환해서 넣는다 → MAXIFS가 날짜로 인식
  const dateObj = parseKstDate_(p.date) || parseKstDateTime_(p.registeredAt) || kstDateOnly_(now);
  const registeredAtObj = parseKstDateTime_(p.registeredAt) || now;

  const row = [
    dateObj,                         // A 날짜
    memberName,                      // B 회원이름
    toText_(p.lessonType),           // C 유형
    toText_(p.club),                 // D 클럽
    toText_(p.angle),                // E 촬영각도
    toText_(p.issue),                // F 핵심문제
    toText_(p.drill),                // G 추천드릴
    toText_(p.memo),                 // H 다음목표/메모
    toNumber_(p.durationSec),        // I 영상길이(초)
    toText_(p.fileName),             // J 영상파일명
    registeredAtObj,                 // K 등록시각
  ];

  log.appendRow(row);
  const r = log.getLastRow();
  log.getRange(r, 1).setNumberFormat('yyyy-mm-dd');
  log.getRange(r, 11).setNumberFormat('yyyy-mm-dd hh:mm');

  let summaryAdded = false;
  if (memberName && !isTest) summaryAdded = ensureMemberRow_(ss, memberName);

  return { ok: true, row: r, memberName: memberName, test: isTest, summaryAdded: summaryAdded };
}

/**
 * [회원요약] A열에 memberName이 없으면 새 행에 회원이름 + 기존 2행과 동일한 수식을 채운다.
 * 기존 2행 수식:
 *   B: =COUNTIF('분석기록'!$B$2:$B, A2)
 *   C: =IF(B2=0,"",TEXT(MAXIFS('분석기록'!$A$2:$A,'분석기록'!$B$2:$B,A2),"yyyy-mm-dd"))
 *   D: =IF(B2=0,"",IFERROR(INDEX(FILTER('분석기록'!$F$2:$F,'분석기록'!$B$2:$B=A2),COUNTA(FILTER('분석기록'!$F$2:$F,'분석기록'!$B$2:$B=A2))),""))
 *   E: =IF(B2=0,"",IFERROR(INDEX(FILTER('분석기록'!$G$2:$G,'분석기록'!$B$2:$B=A2),COUNTA(FILTER('분석기록'!$G$2:$G,'분석기록'!$B$2:$B=A2))),""))
 */
function ensureMemberRow_(ss, memberName) {
  const summary = ss.getSheetByName(SUMMARY_SHEET);
  if (!summary) return false;
  const last = summary.getLastRow();
  const names = last >= 2
    ? summary.getRange(2, 1, last - 1, 1).getValues().map(function (r) { return String(r[0] || '').trim(); })
    : [];
  if (names.indexOf(memberName) !== -1) return false;

  // A열에서 값이 있는 마지막 행 다음 줄에 추가
  let lastFilled = 1;
  for (let i = names.length - 1; i >= 0; i--) {
    if (names[i]) { lastFilled = i + 2; break; }
  }
  const nr = lastFilled + 1;
  const L = "'" + LOG_SHEET + "'!";
  const formulas = [
    '=COUNTIF(' + L + '$B$2:$B, A' + nr + ')',
    '=IF(B' + nr + '=0,"",TEXT(MAXIFS(' + L + '$A$2:$A,' + L + '$B$2:$B,A' + nr + '),"yyyy-mm-dd"))',
    '=IF(B' + nr + '=0,"",IFERROR(INDEX(FILTER(' + L + '$F$2:$F,' + L + '$B$2:$B=A' + nr + '),COUNTA(FILTER(' + L + '$F$2:$F,' + L + '$B$2:$B=A' + nr + '))),""))',
    '=IF(B' + nr + '=0,"",IFERROR(INDEX(FILTER(' + L + '$G$2:$G,' + L + '$B$2:$B=A' + nr + '),COUNTA(FILTER(' + L + '$G$2:$G,' + L + '$B$2:$B=A' + nr + '))),""))',
  ];
  summary.getRange(nr, 1).setValue(memberName);
  summary.getRange(nr, 2, 1, 4).setFormulas([formulas]);
  return true;
}

/* ---------- helpers ---------- */

function pad2_(n) { return ('0' + n).slice(-2); }

// "2026-12-29" → 한국시간(Asia/Seoul) 그날 0시에 해당하는 Date 객체
function parseKstDate_(v) {
  const m = /^(\d{4})[-.\/](\d{1,2})[-.\/](\d{1,2})$/.exec(String(v === null || v === undefined ? '' : v).trim());
  if (!m) return null;
  return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], 0, 0, 0) - KST_OFFSET_HOURS * 3600 * 1000);
}

// "2026-12-29 08:35" → 한국시간(Asia/Seoul) 그 시각의 Date 객체
function parseKstDateTime_(v) {
  const m = /^(\d{4})[-.\/](\d{1,2})[-.\/](\d{1,2})[ T](\d{1,2}):(\d{2})(?::(\d{2}))?/.exec(String(v === null || v === undefined ? '' : v).trim());
  if (!m) return null;
  return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +(m[6] || 0)) - KST_OFFSET_HOURS * 3600 * 1000);
}

function kstDateOnly_(d) {
  const k = new Date(d.getTime() + KST_OFFSET_HOURS * 3600 * 1000);
  return new Date(Date.UTC(k.getUTCFullYear(), k.getUTCMonth(), k.getUTCDate()) - KST_OFFSET_HOURS * 3600 * 1000);
}

function formatNowKst_() {
  return Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd HH:mm:ss');
}

function toText_(v) {
  if (v === null || v === undefined) return '';
  let s = String(v);
  // 셀 안에서 수식으로 해석될 수 있는 맨 앞 '='만 전각으로 바꿔 안전하게 둔다
  if (s.charAt(0) === '=') s = '＝' + s.slice(1);
  return s;
}

function toNumber_(v) {
  if (v === null || v === undefined || v === '') return '';
  const n = Number(v);
  return isFinite(n) ? n : '';
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
