(function () {
  'use strict';

  const DATA = window.KNTT_APP_DATA;
  const ROOT = document.getElementById('app');

  if (!DATA || !DATA.index) {
    ROOT.innerHTML =
      '<div style="max-width:600px;margin:60px auto;padding:24px;border-radius:16px;background:#fff;border:1px solid #e2e8f0;font-family:system-ui,sans-serif;">' +
      '<h2 style="margin-top:0;color:#b91c1c;">Chưa tìm thấy dữ liệu kho học liệu (app-data.js)</h2>' +
      '<p>Hãy nhấn đúp vào tệp <code>cap-nhat-noi-dung.bat</code> trong thư mục dự án (hoặc chạy <code>node scripts/build-content-index.mjs</code>), sau đó tải lại trang này (F5).</p>' +
      '</div>';
    return;
  }

  const INDEX = DATA.index;
  const GUEST_PROGRESS_KEY = 'kntt-thpt-study-progress-v1';
  const AUTH_KEY = 'kntt-thpt-auth-v1';
  const THEME_KEY = 'kntt-thpt-theme-v1';
  const TEACHER_IMPORTS_KEY = 'kntt-thpt-teacher-imports-v1';
  const SCHOOL_CLASSES_KEY = 'kntt-thpt-school-classes-v1';
  const TEACHER_INVITE_CODE = 'KNTT2026';

  const SUBJECT_EMOJI = {
    toan: '📐',
    'ngu-van': '✍️',
    'tieng-anh': '🗣️',
    'lich-su': '🏛️',
    'vat-li': '⚛️',
    'hoa-hoc': '🧪',
    'sinh-hoc': '🧬',
    'dia-li': '🌍',
    'gdkt-pl': '⚖️',
    'tin-hoc': '💻',
    'cong-nghe': '⚙️',
    'gdqp-an': '🛡️',
  };

  const GROUP_LABEL = {
    bat_buoc: 'Bắt buộc',
    khtn: 'KHTN',
    khxh: 'KHXH',
    cong_nghe_nghe_thuat: 'Tin học & CN',
  };

  const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

  // ---------- Lightweight Deterministic Password Hash ----------
  function hashPassword(pwd) {
    const str = `kntt2018::${String(pwd || '')}`;
    let h1 = 0xdeadbeef;
    let h2 = 0x41c6ce57;
    for (let i = 0; i < str.length; i++) {
      const ch = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
  }

  // ---------- Auth State Management ----------
  function getDefaultUsers() {
    return [
      {
        id: 'gv-default',
        role: 'teacher',
        username: 'giaovien',
        passwordHash: hashPassword('123456'),
        fullName: 'Giáo viên Bộ môn',
        subjectNote: 'THPT Trần Quốc Tuấn',
        createdAt: '2026-09-01T00:00:00.000Z',
      },
      {
        id: 'hs-demo',
        role: 'student',
        username: 'hocsinh',
        passwordHash: hashPassword('123456'),
        fullName: 'Nguyễn Minh Anh',
        grade: 'lop-11',
        className: '11A13',
        createdAt: '2026-09-01T00:00:00.000Z',
      },
    ];
  }

  function loadAuth() {
    try {
      const raw = localStorage.getItem(AUTH_KEY);
      if (!raw) {
        const init = { currentUserId: null, users: getDefaultUsers() };
        localStorage.setItem(AUTH_KEY, JSON.stringify(init));
        return init;
      }
      const parsed = JSON.parse(raw);
      const users = Array.isArray(parsed.users) && parsed.users.length ? parsed.users : getDefaultUsers();
      return {
        currentUserId: parsed.currentUserId || null,
        users,
      };
    } catch {
      return { currentUserId: null, users: getDefaultUsers() };
    }
  }

  let auth = loadAuth();

  function saveAuth() {
    try {
      localStorage.setItem(AUTH_KEY, JSON.stringify(auth));
    } catch {
      // Ignore storage errors
    }
  }

  function getCurrentUser() {
    if (!auth.currentUserId) return null;
    return auth.users.find((u) => u.id === auth.currentUserId) || null;
  }

  function getStudentGradeScope() {
    const user = getCurrentUser();
    return user && user.role === 'student' && user.grade ? user.grade : null;
  }

  function renderGradeRestrictedCard(targetGrade) {
    const scope = getStudentGradeScope();
    const userGradeLabel = scope ? scope.replace('lop-', 'Khối ') : '';
    const targetGradeLabel = targetGrade ? targetGrade.replace('lop-', 'Khối ') : 'khác';
    return `
      ${renderBackBar(`#/khoi/${scope || 'lop-10'}`, `Quay lại ${userGradeLabel || 'Trang chủ'}`)}
      <div class="card" style="max-width:600px;margin:20px auto;text-align:center;padding:30px 24px;">
        <div style="font-size:38px;margin-bottom:10px;">🔒</div>
        <h2 style="margin:0 0 8px;font-size:20px;font-weight:800;">Nội dung thuộc ${escHtml(targetGradeLabel)}</h2>
        <p style="margin:0 0 18px;font-size:15px;color:var(--text-muted);">
          Tài khoản học sinh của bạn thuộc <strong>${escHtml(userGradeLabel)}</strong>, hệ thống chỉ hiển thị tài liệu và đề thi của ${escHtml(userGradeLabel)}.
        </p>
        <a href="#/khoi/${escHtml(scope || 'lop-10')}" class="btn btn-primary">📚 Về tài liệu ${escHtml(userGradeLabel)}</a>
      </div>`;
  }

  function getInitials(name) {
    const parts = String(name || 'U').trim().split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  // ---------- Theme & Per-User Progress State ----------
  function loadDarkMode() {
    try {
      const t = localStorage.getItem(THEME_KEY);
      if (t === 'dark') return true;
      if (t === 'light') return false;
      const legacy = JSON.parse(localStorage.getItem(GUEST_PROGRESS_KEY) || '{}');
      return Boolean(legacy.darkMode);
    } catch {
      return false;
    }
  }

  let darkMode = loadDarkMode();
  document.documentElement.classList.toggle('dark', darkMode);

  function saveDarkMode() {
    try {
      localStorage.setItem(THEME_KEY, darkMode ? 'dark' : 'light');
    } catch {
      // Ignore
    }
    document.documentElement.classList.toggle('dark', darkMode);
  }

  function getProgressKeyForUser(userId) {
    return userId ? `kntt-thpt-progress-u-${userId}` : GUEST_PROGRESS_KEY;
  }

  function loadProgressForUser(userId) {
    try {
      const raw = localStorage.getItem(getProgressKeyForUser(userId));
      if (!raw) throw new Error('empty');
      const p = JSON.parse(raw);
      return {
        completedLessons: Array.isArray(p.completedLessons) ? p.completedLessons : [],
        bookmarks: Array.isArray(p.bookmarks) ? p.bookmarks : [],
        masteredCards: Array.isArray(p.masteredCards) ? p.masteredCards : [],
        quizHistory: Array.isArray(p.quizHistory) ? p.quizHistory : [],
      };
    } catch {
      return {
        completedLessons: [],
        bookmarks: [],
        masteredCards: [],
        quizHistory: [],
      };
    }
  }

  let progress = loadProgressForUser(auth.currentUserId);

  function saveProgress() {
    try {
      localStorage.setItem(
        getProgressKeyForUser(auth.currentUserId),
        JSON.stringify({ ...progress, darkMode }),
      );
    } catch {
      // Ignore storage quota errors
    }
  }

  function loadTeacherImports() {
    try {
      const raw = localStorage.getItem(TEACHER_IMPORTS_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch {
      return [];
    }
  }

  let teacherImports = loadTeacherImports();

  function saveTeacherImports() {
    try {
      localStorage.setItem(TEACHER_IMPORTS_KEY, JSON.stringify(teacherImports));
    } catch {
      // Ignore
    }
  }

  // ---------- School Grades & Classes Directory ----------
  function getDefaultSchoolClasses() {
    return [
      { id: 'lop-10', name: 'Khối 10', isSystem: true, classes: ['10A1', '10A2', '10A3'] },
      { id: 'lop-11', name: 'Khối 11', isSystem: true, classes: ['11A1', '11A2', '11A13'] },
      { id: 'lop-12', name: 'Khối 12', isSystem: true, classes: ['12A1', '12A2', '12A3'] },
    ];
  }

  function naturalSortClasses(list) {
    return [...list].sort((a, b) => a.localeCompare(b, 'vi', { numeric: true, sensitivity: 'base' }));
  }

  function loadSchoolClasses() {
    try {
      const raw = localStorage.getItem(SCHOOL_CLASSES_KEY);
      if (!raw) {
        const init = getDefaultSchoolClasses();
        localStorage.setItem(SCHOOL_CLASSES_KEY, JSON.stringify(init));
        return init;
      }
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed) || !parsed.length) return getDefaultSchoolClasses();
      return parsed.map((g) => ({
        id: String(g.id),
        name: String(g.name),
        isSystem: Boolean(g.isSystem),
        classes: naturalSortClasses(Array.isArray(g.classes) ? g.classes.map((c) => String(c).trim().toUpperCase()).filter(Boolean) : []),
      }));
    } catch {
      return getDefaultSchoolClasses();
    }
  }

  let schoolClasses = loadSchoolClasses();

  function saveSchoolClasses() {
    try {
      localStorage.setItem(SCHOOL_CLASSES_KEY, JSON.stringify(schoolClasses));
    } catch {
      // Ignore
    }
  }

  function getGradeLabel(gradeId) {
    const found = schoolClasses.find((g) => g.id === gradeId);
    if (found) return found.name;
    return String(gradeId || '').replace('lop-', 'Khối ');
  }

  function getClassesForGrade(gradeId) {
    if (!gradeId || gradeId === 'all') {
      return naturalSortClasses(Array.from(new Set(schoolClasses.flatMap((g) => g.classes))));
    }
    const found = schoolClasses.find((g) => g.id === gradeId);
    return found ? found.classes : [];
  }

  function ensureClassRegistered(gradeId, className) {
    const cleanClass = String(className || '').trim().toUpperCase();
    if (!cleanClass) return;
    let g = schoolClasses.find((x) => x.id === gradeId);
    if (!g) {
      g = { id: gradeId, name: getGradeLabel(gradeId), isSystem: false, classes: [] };
      schoolClasses.push(g);
    }
    if (!g.classes.includes(cleanClass)) {
      g.classes.push(cleanClass);
      g.classes = naturalSortClasses(g.classes);
    }
  }

  function normalizeGradeValue(rawGrade, className, fallbackGrade) {
    const s = String(rawGrade || '').trim().toLowerCase();
    if (s) {
      const exact = schoolClasses.find(
        (g) => g.id.toLowerCase() === s || g.name.toLowerCase() === s,
      );
      if (exact) return exact.id;
      const m = /(10|11|12)/.exec(s);
      if (m) return `lop-${m[1]}`;
    }
    const cm = /^(10|11|12)/.exec(String(className || '').trim());
    if (cm) return `lop-${cm[1]}`;
    return fallbackGrade || 'lop-11';
  }

  function parseCsvLine(line, delimiter) {
    const cells = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === delimiter && !inQuotes) {
        cells.push(cur.trim());
        cur = '';
      } else {
        cur += ch;
      }
    }
    cells.push(cur.trim());
    return cells;
  }

  function parseDelimitedRows(rawText) {
    const clean = String(rawText || '').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    const lines = clean.split('\n').filter((l) => l.trim().length > 0);
    if (!lines.length) return [];
    const sample = lines.slice(0, 5).join('\n');
    const counts = {
      '\t': (sample.match(/\t/g) || []).length,
      ';': (sample.match(/;/g) || []).length,
      ',': (sample.match(/,/g) || []).length,
    };
    let delimiter = ',';
    if (counts['\t'] > counts[','] && counts['\t'] >= counts[';']) delimiter = '\t';
    else if (counts[';'] > counts[',']) delimiter = ';';
    return lines.map((line) => parseCsvLine(line, delimiter));
  }

  function buildStudentImportPreview(rawRows, defaults) {
    const existingUsernames = new Set(auth.users.map((u) => u.username.toLowerCase()));
    const seenInBatch = new Set();
    const items = [];

    if (!rawRows || !rawRows.length) return items;

    // Normalize JSON array of objects directly
    if (!Array.isArray(rawRows[0]) && typeof rawRows[0] === 'object' && rawRows[0] !== null) {
      for (const obj of rawRows) {
        const fullName = String(
          obj.fullName || obj.hoTen || obj.hoVaTen || obj.name || obj['Họ và tên'] || obj['Họ tên'] || '',
        ).trim();
        if (!fullName) continue;
        const className = String(obj.className || obj.lop || obj['Lớp'] || defaults.className || '').trim().toUpperCase();
        const grade = normalizeGradeValue(obj.grade || obj.khoi || obj['Khối'], className, defaults.grade);
        const rawUser = String(obj.username || obj.tenDangNhap || obj.maHS || obj['Tên đăng nhập'] || '').trim().toLowerCase().replace(/\s+/g, '');
        const password = String(obj.password || obj.matKhau || obj['Mật khẩu'] || defaults.password || '123456').trim() || '123456';
        items.push({ fullName, className, grade, rawUser, password });
      }
    } else {
      // Tabular rows (CSV / TXT / Excel sheet_to_json header:1)
      let startRow = 0;
      let colMap = null;
      const firstRowNorm = rawRows[0].map((c) => slugifyHeading(String(c || '')).replace(/-/g, ''));
      const hasHeader = firstRowNorm.some((c) =>
        ['hovaten', 'hoten', 'tenhocsinh', 'fullname', 'name', 'stt', 'lop', 'class', 'tendangnhap', 'username'].includes(c),
      );

      if (hasHeader) {
        startRow = 1;
        colMap = { name: -1, className: -1, grade: -1, username: -1, password: -1 };
        firstRowNorm.forEach((h, idx) => {
          if (colMap.name === -1 && (h.includes('hovaten') || h.includes('hoten') || h.includes('tenhocsinh') || h === 'name' || h === 'fullname')) colMap.name = idx;
          else if (colMap.className === -1 && (h === 'lop' || h === 'tenlop' || h === 'class' || h === 'classname')) colMap.className = idx;
          else if (colMap.grade === -1 && (h === 'khoi' || h === 'khoilop' || h === 'grade')) colMap.grade = idx;
          else if (colMap.username === -1 && (h.includes('dangnhap') || h === 'username' || h === 'mahs' || h === 'mahocsinh' || h === 'taikhoan')) colMap.username = idx;
          else if (colMap.password === -1 && (h.includes('matkhau') || h === 'password' || h === 'pass')) colMap.password = idx;
        });
        if (colMap.name === -1) colMap = null;
      }

      for (let r = startRow; r < rawRows.length; r++) {
        const row = (rawRows[r] || []).map((c) => String(c ?? '').trim());
        if (row.every((c) => !c)) continue;

        let fullName = '';
        let className = '';
        let rawGrade = '';
        let rawUser = '';
        let password = '';

        if (colMap) {
          fullName = row[colMap.name] || '';
          className = colMap.className >= 0 ? row[colMap.className] || '' : '';
          rawGrade = colMap.grade >= 0 ? row[colMap.grade] || '' : '';
          rawUser = colMap.username >= 0 ? row[colMap.username] || '' : '';
          password = colMap.password >= 0 ? row[colMap.password] || '' : '';
        } else {
          // Positional fallback; auto-skip leading numeric STT column
          const offset = row.length >= 2 && /^\d+$/.test(row[0]) ? 1 : 0;
          fullName = row[offset] || '';
          className = row[offset + 1] || '';
          rawGrade = row[offset + 2] || '';
          rawUser = row[offset + 3] || '';
          password = row[offset + 4] || '';
        }

        if (!fullName) continue;
        const cleanClass = (className || defaults.className || '').trim().toUpperCase();
        const grade = normalizeGradeValue(rawGrade, cleanClass, defaults.grade);
        items.push({
          fullName,
          className: cleanClass || 'CHƯA RÕ',
          grade,
          rawUser: rawUser.toLowerCase().replace(/\s+/g, ''),
          password: password || defaults.password || '123456',
        });
      }
    }

    // Generate unique usernames
    return items.map((it) => {
      const base =
        it.rawUser ||
        `${slugifyHeading(it.fullName).replace(/-/g, '')}_${slugifyHeading(it.className).replace(/-/g, '')}` ||
        `hs_${Date.now()}`;
      let username = base;
      let adjusted = false;
      let suffix = 2;
      while (existingUsernames.has(username.toLowerCase()) || seenInBatch.has(username.toLowerCase())) {
        username = `${base}${suffix++}`;
        adjusted = true;
      }
      seenInBatch.add(username.toLowerCase());
      return {
        fullName: it.fullName,
        className: it.className,
        grade: it.grade,
        username,
        password: it.password.length >= 4 ? it.password : '123456',
        adjusted,
      };
    });
  }

  function switchLoggedInUser(user) {
    clearExamTimer();
    auth.currentUserId = user ? user.id : null;
    saveAuth();
    progress = loadProgressForUser(auth.currentUserId);
    ui.quizKey = null;
    ui.quizAnswers = {};
    ui.quizFlagged = {};
    ui.quizSubmitted = false;
    ui.quizSummary = null;
    if (user && user.role === 'student' && user.grade) {
      ui.selectedGrade = user.grade;
    }
  }

  function navigateAfterAuth(user) {
    const ret = ui.returnAfterAuth;
    ui.returnAfterAuth = null;
    if (ret && ret.hash) {
      if (ret.lessonTab) ui.pendingLessonTab = ret.lessonTab;
      navigate(ret.hash);
      return;
    }
    if (user.role === 'teacher') {
      navigate('#/giao-vien');
      return;
    }
    navigate(
      INDEX.grades.some((g) => g.id === user.grade)
        ? `#/khoi/${user.grade}`
        : '#/',
    );
  }

  function syncBundledRoster() {
    const roster = Array.isArray(DATA.roster) ? DATA.roster : [];
    if (!roster.length) return;
    let authChanged = false;
    let classChanged = false;
    const existingUsernames = new Set(auth.users.map((u) => u.username.toLowerCase()));

    for (const st of roster) {
      const cleanClass = String(st.className || '').trim().toUpperCase();
      const gradeId = st.grade || normalizeGradeValue('', cleanClass, 'lop-11');
      if (cleanClass) {
        const alreadyHas = getClassesForGrade(gradeId).includes(cleanClass);
        ensureClassRegistered(gradeId, cleanClass);
        if (!alreadyHas) classChanged = true;
      }
      const uname = String(st.username || '').trim().toLowerCase();
      if (!uname || existingUsernames.has(uname)) continue;
      existingUsernames.add(uname);
      auth.users.push({
        id: st.id || `hs-roster-${uname}`,
        role: 'student',
        username: uname,
        passwordHash: hashPassword(st.password || '123456'),
        fullName: st.fullName,
        grade: gradeId,
        className: cleanClass,
        createdAt: '2026-09-01T00:00:00.000Z',
      });
      authChanged = true;
    }

    if (classChanged) saveSchoolClasses();
    if (authChanged) saveAuth();
  }

  syncBundledRoster();

  // ---------- UI Transient State ----------
  const initialUser = getCurrentUser();
  const ui = {
    sidebarOpen: false,
    selectedGrade: initialUser && initialUser.grade ? initialUser.grade : 'lop-11',
    selectedGroup: 'all',
    onlyWithContent: false,
    searchQuery: '',
    searchOpen: false,
    subjectTab: 'chapters',
    lessonTab: 'theory',
    examGradeFilter: 'all',
    statusMsg: null,
    // Auth page state
    authRole: 'student',
    authMode: 'login',
    authMsg: null,
    returnAfterAuth: null,
    pendingLessonTab: null,
    loginPickClass: '',
    loginUsernameDraft: '',
    regGradeSelected: 'lop-11',
    regClassChoice: '11A13',
    // Teacher portal state
    teacherTab: 'grades',
    teacherGradeFilter: 'all',
    teacherClassFilter: 'all',
    teacherSearch: '',
    statsStatusFilter: 'all',
    statsSubjectFilter: 'all',
    teacherMsg: null,
    classMgrGradeId: 'lop-11',
    bulkAccGradeId: 'lop-11',
    bulkAccClass: '',
    importDefaultPwd: '123456',
    importPreview: null,
    draftQuestions: [],
    draftTitle: 'Bài luyện tập mới',
    draftType: 'single_choice',
    // Quiz/Exam active state
    quizKey: null,
    quizAnswers: {},
    quizFlagged: {},
    quizSubmitted: false,
    quizSummary: null,
    quizStartedAt: 0,
    examRemaining: 0,
    examTimerId: null,
    // Flashcards state
    fcKey: null,
    fcDeck: [],
    fcIndex: 0,
    fcFlipped: false,
    fcShowHint: false,
    fcOnlyUnmastered: false,
  };

  function clearExamTimer() {
    if (ui.examTimerId) {
      clearInterval(ui.examTimerId);
      ui.examTimerId = null;
    }
  }

  // ---------- Escaping, Math & Markdown Renderer ----------
  function escHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function slugifyHeading(text) {
    return String(text)
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/[^a-z0-9\s-]/g, '')
      .trim()
      .replace(/\s+/g, '-');
  }

  function renderLatex(tex, displayMode) {
    const clean = tex.trim();
    if (window.katex && typeof window.katex.renderToString === 'function') {
      try {
        return window.katex.renderToString(clean, {
          displayMode,
          throwOnError: false,
          strict: false,
        });
      } catch {
        // Fallback below
      }
    }
    const safe = escHtml(clean);
    return displayMode
      ? `<div class="math-display"><code>${safe}</code></div>`
      : `<code>${safe}</code>`;
  }

  function renderInline(raw) {
    if (!raw) return '';
    const tokens = [];
    let text = String(raw);

    text = text.replace(/`([^`]+)`/g, (_, code) => {
      const idx = tokens.length;
      tokens.push(`<code>${escHtml(code)}</code>`);
      return `@@TOK${idx}@@`;
    });

    text = text.replace(/\$([^$\n]+?)\$/g, (_, math) => {
      const idx = tokens.length;
      tokens.push(renderLatex(math, false));
      return `@@TOK${idx}@@`;
    });

    text = text.replace(/<br\s*\/?>/gi, () => {
      const idx = tokens.length;
      tokens.push('<br />');
      return `@@TOK${idx}@@`;
    });

    text = escHtml(text);
    text = text.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    text = text.replace(/\*([^*]+)\*/g, '<em>$1</em>');
    text = text.replace(/\n/g, '<br />');

    return text.replace(/@@TOK(\d+)@@/g, (_, i) => tokens[Number(i)]);
  }

  function extractHeadings(md) {
    const lines = String(md || '').replace(/\r\n/g, '\n').split('\n');
    const out = [];
    let inCode = false;
    for (const line of lines) {
      if (line.trim().startsWith('```')) {
        inCode = !inCode;
        continue;
      }
      if (inCode) continue;
      const m = /^(#{2,3})\s+(.+)$/.exec(line.trim());
      if (m) {
        const text = m[2].replace(/\*|`|_/g, '').trim();
        out.push({ level: m[1].length, text, id: slugifyHeading(text) });
      }
    }
    return out;
  }

  function renderFigureCard(rawSrc, caption) {
    const clean = String(rawSrc || '').trim().replace(/^\.?\//, '');
    const figMap = DATA.figures || {};
    const svgRaw = figMap[clean];
    const imgSrc = svgRaw
      ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgRaw)}`
      : `./${clean}`;
    const altText = caption || 'Hình minh họa';
    return `<figure class="figure-card"><img src="${escHtml(imgSrc)}" alt="${escHtml(altText)}" />${caption ? `<figcaption class="figure-caption">${escHtml(caption)}</figcaption>` : ''}</figure>`;
  }

  function renderMarkdown(md) {
    const lines = String(md || '').replace(/\r\n/g, '\n').split('\n');
    const html = [];
    let i = 0;

    while (i < lines.length) {
      const line = lines[i];
      const trimmed = line.trim();

      if (!trimmed) {
        i++;
        continue;
      }

      if (trimmed.startsWith('```')) {
        const codeLines = [];
        i++;
        while (i < lines.length && !lines[i].trim().startsWith('```')) {
          codeLines.push(lines[i]);
          i++;
        }
        i++;
        html.push(`<pre><code>${escHtml(codeLines.join('\n'))}</code></pre>`);
        continue;
      }

      if (trimmed.startsWith('$$')) {
        if (trimmed.length > 4 && trimmed.endsWith('$$')) {
          html.push(`<div class="math-display">${renderLatex(trimmed.slice(2, -2), true)}</div>`);
          i++;
          continue;
        }
        const mathLines = [];
        i++;
        while (i < lines.length && !lines[i].trim().endsWith('$$')) {
          mathLines.push(lines[i]);
          i++;
        }
        i++;
        html.push(`<div class="math-display">${renderLatex(mathLines.join('\n'), true)}</div>`);
        continue;
      }

      if (/^---+$/.test(trimmed)) {
        html.push('<hr />');
        i++;
        continue;
      }

      // Standalone Markdown image: ![caption](path)
      const imgMatch = /^!\[([^\]]*)\]\(([^)]+)\)$/.exec(trimmed);
      if (imgMatch) {
        const alt = imgMatch[1].trim();
        const src = imgMatch[2].trim();
        html.push(renderFigureCard(src, alt));
        i++;
        continue;
      }

      const hMatch = /^(#{1,3})\s+(.+)$/.exec(trimmed);
      if (hMatch) {
        const lvl = hMatch[1].length;
        const cleanText = hMatch[2].replace(/\*|`|_/g, '').trim();
        const id = slugifyHeading(cleanText);
        html.push(`<h${lvl} id="${escHtml(id)}">${renderInline(hMatch[2])}</h${lvl}>`);
        i++;
        continue;
      }

      if (trimmed.startsWith('>')) {
        const quoteLines = [];
        while (i < lines.length && lines[i].trim().startsWith('>')) {
          quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
          i++;
        }
        html.push(`<blockquote><p>${renderInline(quoteLines.join('\n'))}</p></blockquote>`);
        continue;
      }

      if (
        trimmed.startsWith('|') &&
        i + 1 < lines.length &&
        /^\|?[\s:|-]+\|/.test(lines[i + 1].trim())
      ) {
        const parseCells = (row) =>
          row
            .trim()
            .replace(/^\|/, '')
            .replace(/\|$/, '')
            .split('|')
            .map((c) => c.trim());

        const headers = parseCells(lines[i]);
        i += 2;
        const rows = [];
        while (i < lines.length && lines[i].trim().startsWith('|')) {
          rows.push(parseCells(lines[i]));
          i++;
        }
        html.push(
          '<div style="overflow-x:auto"><table><thead><tr>' +
            headers.map((h) => `<th>${renderInline(h)}</th>`).join('') +
            '</tr></thead><tbody>' +
            rows
              .map(
                (r) =>
                  '<tr>' + r.map((c) => `<td>${renderInline(c)}</td>`).join('') + '</tr>',
              )
              .join('') +
            '</tbody></table></div>',
        );
        continue;
      }

      if (/^[-*•]\s+/.test(trimmed)) {
        const items = [];
        while (i < lines.length && /^\s*[-*•]\s+/.test(lines[i])) {
          items.push(lines[i].replace(/^\s*[-*•]\s+/, ''));
          i++;
        }
        html.push('<ul>' + items.map((it) => `<li>${renderInline(it)}</li>`).join('') + '</ul>');
        continue;
      }

      if (/^\d+\.\s+/.test(trimmed)) {
        const items = [];
        while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
          items.push(lines[i].replace(/^\s*\d+\.\s+/, ''));
          i++;
        }
        html.push('<ol>' + items.map((it) => `<li>${renderInline(it)}</li>`).join('') + '</ol>');
        continue;
      }

      const pLines = [];
      while (
        i < lines.length &&
        lines[i].trim() &&
        !/^(#{1,3}\s|```|\$\$|>|\||[-*•]\s|\d+\.\s|---+$)/.test(lines[i].trim())
      ) {
        pLines.push(lines[i].trim());
        i++;
      }
      html.push(`<p>${renderInline(pLines.join(' '))}</p>`);
    }

    return html.join('\n');
  }

  // ---------- MoET 2025 CT 2018 Scoring Engine ----------
  function getTrueFalseScore(correctCount, total) {
    if (total === 4) {
      return [0, 0.1, 0.25, 0.5, 1.0][correctCount] ?? 0;
    }
    return total > 0 ? Number((correctCount / total).toFixed(2)) : 0;
  }

  function normalizeShort(v) {
    return String(v || '')
      .trim()
      .toLowerCase()
      .replace(/\s+/g, '')
      .replace(/,/g, '.');
  }

  function isShortCorrect(input, accepted, tolerance) {
    const normIn = normalizeShort(input);
    if (!normIn) return false;
    for (const exp of accepted || []) {
      const normExp = normalizeShort(exp);
      if (normIn === normExp) return true;
      const a = Number(normIn);
      const b = Number(normExp);
      if (!Number.isNaN(a) && !Number.isNaN(b) && Math.abs(a - b) <= (tolerance ?? 1e-6)) {
        return true;
      }
    }
    return false;
  }

  function gradeAssessment(questions, answers) {
    let earnedPoints = 0;
    let maxPoints = 0;
    let fullyCorrectCount = 0;
    let attemptedCount = 0;
    const results = {};

    for (const q of questions) {
      const ans = answers[q.id];
      let res;

      if (q.type === 'single_choice') {
        const max = 0.25;
        const attempted = typeof ans === 'number';
        const ok = attempted && ans === q.answerIndex;
        res = { earned: ok ? max : 0, max, isFullyCorrect: ok, isAttempted: attempted };
      } else if (q.type === 'true_false') {
        const max = 1.0;
        const map = ans && typeof ans === 'object' ? ans : {};
        let right = 0;
        let answered = 0;
        for (const st of q.statements) {
          if (typeof map[st.label] === 'boolean') {
            answered++;
            if (map[st.label] === st.isTrue) right++;
          }
        }
        const earned = getTrueFalseScore(right, q.statements.length);
        res = {
          earned,
          max,
          isFullyCorrect: right === q.statements.length,
          isAttempted: answered > 0,
          correctStatements: right,
        };
      } else {
        const max = 0.5;
        const text = typeof ans === 'string' ? ans : '';
        const attempted = text.trim().length > 0;
        const ok = attempted && isShortCorrect(text, q.acceptedAnswers, q.tolerance);
        res = { earned: ok ? max : 0, max, isFullyCorrect: ok, isAttempted: attempted };
      }

      results[q.id] = res;
      earnedPoints += res.earned;
      maxPoints += res.max;
      if (res.isFullyCorrect) fullyCorrectCount++;
      if (res.isAttempted) attemptedCount++;
    }

    const scoreTen = maxPoints > 0 ? Number(((earnedPoints / maxPoints) * 10).toFixed(2)) : 0;
    return {
      earnedPoints: Number(earnedPoints.toFixed(2)),
      maxPoints: Number(maxPoints.toFixed(2)),
      scoreTen,
      fullyCorrectCount,
      attemptedCount,
      totalQuestions: questions.length,
      results,
    };
  }

  // ---------- Routing ----------
  function parseRoute() {
    const hash = (window.location.hash || '#/').replace(/^#/, '') || '/';
    const parts = hash.split('/').filter(Boolean);

    if (parts.length === 0) return { page: 'dashboard', grade: ui.selectedGrade };
    if (parts[0] === 'khoi' && parts[1]) {
      ui.selectedGrade = parts[1];
      return { page: 'dashboard', grade: parts[1] };
    }
    if (parts[0] === 'mon' && parts[1] && parts[2] && parts[3] && parts[4]) {
      return {
        page: 'lesson',
        grade: parts[1],
        subjectSlug: parts[2],
        chapterSlug: parts[3],
        lessonSlug: parts[4],
      };
    }
    if (parts[0] === 'mon' && parts[1] && parts[2]) {
      return { page: 'subject', grade: parts[1], subjectSlug: parts[2] };
    }
    if (parts[0] === 'de-thi' && parts[1]) {
      return { page: 'exam', examId: parts[1] };
    }
    if (parts[0] === 'de-thi') return { page: 'exams-hub' };
    if (parts[0] === 'tien-do') return { page: 'progress' };
    if (parts[0] === 'huong-dan') return { page: 'guide' };
    if (parts[0] === 'dang-nhap') return { page: 'auth' };
    if (parts[0] === 'giao-vien') return { page: 'teacher' };
    return { page: 'dashboard', grade: ui.selectedGrade };
  }

  let navHistory = [window.location.hash || '#/'];
  let isGoingBack = false;

  function navigate(hashPath) {
    ui.sidebarOpen = false;
    ui.searchOpen = false;
    window.location.hash = hashPath;
  }

  function renderBackBar(fallbackHash, label, extraHtml = '') {
    return extraHtml ? `<div class="page-back-bar">${extraHtml}</div>` : '';
  }

  function getBackFallbackForRoute(route) {
    if (route.page === 'subject') return `#/khoi/${route.grade}`;
    if (route.page === 'lesson') return `#/mon/${route.grade}/${route.subjectSlug}`;
    if (route.page === 'exam') return '#/de-thi';
    if (
      route.page === 'exams-hub' ||
      route.page === 'progress' ||
      route.page === 'guide' ||
      route.page === 'auth' ||
      route.page === 'teacher' ||
      (route.page === 'dashboard' && window.location.hash.includes('/khoi/'))
    ) {
      return '#/';
    }
    return null;
  }

  // ---------- Quiz & Flashcard Helpers ----------
  function ensureQuizState(key, mode, durationMinutes) {
    if (ui.quizKey === key) return;
    clearExamTimer();
    ui.quizKey = key;
    ui.quizAnswers = {};
    ui.quizFlagged = {};
    ui.quizSubmitted = false;
    ui.quizSummary = null;
    ui.quizStartedAt = Date.now();
    ui.examRemaining = (durationMinutes || 45) * 60;

    if (mode === 'exam') {
      ui.examTimerId = setInterval(() => {
        if (ui.quizSubmitted) {
          clearExamTimer();
          return;
        }
        ui.examRemaining = Math.max(0, ui.examRemaining - 1);
        const clockEl = document.getElementById('exam-clock');
        if (clockEl) {
          clockEl.textContent = formatClock(ui.examRemaining);
          clockEl.parentElement.classList.toggle('urgent', ui.examRemaining < 180);
        }
        if (ui.examRemaining === 0) {
          clearExamTimer();
          submitCurrentAssessment();
        }
      }, 1000);
    }
  }

  function ensureFlashcardState(lessonId, cards) {
    if (ui.fcKey === lessonId) return;
    ui.fcKey = lessonId;
    ui.fcDeck = [...cards];
    ui.fcIndex = 0;
    ui.fcFlipped = false;
    ui.fcShowHint = false;
    ui.fcOnlyUnmastered = false;
  }

  function formatClock(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function getActiveAssessmentContext() {
    const route = parseRoute();
    if (route.page === 'exam') {
      const entry = INDEX.exams.find((e) => e.id === route.examId);
      const data = entry ? DATA.exams[entry.filePath] : null;
      if (!entry || !data) return null;
      return {
        targetType: 'exam',
        targetId: entry.id,
        title: data.title,
        grade: entry.grade,
        subjectSlug: entry.subjectSlug,
        subjectName: entry.subjectName,
        questions: data.questions || [],
        durationMinutes: data.durationMinutes || 45,
      };
    }
    if (route.page === 'lesson') {
      const lesson = INDEX.lessons.find(
        (l) =>
          l.grade === route.grade &&
          l.subjectSlug === route.subjectSlug &&
          l.chapterSlug === route.chapterSlug &&
          l.slug === route.lessonSlug,
      );
      const data = lesson && lesson.quizPath ? DATA.quizzes[lesson.quizPath] : null;
      if (!lesson || !data) return null;
      return {
        targetType: 'lesson_quiz',
        targetId: lesson.id,
        title: data.title,
        grade: lesson.grade,
        subjectSlug: lesson.subjectSlug,
        subjectName: lesson.subjectName,
        questions: data.questions || [],
        durationMinutes: 0,
      };
    }
    return null;
  }

  function submitCurrentAssessment() {
    if (ui.quizSubmitted) return;
    if (!getCurrentUser()) {
      clearExamTimer();
      ui.returnAfterAuth = {
        hash: window.location.hash || '#/',
        lessonTab: ui.lessonTab === 'quiz' ? 'quiz' : null,
        title: 'bài làm của bạn',
      };
      ui.authRole = 'student';
      ui.authMode = 'login';
      ui.authMsg = { ok: false, text: 'Vui lòng đăng nhập tài khoản Học sinh để làm bài và nộp bài.' };
      navigate('#/dang-nhap');
      return;
    }
    const ctx = getActiveAssessmentContext();
    if (!ctx) return;
    clearExamTimer();
    const summary = gradeAssessment(ctx.questions, ui.quizAnswers);
    ui.quizSummary = summary;
    ui.quizSubmitted = true;

    const elapsed = Math.max(1, Math.round((Date.now() - ui.quizStartedAt) / 1000));
    progress.quizHistory.unshift({
      id: `att-${Date.now()}`,
      targetId: ctx.targetId,
      targetType: ctx.targetType,
      title: ctx.title,
      grade: ctx.grade,
      subjectSlug: ctx.subjectSlug,
      subjectName: ctx.subjectName,
      scoreTen: summary.scoreTen,
      earnedPoints: summary.earnedPoints,
      maxPoints: summary.maxPoints,
      questionCount: summary.totalQuestions,
      completedAt: new Date().toISOString(),
      durationSeconds: elapsed,
    });
    progress.quizHistory = progress.quizHistory.slice(0, 100);
    saveProgress();
    render();
  }

  function triggerDownload(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  // ---------- View Renderers ----------
  function renderSearchResults() {
    const q = ui.searchQuery.trim().toLowerCase();
    if (!ui.searchOpen || !q) return '';

    const gradeScope = getStudentGradeScope();
    const lessons = INDEX.lessons.filter(
      (l) =>
        (!gradeScope || l.grade === gradeScope) &&
        (l.title.toLowerCase().includes(q) ||
          l.subjectName.toLowerCase().includes(q) ||
          l.chapterTitle.toLowerCase().includes(q) ||
          l.summary.toLowerCase().includes(q) ||
          (l.tags || []).some((t) => t.toLowerCase().includes(q))),
    );
    const exams = INDEX.exams.filter(
      (e) =>
        (!gradeScope || e.grade === gradeScope) &&
        (e.title.toLowerCase().includes(q) ||
          e.subjectName.toLowerCase().includes(q) ||
          (e.tags || []).some((t) => t.toLowerCase().includes(q))),
    );
    const subjects = INDEX.subjects.filter(
      (s) =>
        (!gradeScope || s.grade === gradeScope) &&
        (s.name.toLowerCase().includes(q) ||
          s.textbookTitle.toLowerCase().includes(q) ||
          s.description.toLowerCase().includes(q)),
    );

    if (!lessons.length && !exams.length && !subjects.length) {
      return `<div class="search-dropdown"><div style="padding:14px;text-align:center;font-size:13px;color:var(--text-muted)">Không tìm thấy kết quả cho "${escHtml(ui.searchQuery)}".</div></div>`;
    }

    let html = '<div class="search-dropdown">';
    if (lessons.length) {
      html += `<div class="search-group-label">Bài học (${lessons.length})</div>`;
      html += lessons
        .slice(0, 6)
        .map(
          (l) =>
            `<button type="button" class="search-hit" data-nav="#/mon/${l.grade}/${l.subjectSlug}/${l.chapterSlug}/${l.slug}">` +
            `<span class="search-hit-title">${escHtml(l.title)}</span>` +
            `<span class="search-hit-sub">${escHtml(l.subjectName)} ${l.gradeNumber} • ${escHtml(l.chapterTitle)}</span></button>`,
        )
        .join('');
    }
    if (exams.length) {
      html += `<div class="search-group-label">Đề thi thử (${exams.length})</div>`;
      html += exams
        .slice(0, 4)
        .map(
          (e) =>
            `<button type="button" class="search-hit" data-nav="#/de-thi/${e.id}">` +
            `<span class="search-hit-title">${escHtml(e.title)}</span>` +
            `<span class="search-hit-sub">${escHtml(e.subjectName)} ${e.gradeNumber} • ${e.durationMinutes} phút</span></button>`,
        )
        .join('');
    }
    if (subjects.length) {
      html += `<div class="search-group-label">Môn học (${subjects.length})</div>`;
      html += subjects
        .slice(0, 6)
        .map(
          (s) =>
            `<button type="button" class="search-hit" data-nav="#/mon/${s.grade}/${s.slug}">` +
            `<span class="search-hit-title">${escHtml(s.name)} ${s.gradeNumber}</span>` +
            `<span class="search-hit-sub">${s.lessonCount} bài • ${s.questionCount} câu hỏi</span></button>`,
        )
        .join('');
    }
    html += '</div>';
    return html;
  }

  function renderAuthPage() {
    const user = getCurrentUser();
    if (user) {
      const isTeacher = user.role === 'teacher';
      return `
        ${renderBackBar('#/', 'Quay lại Trang chủ')}
        <div class="auth-wrap">
          <div class="card">
            <div style="display:flex;align-items:center;gap:14px;margin-bottom:18px;">
              <div class="user-avatar ${isTeacher ? 'teacher' : ''}" style="width:52px;height:52px;font-size:18px;">${escHtml(getInitials(user.fullName))}</div>
              <div>
                <span class="badge ${isTeacher ? 'badge-warning' : 'badge-primary'}">${isTeacher ? '👩‍🏫 Tài khoản Giáo viên' : '👨‍🎓 Tài khoản Học sinh'}</span>
                <h1 style="margin:4px 0 2px;font-size:20px;font-weight:800;">${escHtml(user.fullName)}</h1>
                <div style="font-size:13px;color:var(--text-muted);">
                  @${escHtml(user.username)}
                  ${isTeacher ? (user.subjectNote ? ` • ${escHtml(user.subjectNote)}` : '') : ` • Lớp ${escHtml(user.className || 'Chưa cập nhật')} (${escHtml((user.grade || 'lop-11').replace('lop-', 'Khối '))})`}
                </div>
              </div>
            </div>

            ${ui.authMsg ? `<div style="margin-bottom:14px;padding:10px 14px;border-radius:12px;font-size:13px;font-weight:600;" class="${ui.authMsg.ok ? 'badge-success' : 'badge-danger'}">${escHtml(ui.authMsg.text)}</div>` : ''}

            <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:20px;">
              <a href="#/" class="btn btn-primary">🏠 Vào học ngay</a>
              ${isTeacher ? '<a href="#/giao-vien" class="btn btn-success">🎓 Không gian Giáo viên</a>' : '<a href="#/tien-do" class="btn btn-secondary">📊 Xem tiến độ của tôi</a>'}
              <button type="button" class="btn btn-danger-soft" id="btn-logout">🚪 Đăng xuất</button>
            </div>

            <div style="border-top:1px solid var(--border);padding-top:16px;">
              <h3 style="margin:0 0 12px;font-size:15px;font-weight:800;">Đổi mật khẩu tài khoản</h3>
              <form id="form-change-pwd">
                <div class="form-group">
                  <label class="form-label">Mật khẩu hiện tại</label>
                  <input type="password" class="form-input" id="pwd-old" required />
                </div>
                <div class="form-group">
                  <label class="form-label">Mật khẩu mới (tối thiểu 4 kí tự)</label>
                  <input type="password" class="form-input" id="pwd-new" required minlength="4" />
                </div>
                <button type="submit" class="btn btn-secondary">🔐 Cập nhật mật khẩu</button>
              </form>
            </div>
          </div>
        </div>`;
    }

    const isTeacher = ui.authRole === 'teacher';
    const isRegister = ui.authMode === 'register';

    return `
      ${renderBackBar('#/', 'Quay lại Trang chủ')}
      <div class="auth-wrap">
        <div class="card">
          <div style="text-align:center;margin-bottom:18px;">
            <div class="brand-logo" style="margin:0 auto 10px;width:48px;height:48px;font-size:24px;">🎓</div>
            <h1 style="margin:0;font-size:22px;font-weight:800;">${isRegister ? 'Đăng ký Tài khoản' : 'Đăng nhập Hệ thống'}</h1>
            <p style="margin:4px 0 0;font-size:13px;color:var(--text-muted);">Ôn tập THPT CT 2018 • Bộ sách Kết nối tri thức</p>
          </div>

          <div class="role-switch">
            <button type="button" class="role-btn ${!isTeacher ? 'active' : ''}" data-auth-role="student">👨‍🎓 Học sinh</button>
            <button type="button" class="role-btn ${isTeacher ? 'active' : ''}" data-auth-role="teacher">👩‍🏫 Giáo viên</button>
          </div>

          ${
            ui.returnAfterAuth
              ? `<div style="margin-bottom:14px;padding:10px 14px;border-radius:12px;font-size:13px;font-weight:600;background:var(--primary-soft);color:var(--primary-text);border:1px solid var(--primary);">📌 Đăng nhập xong hệ thống sẽ đưa bạn vào ngay: <strong>${escHtml(ui.returnAfterAuth.title || 'bài làm vừa chọn')}</strong></div>`
              : ''
          }

          ${ui.authMsg ? `<div style="margin-bottom:14px;padding:10px 14px;border-radius:12px;font-size:13px;font-weight:600;" class="${ui.authMsg.ok ? 'badge-success' : 'badge-danger'}">${escHtml(ui.authMsg.text)}</div>` : ''}

          ${
            !isRegister
              ? (() => {
                  const allStudents = auth.users.filter((u) => u.role === 'student');
                  const stuClasses = naturalSortClasses(
                    Array.from(new Set(allStudents.map((u) => (u.className || '').trim().toUpperCase()).filter(Boolean))),
                  );
                  const pickedClass = stuClasses.includes(ui.loginPickClass) ? ui.loginPickClass : '';
                  const classStudents = pickedClass
                    ? allStudents
                        .filter((u) => (u.className || '').trim().toUpperCase() === pickedClass)
                        .sort((a, b) => a.fullName.localeCompare(b.fullName, 'vi'))
                    : [];
                  return `<form id="form-login">
                  ${
                    !isTeacher && stuClasses.length > 0
                      ? `<div style="margin-bottom:14px;padding:12px;border-radius:12px;background:var(--surface-2);border:1px solid var(--border);">
                          <div style="font-size:12px;font-weight:700;color:var(--primary-text);margin-bottom:8px;">🔍 Chọn nhanh theo Lớp &amp; Họ tên (${allStudents.length} học sinh)</div>
                          <div class="form-row-2" style="gap:8px;">
                            <select class="form-select" id="login-pick-class" style="font-size:13px;">
                              <option value="">-- Chọn lớp --</option>
                              ${stuClasses.map((c) => `<option value="${escHtml(c)}" ${pickedClass === c ? 'selected' : ''}>Lớp ${escHtml(c)}</option>`).join('')}
                            </select>
                            <select class="form-select" id="login-pick-student" style="font-size:13px;" ${!pickedClass ? 'disabled' : ''}>
                              <option value="">${pickedClass ? `-- Chọn học sinh (${classStudents.length}) --` : '-- Chọn lớp trước --'}</option>
                              ${classStudents
                                .map(
                                  (st) =>
                                    `<option value="${escHtml(st.username)}" ${ui.loginUsernameDraft === st.username ? 'selected' : ''}>${escHtml(st.fullName)}</option>`,
                                )
                                .join('')}
                            </select>
                          </div>
                        </div>`
                      : ''
                  }
                  <div class="form-group">
                    <label class="form-label">Tên đăng nhập (${isTeacher ? 'Giáo viên' : 'Học sinh'})</label>
                    <input type="text" class="form-input" id="login-username" value="${escHtml(!isTeacher ? ui.loginUsernameDraft : '')}" placeholder="${isTeacher ? 'Nhập tên đăng nhập giáo viên...' : 'Ví dụ: tranthikieuan_11a12 hoặc hocsinh'}" required />
                  </div>
                  <div class="form-group">
                    <label class="form-label">Mật khẩu</label>
                    <input type="password" class="form-input" id="login-password" placeholder="${isTeacher ? 'Nhập mật khẩu giáo viên...' : 'Nhập mật khẩu (mặc định: 123456)...'}" required />
                  </div>
                  <button type="submit" class="btn btn-primary" style="width:100%;justify-content:center;padding:11px;">
                    ${isTeacher ? '👩‍🏫 Đăng nhập Giáo viên' : '👨‍🎓 Đăng nhập Học sinh'}
                  </button>
                </form>`;
                })()
              : `<form id="form-register">
                  <div class="form-group">
                    <label class="form-label">Họ và tên đầy đủ</label>
                    <input type="text" class="form-input" id="reg-fullname" placeholder="${isTeacher ? 'Ví dụ: Cô Nguyễn Thị Lan' : 'Ví dụ: Trần Văn Bình'}" required />
                  </div>
                  ${
                    !isTeacher
                      ? (() => {
                          const gradeClasses = getClassesForGrade(ui.regGradeSelected);
                          const effectiveClass =
                            ui.regClassChoice === '__other__'
                              ? '__other__'
                              : gradeClasses.includes(ui.regClassChoice)
                                ? ui.regClassChoice
                                : gradeClasses[0] || '__other__';
                          return `<div class="form-row-2">
                            <div class="form-group">
                              <label class="form-label">Khối lớp</label>
                              <select class="form-select" id="reg-grade">
                                ${schoolClasses
                                  .map(
                                    (g) =>
                                      `<option value="${escHtml(g.id)}" ${ui.regGradeSelected === g.id ? 'selected' : ''}>${escHtml(g.name)}</option>`,
                                  )
                                  .join('')}
                              </select>
                            </div>
                            <div class="form-group">
                              <label class="form-label">Chọn lớp</label>
                              ${
                                gradeClasses.length > 0
                                  ? `<select class="form-select" id="reg-class-select">
                                      ${gradeClasses
                                        .map(
                                          (c) =>
                                            `<option value="${escHtml(c)}" ${effectiveClass === c ? 'selected' : ''}>${escHtml(c)}</option>`,
                                        )
                                        .join('')}
                                      <option value="__other__" ${effectiveClass === '__other__' ? 'selected' : ''}>Lớp khác (tự nhập)...</option>
                                    </select>`
                                  : ''
                              }
                              ${
                                gradeClasses.length === 0 || effectiveClass === '__other__'
                                  ? `<input type="text" class="form-input" id="reg-class" placeholder="Ví dụ: 11A13" style="${gradeClasses.length > 0 ? 'margin-top:6px;' : ''}" required />`
                                  : ''
                              }
                            </div>
                          </div>`;
                        })()
                      : `<div class="form-row-2">
                          <div class="form-group">
                            <label class="form-label">Bộ môn / Tổ chuyên môn</label>
                            <input type="text" class="form-input" id="reg-subject-note" placeholder="Ví dụ: Vật lí - Công nghệ" />
                          </div>
                          <div class="form-group">
                            <label class="form-label">Mã xác nhận Giáo viên</label>
                            <input type="password" class="form-input" id="reg-invite" placeholder="Nhập mã do nhà trường cấp" required />
                          </div>
                        </div>`
                  }
                  <div class="form-row-2">
                    <div class="form-group">
                      <label class="form-label">Tên đăng nhập (không dấu)</label>
                      <input type="text" class="form-input" id="reg-username" placeholder="Ví dụ: binh11a13" required />
                    </div>
                    <div class="form-group">
                      <label class="form-label">Mật khẩu (≥ 4 kí tự)</label>
                      <input type="password" class="form-input" id="reg-password" placeholder="••••••" required minlength="4" />
                    </div>
                  </div>
                  <button type="submit" class="btn btn-primary" style="width:100%;justify-content:center;padding:11px;">
                    ✨ Tạo tài khoản ${isTeacher ? 'Giáo viên' : 'Học sinh'}
                  </button>
                </form>`
          }

          <div style="text-align:center;margin-top:14px;font-size:13px;color:var(--text-muted);">
            ${
              !isRegister
                ? `Chưa có tài khoản? <button type="button" id="btn-switch-register" style="border:none;background:none;color:var(--primary-text);font-weight:700;cursor:pointer;">Đăng ký ngay</button>`
                : `Đã có tài khoản? <button type="button" id="btn-switch-login" style="border:none;background:none;color:var(--primary-text);font-weight:700;cursor:pointer;">Quay lại đăng nhập</button>`
            }
          </div>

          ${
            !isTeacher
              ? `<div class="demo-box">
                  <strong style="color:var(--text);display:block;margin-bottom:6px;">⚡ Dùng thử nhanh 1 chạm (Học sinh):</strong>
                  <div style="display:flex;flex-wrap:wrap;gap:8px;">
                    <button type="button" class="btn btn-secondary" style="padding:6px 11px;font-size:12px;" data-quick-login="hocsinh">👨‍🎓 Học sinh mẫu (hocsinh / 123456)</button>
                  </div>
                </div>`
              : ''
          }
        </div>
      </div>
    `;
  }

  function collectAllStudentRecords() {
    const records = [];
    // Local student accounts
    for (const u of auth.users.filter((x) => x.role === 'student')) {
      const p = loadProgressForUser(u.id);
      records.push({
        source: 'Trên máy này',
        id: u.id,
        fullName: u.fullName,
        username: u.username,
        className: u.className || '—',
        grade: u.grade || 'lop-11',
        completedLessons: p.completedLessons || [],
        masteredCards: p.masteredCards || [],
        quizHistory: p.quizHistory || [],
      });
    }
    // Guest progress if guest has any attempts
    const guestP = loadProgressForUser(null);
    if (guestP.quizHistory.length > 0 || guestP.completedLessons.length > 0) {
      records.push({
        source: 'Khách (chưa ĐN)',
        id: 'guest',
        fullName: 'Học sinh (Khách)',
        username: 'guest',
        className: '—',
        grade: 'lop-11',
        completedLessons: guestP.completedLessons,
        masteredCards: guestP.masteredCards,
        quizHistory: guestP.quizHistory,
      });
    }
    // Imported JSON student reports
    for (const imp of teacherImports) {
      records.push({
        source: 'Nhập từ JSON',
        id: imp.id,
        fullName: imp.fullName || 'Học sinh',
        username: imp.username || 'import',
        className: imp.className || '—',
        grade: imp.grade || 'lop-11',
        completedLessons: imp.completedLessons || [],
        masteredCards: imp.masteredCards || [],
        quizHistory: imp.quizHistory || [],
      });
    }
    return records;
  }

  function renderTeacherPortal() {
    const user = getCurrentUser();
    if (!user || user.role !== 'teacher') {
      return `
        ${renderBackBar('#/', 'Quay lại Trang chủ')}
        <div class="card" style="max-width:560px;margin:24px auto;text-align:center;">
          <div style="font-size:40px;margin-bottom:8px;">🔒</div>
          <h1 style="margin:0 0 8px;font-size:20px;font-weight:800;">Khu vực dành riêng cho Giáo viên</h1>
          <p style="margin:0 0 18px;font-size:13.5px;color:var(--text-muted);">Vui lòng đăng nhập bằng tài khoản Giáo viên để quản lí bảng điểm lớp, nhập báo cáo từ học sinh và tạo nhanh đề kiểm tra.</p>
          <button type="button" class="btn btn-primary" id="btn-go-teacher-login">👩‍🏫 Đi tới Đăng nhập Giáo viên</button>
        </div>`;
    }

    const allStudents = collectAllStudentRecords();
    const availableFilterClasses = getClassesForGrade(ui.teacherGradeFilter);
    const filteredStudents = allStudents.filter((st) => {
      if (ui.teacherGradeFilter !== 'all' && st.grade !== ui.teacherGradeFilter) return false;
      if (ui.teacherClassFilter !== 'all' && st.className.toUpperCase() !== ui.teacherClassFilter.toUpperCase()) return false;
      const q = ui.teacherSearch.trim().toLowerCase();
      if (q) {
        return (
          st.fullName.toLowerCase().includes(q) ||
          st.className.toLowerCase().includes(q) ||
          st.username.toLowerCase().includes(q)
        );
      }
      return true;
    });

    const totalManagedClasses = schoolClasses.reduce((sum, g) => sum + g.classes.length, 0);

    const allAttempts = filteredStudents.flatMap((st) =>
      st.quizHistory.map((h) => ({ ...h, studentName: st.fullName, className: st.className })),
    );
    allAttempts.sort((a, b) => new Date(b.completedAt) - new Date(a.completedAt));

    const overallAvg = allAttempts.length
      ? (allAttempts.reduce((sum, a) => sum + a.scoreTen, 0) / allAttempts.length).toFixed(2)
      : '--';

    let tabBody = '';

    if (ui.teacherTab === 'grades') {
      tabBody = `
        <div class="stat-grid-4">
          <div class="card"><div style="font-size:12px;color:var(--text-muted);font-weight:600;">👨‍🎓 Tổng hồ sơ học sinh</div><div style="font-size:24px;font-weight:800;margin-top:4px;">${filteredStudents.length}</div></div>
          <div class="card"><div style="font-size:12px;color:var(--text-muted);font-weight:600;">📝 Tổng lượt thi / luyện tập</div><div style="font-size:24px;font-weight:800;margin-top:4px;">${allAttempts.length}</div></div>
          <div class="card"><div style="font-size:12px;color:var(--text-muted);font-weight:600;">🏆 Điểm trung bình chung</div><div style="font-size:24px;font-weight:800;margin-top:4px;color:var(--primary-text);">${overallAvg}</div></div>
          <div class="card"><div style="font-size:12px;color:var(--text-muted);font-weight:600;">📚 Kho học liệu hệ thống</div><div style="font-size:24px;font-weight:800;margin-top:4px;">${INDEX.stats.totalQuestions} câu</div></div>
        </div>

        <div class="card">
          <div class="row-between" style="margin-bottom:14px;">
            <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;">
              <input type="text" class="form-input" id="teacher-search-input" style="width:220px;" value="${escHtml(ui.teacherSearch)}" placeholder="Tìm tên học sinh, lớp..." />
              <div class="segmented">
                <button type="button" class="segmented-btn ${ui.teacherGradeFilter === 'all' ? 'active' : ''}" data-teacher-grade="all">Tất cả</button>
                ${schoolClasses
                  .map(
                    (g) =>
                      `<button type="button" class="segmented-btn ${ui.teacherGradeFilter === g.id ? 'active' : ''}" data-teacher-grade="${escHtml(g.id)}">${escHtml(g.name)}</button>`,
                  )
                  .join('')}
              </div>
              <select class="form-select" id="teacher-class-filter" style="width:155px;">
                <option value="all" ${ui.teacherClassFilter === 'all' ? 'selected' : ''}>Tất cả lớp</option>
                ${availableFilterClasses
                  .map(
                    (c) =>
                      `<option value="${escHtml(c)}" ${ui.teacherClassFilter === c ? 'selected' : ''}>Lớp ${escHtml(c)}</option>`,
                  )
                  .join('')}
              </select>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button type="button" class="btn btn-secondary" id="btn-teacher-import">📥 Nhập báo cáo HS (.json)</button>
              <input type="file" id="teacher-import-input" accept="application/json" multiple style="display:none;" />
              <button type="button" class="btn btn-success" id="btn-export-csv">📊 Xuất bảng điểm Excel (.csv)</button>
            </div>
          </div>

          <h3 style="margin:0 0 10px;font-size:15.5px;font-weight:800;">Tổng hợp kết quả theo Học sinh</h3>
          <div style="overflow-x:auto;">
            <table class="data-table">
              <thead><tr><th>Họ và tên</th><th>Lớp</th><th>Khối</th><th>Bài đã học</th><th>Lượt làm bài</th><th>Điểm TB</th><th>Nguồn</th></tr></thead>
              <tbody>
                ${
                  filteredStudents.length === 0
                    ? '<tr><td colspan="7" style="text-align:center;color:var(--text-muted);">Chưa có dữ liệu học sinh khớp bộ lọc.</td></tr>'
                    : filteredStudents
                        .map((st) => {
                          const avg = st.quizHistory.length
                            ? (
                                st.quizHistory.reduce((s, x) => s + x.scoreTen, 0) /
                                st.quizHistory.length
                              ).toFixed(2)
                            : '--';
                          return `<tr>
                            <td><strong>${escHtml(st.fullName)}</strong><div style="font-size:11.5px;color:var(--text-muted);">@${escHtml(st.username)}</div></td>
                            <td>${escHtml(st.className)}</td>
                            <td>${escHtml(getGradeLabel(st.grade))}</td>
                            <td>${st.completedLessons.length}/${INDEX.stats.totalLessons}</td>
                            <td>${st.quizHistory.length}</td>
                            <td>${avg === '--' ? '<span class="badge badge-muted">Chưa thi</span>' : `<span class="badge ${Number(avg) >= 8 ? 'badge-success' : Number(avg) >= 5 ? 'badge-warning' : 'badge-danger'}">${avg} / 10</span>`}</td>
                            <td><span class="badge badge-muted">${escHtml(st.source)}</span></td>
                          </tr>`;
                        })
                        .join('')
                }
              </tbody>
            </table>
          </div>
        </div>

        <div class="card">
          <h3 style="margin:0 0 10px;font-size:15.5px;font-weight:800;">Chi tiết các lượt nộp bài & thi thử gần đây (${allAttempts.length})</h3>
          ${
            allAttempts.length === 0
              ? '<p style="margin:0;font-size:13.5px;color:var(--text-muted);">Chưa có lượt nộp bài nào. Khi học sinh làm bài hoặc giáo viên nhập file JSON của học sinh, bảng điểm chi tiết sẽ hiển thị tại đây.</p>'
              : `<div style="overflow-x:auto;"><table class="data-table"><thead><tr><th>Học sinh</th><th>Lớp</th><th>Bài tập / Đề thi</th><th>Điểm (10)</th><th>Thời điểm</th></tr></thead><tbody>
                  ${allAttempts
                    .slice(0, 30)
                    .map(
                      (a) => `<tr>
                        <td><strong>${escHtml(a.studentName)}</strong></td>
                        <td>${escHtml(a.className)}</td>
                        <td>${escHtml(a.title)}<div style="font-size:11.5px;color:var(--text-muted);">${escHtml(a.subjectName)}</div></td>
                        <td><span class="badge ${a.scoreTen >= 8 ? 'badge-success' : a.scoreTen >= 5 ? 'badge-warning' : 'badge-danger'}">${a.scoreTen} / 10</span></td>
                        <td style="font-size:12px;color:var(--text-muted);">${new Date(a.completedAt).toLocaleString('vi-VN')}</td>
                      </tr>`,
                    )
                    .join('')}
                </tbody></table></div>`
          }
        </div>
      `;
    } else if (ui.teacherTab === 'stats') {
      const subjectNames = Array.from(new Set(allAttempts.map((a) => a.subjectName).filter(Boolean))).sort();
      const statsAttempts =
        ui.statsSubjectFilter === 'all'
          ? allAttempts
          : allAttempts.filter((a) => a.subjectName === ui.statsSubjectFilter);

      const didAttemptCount = filteredStudents.filter((st) => st.quizHistory.length > 0).length;
      const notAttemptCount = filteredStudents.length - didAttemptCount;
      const participationPct = filteredStudents.length
        ? Math.round((didAttemptCount / filteredStudents.length) * 100)
        : 0;
      const maxScore = statsAttempts.length
        ? Math.max(...statsAttempts.map((a) => Number(a.scoreTen) || 0)).toFixed(2)
        : '--';

      // Phổ điểm 4 mức
      const buckets = [
        { label: 'Giỏi / Xuất sắc (8.0 – 10)', color: '#10b981', count: statsAttempts.filter((a) => a.scoreTen >= 8).length },
        { label: 'Khá (6.5 – 7.9)', color: '#3b82f6', count: statsAttempts.filter((a) => a.scoreTen >= 6.5 && a.scoreTen < 8).length },
        { label: 'Trung bình (5.0 – 6.4)', color: '#f59e0b', count: statsAttempts.filter((a) => a.scoreTen >= 5 && a.scoreTen < 6.5).length },
        { label: 'Cần cố gắng (< 5.0)', color: '#ef4444', count: statsAttempts.filter((a) => a.scoreTen < 5).length },
      ];
      const totalB = statsAttempts.length || 1;

      // Thống kê theo Lớp
      const classMap = new Map();
      filteredStudents.forEach((st) => {
        const cls = st.className || 'Chưa phân lớp';
        if (!classMap.has(cls)) {
          classMap.set(cls, { className: cls, grade: st.grade, total: 0, active: 0, attempts: 0, scoreSum: 0 });
        }
        const row = classMap.get(cls);
        row.total += 1;
        const stAttempts =
          ui.statsSubjectFilter === 'all'
            ? st.quizHistory
            : st.quizHistory.filter((h) => h.subjectName === ui.statsSubjectFilter);
        if (stAttempts.length > 0) {
          row.active += 1;
          row.attempts += stAttempts.length;
          row.scoreSum += stAttempts.reduce((s, x) => s + (Number(x.scoreTen) || 0), 0);
        }
      });
      const classStats = Array.from(classMap.values()).sort((a, b) => a.className.localeCompare(b.className));

      // Thống kê theo Môn học
      const subjMap = new Map();
      statsAttempts.forEach((a) => {
        const name = a.subjectName || 'Khác';
        if (!subjMap.has(name)) subjMap.set(name, { subjectName: name, attempts: 0, scoreSum: 0, max: 0, students: new Set() });
        const sRow = subjMap.get(name);
        sRow.attempts += 1;
        sRow.scoreSum += Number(a.scoreTen) || 0;
        if (a.scoreTen > sRow.max) sRow.max = a.scoreTen;
        sRow.students.add(a.studentName + '|' + a.className);
      });
      const subjStats = Array.from(subjMap.values()).sort((a, b) => b.attempts - a.attempts);

      // Lọc danh sách theo dõi học sinh
      const trackedStudents = filteredStudents.filter((st) => {
        if (ui.statsStatusFilter === 'active') return st.quizHistory.length > 0;
        if (ui.statsStatusFilter === 'inactive') return st.quizHistory.length === 0;
        return true;
      });

      tabBody = `
        <div class="stat-grid-4">
          <div class="card">
            <div style="font-size:12px;color:var(--text-muted);font-weight:600;">✅ Tỉ lệ HS đã làm bài</div>
            <div style="font-size:24px;font-weight:800;margin-top:4px;color:var(--success-text);">${participationPct}%</div>
            <div style="font-size:12px;color:var(--text-muted);margin-top:2px;">${didAttemptCount}/${filteredStudents.length} học sinh</div>
          </div>
          <div class="card">
            <div style="font-size:12px;color:var(--text-muted);font-weight:600;">⏳ HS chưa làm bài nào</div>
            <div style="font-size:24px;font-weight:800;margin-top:4px;color:var(--warning-text);">${notAttemptCount}</div>
            <div style="font-size:12px;color:var(--text-muted);margin-top:2px;">Cần nhắc nhở ôn tập</div>
          </div>
          <div class="card">
            <div style="font-size:12px;color:var(--text-muted);font-weight:600;">📝 Tổng lượt nộp bài</div>
            <div style="font-size:24px;font-weight:800;margin-top:4px;">${statsAttempts.length}</div>
            <div style="font-size:12px;color:var(--text-muted);margin-top:2px;">Điểm TB: ${statsAttempts.length ? (statsAttempts.reduce((s, a) => s + a.scoreTen, 0) / statsAttempts.length).toFixed(2) : '--'}</div>
          </div>
          <div class="card">
            <div style="font-size:12px;color:var(--text-muted);font-weight:600;">🏅 Điểm cao nhất</div>
            <div style="font-size:24px;font-weight:800;margin-top:4px;color:var(--primary-text);">${maxScore}</div>
            <div style="font-size:12px;color:var(--text-muted);margin-top:2px;">Thang điểm 10 (CT 2018)</div>
          </div>
        </div>

        <div class="card">
          <div class="row-between" style="margin-bottom:14px;">
            <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;">
              <input type="text" class="form-input" id="teacher-search-input" style="width:200px;" value="${escHtml(ui.teacherSearch)}" placeholder="Tìm học sinh, lớp..." />
              <div class="segmented">
                <button type="button" class="segmented-btn ${ui.teacherGradeFilter === 'all' ? 'active' : ''}" data-teacher-grade="all">Tất cả</button>
                ${schoolClasses
                  .map(
                    (g) =>
                      `<button type="button" class="segmented-btn ${ui.teacherGradeFilter === g.id ? 'active' : ''}" data-teacher-grade="${escHtml(g.id)}">${escHtml(g.name)}</button>`,
                  )
                  .join('')}
              </div>
              <select class="form-select" id="teacher-class-filter" style="width:145px;">
                <option value="all" ${ui.teacherClassFilter === 'all' ? 'selected' : ''}>Tất cả lớp</option>
                ${availableFilterClasses
                  .map(
                    (c) =>
                      `<option value="${escHtml(c)}" ${ui.teacherClassFilter === c ? 'selected' : ''}>Lớp ${escHtml(c)}</option>`,
                  )
                  .join('')}
              </select>
              <select class="form-select" id="stats-subject-filter" style="width:170px;">
                <option value="all" ${ui.statsSubjectFilter === 'all' ? 'selected' : ''}>Tất cả môn học</option>
                ${subjectNames
                  .map(
                    (s) =>
                      `<option value="${escHtml(s)}" ${ui.statsSubjectFilter === s ? 'selected' : ''}>${escHtml(s)}</option>`,
                  )
                  .join('')}
              </select>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button type="button" class="btn btn-secondary btn-print-hide" id="btn-print-stats">🖨️ In / PDF</button>
              <button type="button" class="btn btn-success btn-print-hide" id="btn-export-stats-csv">📊 Xuất thống kê (.csv)</button>
            </div>
          </div>

          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:18px;">
            <div style="padding:14px;border:1px solid var(--border);border-radius:12px;background:var(--surface-2);">
              <h3 style="margin:0 0 12px;font-size:15px;font-weight:800;">📊 Phổ điểm kết quả làm bài (${statsAttempts.length} lượt)</h3>
              ${buckets
                .map((b) => {
                  const pct = statsAttempts.length ? Math.round((b.count / totalB) * 100) : 0;
                  return `
                    <div style="margin-bottom:10px;">
                      <div class="row-between" style="font-size:13px;margin-bottom:4px;">
                        <span>${escHtml(b.label)}</span>
                        <strong>${b.count} lượt (${pct}%)</strong>
                      </div>
                      <div style="height:10px;border-radius:999px;background:var(--border);overflow:hidden;">
                        <div style="height:100%;width:${pct}%;background:${b.color};border-radius:999px;transition:width 0.3s;"></div>
                      </div>
                    </div>`;
                })
                .join('')}
            </div>

            <div style="padding:14px;border:1px solid var(--border);border-radius:12px;background:var(--surface-2);">
              <h3 style="margin:0 0 12px;font-size:15px;font-weight:800;">📚 Thống kê theo Môn học</h3>
              ${
                subjStats.length === 0
                  ? '<p style="margin:0;font-size:13.5px;color:var(--text-muted);">Chưa có dữ liệu làm bài theo môn học.</p>'
                  : `<div style="overflow-x:auto;"><table class="data-table"><thead><tr><th>Môn học</th><th>HS tham gia</th><th>Lượt nộp</th><th>Điểm TB</th><th>Cao nhất</th></tr></thead><tbody>
                      ${subjStats
                        .map(
                          (s) => `<tr>
                            <td><strong>${escHtml(s.subjectName)}</strong></td>
                            <td>${s.students.size}</td>
                            <td>${s.attempts}</td>
                            <td><span class="badge badge-primary">${(s.scoreSum / s.attempts).toFixed(2)}</span></td>
                            <td>${s.max.toFixed(2)}</td>
                          </tr>`,
                        )
                        .join('')}
                    </tbody></table></div>`
              }
            </div>
          </div>
        </div>

        <div class="card">
          <h3 style="margin:0 0 10px;font-size:15.5px;font-weight:800;">🏫 Thống kê tiến độ theo Lớp (${classStats.length} lớp)</h3>
          <div style="overflow-x:auto;">
            <table class="data-table">
              <thead><tr><th>Lớp</th><th>Khối</th><th>Sĩ số</th><th>Đã làm bài</th><th>Chưa làm</th><th>Tỉ lệ tham gia</th><th>Tổng lượt nộp</th><th>Điểm TB lớp</th></tr></thead>
              <tbody>
                ${
                  classStats.length === 0
                    ? '<tr><td colspan="8" style="text-align:center;color:var(--text-muted);">Chưa có dữ liệu lớp học.</td></tr>'
                    : classStats
                        .map((c) => {
                          const pct = c.total ? Math.round((c.active / c.total) * 100) : 0;
                          const cAvg = c.attempts ? (c.scoreSum / c.attempts).toFixed(2) : '--';
                          return `<tr>
                            <td><strong>${escHtml(c.className)}</strong></td>
                            <td>${escHtml(getGradeLabel(c.grade))}</td>
                            <td>${c.total}</td>
                            <td><span class="badge badge-success">${c.active}</span></td>
                            <td><span class="badge ${c.total - c.active > 0 ? 'badge-warning' : 'badge-muted'}">${c.total - c.active}</span></td>
                            <td style="min-width:140px;">
                              <div style="display:flex;align-items:center;gap:8px;">
                                <div style="flex:1;height:8px;border-radius:999px;background:var(--border);overflow:hidden;">
                                  <div style="height:100%;width:${pct}%;background:var(--primary);border-radius:999px;"></div>
                                </div>
                                <span style="font-size:12px;font-weight:700;">${pct}%</span>
                              </div>
                            </td>
                            <td>${c.attempts}</td>
                            <td>${cAvg === '--' ? '<span class="badge badge-muted">--</span>' : `<span class="badge badge-primary">${cAvg}</span>`}</td>
                          </tr>`;
                        })
                        .join('')
                }
              </tbody>
            </table>
          </div>
        </div>

        <div class="card">
          <div class="row-between" style="margin-bottom:12px;">
            <h3 style="margin:0;font-size:15.5px;font-weight:800;">👨‍🎓 Danh sách theo dõi từng học sinh (${trackedStudents.length})</h3>
            <select class="form-select" id="stats-status-filter" style="width:190px;">
              <option value="all" ${ui.statsStatusFilter === 'all' ? 'selected' : ''}>Tất cả trạng thái</option>
              <option value="active" ${ui.statsStatusFilter === 'active' ? 'selected' : ''}>✅ Đã làm bài (${didAttemptCount})</option>
              <option value="inactive" ${ui.statsStatusFilter === 'inactive' ? 'selected' : ''}>⏳ Chưa làm bài (${notAttemptCount})</option>
            </select>
          </div>
          <div style="overflow-x:auto;">
            <table class="data-table">
              <thead><tr><th>Học sinh</th><th>Lớp</th><th>Bài đã học</th><th>Lượt làm bài</th><th>Điểm cao nhất</th><th>Điểm TB</th><th>Lần làm gần nhất</th><th>Trạng thái</th></tr></thead>
              <tbody>
                ${
                  trackedStudents.length === 0
                    ? '<tr><td colspan="8" style="text-align:center;color:var(--text-muted);">Không có học sinh nào khớp bộ lọc.</td></tr>'
                    : trackedStudents
                        .map((st) => {
                          const sortedH = [...st.quizHistory].sort((a, b) => new Date(b.completedAt) - new Date(a.completedAt));
                          const latest = sortedH[0];
                          const best = st.quizHistory.length ? Math.max(...st.quizHistory.map((x) => Number(x.scoreTen) || 0)).toFixed(2) : '--';
                          const avg = st.quizHistory.length
                            ? (st.quizHistory.reduce((s, x) => s + x.scoreTen, 0) / st.quizHistory.length).toFixed(2)
                            : '--';
                          return `<tr>
                            <td><strong>${escHtml(st.fullName)}</strong><div style="font-size:11.5px;color:var(--text-muted);">@${escHtml(st.username)}</div></td>
                            <td>${escHtml(st.className)}</td>
                            <td>${st.completedLessons.length}/${INDEX.stats.totalLessons}</td>
                            <td>${st.quizHistory.length}</td>
                            <td>${best === '--' ? '--' : `<strong>${best}</strong>`}</td>
                            <td>${avg === '--' ? '--' : `<span class="badge ${Number(avg) >= 8 ? 'badge-success' : Number(avg) >= 5 ? 'badge-warning' : 'badge-danger'}">${avg}</span>`}</td>
                            <td style="font-size:12px;color:var(--text-muted);">${latest ? `${escHtml(latest.title)} (${new Date(latest.completedAt).toLocaleDateString('vi-VN')})` : 'Chưa có'}</td>
                            <td>${st.quizHistory.length > 0 ? '<span class="badge badge-success">Đã làm</span>' : '<span class="badge badge-warning">Chưa làm</span>'}</td>
                          </tr>`;
                        })
                        .join('')
                }
              </tbody>
            </table>
          </div>
        </div>
      `;
    } else if (ui.teacherTab === 'classes') {
      const selectedMgrGrade =
        schoolClasses.find((g) => g.id === ui.classMgrGradeId) || schoolClasses[0];
      tabBody = `
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(310px,1fr));gap:16px;">
          <div class="card">
            <h2 style="margin:0 0 6px;font-size:16.5px;font-weight:800;">➕ Thêm Lớp vào Khối</h2>
            <p style="margin:0 0 12px;font-size:12.5px;color:var(--text-muted);">Nhập 1 hoặc nhiều tên lớp (cách nhau bằng dấu phẩy hoặc xuống dòng).</p>
            <form id="form-add-classes">
              <div class="form-group">
                <label class="form-label">Chọn Khối</label>
                <select class="form-select" id="cm-grade-select">
                  ${schoolClasses
                    .map(
                      (g) =>
                        `<option value="${escHtml(g.id)}" ${selectedMgrGrade && selectedMgrGrade.id === g.id ? 'selected' : ''}>${escHtml(g.name)} (${g.classes.length} lớp)</option>`,
                    )
                    .join('')}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Danh sách tên lớp muốn thêm</label>
                <textarea class="form-textarea" id="cm-classes-input" style="min-height:70px;" placeholder="Ví dụ: 11A1, 11A2, 11A3, 11A13" required></textarea>
              </div>
              <button type="submit" class="btn btn-primary">➕ Thêm vào Khối</button>
            </form>
          </div>

          <div class="card">
            <h2 style="margin:0 0 6px;font-size:16.5px;font-weight:800;">⚡ Tạo nhanh dải lớp tự động</h2>
            <p style="margin:0 0 12px;font-size:12.5px;color:var(--text-muted);">Ví dụ: Tiền tố <code>11A</code>, từ <code>1</code> đến <code>15</code> → tự tạo 11A1 … 11A15.</p>
            <form id="form-range-classes">
              <div class="form-group">
                <label class="form-label">Chọn Khối</label>
                <select class="form-select" id="cm-range-grade">
                  ${schoolClasses
                    .map(
                      (g) =>
                        `<option value="${escHtml(g.id)}" ${selectedMgrGrade && selectedMgrGrade.id === g.id ? 'selected' : ''}>${escHtml(g.name)}</option>`,
                    )
                    .join('')}
                </select>
              </div>
              <div style="display:grid;grid-template-columns:1.2fr 1fr 1fr;gap:8px;">
                <div class="form-group"><label class="form-label">Tiền tố lớp</label><input type="text" class="form-input" id="cm-range-prefix" value="11A" required /></div>
                <div class="form-group"><label class="form-label">Từ số</label><input type="number" class="form-input" id="cm-range-from" value="1" min="1" max="50" required /></div>
                <div class="form-group"><label class="form-label">Đến số</label><input type="number" class="form-input" id="cm-range-to" value="15" min="1" max="50" required /></div>
              </div>
              <button type="submit" class="btn btn-success">⚡ Tạo dải lớp ngay</button>
            </form>
          </div>

          <div class="card">
            <h2 style="margin:0 0 6px;font-size:16.5px;font-weight:800;">🏫 Thêm Khối mới & Sao lưu</h2>
            <p style="margin:0 0 12px;font-size:12.5px;color:var(--text-muted);">Tạo thêm khối/nhóm ôn tập riêng (ví dụ: Khối 12 - Ban Tự nhiên, Ôn thi ĐGNL...).</p>
            <form id="form-add-grade">
              <div class="form-group">
                <label class="form-label">Tên Khối mới</label>
                <input type="text" class="form-input" id="cm-new-grade-name" placeholder="Ví dụ: Khối 12 - Ôn thi TN" required />
              </div>
              <button type="submit" class="btn btn-secondary">➕ Tạo Khối mới</button>
            </form>
            <div style="margin-top:16px;padding-top:14px;border-top:1px solid var(--border);display:flex;flex-wrap:wrap;gap:8px;">
              <button type="button" class="btn btn-secondary" id="btn-export-classes">⬇ Xuất Khối/Lớp (.json)</button>
              <button type="button" class="btn btn-secondary" id="btn-import-classes">⬆ Nhập Khối/Lớp</button>
              <input type="file" id="import-classes-input" accept="application/json" style="display:none;" />
            </div>
          </div>
        </div>

        <div class="card">
          <div class="row-between" style="margin-bottom:14px;">
            <div>
              <h2 style="margin:0;font-size:17px;font-weight:800;">📋 Danh sách Khối & Lớp hiện có (${schoolClasses.length} khối • ${totalManagedClasses} lớp)</h2>
              <p style="margin:2px 0 0;font-size:12.5px;color:var(--text-muted);">Bấm vào tên lớp để lọc nhanh bảng điểm lớp đó; bấm dấu × để xóa lớp.</p>
            </div>
          </div>
          <div style="display:flex;flex-direction:column;gap:14px;">
            ${schoolClasses
              .map((g) => {
                return `<div style="padding:16px;border-radius:16px;border:1px solid var(--border);background:var(--surface);">
                  <div class="row-between">
                    <div style="display:flex;align-items:center;gap:8px;">
                      <strong style="font-size:15.5px;">${escHtml(g.name)}</strong>
                      <span class="badge badge-primary">${g.classes.length} lớp</span>
                      ${g.isSystem ? '<span class="badge badge-muted">Khối chuẩn THPT</span>' : ''}
                    </div>
                    ${!g.isSystem ? `<button type="button" class="btn btn-danger-soft" style="padding:4px 10px;font-size:12px;" data-del-grade="${escHtml(g.id)}">Xóa Khối</button>` : ''}
                  </div>
                  ${
                    g.classes.length === 0
                      ? '<div style="margin-top:8px;font-size:12.5px;color:var(--text-muted);">Chưa có lớp nào trong khối này.</div>'
                      : `<div class="class-chip-list">
                          ${g.classes
                            .map((cls) => {
                              const count = allStudents.filter(
                                (st) => st.grade === g.id && st.className.toUpperCase() === cls.toUpperCase(),
                              ).length;
                              return `<span class="class-chip">
                                <button type="button" class="class-chip-btn" style="color:var(--text);font-weight:700;padding:0;" data-jump-class-grade="${escHtml(g.id)}" data-jump-class="${escHtml(cls)}" title="Xem bảng điểm lớp ${escHtml(cls)}">${escHtml(cls)}</button>
                                <span class="class-chip-count" title="Số học sinh đã có hồ sơ">${count} HS</span>
                                <button type="button" class="class-chip-btn" data-del-class-grade="${escHtml(g.id)}" data-del-class="${escHtml(cls)}" title="Xóa lớp ${escHtml(cls)}">✕</button>
                              </span>`;
                            })
                            .join('')}
                        </div>`
                  }
                </div>`;
              })
              .join('')}
          </div>
        </div>
      `;
    } else if (ui.teacherTab === 'author') {
      tabBody = `
        <div class="card">
          <h2 style="margin:0 0 6px;font-size:17px;font-weight:800;">✏️ Trình soạn nhanh Bộ câu hỏi chuẩn CT 2018</h2>
          <p style="margin:0 0 16px;font-size:13px;color:var(--text-muted);">Soạn câu hỏi (hỗ trợ LaTeX như <code>$v = \\lambda f$</code>), sau đó tải file <code>.quiz.json</code> hoặc <code>.exam.json</code> đặt vào thư mục <code>content/</code> rồi nhấn đúp <code>cap-nhat-noi-dung.bat</code>.</p>

          <div class="form-row-2">
            <div class="form-group">
              <label class="form-label">Tiêu đề bộ câu hỏi / Đề thi</label>
              <input type="text" class="form-input" id="draft-title" value="${escHtml(ui.draftTitle)}" />
            </div>
            <div class="form-group">
              <label class="form-label">Dạng câu hỏi cần thêm</label>
              <select class="form-select" id="draft-type">
                <option value="single_choice" ${ui.draftType === 'single_choice' ? 'selected' : ''}>Phần I: Nhiều lựa chọn (A, B, C, D)</option>
                <option value="true_false" ${ui.draftType === 'true_false' ? 'selected' : ''}>Phần II: Đúng / Sai (4 mệnh đề a, b, c, d)</option>
                <option value="short_answer" ${ui.draftType === 'short_answer' ? 'selected' : ''}>Phần III: Trả lời ngắn</option>
              </select>
            </div>
          </div>

          <form id="form-add-question">
            <div class="form-group">
              <label class="form-label">Nội dung câu hỏi (hỗ trợ LaTeX $...$)</label>
              <textarea class="form-textarea" id="dq-prompt" placeholder="Nhập nội dung câu hỏi..." required></textarea>
            </div>

            ${
              ui.draftType === 'single_choice'
                ? `<div class="form-row-2">
                    <div class="form-group"><label class="form-label">Phương án A</label><input type="text" class="form-input" id="dq-opt0" required /></div>
                    <div class="form-group"><label class="form-label">Phương án B</label><input type="text" class="form-input" id="dq-opt1" required /></div>
                    <div class="form-group"><label class="form-label">Phương án C</label><input type="text" class="form-input" id="dq-opt2" required /></div>
                    <div class="form-group"><label class="form-label">Phương án D</label><input type="text" class="form-input" id="dq-opt3" required /></div>
                  </div>
                  <div class="form-group">
                    <label class="form-label">Đáp án đúng</label>
                    <select class="form-select" id="dq-ans" style="max-width:200px;">
                      <option value="0">A</option><option value="1">B</option><option value="2">C</option><option value="3">D</option>
                    </select>
                  </div>`
                : ui.draftType === 'true_false'
                  ? `<div style="display:flex;flex-direction:column;gap:8px;margin-bottom:14px;">
                      ${['a', 'b', 'c', 'd']
                        .map(
                          (l) => `<div style="display:flex;gap:8px;align-items:center;">
                            <strong style="width:22px;">${l})</strong>
                            <input type="text" class="form-input" id="dq-tf-${l}" placeholder="Nội dung mệnh đề ${l}..." required />
                            <select class="form-select" id="dq-tfv-${l}" style="width:110px;">
                              <option value="true">Đúng</option><option value="false">Sai</option>
                            </select>
                          </div>`,
                        )
                        .join('')}
                    </div>`
                  : `<div class="form-group">
                      <label class="form-label">Đáp án chấp nhận (cách nhau bằng dấu chấm phẩy ; ví dụ: 2.5; 2,5)</label>
                      <input type="text" class="form-input" id="dq-sa" placeholder="Ví dụ: 15" required />
                    </div>`
            }

            <div class="form-group">
              <label class="form-label">Lời giải chi tiết (tùy chọn)</label>
              <input type="text" class="form-input" id="dq-exp" placeholder="Giải thích đáp án..." />
            </div>

            <button type="submit" class="btn btn-primary">➕ Thêm vào danh sách (${ui.draftQuestions.length} câu)</button>
          </form>
        </div>

        <div class="card">
          <div class="row-between" style="margin-bottom:12px;">
            <h3 style="margin:0;font-size:15.5px;font-weight:800;">Danh sách câu hỏi đã soạn (${ui.draftQuestions.length})</h3>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button type="button" class="btn btn-success" id="btn-dl-quiz" ${ui.draftQuestions.length === 0 ? 'disabled' : ''}>⬇ Tải file .quiz.json</button>
              <button type="button" class="btn btn-primary" id="btn-dl-exam" ${ui.draftQuestions.length === 0 ? 'disabled' : ''}>⬇ Tải file .exam.json (45p)</button>
              <button type="button" class="btn btn-danger-soft" id="btn-clear-draft">Xóa nháp</button>
            </div>
          </div>
          ${
            ui.draftQuestions.length === 0
              ? '<p style="margin:0;font-size:13px;color:var(--text-muted);">Chưa có câu hỏi nào trong bản nháp.</p>'
              : `<div style="display:flex;flex-direction:column;gap:8px;">
                  ${ui.draftQuestions
                    .map(
                      (q, i) => `<div class="lesson-row">
                        <div style="flex:1;">
                          <span class="badge badge-primary">Câu ${i + 1} • ${q.type}</span>
                          <div style="margin-top:4px;font-size:13.5px;">${renderInline(q.prompt)}</div>
                        </div>
                        <button type="button" class="btn btn-danger-soft" style="padding:5px 10px;font-size:12px;" data-del-draft="${i}">Xóa</button>
                      </div>`,
                    )
                    .join('')}
                </div>`
          }
        </div>
      `;
    } else {
      const bulkClasses = getClassesForGrade(ui.bulkAccGradeId);
      const selectedBulkClass = bulkClasses.includes(ui.bulkAccClass) ? ui.bulkAccClass : bulkClasses[0] || '';
      const preview = ui.importPreview;
      tabBody = `
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(340px,1fr));gap:16px;">
          <div class="card">
            <h2 style="margin:0 0 6px;font-size:17px;font-weight:800;">📂 Nhập danh sách Học sinh từ File</h2>
            <p style="margin:0 0 12px;font-size:12.5px;color:var(--text-muted);">Hỗ trợ <strong>Excel (.xlsx, .xls), CSV (.csv), Văn bản (.txt) và JSON (.json)</strong>. Tự bỏ qua dòng tiêu đề & cột STT, tự nhận diện Khối từ tên Lớp.</p>

            <div class="form-row-2">
              <div class="form-group">
                <label class="form-label">Khối mặc định (nếu file không ghi)</label>
                <select class="form-select" id="bulk-grade">
                  ${schoolClasses
                    .map(
                      (g) =>
                        `<option value="${escHtml(g.id)}" ${ui.bulkAccGradeId === g.id ? 'selected' : ''}>${escHtml(g.name)}</option>`,
                    )
                    .join('')}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Lớp mặc định (nếu file không ghi)</label>
                ${
                  bulkClasses.length > 0
                    ? `<select class="form-select" id="bulk-class-select">
                        ${bulkClasses
                          .map(
                            (c) =>
                              `<option value="${escHtml(c)}" ${selectedBulkClass === c ? 'selected' : ''}>${escHtml(c)}</option>`,
                          )
                          .join('')}
                      </select>`
                    : '<input type="text" class="form-input" id="bulk-class-input" placeholder="Nhập tên lớp (vd: 11A13)" />'
                }
              </div>
            </div>

            <div class="form-group">
              <label class="form-label">Mật khẩu mặc định (nếu file không có cột Mật khẩu)</label>
              <input type="text" class="form-input" id="import-default-pwd" value="${escHtml(ui.importDefaultPwd)}" style="max-width:220px;" />
            </div>

            <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px;">
              <button type="button" class="btn btn-primary" id="btn-import-students-file">📂 Chọn file danh sách HS...</button>
              <input type="file" id="import-students-file-input" accept=".xlsx,.xls,.csv,.txt,.json,text/csv,text/plain,application/json" style="display:none;" />
              <button type="button" class="btn btn-secondary" id="btn-dl-student-template">⬇ Tải file mẫu Excel (.csv)</button>
            </div>
          </div>

          <div class="card">
            <h2 style="margin:0 0 6px;font-size:17px;font-weight:800;">⚡ Hoặc dán nhanh danh sách Họ tên</h2>
            <p style="margin:0 0 12px;font-size:12.5px;color:var(--text-muted);">Dán mỗi dòng 1 họ tên học sinh để tạo nhanh cho Khối/Lớp đã chọn bên trái.</p>
            <form id="form-bulk-students">
              <div class="form-group">
                <label class="form-label">Danh sách họ tên học sinh (mỗi dòng 1 học sinh)</label>
                <textarea class="form-textarea" id="bulk-names" style="min-height:112px;" placeholder="Nguyễn Văn An&#10;Trần Thị Bình&#10;Lê Hoàng Cường" required></textarea>
              </div>
              <button type="submit" class="btn btn-primary">✨ Tạo hàng loạt từ danh sách dán</button>
            </form>
          </div>
        </div>

        ${
          preview && preview.items.length > 0
            ? `<div class="card" style="border-color:var(--primary);background:linear-gradient(135deg,var(--primary-soft),var(--surface));">
                <div class="row-between" style="margin-bottom:12px;">
                  <div>
                    <h3 style="margin:0;font-size:16px;font-weight:800;">👀 Xem trước file: ${escHtml(preview.fileName)} (${preview.items.length} học sinh)</h3>
                    <p style="margin:2px 0 0;font-size:12.5px;color:var(--text-muted);">Kiểm tra thông tin bên dưới rồi bấm Xác nhận. Các lớp mới chưa có sẽ tự động được thêm vào Khối tương ứng.</p>
                  </div>
                  <div style="display:flex;gap:8px;flex-wrap:wrap;">
                    <button type="button" class="btn btn-success" id="btn-confirm-student-import">✅ Xác nhận nhập ${preview.items.length} học sinh</button>
                    <button type="button" class="btn btn-secondary" id="btn-cancel-student-import">Hủy</button>
                  </div>
                </div>
                <div style="overflow-x:auto;max-height:320px;overflow-y:auto;background:var(--surface);border-radius:12px;border:1px solid var(--border);">
                  <table class="data-table">
                    <thead><tr><th>STT</th><th>Họ và tên</th><th>Lớp</th><th>Khối</th><th>Tên đăng nhập</th><th>Mật khẩu</th></tr></thead>
                    <tbody>
                      ${preview.items
                        .map(
                          (it, idx) => `<tr>
                            <td>${idx + 1}</td>
                            <td><strong>${escHtml(it.fullName)}</strong></td>
                            <td>${escHtml(it.className)}</td>
                            <td>${escHtml(getGradeLabel(it.grade))}</td>
                            <td><code>${escHtml(it.username)}</code> ${it.adjusted ? '<span class="badge badge-warning">Tự đổi tránh trùng</span>' : ''}</td>
                            <td><code>${escHtml(it.password)}</code></td>
                          </tr>`,
                        )
                        .join('')}
                    </tbody>
                  </table>
                </div>
              </div>`
            : ''
        }

        <div class="card">
          <div class="row-between" style="margin-bottom:12px;">
            <h2 style="margin:0;font-size:17px;font-weight:800;">👥 Danh sách Tài khoản trên máy (${auth.users.length})</h2>
            <button type="button" class="btn btn-success" id="btn-export-student-accounts">⬇ Xuất danh sách tài khoản HS (.csv)</button>
          </div>
          <div style="overflow-x:auto;">
            <table class="data-table">
              <thead><tr><th>Họ và tên</th><th>Tên đăng nhập</th><th>Vai trò</th><th>Lớp / Ghi chú</th><th>Hành động</th></tr></thead>
              <tbody>
                ${auth.users
                  .map(
                    (u) => `<tr>
                      <td><strong>${escHtml(u.fullName)}</strong></td>
                      <td><code>${escHtml(u.username)}</code></td>
                      <td><span class="badge ${u.role === 'teacher' ? 'badge-warning' : 'badge-primary'}">${u.role === 'teacher' ? 'Giáo viên' : 'Học sinh'}</span></td>
                      <td>${u.role === 'teacher' ? escHtml(u.subjectNote || '—') : `${escHtml(u.className || '—')} (${escHtml(getGradeLabel(u.grade))})`}</td>
                      <td>${u.id === user.id ? '<span class="badge badge-success">Đang dùng</span>' : `<button type="button" class="btn btn-danger-soft" style="padding:4px 9px;font-size:12px;" data-del-user="${escHtml(u.id)}">Xóa</button>`}</td>
                    </tr>`,
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }

    return `
      ${renderBackBar('#/', 'Quay lại Trang chủ')}
      <div class="card">
        <div class="row-between">
          <div>
            <span class="badge badge-warning">👩‍🏫 Không gian Giáo viên</span>
            <h1 style="margin:6px 0 4px;font-size:22px;font-weight:800;">Xin chào, ${escHtml(user.fullName)}</h1>
            <p style="margin:0;font-size:13.5px;color:var(--text-muted);">Quản lí danh sách Khối & Lớp, theo dõi bảng điểm học sinh, tổng hợp báo cáo và soạn nhanh câu hỏi chuẩn CT 2018.</p>
          </div>
          <a href="#/dang-nhap" class="btn btn-secondary">⚙ Hồ sơ & Đổi mật khẩu</a>
        </div>

        ${ui.teacherMsg ? `<div style="margin-top:12px;padding:10px 14px;border-radius:12px;font-size:13px;font-weight:600;" class="${ui.teacherMsg.ok ? 'badge-success' : 'badge-danger'}">${escHtml(ui.teacherMsg.text)}</div>` : ''}

        <div class="pill-row" style="margin-top:16px;padding-top:14px;border-top:1px solid var(--border);">
          <button type="button" class="btn btn-tab ${ui.teacherTab === 'grades' ? 'active' : ''}" data-teacher-tab="grades">📊 Bảng điểm & Học sinh</button>
          <button type="button" class="btn btn-tab ${ui.teacherTab === 'stats' ? 'active' : ''}" data-teacher-tab="stats">📈 Thống kê làm bài</button>
          <button type="button" class="btn btn-tab ${ui.teacherTab === 'classes' ? 'active' : ''}" data-teacher-tab="classes">🏫 Khối & Lớp (${totalManagedClasses})</button>
          <button type="button" class="btn btn-tab ${ui.teacherTab === 'author' ? 'active' : ''}" data-teacher-tab="author">✏️ Soạn câu hỏi (.json)</button>
          <button type="button" class="btn btn-tab ${ui.teacherTab === 'accounts' ? 'active' : ''}" data-teacher-tab="accounts">👥 Quản lí Tài khoản (${auth.users.length})</button>
        </div>
      </div>

      ${tabBody}
    `;
  }

  function renderContentTree(gradeId) {
    const gradeObj = INDEX.grades.find((g) => g.id === gradeId);
    const gradeLabel = gradeObj ? gradeObj.name : gradeId.replace('lop-', 'Lớp ');
    const gradeSubjects = INDEX.subjects.filter(
      (s) => s.grade === gradeId && (s.lessonCount > 0 || s.examCount > 0),
    );

    if (!gradeSubjects.length) {
      return `
        <section class="card">
          <h2 style="margin:0;font-size:18px;font-weight:800;">📂 Cây thư mục tài liệu — ${escHtml(gradeLabel)}</h2>
          <p style="margin:6px 0 0;font-size:14.5px;color:var(--text-muted);">Chưa có tài liệu nào được nạp cho ${escHtml(gradeLabel)}.</p>
        </section>`;
    }

    const totalLessons = gradeSubjects.reduce((sum, s) => sum + s.lessonCount, 0);
    const totalExams = gradeSubjects.reduce((sum, s) => sum + s.examCount, 0);

    return `
      <section class="card">
        <div class="row-between" style="margin-bottom:14px;">
          <div>
            <h2 style="margin:0;font-size:18px;font-weight:800;">📂 Cây thư mục tài liệu — ${escHtml(gradeLabel)}</h2>
            <p style="margin:4px 0 0;font-size:14px;color:var(--text-muted);">${gradeSubjects.length} môn có nội dung • ${totalLessons} bài học • ${totalExams} đề thi thử</p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-secondary" id="btn-tree-expand-all">📂 Mở tất cả</button>
            <button type="button" class="btn btn-secondary" id="btn-tree-collapse-all">📁 Thu gọn</button>
            <a href="#/de-thi" class="btn btn-primary">📝 Kho đề thi (${totalExams})</a>
          </div>
        </div>

        <div class="doc-tree" id="doc-tree-root">
          <details class="doc-tree-node" open>
            <summary class="doc-tree-summary">
              <span class="doc-tree-summary-left"><span class="doc-tree-caret">▶</span> 📁 <span>${escHtml(gradeLabel)} (Bộ sách KNTT)</span></span>
              <span class="badge badge-primary">${gradeSubjects.length} môn • ${totalLessons + totalExams} tài liệu</span>
            </summary>
            <div class="doc-tree-children">
              ${gradeSubjects
                .map((s) => {
                  const nonEmptyChapters = s.chapters.filter((c) => c.lessons.length > 0);
                  const subjItemsCount = s.lessonCount + s.examCount;
                  return `
                    <details class="doc-tree-node" open>
                      <summary class="doc-tree-summary">
                        <span class="doc-tree-summary-left"><span class="doc-tree-caret">▶</span> ${SUBJECT_EMOJI[s.slug] || '📘'} <span>${escHtml(s.name)} ${s.gradeNumber}</span></span>
                        <span class="doc-tree-meta">
                          ${s.lessonCount ? `<span class="badge badge-muted">${s.lessonCount} bài</span>` : ''}
                          ${s.examCount ? `<span class="badge badge-primary">${s.examCount} đề thi</span>` : ''}
                          <span class="badge badge-success">${subjItemsCount} tài liệu</span>
                        </span>
                      </summary>
                      <div class="doc-tree-children">
                        ${nonEmptyChapters
                          .map(
                            (ch) => `
                            <details class="doc-tree-node" open>
                              <summary class="doc-tree-summary">
                                <span class="doc-tree-summary-left"><span class="doc-tree-caret">▶</span> 📂 <span>${escHtml(ch.title)}</span></span>
                                <span class="badge badge-muted">${ch.lessons.length} bài</span>
                              </summary>
                              <div class="doc-tree-children">
                                ${ch.lessons
                                  .map(
                                    (l) => `
                                    <a class="doc-tree-item" href="#/mon/${s.grade}/${s.slug}/${ch.slug}/${l.slug}">
                                      <span class="doc-tree-item-title">${progress.completedLessons.includes(l.id) ? '✅' : '📄'} <span>${escHtml(l.title)}</span></span>
                                      <span class="doc-tree-meta">
                                        ${l.quizCount ? `<span class="badge badge-primary">❓ ${l.quizCount} câu</span>` : ''}
                                        ${l.flashcardCount ? `<span class="badge badge-warning">🃏 ${l.flashcardCount} thẻ</span>` : ''}
                                      </span>
                                    </a>`,
                                  )
                                  .join('')}
                              </div>
                            </details>`,
                          )
                          .join('')}
                        ${
                          s.exams.length
                            ? `<details class="doc-tree-node" open>
                                <summary class="doc-tree-summary">
                                  <span class="doc-tree-summary-left"><span class="doc-tree-caret">▶</span> 📝 <span>Đề thi thử & Đề cương</span></span>
                                  <span class="badge badge-primary">${s.exams.length} đề</span>
                                </summary>
                                <div class="doc-tree-children">
                                  ${s.exams
                                    .map(
                                      (ex) => `
                                      <a class="doc-tree-item" href="#/de-thi/${ex.id}">
                                        <span class="doc-tree-item-title">📋 <span>${escHtml(ex.title)}</span></span>
                                        <span class="doc-tree-meta">
                                          <span class="badge badge-muted">⏱ ${ex.durationMinutes}p</span>
                                          <span class="badge badge-primary">${ex.questionCount} câu</span>
                                        </span>
                                      </a>`,
                                    )
                                    .join('')}
                                </div>
                              </details>`
                            : ''
                        }
                      </div>
                    </details>`;
                })
                .join('')}
            </div>
          </details>
        </div>
      </section>
    `;
  }

  function renderDashboard(activeGrade) {
    const user = getCurrentUser();
    const gradeScope = getStudentGradeScope();
    if (gradeScope) {
      activeGrade = gradeScope;
      ui.selectedGrade = gradeScope;
    }
    const subjectsPerGrade = Math.round(INDEX.stats.totalSubjects / INDEX.grades.length);
    const subjects = INDEX.subjects.filter((s) => {
      if (s.grade !== activeGrade) return false;
      if (ui.selectedGroup !== 'all' && s.group !== ui.selectedGroup) return false;
      if (ui.onlyWithContent && s.lessonCount === 0 && s.examCount === 0) return false;
      return true;
    });
    const scopedLessons = gradeScope
      ? INDEX.lessons.filter((l) => l.grade === gradeScope)
      : INDEX.lessons;
    const scopedLessonIds = new Set(scopedLessons.map((l) => l.id));
    const scopedDoneCount = gradeScope
      ? progress.completedLessons.filter((id) => scopedLessonIds.has(id)).length
      : progress.completedLessons.length;
    const scopedTotalLessons = gradeScope ? scopedLessons.length : INDEX.stats.totalLessons;
    const scopedTotalQuestions = gradeScope
      ? INDEX.subjects.filter((s) => s.grade === gradeScope).reduce((sum, s) => sum + s.questionCount, 0)
      : INDEX.stats.totalQuestions;
    const visibleGrades = gradeScope
      ? INDEX.grades.filter((g) => g.id === gradeScope)
      : INDEX.grades;

    const avgScore = progress.quizHistory.length
      ? (
          progress.quizHistory.reduce((a, b) => a + b.scoreTen, 0) / progress.quizHistory.length
        ).toFixed(1)
      : '--';

    const greeting = user
      ? user.role === 'teacher'
        ? `Chào thầy/cô ${user.fullName} — Không gian Ôn tập THPT`
        : `Chào ${user.fullName} (${user.className || 'Học sinh'}) — Ôn tập THPT`
      : 'Hệ thống Ôn tập Toàn diện THPT (Lớp 10, 11, 12)';

    const isGradeRoute = window.location.hash.includes('/khoi/');
    return `
      ${isGradeRoute ? renderBackBar('#/', 'Quay lại Trang chủ') : ''}
      <section class="hero">
        <div class="hero-left">
          <div class="hero-badge">✨ Chương trình GDPT 2018 • Bộ sách Kết nối tri thức với cuộc sống</div>
          <h1>${escHtml(greeting)}</h1>
          <p>Đầy đủ ${subjectsPerGrade} môn học THPT, hỗ trợ công thức Toán/Lý/Hóa LaTeX, trắc nghiệm 3 dạng chuẩn cấu trúc Bộ GD&ĐT, Flashcards 3D và thư mục <code>content/</code> bổ sung bài mới bất kỳ lúc nào.</p>
          ${
            !user
              ? `<div style="margin-top:14px;display:flex;gap:8px;flex-wrap:wrap;">
                  <a href="#/dang-nhap" class="btn" style="background:#fff;color:#4338ca;">👤 Đăng nhập Học sinh / Giáo viên</a>
                </div>`
              : user.role === 'teacher'
                ? `<div style="margin-top:14px;display:flex;gap:8px;flex-wrap:wrap;">
                    <a href="#/giao-vien" class="btn" style="background:#fff;color:#4338ca;">🎓 Mở Không gian Giáo viên</a>
                  </div>`
                : ''
          }
        </div>
        <div class="hero-stats">
          <div class="hero-stat"><div class="hero-stat-label">Bài đã học</div><div class="hero-stat-val">${scopedDoneCount}/${scopedTotalLessons}</div></div>
          <div class="hero-stat"><div class="hero-stat-label">Điểm TB</div><div class="hero-stat-val">${avgScore}</div></div>
          <div class="hero-stat"><div class="hero-stat-label">Thẻ đã thuộc</div><div class="hero-stat-val">${progress.masteredCards.length}/${INDEX.stats.totalFlashcards}</div></div>
          <div class="hero-stat"><div class="hero-stat-label">Kho câu hỏi</div><div class="hero-stat-val">${scopedTotalQuestions}</div></div>
        </div>
      </section>

      <div class="row-between">
        <div class="segmented">
          ${visibleGrades
            .map(
              (g) =>
                `<button type="button" class="segmented-btn ${activeGrade === g.id ? 'active' : ''}" data-nav="#/khoi/${g.id}">${escHtml(g.name)}</button>`,
            )
            .join('')}
        </div>
        <label style="display:inline-flex;align-items:center;gap:8px;font-size:13.5px;font-weight:600;color:var(--text-muted);cursor:pointer;">
          <input type="checkbox" id="toggle-only-content" ${ui.onlyWithContent ? 'checked' : ''} />
          Chỉ hiện môn đã có bài học
        </label>
      </div>

      <div class="pill-row">
        ${INDEX.subjectGroups
          .map(
            (grp) =>
              `<button type="button" class="pill-btn ${ui.selectedGroup === grp.id ? 'active' : ''}" data-group="${grp.id}">${escHtml(grp.label)}</button>`,
          )
          .join('')}
      </div>

      ${
        subjects.length === 0
          ? `<div class="card" style="text-align:center;color:var(--text-muted)">Không có môn nào khớp bộ lọc hiện tại. Bỏ chọn "Chỉ hiện môn đã có bài học" để xem đủ ${subjectsPerGrade} môn KNTT.</div>`
          : `<div class="subjects-grid">
              ${subjects
                .map((s) => {
                  const lessons = s.chapters.flatMap((c) => c.lessons);
                  const done = lessons.filter((l) => progress.completedLessons.includes(l.id)).length;
                  const pct = lessons.length ? Math.round((done / lessons.length) * 100) : 0;
                  const hasContent = s.lessonCount > 0 || s.examCount > 0;
                  return `
                    <a class="subject-card" href="#/mon/${s.grade}/${s.slug}">
                      <div>
                        <div class="row-between">
                          <div class="subject-icon">${SUBJECT_EMOJI[s.slug] || '📘'}</div>
                          <div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end;">
                            <span class="badge badge-primary">${escHtml(GROUP_LABEL[s.group] || s.group)}</span>
                            ${
                              hasContent
                                ? '<span class="badge badge-success">Sẵn sàng</span>'
                                : '<span class="badge badge-muted">Chờ bổ sung</span>'
                            }
                          </div>
                        </div>
                        <h2 class="subject-title">${escHtml(s.name)} ${s.gradeNumber}</h2>
                        <p class="subject-desc">${escHtml(s.description)}</p>
                      </div>
                      <div class="subject-footer">
                        ${
                          hasContent
                            ? `<div class="row-between"><span><strong>${s.lessonCount}</strong> bài • <strong>${s.questionCount}</strong> câu • <strong>${s.examCount}</strong> đề</span><span>→</span></div>
                               <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
                               <div style="margin-top:5px;font-size:11px;display:flex;justify-content:space-between;"><span>Hoàn thành ${done}/${lessons.length}</span><span>${pct}%</span></div>`
                            : `<div class="row-between"><span style="font-family:monospace;font-size:11.5px;">📁 ${escHtml(s.contentFolder)}</span><span>→</span></div>`
                        }
                      </div>
                    </a>`;
                })
                .join('')}
            </div>`
      }

      ${renderContentTree(activeGrade)}
    `;
  }

  function renderSubject(grade, subjectSlug) {
    const gradeScope = getStudentGradeScope();
    if (gradeScope && grade !== gradeScope) {
      return renderGradeRestrictedCard(grade);
    }
    const subj = INDEX.subjects.find((s) => s.grade === grade && s.slug === subjectSlug);
    if (!subj) {
      return `<div class="card" style="text-align:center;"><h2>Không tìm thấy môn học</h2><a href="#/" class="btn btn-primary">← Quay về trang chủ</a></div>`;
    }

    const regularChapters = subj.chapters.filter((c) => !c.isSpecialTopic);
    const specialChapters = subj.chapters.filter((c) => c.isSpecialTopic);

    let tabHtml = '';
    if (ui.subjectTab === 'chapters') {
      tabHtml = regularChapters
        .map(
          (ch) => `
          <div class="card">
            <div class="row-between" style="margin-bottom:12px;">
              <h2 style="margin:0;font-size:16px;font-weight:800;">${escHtml(ch.title)}</h2>
              <code style="font-size:12px;color:var(--text-muted);">${escHtml(subj.contentFolder)}/${escHtml(ch.slug)}</code>
            </div>
            ${
              ch.lessons.length === 0
                ? `<div style="padding:12px 14px;border-radius:12px;background:var(--surface-2);font-size:13px;color:var(--text-muted);">Chưa có bài học trong chương này. Thêm file <code>bai-01.md</code>, <code>bai-01.quiz.json</code> vào thư mục trên rồi chạy <code>cap-nhat-noi-dung.bat</code>.</div>`
                : `<div style="display:flex;flex-direction:column;gap:10px;">
                    ${ch.lessons
                      .map(
                        (l) => `
                      <a class="lesson-row" href="#/mon/${subj.grade}/${subj.slug}/${ch.slug}/${l.slug}">
                        <div style="flex:1;min-width:220px;">
                          <div style="font-weight:700;font-size:14.5px;">${progress.completedLessons.includes(l.id) ? '✅ ' : '📄 '}${escHtml(l.title)}</div>
                          ${l.summary ? `<div style="font-size:12.5px;color:var(--text-muted);margin-top:3px;">${escHtml(l.summary)}</div>` : ''}
                        </div>
                        <div style="display:flex;gap:6px;flex-wrap:wrap;">
                          <span class="badge badge-muted">⏱ ${l.durationMinutes}p</span>
                          ${l.hasQuiz ? `<span class="badge badge-primary">❓ ${l.quizCount} câu</span>` : ''}
                          ${l.hasFlashcards ? `<span class="badge badge-warning">🃏 ${l.flashcardCount} thẻ</span>` : ''}
                        </div>
                      </a>`,
                      )
                      .join('')}
                  </div>`
            }
          </div>`,
        )
        .join('');
    } else if (ui.subjectTab === 'special') {
      const spLessons = specialChapters.flatMap((c) => c.lessons);
      tabHtml = spLessons.length
        ? `<div class="card"><div style="display:flex;flex-direction:column;gap:10px;">${spLessons
            .map(
              (l) =>
                `<a class="lesson-row" href="#/mon/${subj.grade}/${subj.slug}/${l.chapterSlug}/${l.slug}"><strong>${escHtml(l.title)}</strong><span>→</span></a>`,
            )
            .join('')}</div></div>`
        : `<div class="card" style="text-align:center;color:var(--text-muted);">Chưa có bài Chuyên đề học tập. Thêm bài vào <code>${escHtml(subj.contentFolder)}/chuyen-de/</code> rồi chạy <code>cap-nhat-noi-dung.bat</code>.</div>`;
    } else {
      tabHtml = subj.exams.length
        ? `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:14px;">
            ${subj.exams
              .map(
                (ex) => `
              <div class="card" style="display:flex;flex-direction:column;justify-content:space-between;gap:14px;">
                <div>
                  <span class="badge badge-primary">${escHtml(ex.examType)}</span>
                  <h3 style="margin:8px 0 6px;font-size:16px;font-weight:800;">${escHtml(ex.title)}</h3>
                  <p style="margin:0;font-size:13px;color:var(--text-muted);">${escHtml(ex.description)}</p>
                </div>
                <div class="row-between">
                  <span style="font-size:12.5px;font-weight:600;color:var(--text-muted);">⏱ ${ex.durationMinutes} phút • ${ex.questionCount} câu</span>
                  <a href="#/de-thi/${ex.id}" class="btn btn-primary">${getCurrentUser() ? '▶ Vào thi thử' : '🔒 Đăng nhập để thi'}</a>
                </div>
              </div>`,
              )
              .join('')}
          </div>`
        : `<div class="card" style="text-align:center;color:var(--text-muted);">Chưa có đề thi thử. Thêm file <code>*.exam.json</code> vào <code>${escHtml(subj.contentFolder)}/de-thi/</code>.</div>`;
    }

    return `
      ${renderBackBar(
        `#/khoi/${subj.grade}`,
        `Quay lại Lớp ${subj.gradeNumber}`,
        `<div class="breadcrumb">
          <a href="#/khoi/${subj.grade}">Lớp ${subj.gradeNumber}</a>
          <span>›</span>
          <span>${escHtml(subj.name)}</span>
        </div>`,
      )}

      <div class="card">
        <div class="row-between">
          <div style="display:flex;align-items:flex-start;gap:14px;flex:1;">
            <div class="subject-icon" style="width:52px;height:52px;font-size:26px;">${SUBJECT_EMOJI[subj.slug] || '📘'}</div>
            <div>
              <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px;">
                <span class="badge badge-primary">${escHtml(GROUP_LABEL[subj.group] || subj.group)}</span>
                <span class="badge badge-muted">Lớp ${subj.gradeNumber} • KNTT</span>
              </div>
              <h1 style="margin:0;font-size:22px;font-weight:800;">${escHtml(subj.textbookTitle)}</h1>
              <p style="margin:4px 0 0;font-size:13.5px;color:var(--text-muted);">${escHtml(subj.description)}</p>
            </div>
          </div>
          <div style="display:flex;gap:10px;text-align:center;">
            <div style="padding:10px 14px;border-radius:14px;background:var(--surface-2);"><div style="font-size:18px;font-weight:800;">${subj.lessonCount}</div><div style="font-size:11px;color:var(--text-muted);">Bài học</div></div>
            <div style="padding:10px 14px;border-radius:14px;background:var(--surface-2);"><div style="font-size:18px;font-weight:800;">${subj.questionCount}</div><div style="font-size:11px;color:var(--text-muted);">Câu hỏi</div></div>
            <div style="padding:10px 14px;border-radius:14px;background:var(--surface-2);"><div style="font-size:18px;font-weight:800;">${subj.examCount}</div><div style="font-size:11px;color:var(--text-muted);">Đề thi</div></div>
          </div>
        </div>

        <div class="pill-row" style="margin-top:18px;padding-top:16px;border-top:1px solid var(--border);">
          <button type="button" class="btn btn-tab ${ui.subjectTab === 'chapters' ? 'active' : ''}" data-subj-tab="chapters">📚 Bài học theo chương (${regularChapters.reduce((a, c) => a + c.lessons.length, 0)})</button>
          ${subj.hasSpecialTopics ? `<button type="button" class="btn btn-tab ${ui.subjectTab === 'special' ? 'active' : ''}" data-subj-tab="special">✨ Chuyên đề học tập</button>` : ''}
          <button type="button" class="btn btn-tab ${ui.subjectTab === 'exams' ? 'active' : ''}" data-subj-tab="exams">📝 Đề thi thử (${subj.exams.length})</button>
        </div>
      </div>

      ${tabHtml}

      <div class="card" style="border-style:dashed;background:var(--primary-soft);">
        <strong>📁 Thư mục bổ sung nội dung môn này:</strong> <code>${escHtml(subj.contentFolder)}/</code>
        <p style="margin:6px 0 0;font-size:13px;color:var(--text-muted);">Sau khi thêm bài mới, chỉ cần nhấn đúp vào <code>cap-nhat-noi-dung.bat</code> rồi bấm F5.</p>
      </div>
    `;
  }

  function renderLoginGateCard(opts) {
    const title = opts.title || 'Bài luyện tập / Đề thi';
    const meta = opts.meta || '';
    const isExam = opts.mode === 'exam';
    return `
      <div class="card" style="max-width:620px;margin:16px auto;text-align:center;padding:32px 24px;border:1.5px dashed var(--primary);background:linear-gradient(180deg,var(--primary-soft),var(--surface) 60%);">
        <div style="width:58px;height:58px;margin:0 auto 14px;border-radius:16px;background:var(--surface);border:1px solid var(--border);display:flex;align-items:center;justify-content:center;font-size:28px;box-shadow:0 4px 14px rgba(0,0,0,0.06);">🔒</div>
        <span class="badge badge-warning" style="margin-bottom:10px;">Yêu cầu đăng nhập trước khi làm bài</span>
        <h2 style="margin:6px 0 8px;font-size:20px;font-weight:800;">${escHtml(title)}</h2>
        ${meta ? `<div style="font-size:13px;font-weight:600;color:var(--primary-text);margin-bottom:10px;">${escHtml(meta)}</div>` : ''}
        <p style="margin:0 auto 20px;max-width:480px;font-size:14px;line-height:1.65;color:var(--text-muted);">
          Học sinh cần <strong>đăng nhập tài khoản</strong> trước khi ${isExam ? 'vào phòng thi bấm giờ' : 'làm bài trắc nghiệm'} để hệ thống tự động chấm điểm, lưu lịch sử làm bài và đồng bộ kết quả về bảng điểm của giáo viên.
        </p>
        <div style="display:flex;flex-wrap:wrap;justify-content:center;gap:10px;">
          <button type="button" class="btn btn-primary" data-gate-auth="login" data-gate-hash="${escHtml(opts.returnHash)}" data-gate-tab="${escHtml(opts.lessonTab || '')}" data-gate-title="${escHtml(title)}">👨‍🎓 Đăng nhập Học sinh để làm bài</button>
          <button type="button" class="btn btn-secondary" data-gate-auth="register" data-gate-hash="${escHtml(opts.returnHash)}" data-gate-tab="${escHtml(opts.lessonTab || '')}" data-gate-title="${escHtml(title)}">📝 Đăng ký tài khoản mới</button>
        </div>
        <div style="margin-top:16px;padding-top:14px;border-top:1px solid var(--border);display:flex;justify-content:center;gap:12px;flex-wrap:wrap;">
          ${
            isExam
              ? `<a href="#/de-thi" class="btn btn-secondary" style="font-size:12.5px;padding:6px 12px;">← Quay lại Kho đề thi</a>`
              : `<button type="button" class="btn btn-secondary" style="font-size:12.5px;padding:6px 12px;" data-lesson-tab="theory">📖 Xem Lý thuyết bài học trước</button>`
          }
        </div>
      </div>`;
  }

  function renderQuizUI(title, questions, mode, backFallback) {
    const activeUser = getCurrentUser();
    const answeredCount = questions.filter((q) => {
      const a = ui.quizAnswers[q.id];
      if (q.type === 'single_choice') return typeof a === 'number';
      if (q.type === 'short_answer') return typeof a === 'string' && a.trim().length > 0;
      return a && typeof a === 'object' && Object.values(a).some((v) => typeof v === 'boolean');
    }).length;

    const typeLabel = (t) =>
      t === 'single_choice'
        ? 'Phần I • Nhiều lựa chọn'
        : t === 'true_false'
          ? 'Phần II • Đúng / Sai'
          : 'Phần III • Trả lời ngắn';

    const userTagHtml = activeUser
      ? activeUser.role === 'teacher'
        ? `<span class="badge badge-warning" style="margin-top:4px;">👩‍🏫 Giáo viên xem trước: ${escHtml(activeUser.fullName)}</span>`
        : `<span class="badge badge-primary" style="margin-top:4px;">👨‍🎓 Thí sinh: ${escHtml(activeUser.fullName)}${activeUser.className ? ` • Lớp ${escHtml(activeUser.className)}` : ''}</span>`
      : '';

    return `
      <div class="card quiz-sticky">
        <div class="row-between">
          <div>
            <div style="font-size:18px;font-weight:800;">${escHtml(title)}</div>
            <div style="font-size:13.5px;color:var(--text-muted);">Đã trả lời ${answeredCount}/${questions.length} câu • Thang chấm điểm chuẩn Bộ GD&ĐT (CT 2018)</div>
            ${userTagHtml}
          </div>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            ${
              mode === 'exam'
                ? `<div class="timer-pill ${ui.examRemaining < 180 && !ui.quizSubmitted ? 'urgent' : ''}">⏱ <span id="exam-clock">${formatClock(ui.examRemaining)}</span></div>`
                : ''
            }
            <button type="button" class="btn btn-secondary btn-print-hide" id="btn-print-quiz" title="In hoặc lưu PDF">🖨️ In / PDF</button>
            <button type="button" class="btn btn-secondary btn-print-hide" id="btn-export-word-quiz" title="Xuất ra file Word (.doc)">📝 Xuất Word</button>
            ${
              !ui.quizSubmitted
                ? `<button type="button" class="btn btn-primary" id="btn-submit-quiz">✅ Nộp bài & Chấm điểm</button>`
                : `<button type="button" class="btn btn-secondary" id="btn-reset-quiz">🔄 Làm lại</button>`
            }
          </div>
        </div>
      </div>

      ${
        ui.quizSubmitted && ui.quizSummary
          ? `<div class="card" style="background:linear-gradient(135deg,var(--primary-soft),var(--surface));border-color:var(--primary);">
              <div class="row-between">
                <div>
                  <div style="font-size:12px;font-weight:700;text-transform:uppercase;color:var(--primary-text);">Kết quả chấm điểm chuẩn CT 2018</div>
                  <div style="font-size:34px;font-weight:800;line-height:1.15;margin-top:4px;">${ui.quizSummary.scoreTen} <span style="font-size:15px;font-weight:600;color:var(--text-muted);">/ 10 điểm</span></div>
                </div>
                <div style="display:flex;gap:12px;text-align:center;">
                  <div style="padding:10px 16px;border-radius:14px;background:var(--surface);"><div style="font-size:18px;font-weight:800;color:var(--success-text);">${ui.quizSummary.fullyCorrectCount}/${ui.quizSummary.totalQuestions}</div><div style="font-size:11.5px;color:var(--text-muted);">Đúng trọn vẹn</div></div>
                  <div style="padding:10px 16px;border-radius:14px;background:var(--surface);"><div style="font-size:18px;font-weight:800;color:var(--primary-text);">${ui.quizSummary.earnedPoints}/${ui.quizSummary.maxPoints}</div><div style="font-size:11.5px;color:var(--text-muted);">Điểm thành phần</div></div>
                </div>
              </div>
            </div>`
          : ''
      }

      <div class="card">
        <div class="row-between" style="font-size:13.5px;font-weight:700;color:var(--text-muted);">
          <span>BẢNG ĐIỀU HƯỚNG CÂU HỎI</span>
          <span>Nhấn số câu để nhảy nhanh</span>
        </div>
        <div class="nav-grid">
          ${questions
            .map((q, idx) => {
              let cls = '';
              if (ui.quizSubmitted && ui.quizSummary) {
                const r = ui.quizSummary.results[q.id];
                cls = r.isFullyCorrect ? 'correct' : r.earned > 0 ? 'partial' : 'wrong';
              } else {
                const a = ui.quizAnswers[q.id];
                const has =
                  q.type === 'single_choice'
                    ? typeof a === 'number'
                    : q.type === 'short_answer'
                      ? typeof a === 'string' && a.trim().length > 0
                      : a && typeof a === 'object' && Object.values(a).some((v) => typeof v === 'boolean');
                if (has) cls = 'answered';
              }
              return `<button type="button" class="q-nav-btn ${cls}" data-scroll-q="${escHtml(q.id)}">${idx + 1}${ui.quizFlagged[q.id] ? '<span class="flag-dot"></span>' : ''}</button>`;
            })
            .join('')}
        </div>
      </div>

      ${questions
        .map((q, idx) => {
          const res = ui.quizSubmitted && ui.quizSummary ? ui.quizSummary.results[q.id] : null;
          let body = '';

          if (q.type === 'single_choice') {
            body = `<div class="options-grid">
              ${q.options
                .map((opt, oi) => {
                  const sel = ui.quizAnswers[q.id] === oi;
                  let cls = '';
                  if (ui.quizSubmitted) {
                    if (q.answerIndex === oi) cls = 'is-correct';
                    else if (sel) cls = 'is-wrong';
                  } else if (sel) {
                    cls = 'selected';
                  }
                  return `<button type="button" class="option-btn ${cls}" ${ui.quizSubmitted ? 'disabled' : ''} data-sc-q="${escHtml(q.id)}" data-sc-i="${oi}">
                    <span class="option-letter">${OPTION_LETTERS[oi] || oi + 1}</span>
                    <span>${renderInline(opt)}</span>
                  </button>`;
                })
                .join('')}
            </div>`;
          } else if (q.type === 'true_false') {
            const map = ui.quizAnswers[q.id] || {};
            body = q.statements
              .map((st) => {
                const val = map[st.label];
                let cls = '';
                if (ui.quizSubmitted) {
                  cls = val === st.isTrue ? 'is-correct' : 'is-wrong';
                }
                return `<div class="tf-row ${cls}">
                  <div class="tf-text"><strong style="color:var(--primary-text);">${escHtml(st.label)})</strong> ${renderInline(st.text)}</div>
                  <div class="tf-actions">
                    <button type="button" class="tf-choice ${val === true ? 'active' : ''}" ${ui.quizSubmitted ? 'disabled' : ''} data-tf-q="${escHtml(q.id)}" data-tf-l="${escHtml(st.label)}" data-tf-v="true">Đúng</button>
                    <button type="button" class="tf-choice ${val === false ? 'active' : ''}" ${ui.quizSubmitted ? 'disabled' : ''} data-tf-q="${escHtml(q.id)}" data-tf-l="${escHtml(st.label)}" data-tf-v="false">Sai</button>
                    ${
                      ui.quizSubmitted
                        ? `<span class="badge ${st.isTrue ? 'badge-success' : 'badge-danger'}">ĐA: ${st.isTrue ? 'Đúng' : 'Sai'}</span>`
                        : ''
                    }
                  </div>
                </div>`;
              })
              .join('');
          } else {
            const val = typeof ui.quizAnswers[q.id] === 'string' ? ui.quizAnswers[q.id] : '';
            body = `<div style="display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin-top:10px;">
              <input type="text" class="short-input" ${ui.quizSubmitted ? 'disabled' : ''} value="${escHtml(val)}" data-sa-q="${escHtml(q.id)}" placeholder="Nhập đáp số (ví dụ: 6 hoặc 2,5)..." />
              ${ui.quizSubmitted ? `<span class="badge badge-success">Đáp án chuẩn: ${escHtml(q.acceptedAnswers[0])}</span>` : ''}
            </div>`;
          }

          return `
            <div class="card" id="question-${escHtml(q.id)}">
              <div class="row-between" style="margin-bottom:10px;">
                <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
                  <span class="badge" style="background:var(--text);color:var(--surface);">Câu ${idx + 1}</span>
                  <span class="badge badge-muted">${typeLabel(q.type)}</span>
                </div>
                <div style="display:flex;gap:8px;align-items:center;">
                  ${
                    res
                      ? `<span class="badge ${res.isFullyCorrect ? 'badge-success' : res.earned > 0 ? 'badge-warning' : 'badge-danger'}">${res.earned}/${res.max} đ</span>`
                      : ''
                  }
                  <button type="button" class="btn btn-secondary" style="padding:5px 10px;font-size:14px;${ui.quizFlagged[q.id] ? 'background:var(--warning-soft);color:var(--warning-text);border-color:var(--warning);' : ''}" data-flag-q="${escHtml(q.id)}">🚩</button>
                </div>
              </div>
              <div style="font-size:18px;font-weight:600;line-height:1.7;">${renderInline(q.prompt)}</div>
              ${q.image ? renderFigureCard(q.image, q.imageCaption || '') : ''}
              ${body}
              ${
                ui.quizSubmitted && q.explanation
                  ? `<div class="explain-box"><strong>💡 Lời giải chi tiết:</strong> ${renderInline(q.explanation)}</div>`
                  : ''
              }
            </div>`;
        })
        .join('')}
    `;
  }

  function renderFlashcardUI(lessonId, fcData) {
    ensureFlashcardState(lessonId, fcData.cards);
    const visible = ui.fcOnlyUnmastered
      ? ui.fcDeck.filter((c) => !progress.masteredCards.includes(`${lessonId}:${c.id}`))
      : ui.fcDeck;

    if (ui.fcIndex >= visible.length && visible.length > 0) ui.fcIndex = 0;
    const current = visible[ui.fcIndex];
    const masteredCount = fcData.cards.filter((c) =>
      progress.masteredCards.includes(`${lessonId}:${c.id}`),
    ).length;

    return `
      <div class="card">
        <div class="row-between">
          <div>
            <div style="font-weight:800;font-size:17.5px;">${escHtml(fcData.title)}</div>
            <div style="font-size:13.5px;color:var(--text-muted);">Đã thuộc ${masteredCount}/${fcData.cards.length} thẻ • Phím tắt: Space lật thẻ, ←/→ chuyển thẻ</div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn ${ui.fcOnlyUnmastered ? 'btn-primary' : 'btn-secondary'}" id="fc-filter-btn">Chỉ xem thẻ chưa thuộc</button>
            <button type="button" class="btn btn-secondary" id="fc-shuffle-btn">🔀 Trộn thẻ</button>
          </div>
        </div>
      </div>

      ${
        !current
          ? `<div class="card" style="text-align:center;background:var(--success-soft);border-color:var(--success);">
              <h3 style="margin-top:0;color:var(--success-text);">🎉 Tuyệt vời! Bạn đã thuộc tất cả các thẻ trong bài này.</h3>
              <button type="button" class="btn btn-success" id="fc-show-all-btn">Xem lại toàn bộ thẻ</button>
            </div>`
          : (() => {
              const cardKey = `${lessonId}:${current.id}`;
              return `
                <div class="flashcard-stage">
                  <div class="flashcard-scene" id="fc-scene">
                    <div class="flashcard-inner ${ui.fcFlipped ? 'flipped' : ''}">
                      <div class="flashcard-face">
                        <div class="row-between" style="font-size:11.5px;font-weight:700;color:var(--text-muted);">
                          <span>MẶT TRƯỚC • CÂU HỎI</span>
                          <span>Thẻ ${ui.fcIndex + 1} / ${visible.length}</span>
                        </div>
                        <div class="flashcard-body">${renderInline(current.front)}</div>
                        <div class="row-between">
                          ${
                            current.hint
                              ? `<button type="button" class="badge badge-warning" style="border:none;cursor:pointer;padding:5px 10px;" id="fc-hint-btn">💡 ${ui.fcShowHint ? escHtml(current.hint) : 'Xem gợi ý'}</button>`
                              : '<span></span>'
                          }
                          <span style="font-size:12px;color:var(--text-muted);">↻ Nhấn để lật</span>
                        </div>
                      </div>
                      <div class="flashcard-face flashcard-back">
                        <div class="row-between" style="font-size:11.5px;font-weight:700;color:var(--primary-text);">
                          <span>MẶT SAU • ĐÁP ÁN</span>
                          <span>Thẻ ${ui.fcIndex + 1} / ${visible.length}</span>
                        </div>
                        <div class="flashcard-body" style="font-weight:600;font-size:18.5px;">${renderInline(current.back)}</div>
                        <div style="text-align:right;font-size:12px;color:var(--text-muted);">Nhấn để lật lại</div>
                      </div>
                    </div>
                  </div>
                  <div class="row-between" style="margin-top:16px;">
                    <button type="button" class="btn btn-secondary" id="fc-prev-btn">← Thẻ trước</button>
                    <div style="display:flex;gap:8px;">
                      <button type="button" class="btn btn-secondary" data-fc-mark="false" data-fc-key="${escHtml(cardKey)}">Cần ôn lại</button>
                      <button type="button" class="btn btn-success" data-fc-mark="true" data-fc-key="${escHtml(cardKey)}">✓ Đã thuộc</button>
                    </div>
                    <button type="button" class="btn btn-secondary" id="fc-next-btn">Thẻ tiếp →</button>
                  </div>
                </div>`;
            })()
      }
    `;
  }

  function renderLesson(grade, subjectSlug, chapterSlug, lessonSlug) {
    const gradeScope = getStudentGradeScope();
    if (gradeScope && grade !== gradeScope) {
      return renderGradeRestrictedCard(grade);
    }
    const lesson = INDEX.lessons.find(
      (l) =>
        l.grade === grade &&
        l.subjectSlug === subjectSlug &&
        l.chapterSlug === chapterSlug &&
        l.slug === lessonSlug,
    );

    if (!lesson) {
      return `<div class="card" style="text-align:center;"><h2>Không tìm thấy bài học</h2><a href="#/" class="btn btn-primary">← Quay về trang chủ</a></div>`;
    }

    const theory = lesson.theoryPath ? DATA.theory[lesson.theoryPath] : null;
    const quiz = lesson.quizPath ? DATA.quizzes[lesson.quizPath] : null;
    const fc = lesson.flashcardsPath ? DATA.flashcards[lesson.flashcardsPath] : null;
    const done = progress.completedLessons.includes(lesson.id);
    const saved = progress.bookmarks.includes(lesson.id);

    const activeUser = getCurrentUser();
    const lessonHash = `#/mon/${lesson.grade}/${lesson.subjectSlug}/${lesson.chapterSlug}/${lesson.slug}`;

    if (ui.lessonTab === 'quiz' && quiz && activeUser) {
      ensureQuizState(`lesson:${lesson.id}`, 'practice', 0);
    }

    let contentHtml = '';
    if (ui.lessonTab === 'theory') {
      const bodyMd = theory ? theory.body : '';
      const headings = extractHeadings(bodyMd);
      contentHtml = `
        <div class="${headings.length ? 'lesson-grid' : ''}">
          <article class="card prose">
            ${bodyMd ? renderMarkdown(bodyMd) : '<p>Bài học này chưa có nội dung lý thuyết.</p>'}
            ${
              lesson.tags && lesson.tags.length
                ? `<div style="margin-top:24px;padding-top:16px;border-top:1px solid var(--border);display:flex;gap:6px;flex-wrap:wrap;">${lesson.tags.map((t) => `<span class="badge badge-muted">#${escHtml(t)}</span>`).join('')}</div>`
                : ''
            }
          </article>
          ${
            headings.length
              ? `<aside class="card toc-box" style="padding:16px;">
                  <div style="font-size:11px;font-weight:800;text-transform:uppercase;color:var(--text-muted);margin-bottom:8px;">Mục lục bài học</div>
                  ${headings.map((h) => `<a class="toc-link level-${h.level}" href="javascript:void(0)" data-scroll-id="${escHtml(h.id)}">${escHtml(h.text)}</a>`).join('')}
                </aside>`
              : ''
          }
        </div>`;
    } else if (ui.lessonTab === 'quiz') {
      if (!quiz || !quiz.questions.length) {
        contentHtml = `<div class="card" style="text-align:center;color:var(--text-muted);">Bài học này chưa có bộ câu hỏi trắc nghiệm.</div>`;
      } else if (!activeUser) {
        clearExamTimer();
        contentHtml = renderLoginGateCard({
          mode: 'practice',
          title: quiz.title,
          meta: `${lesson.subjectName} ${lesson.gradeNumber} • ${quiz.questions.length} câu hỏi trắc nghiệm`,
          returnHash: lessonHash,
          lessonTab: 'quiz',
        });
      } else {
        contentHtml = renderQuizUI(
          quiz.title,
          quiz.questions,
          'practice',
          `#/mon/${lesson.grade}/${lesson.subjectSlug}`,
        );
      }
    } else {
      contentHtml =
        fc && fc.cards.length
          ? renderFlashcardUI(lesson.id, fc)
          : `<div class="card" style="text-align:center;color:var(--text-muted);">Bài học này chưa có bộ thẻ Flashcards.</div>`;
    }

    return `
      ${renderBackBar(
        `#/mon/${lesson.grade}/${lesson.subjectSlug}`,
        `Quay lại môn ${lesson.subjectName}`,
        `<div class="breadcrumb">
          <a href="#/khoi/${lesson.grade}">Lớp ${lesson.gradeNumber}</a>
          <span>›</span>
          <a href="#/mon/${lesson.grade}/${lesson.subjectSlug}">${escHtml(lesson.subjectName)}</a>
          <span>›</span>
          <span>${escHtml(lesson.title)}</span>
        </div>`,
      )}

      <div class="card">
        <div class="row-between">
          <div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px;">
              <span class="badge badge-primary">${escHtml(lesson.subjectName)} ${lesson.gradeNumber}</span>
              ${lesson.bookVolume ? `<span class="badge badge-muted">${escHtml(lesson.bookVolume)}</span>` : ''}
              <span class="badge badge-muted">⏱ ~${lesson.durationMinutes} phút</span>
            </div>
            <h1 style="margin:0;font-size:22px;font-weight:800;">${escHtml(lesson.title)}</h1>
            <p style="margin:4px 0 0;font-size:13.5px;color:var(--text-muted);">${escHtml(lesson.chapterTitle)}</p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-secondary btn-print-hide" id="btn-print-lesson">🖨️ In / PDF</button>
            <button type="button" class="btn btn-secondary btn-print-hide" id="btn-export-word-lesson">📝 Xuất Word</button>
            <button type="button" class="btn ${saved ? 'btn-primary' : 'btn-secondary'}" data-toggle-bookmark="${escHtml(lesson.id)}">${saved ? '🔖 Đã lưu ôn lại' : '🔖 Đánh dấu ôn lại'}</button>
            <button type="button" class="btn ${done ? 'btn-success' : 'btn-secondary'}" data-toggle-done="${escHtml(lesson.id)}">${done ? '✅ Đã hoàn thành' : '⭕ Đánh dấu đã học'}</button>
          </div>
        </div>

        <div class="pill-row" style="margin-top:18px;padding-top:16px;border-top:1px solid var(--border);">
          <button type="button" class="btn btn-tab ${ui.lessonTab === 'theory' ? 'active' : ''}" data-lesson-tab="theory">📖 Lý thuyết trọng tâm</button>
          <button type="button" class="btn btn-tab ${ui.lessonTab === 'quiz' ? 'active' : ''}" data-lesson-tab="quiz">${activeUser ? '❓' : '🔒'} Trắc nghiệm (${lesson.quizCount})</button>
          <button type="button" class="btn btn-tab ${ui.lessonTab === 'flashcards' ? 'active' : ''}" data-lesson-tab="flashcards">🃏 Flashcards (${lesson.flashcardCount})</button>
        </div>
      </div>

      ${contentHtml}
    `;
  }

  function renderExamsHub() {
    const activeUser = getCurrentUser();
    const gradeScope = getStudentGradeScope();
    const effectiveFilter = gradeScope || ui.examGradeFilter;
    const exams =
      effectiveFilter === 'all'
        ? INDEX.exams
        : INDEX.exams.filter((e) => e.grade === effectiveFilter);

    const examFilterTabs = gradeScope ? [gradeScope] : ['all', 'lop-10', 'lop-11', 'lop-12'];

    return `
      ${renderBackBar('#/', 'Quay lại Trang chủ')}
      <div class="card">
        <div class="row-between">
          <div>
            <h1 style="margin:0;font-size:22px;font-weight:800;">Kho Đề Thi Thử & Đề Cương Ôn Tập (CT 2018)</h1>
            <p style="margin:4px 0 0;font-size:13.5px;color:var(--text-muted);">Thi thử bấm giờ thực tế, tự động chấm điểm chuẩn 3 phần của Bộ GD&ĐT.</p>
          </div>
          <div class="segmented">
            ${examFilterTabs
              .map(
                (g) =>
                  `<button type="button" class="segmented-btn ${effectiveFilter === g ? 'active' : ''}" data-exam-grade="${g}">${g === 'all' ? 'Tất cả' : 'Lớp ' + g.replace('lop-', '')}</button>`,
              )
              .join('')}
          </div>
        </div>
        ${
          !activeUser
            ? `<div class="row-between" style="margin-top:14px;padding:12px 14px;border-radius:12px;background:var(--warning-soft);color:var(--warning-text);font-size:13px;font-weight:600;gap:10px;">
                <span>🔒 Học sinh cần đăng nhập tài khoản trước khi bắt đầu làm đề thi để hệ thống lưu điểm.</span>
                <a href="#/dang-nhap" class="btn btn-primary" style="padding:6px 12px;font-size:12.5px;">👨‍🎓 Đăng nhập ngay</a>
              </div>`
            : ''
        }
      </div>

      ${
        exams.length === 0
          ? `<div class="card" style="text-align:center;color:var(--text-muted);">Chưa có đề thi cho khối lớp này. Thêm file <code>*.exam.json</code> vào <code>content/lop-XX/&lt;mon&gt;/de-thi/</code>.</div>`
          : `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(330px,1fr));gap:16px;">
              ${exams
                .map(
                  (ex) => `
                <div class="card" style="display:flex;flex-direction:column;justify-content:space-between;gap:14px;">
                  <div>
                    <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px;">
                      <span class="badge badge-primary">${escHtml(ex.subjectName)} ${ex.gradeNumber}</span>
                      <span class="badge badge-muted">${escHtml(ex.examType)}</span>
                    </div>
                    <h2 style="margin:0 0 6px;font-size:17px;font-weight:800;">${escHtml(ex.title)}</h2>
                    <p style="margin:0;font-size:13px;color:var(--text-muted);">${escHtml(ex.description)}</p>
                  </div>
                  <div class="row-between" style="border-top:1px solid var(--border);padding-top:12px;">
                    <span style="font-size:12.5px;font-weight:600;color:var(--text-muted);">⏱ ${ex.durationMinutes} phút • 📋 ${ex.questionCount} câu</span>
                    <a href="#/de-thi/${ex.id}" class="btn btn-primary">${activeUser ? '▶ Bắt đầu thi' : '🔒 Đăng nhập để thi'}</a>
                  </div>
                </div>`,
                )
                .join('')}
            </div>`
      }
    `;
  }

  function renderExam(examId) {
    const entry = INDEX.exams.find((e) => e.id === examId);
    const data = entry ? DATA.exams[entry.filePath] : null;
    if (!entry || !data) {
      return `<div class="card" style="text-align:center;"><h2>Không tìm thấy đề thi</h2><a href="#/de-thi" class="btn btn-primary">← Quay lại kho đề thi</a></div>`;
    }
    const gradeScope = getStudentGradeScope();
    if (gradeScope && entry.grade !== gradeScope) {
      return renderGradeRestrictedCard(entry.grade);
    }

    if (!getCurrentUser()) {
      clearExamTimer();
      return `
        ${renderBackBar(
          '#/de-thi',
          'Quay lại Kho đề thi',
          `<div class="breadcrumb">
            <a href="#/de-thi">Kho đề thi</a>
            <span>›</span>
            <span>${escHtml(entry.title)}</span>
          </div>`,
        )}
        ${renderLoginGateCard({
          mode: 'exam',
          title: data.title,
          meta: `${entry.subjectName} ${entry.gradeNumber} • ⏱ ${data.durationMinutes || 45} phút • 📋 ${(data.questions || []).length} câu hỏi`,
          returnHash: `#/de-thi/${entry.id}`,
        })}
      `;
    }

    ensureQuizState(`exam:${entry.id}`, 'exam', data.durationMinutes || 45);

    return `
      ${renderBackBar(
        '#/de-thi',
        'Quay lại Kho đề thi',
        `<div class="breadcrumb">
          <a href="#/de-thi">Kho đề thi</a>
          <span>›</span>
          <span>${escHtml(entry.title)}</span>
        </div>`,
      )}
      ${renderQuizUI(data.title, data.questions, 'exam', '#/de-thi')}
    `;
  }

  function renderProgress() {
    const user = getCurrentUser();
    const savedLessons = progress.bookmarks
      .map((id) => INDEX.lessons.find((l) => l.id === id))
      .filter(Boolean);

    return `
      ${renderBackBar('#/', 'Quay lại Trang chủ')}
      <div class="card">
        <div class="row-between">
          <div>
            <h1 style="margin:0;font-size:22px;font-weight:800;">Tiến độ Học tập & Bài đã lưu</h1>
            <p style="margin:4px 0 0;font-size:13.5px;color:var(--text-muted);">
              ${user ? `Đang lưu riêng cho tài khoản <strong>${escHtml(user.fullName)}</strong>${user.className ? ` (Lớp ${escHtml(user.className)})` : ''}. Bạn có thể xuất tệp báo cáo JSON gửi cho giáo viên.` : 'Đang lưu ở chế độ Khách. Đăng nhập để lưu riêng theo từng học sinh.'}
            </p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-primary" id="btn-export-json">⬇ Xuất báo cáo / Sao lưu JSON</button>
            <button type="button" class="btn btn-secondary" id="btn-import-trigger">⬆ Khôi phục</button>
            <input type="file" id="import-json-input" accept="application/json" style="display:none;" />
            <button type="button" class="btn btn-danger-soft" id="btn-clear-progress">🗑 Đặt lại</button>
          </div>
        </div>
        ${ui.statusMsg ? `<div style="margin-top:12px;padding:10px 14px;border-radius:12px;font-size:13px;font-weight:600;" class="${ui.statusMsg.ok ? 'badge-success' : 'badge-danger'}">${escHtml(ui.statusMsg.text)}</div>` : ''}
      </div>

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:14px;">
        <div class="card"><div style="font-size:12.5px;color:var(--text-muted);font-weight:600;">✅ Bài đã hoàn thành</div><div style="font-size:26px;font-weight:800;margin-top:6px;">${progress.completedLessons.length} / ${INDEX.stats.totalLessons}</div></div>
        <div class="card"><div style="font-size:12.5px;color:var(--text-muted);font-weight:600;">🃏 Thẻ Flashcard đã thuộc</div><div style="font-size:26px;font-weight:800;margin-top:6px;">${progress.masteredCards.length} / ${INDEX.stats.totalFlashcards}</div></div>
        <div class="card"><div style="font-size:12.5px;color:var(--text-muted);font-weight:600;">🏆 Lượt làm bài & thi thử</div><div style="font-size:26px;font-weight:800;margin-top:6px;">${progress.quizHistory.length}</div></div>
      </div>

      <div class="card">
        <h2 style="margin:0 0 12px;font-size:17px;font-weight:800;">🔖 Bài học đã đánh dấu ôn lại (${savedLessons.length})</h2>
        ${
          savedLessons.length === 0
            ? '<p style="margin:0;font-size:13.5px;color:var(--text-muted);">Chưa có bài học nào được đánh dấu.</p>'
            : `<div style="display:flex;flex-direction:column;gap:8px;">
                ${savedLessons
                  .map(
                    (l) => `
                  <div class="lesson-row">
                    <a href="#/mon/${l.grade}/${l.subjectSlug}/${l.chapterSlug}/${l.slug}" style="font-weight:700;">${escHtml(l.subjectName)} ${l.gradeNumber} — ${escHtml(l.title)}</a>
                    <button type="button" class="btn btn-danger-soft" style="padding:5px 10px;font-size:12px;" data-toggle-bookmark="${escHtml(l.id)}">Bỏ lưu</button>
                  </div>`,
                  )
                  .join('')}
              </div>`
        }
      </div>

      <div class="card">
        <h2 style="margin:0 0 12px;font-size:17px;font-weight:800;">📜 Lịch sử làm bài gần đây</h2>
        ${
          progress.quizHistory.length === 0
            ? '<p style="margin:0;font-size:13.5px;color:var(--text-muted);">Bạn chưa hoàn thành bài luyện tập hoặc đề thi nào.</p>'
            : `<div style="overflow-x:auto;"><table class="data-table"><thead><tr><th>Bài tập / Đề thi</th><th>Môn</th><th>Điểm (Thang 10)</th><th>Thời gian</th></tr></thead><tbody>
                ${progress.quizHistory
                  .map(
                    (h) => `<tr>
                      <td><strong>${escHtml(h.title)}</strong></td>
                      <td>${escHtml(h.subjectName)} (${escHtml(h.grade.replace('lop-', 'Lớp '))})</td>
                      <td><span class="badge ${h.scoreTen >= 8 ? 'badge-success' : h.scoreTen >= 5 ? 'badge-warning' : 'badge-danger'}">${h.scoreTen} / 10</span></td>
                      <td style="color:var(--text-muted);font-size:12.5px;">${new Date(h.completedAt).toLocaleString('vi-VN')}</td>
                    </tr>`,
                  )
                  .join('')}
              </tbody></table></div>`
        }
      </div>
    `;
  }

  function renderGuide() {
    const subjectsPerGrade = Math.round(INDEX.stats.totalSubjects / INDEX.grades.length);
    return `
      ${renderBackBar('#/', 'Quay lại Trang chủ')}
      <div class="card">
        <span class="badge badge-primary">✨ Tự động nạp nội dung — Không cần sửa code</span>
        <h1 style="margin:8px 0 6px;font-size:22px;font-weight:800;">Hướng dẫn Bổ sung Nội dung vào Thư mục content/</h1>
        <p style="margin:0;font-size:14px;color:var(--text-muted);">Toàn bộ ${INDEX.stats.totalSubjects} thư mục môn học (${subjectsPerGrade} môn KNTT × 3 khối 10, 11, 12) đã được tạo sẵn trong <code>content/</code> kèm bộ file mẫu trong <code>content/_templates/</code>.</p>
      </div>

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:16px;">
        <div class="card prose">
          <h2>1. Cấu trúc thư mục chuẩn KNTT</h2>
          <pre><code>content/
├── _templates/       # File mẫu copy-paste
├── lop-10/           # ${subjectsPerGrade} môn KNTT lớp 10
├── lop-11/           # ${subjectsPerGrade} môn KNTT lớp 11
└── lop-12/           # ${subjectsPerGrade} môn KNTT lớp 12
    └── toan/
        ├── _meta.json
        ├── chuong-01/
        │   ├── bai-01.md
        │   ├── bai-01.quiz.json
        │   └── bai-01.flashcards.json
        ├── chuyen-de/
        └── de-thi/   # Đề thi thử (*.exam.json)</code></pre>
        </div>

        <div class="card prose">
          <h2>2. Cách cập nhật bài mới cực nhanh</h2>
          <ol>
            <li>Thả file <code>.md</code>, <code>.quiz.json</code>, <code>.flashcards.json</code> hoặc <code>.exam.json</code> vào đúng thư mục khối/môn/chương trong <code>content/</code> (Giáo viên cũng có thể soạn và xuất file trực tiếp trong <strong>Không gian Giáo viên</strong>).</li>
            <li>Nhấn đúp vào tệp <strong><code>cap-nhat-noi-dung.bat</code></strong> ngay ngoài thư mục gốc dự án.</li>
            <li>Quay lại trình duyệt đang mở <code>index.html</code> và nhấn <strong>F5</strong> — bài học mới sẽ xuất hiện ngay lập tức!</li>
          </ol>
          <blockquote>Xem thêm hướng dẫn chi tiết và mẫu Prompt nhờ AI soạn bài trong tệp <code>content/README.md</code>.</blockquote>
        </div>
      </div>
    `;
  }

  // ---------- Main Render ----------
  function render() {
    const route = parseRoute();
    const user = getCurrentUser();
    if (route.page !== 'exam') clearExamTimer();

    let pageHtml = '';
    if (route.page === 'dashboard') pageHtml = renderDashboard(route.grade);
    else if (route.page === 'subject') pageHtml = renderSubject(route.grade, route.subjectSlug);
    else if (route.page === 'lesson')
      pageHtml = renderLesson(route.grade, route.subjectSlug, route.chapterSlug, route.lessonSlug);
    else if (route.page === 'exams-hub') pageHtml = renderExamsHub();
    else if (route.page === 'exam') pageHtml = renderExam(route.examId);
    else if (route.page === 'progress') pageHtml = renderProgress();
    else if (route.page === 'guide') pageHtml = renderGuide();
    else if (route.page === 'auth') pageHtml = renderAuthPage();
    else if (route.page === 'teacher') pageHtml = renderTeacherPortal();

    const gradeScope = getStudentGradeScope();
    const visibleGrades = gradeScope
      ? INDEX.grades.filter((g) => g.id === gradeScope)
      : INDEX.grades;
    const visibleExamCount = gradeScope
      ? INDEX.exams.filter((e) => e.grade === gradeScope).length
      : INDEX.stats.totalExams;
    const isGradeActive = (gId) => route.page === 'dashboard' && route.grade === gId;

    ROOT.innerHTML = `
      <div class="app-shell">
        <div class="sidebar-backdrop ${ui.sidebarOpen ? 'open' : ''}" id="sidebar-backdrop"></div>
        <aside class="sidebar ${ui.sidebarOpen ? 'open' : ''}">
          <div class="sidebar-brand">
            <a class="brand-link" href="#/">
              <div class="brand-logo">🎓</div>
              <div>
                <div class="brand-title">Ôn tập THPT</div>
                <div class="brand-sub">CT 2018 • Bộ KNTT</div>
              </div>
            </a>
            <button type="button" class="mobile-menu-btn" id="btn-close-sidebar">✕</button>
          </div>

          <nav class="sidebar-nav">
            <div>
              <div class="nav-section-title">Tổng quan</div>
              <div class="nav-list">
                <a class="nav-item ${route.page === 'dashboard' && !window.location.hash.includes('/khoi/') ? 'active' : ''}" href="#/">🏠 Trang chủ & Các môn</a>
                <a class="nav-item ${route.page === 'exams-hub' || route.page === 'exam' ? 'active' : ''}" href="#/de-thi">📝 Kho đề thi thử <span class="nav-pill">${visibleExamCount}</span></a>
                <a class="nav-item ${route.page === 'progress' ? 'active' : ''}" href="#/tien-do">📊 Tiến độ & Đã lưu</a>
                ${
                  user && user.role === 'teacher'
                    ? `<a class="nav-item ${route.page === 'teacher' ? 'active' : ''}" href="#/giao-vien">👩‍🏫 Không gian Giáo viên</a>`
                    : ''
                }
              </div>
            </div>

            <div>
              <div class="nav-section-title">Theo khối lớp</div>
              <div class="nav-list">
                ${visibleGrades
                  .map(
                    (g) =>
                      `<a class="nav-item ${isGradeActive(g.id) ? 'active' : ''}" href="#/khoi/${g.id}">📚 ${escHtml(g.name)} <span class="nav-pill">${INDEX.subjects.filter((s) => s.grade === g.id).length} môn</span></a>`,
                  )
                  .join('')}
              </div>
            </div>

            <div>
              <div class="nav-section-title">Tài khoản & Học liệu</div>
              <div class="nav-list">
                <a class="nav-item ${route.page === 'auth' ? 'active' : ''}" href="#/dang-nhap">${user ? '👤 Hồ sơ tài khoản' : '🔐 Đăng nhập HS / GV'}</a>
                <a class="nav-item ${route.page === 'guide' ? 'active' : ''}" href="#/huong-dan">📁 Thêm nội dung mới</a>
              </div>
            </div>
          </nav>

          <div class="sidebar-footer">
            ${
              user
                ? `<div class="sidebar-user-card">
                    <div class="user-avatar ${user.role === 'teacher' ? 'teacher' : ''}">${escHtml(getInitials(user.fullName))}</div>
                    <div style="min-width:0;flex:1;">
                      <div style="font-size:12.5px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escHtml(user.fullName)}</div>
                      <div style="font-size:11px;color:var(--text-muted);">${user.role === 'teacher' ? 'Giáo viên' : 'Lớp ' + escHtml(user.className || '—')}</div>
                    </div>
                    <button type="button" id="btn-sidebar-logout" title="Đăng xuất" style="border:none;background:transparent;cursor:pointer;font-size:15px;">🚪</button>
                  </div>`
                : ''
            }
            <div class="sidebar-stats">
              <strong>Kho dữ liệu KNTT</strong>
              ${INDEX.stats.totalLessons} bài học • ${INDEX.stats.totalQuestions} câu hỏi • ${INDEX.stats.totalExams} đề
            </div>
          </div>
        </aside>

        <div class="main-wrap">
          <header class="topbar">
            <button type="button" class="mobile-menu-btn" id="btn-open-sidebar">☰</button>
            <div class="search-box">
              <span class="search-icon">🔍</span>
              <input type="text" class="search-input" id="global-search" value="${escHtml(ui.searchQuery)}" placeholder="Tìm môn học, bài lý thuyết, công thức, đề thi..." />
              ${ui.searchQuery ? '<button type="button" class="search-clear" id="btn-clear-search">✕</button>' : ''}
              ${renderSearchResults()}
            </div>

            <div class="topbar-actions">
              ${
                user
                  ? `<a href="#/dang-nhap" class="user-chip" title="Xem hồ sơ tài khoản">
                      <span class="user-avatar ${user.role === 'teacher' ? 'teacher' : ''}">${escHtml(getInitials(user.fullName))}</span>
                      <span class="user-chip-label">${escHtml(user.fullName)} ${user.role === 'teacher' ? '(GV)' : user.className ? `(${escHtml(user.className)})` : '(HS)'}</span>
                    </a>
                    <button type="button" class="btn btn-danger-soft" id="btn-topbar-logout" title="Đăng xuất tài khoản" style="padding:7px 12px;font-size:12.5px;white-space:nowrap;">🚪 Đăng xuất</button>`
                  : `<a href="#/dang-nhap" class="btn btn-primary" style="padding:8px 13px;font-size:12.5px;white-space:nowrap;">🔐 Đăng nhập</a>`
              }

              <button type="button" class="theme-btn" style="margin-left:0;" id="btn-theme" title="Đổi giao diện Sáng/Tối">${darkMode ? '☀️' : '🌙'}</button>
              ${
                getBackFallbackForRoute(route)
                  ? `<button type="button" class="btn btn-secondary topbar-back-btn btn-print-hide" data-back-fallback="${escHtml(getBackFallbackForRoute(route))}" title="Quay lại trang trước">← Quay lại</button>`
                  : ''
              }
            </div>
          </header>

          <main class="page-container">
            ${pageHtml}
          </main>
        </div>
      </div>
    `;

    bindEvents();
  }

  function escXml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function latexToOmml(rawTex, isDisplay) {
    let s = String(rawTex || '').trim();
    s = s.replace(/\^\{\\circ\}|\^\\circ/g, '°');

    const symMap = {
      '\\Longleftrightarrow': '⇔',
      '\\Leftrightarrow': '⇔',
      '\\leftrightarrow': '↔',
      '\\Rightarrow': '⇒',
      '\\implies': '⇒',
      '\\parallel': '∥',
      '\\subseteq': '⊆',
      '\\triangle': '△',
      '\\approx': '≈',
      '\\forall': '∀',
      '\\exists': '∃',
      '\\notin': '∉',
      '\\subset': '⊂',
      '\\infty': '∞',
      '\\angle': '∠',
      '\\times': '×',
      '\\Delta': 'Δ',
      '\\delta': 'δ',
      '\\alpha': 'α',
      '\\theta': 'θ',
      '\\varphi': 'φ',
      '\\cdots': '⋯',
      '\\ldots': '…',
      '\\mathbb{R}': 'ℝ',
      '\\mathbb{Z}': 'ℤ',
      '\\mathbb{N}': 'ℕ',
      '\\perp': '⊥',
      '\\beta': 'β',
      '\\gamma': 'γ',
      '\\cdot': '·',
      '\\circ': '°',
      '\\dots': '…',
      '\\quad': ' ',
      '\\qquad': '  ',
      '\\cap': '∩',
      '\\cup': '∪',
      '\\div': '÷',
      '\\neq': '≠',
      '\\leq': '≤',
      '\\geq': '≥',
      '\\to': '→',
      '\\pi': 'π',
      '\\pm': '±',
      '\\le': '≤',
      '\\ge': '≥',
      '\\ne': '≠',
      '\\in': '∈',
      '\\ ': ' ',
    };

    const ommlRun = (text, plain) =>
      `<m:r>${plain ? '<m:rPr><m:sty m:val="p"/></m:rPr>' : ''}<m:t xml:space="preserve">${escXml(text)}</m:t></m:r>`;

    // Handle \begin{cases}...\end{cases}
    const casesMatch = s.match(/^\\begin\{cases\}([\s\S]*)\\end\{cases\}$/);
    if (casesMatch) {
      const rows = casesMatch[1]
        .split('\\\\')
        .map((r) => r.trim())
        .filter(Boolean)
        .map((r) => `<m:e>${parseExpr(r.replace(/&/g, ' '))}</m:e>`)
        .join('');
      const inner = `<m:d><m:dPr><m:begChr m:val="{"/><m:endChr m:val=""/></m:dPr><m:e><m:eqArr>${rows}</m:eqArr></m:e></m:d>`;
      return wrapOmml(inner, isDisplay);
    }

    function skipSpaces(str, i) {
      while (i < str.length && /\s/.test(str[i])) i++;
      return i;
    }

    function parseGroup(str, i) {
      i = skipSpaces(str, i);
      if (i >= str.length) return { omml: '', next: i };
      if (str[i] === '{') {
        const balanced = readBalancedGroup(str, i);
        if (balanced) {
          return { omml: parseExpr(balanced.content), next: balanced.end };
        }
      }
      return parseAtom(str, i);
    }

    function parseAtom(str, i) {
      i = skipSpaces(str, i);
      if (i >= str.length) return { omml: '', next: i };
      const ch = str[i];

      if (ch === '{') {
        const balanced = readBalancedGroup(str, i);
        if (balanced) return { omml: parseExpr(balanced.content), next: balanced.end };
      }

      if (ch === '\\') {
        // \frac, \dfrac, \tfrac
        const fracM = str.slice(i).match(/^\\(dfrac|tfrac|frac)(?![a-zA-Z])/);
        if (fracM) {
          const g1 = parseGroup(str, i + fracM[0].length);
          const g2 = parseGroup(str, g1.next);
          return {
            omml: `<m:f><m:num>${g1.omml}</m:num><m:den>${g2.omml}</m:den></m:f>`,
            next: g2.next,
          };
        }

        // \sqrt[n]{x} or \sqrt{x}
        if (str.slice(i).startsWith('\\sqrt') && !/[a-zA-Z]/.test(str[i + 5] || '')) {
          let j = skipSpaces(str, i + 5);
          let deg = '';
          if (str[j] === '[') {
            const close = str.indexOf(']', j);
            if (close !== -1) {
              deg = parseExpr(str.slice(j + 1, close));
              j = close + 1;
            }
          }
          const body = parseGroup(str, j);
          const rad = deg
            ? `<m:rad><m:deg>${deg}</m:deg><m:e>${body.omml}</m:e></m:rad>`
            : `<m:rad><m:radPr><m:degHide m:val="1"/></m:radPr><m:deg/><m:e>${body.omml}</m:e></m:rad>`;
          return { omml: rad, next: body.next };
        }

        // \lim_{...}
        if (str.slice(i).startsWith('\\lim') && !/[a-zA-Z]/.test(str[i + 4] || '')) {
          let j = skipSpaces(str, i + 4);
          if (str[j] === '_') {
            const sub = parseGroup(str, j + 1);
            return {
              omml: `<m:limLow><m:e>${ommlRun('lim', true)}</m:e><m:lim>${sub.omml}</m:lim></m:limLow>`,
              next: sub.next,
            };
          }
          return { omml: ommlRun('lim', true), next: i + 4 };
        }

        // \text{...}, \mathrm{...}, \textbf{...}
        const txtM = str.slice(i).match(/^\\(text|mathrm|textbf)(?![a-zA-Z])/);
        if (txtM) {
          let j = skipSpaces(str, i + txtM[0].length);
          const bal = readBalancedGroup(str, j);
          if (bal) return { omml: ommlRun(bal.content, true), next: bal.end };
        }

        // \left( ... \right)
        if (str.slice(i).startsWith('\\left')) {
          let j = skipSpaces(str, i + 5);
          const beg = str[j] === '\\' ? str.slice(j, j + 2) : str[j] || '(';
          j += beg.length;
          // Find matching \right
          let depth = 1;
          let k = j;
          while (k < str.length && depth > 0) {
            if (str.slice(k).startsWith('\\left')) { depth++; k += 5; }
            else if (str.slice(k).startsWith('\\right')) {
              depth--;
              if (depth === 0) break;
              k += 6;
            } else k++;
          }
          if (depth === 0) {
            const inner = parseExpr(str.slice(j, k));
            let m = skipSpaces(str, k + 6);
            const end = str[m] || ')';
            const bChr = beg === '\\{' ? '{' : beg === '.' ? '' : beg;
            const eChr = end === '\\}' ? '}' : end === '.' ? '' : end;
            return {
              omml: `<m:d><m:dPr><m:begChr m:val="${escXml(bChr)}"/><m:endChr m:val="${escXml(eChr)}"/></m:dPr><m:e>${inner}</m:e></m:d>`,
              next: m + 1,
            };
          }
        }

        // \mathbb{R} etc.
        for (const k of Object.keys(symMap).sort((a, b) => b.length - a.length)) {
          if (str.startsWith(k, i)) {
            const after = str[i + k.length] || '';
            if (!/[a-zA-Z]/.test(k.slice(1)) || !/[a-zA-Z]/.test(after)) {
              return { omml: ommlRun(symMap[k], false), next: i + k.length };
            }
          }
        }

        // Functions \sin, \cos, \tan, \cot, \log, \ln...
        const fnM = str.slice(i).match(/^\\(arcsin|arccos|arctan|sin|cos|tan|cot|sec|csc|log|ln|lg|max|min|sup|inf|det|deg)(?![a-zA-Z])/);
        if (fnM) {
          return { omml: ommlRun(fnM[1], true), next: i + fnM[0].length };
        }

        // Unknown command: strip backslash
        const cmdM = str.slice(i).match(/^\\([a-zA-Z]+)/);
        if (cmdM) return { omml: ommlRun(cmdM[1], true), next: i + cmdM[0].length };
        return { omml: ommlRun(str[i + 1] || '', false), next: i + 2 };
      }

      return { omml: ommlRun(ch, false), next: i + 1 };
    }

    function parseExpr(str) {
      let out = '';
      let i = 0;
      while (i < str.length) {
        if (/\s/.test(str[i])) { i++; continue; }
        if (str[i] === '~') { out += ommlRun(' ', false); i++; continue; }
        if (str.slice(i, i + 2) === '\\\\') { out += ommlRun('; ', false); i += 2; continue; }

        const base = parseAtom(str, i);
        i = base.next;
        let sub = '';
        let sup = '';
        let changed = true;
        while (changed && i < str.length) {
          changed = false;
          i = skipSpaces(str, i);
          if (str[i] === '_' && !sub) {
            const g = parseGroup(str, i + 1);
            sub = g.omml;
            i = g.next;
            changed = true;
          } else if (str[i] === '^' && !sup) {
            const g = parseGroup(str, i + 1);
            sup = g.omml;
            i = g.next;
            changed = true;
          }
        }

        if (sub && sup) {
          out += `<m:sSubSup><m:e>${base.omml}</m:e><m:sub>${sub}</m:sub><m:sup>${sup}</m:sup></m:sSubSup>`;
        } else if (sub) {
          out += `<m:sSub><m:e>${base.omml}</m:e><m:sub>${sub}</m:sub></m:sSub>`;
        } else if (sup) {
          out += `<m:sSup><m:e>${base.omml}</m:e><m:sup>${sup}</m:sup></m:sSup>`;
        } else {
          out += base.omml;
        }
      }
      return out;
    }

    function wrapOmml(inner, disp) {
      const omath = `<m:oMath>${inner}</m:oMath>`;
      const body = disp ? `<m:oMathPara>${omath}</m:oMathPara>` : omath;
      return `<!--[if gte msEquation 12]>${body}<![endif]-->`;
    }

    s = s.replace(/\\begin\{[a-zA-Z*]+\}|\\end\{[a-zA-Z*]+\}/g, '');
    return wrapOmml(parseExpr(s), isDisplay);
  }

  function readBalancedGroup(str, startIdx) {
    if (startIdx >= str.length || str[startIdx] !== '{') return null;
    let depth = 0;
    for (let i = startIdx; i < str.length; i++) {
      if (str[i] === '{') depth++;
      else if (str[i] === '}') {
        depth--;
        if (depth === 0) {
          return { content: str.slice(startIdx + 1, i), end: i + 1 };
        }
      }
    }
    return null;
  }

  function replaceCmd2(str, cmd, formatter) {
    let out = str;
    let idx = out.indexOf(cmd + '{');
    let guard = 0;
    while (idx !== -1 && guard++ < 200) {
      const g1 = readBalancedGroup(out, idx + cmd.length);
      if (!g1) break;
      let j = g1.end;
      while (j < out.length && out[j] === ' ') j++;
      const g2 = readBalancedGroup(out, j);
      if (!g2) break;
      const rep = formatter(g1.content, g2.content);
      out = out.slice(0, idx) + rep + out.slice(g2.end);
      idx = out.indexOf(cmd + '{');
    }
    return out;
  }

  function replaceCmd1(str, cmd, formatter) {
    let out = str;
    let idx = out.indexOf(cmd + '{');
    let guard = 0;
    while (idx !== -1 && guard++ < 200) {
      const g1 = readBalancedGroup(out, idx + cmd.length);
      if (!g1) break;
      const rep = formatter(g1.content);
      out = out.slice(0, idx) + rep + out.slice(g1.end);
      idx = out.indexOf(cmd + '{');
    }
    return out;
  }

  function texToWordHtml(rawTex) {
    let s = String(rawTex || '').trim();
    s = s.replace(/\^\{\\circ\}|\^\\circ/g, '°');
    s = s.replace(/\\begin\{cases\}|\\end\{cases\}/g, '');
    s = s.replace(/\\begin\{[a-zA-Z*]+\}|\\end\{[a-zA-Z*]+\}/g, '');

    const map = {
      '\\Longleftrightarrow': '⇔',
      '\\Leftrightarrow': '⇔',
      '\\leftrightarrow': '↔',
      '\\Rightarrow': '⇒',
      '\\implies': '⇒',
      '\\parallel': '∥',
      '\\subseteq': '⊆',
      '\\triangle': '△',
      '\\approx': '≈',
      '\\forall': '∀',
      '\\exists': '∃',
      '\\notin': '∉',
      '\\subset': '⊂',
      '\\infty': '∞',
      '\\angle': '∠',
      '\\times': '×',
      '\\Delta': 'Δ',
      '\\delta': 'δ',
      '\\alpha': 'α',
      '\\theta': 'θ',
      '\\varphi': 'φ',
      '\\cdots': '⋯',
      '\\ldots': '…',
      '\\mathbb{R}': 'ℝ',
      '\\mathbb{Z}': 'ℤ',
      '\\mathbb{N}': 'ℕ',
      '\\perp': '⊥',
      '\\beta': 'β',
      '\\gamma': 'γ',
      '\\cdot': '·',
      '\\circ': '°',
      '\\dots': '…',
      '\\quad': ' ',
      '\\qquad': '  ',
      '\\left': '',
      '\\right': '',
      '\\cap': '∩',
      '\\cup': '∪',
      '\\div': '÷',
      '\\neq': '≠',
      '\\leq': '≤',
      '\\geq': '≥',
      '\\to': '→',
      '\\pi': 'π',
      '\\pm': '±',
      '\\le': '≤',
      '\\ge': '≥',
      '\\ne': '≠',
      '\\in': '∈',
      '\\ ': ' ',
    };

    const sortedKeys = Object.keys(map).sort((a, b) => b.length - a.length);
    sortedKeys.forEach((k) => {
      s = s.split(k).join(map[k]);
    });

    // Standard math functions (strip backslash)
    s = s.replace(/\\(arcsin|arccos|arctan|sin|cos|tan|cot|sec|csc|lim|log|ln|lg|max|min|sup|inf|det|deg)(?![a-zA-Z])/g, '$1');

    // Text commands
    s = replaceCmd1(s, '\\text', (a) => a);
    s = replaceCmd1(s, '\\textbf', (a) => `<b>${a}</b>`);
    s = replaceCmd1(s, '\\mathrm', (a) => a);

    // Roots: \sqrt[n]{x} and \sqrt{x}
    s = s.replace(/\\sqrt\[([^\]]+)\]\{([^{}]+)\}/g, '<sup>$1</sup>√($2)');
    s = replaceCmd1(s, '\\sqrt', (a) => (/^[a-zA-Z0-9]+$/.test(a.trim()) ? `√${a}` : `√(${a})`));

    // Fractions (supports nested braces like \frac{\sqrt{3}}{2} or \frac{u_{n+1}}{u_n})
    const formatFrac = (num, den) => {
      const n = num.trim();
      const d = den.trim();
      const simpleN = /^[a-zA-Z0-9√°π]+$/.test(n) || /^([a-zA-Z])_\{[^{}]+\}$/.test(n);
      const simpleD = /^[a-zA-Z0-9√°π]+$/.test(d) || /^([a-zA-Z])_\{[^{}]+\}$/.test(d);
      return `${simpleN ? n : `(${n})`}/${simpleD ? d : `(${d})`}`;
    };
    s = replaceCmd2(s, '\\dfrac', formatFrac);
    s = replaceCmd2(s, '\\tfrac', formatFrac);
    s = replaceCmd2(s, '\\frac', formatFrac);

    // Superscripts & subscripts (nested-brace safe)
    s = replaceCmd1(s, '^', (a) => `<sup>${a}</sup>`);
    s = s.replace(/\^([a-zA-Z0-9*°])/g, '<sup>$1</sup>');
    s = replaceCmd1(s, '_', (a) => `<sub>${a}</sub>`);
    s = s.replace(/_([a-zA-Z0-9])/g, '<sub>$1</sub>');

    s = s.replace(/\\\\/g, '; ').replace(/&/g, ' ').replace(/\s{2,}/g, ' ');
    return s;
  }

  function svgDataUriToPng(src) {
    return new Promise((resolve) => {
      if (!src || !src.startsWith('data:image/svg+xml')) {
        resolve(src);
        return;
      }
      const img = new Image();
      img.onload = () => {
        try {
          const w = img.naturalWidth || 480;
          const h = img.naturalHeight || 300;
          const canvas = document.createElement('canvas');
          canvas.width = w * 2;
          canvas.height = h * 2;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL('image/png'));
        } catch {
          resolve(src);
        }
      };
      img.onerror = () => resolve(src);
      img.src = src;
    });
  }

  async function exportCurrentViewToWord() {
    const container = document.querySelector('.page-container');
    if (!container) return;

    const clone = container.cloneNode(true);
    clone
      .querySelectorAll(
        '.breadcrumb, .toc-box, .pill-row, .btn-print-hide, button, .quiz-sticky .timer-pill, [data-toggle-bookmark], [data-toggle-done], .exam-palette',
      )
      .forEach((el) => el.remove());

    const ommlPlaceholders = [];
    clone.querySelectorAll('.katex').forEach((kEl) => {
      const ann = kEl.querySelector('annotation[encoding="application/x-tex"]');
      const tex = ann ? ann.textContent : kEl.textContent;
      const isDisplay = Boolean(kEl.closest('.katex-display'));
      const omml = latexToOmml(tex, isDisplay);
      const fallback = `<![if !msEquation]><span style="font-family:'Cambria Math','Times New Roman',serif;">${texToWordHtml(tex)}</span><![endif]>`;
      const token = `@@OMML_EQ_${ommlPlaceholders.length}@@`;
      ommlPlaceholders.push(`${omml}${fallback}`);
      const marker = document.createTextNode(token);
      if (isDisplay && kEl.parentElement && kEl.parentElement.classList.contains('katex-display')) {
        kEl.parentElement.replaceWith(marker);
      } else {
        kEl.replaceWith(marker);
      }
    });

    const imgs = Array.from(clone.querySelectorAll('img'));
    await Promise.all(
      imgs.map(async (img) => {
        const src = img.getAttribute('src') || '';
        const png = await svgDataUriToPng(src);
        img.setAttribute('src', png);
        img.style.maxWidth = '540px';
        img.style.height = 'auto';
      }),
    );

    const titleEl = clone.querySelector('h1') || clone.querySelector('[style*="font-weight:800"]');
    const rawTitle = titleEl ? titleEl.textContent.trim() : 'tai-lieu-on-tap';
    const safeName =
      rawTitle
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/g, 'd')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'tai-lieu-on-tap';

    let bodyHtml = clone.innerHTML;
    ommlPlaceholders.forEach((eqHtml, idx) => {
      bodyHtml = bodyHtml.replace(`@@OMML_EQ_${idx}@@`, eqHtml);
    });

    const wordDoc = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office"
            xmlns:w="urn:schemas-microsoft-com:office:word"
            xmlns:m="http://schemas.microsoft.com/office/2004/12/omml"
            xmlns="http://www.w3.org/TR/REC-html40">
      <head>
        <meta charset="utf-8" />
        <title>${escHtml(rawTitle)}</title>
        <style>
          @page { size: A4; margin: 2cm; }
          body { font-family: "Times New Roman", serif; font-size: 13pt; line-height: 1.5; color: #111827; }
          h1 { font-size: 18pt; color: #1e3a8a; margin-bottom: 6pt; }
          h2 { font-size: 15pt; color: #1e40af; margin-top: 14pt; margin-bottom: 6pt; }
          h3 { font-size: 13.5pt; color: #1d4ed8; margin-top: 12pt; margin-bottom: 4pt; }
          table { border-collapse: collapse; width: 100%; margin: 8pt 0; }
          th, td { border: 1px solid #94a3b8; padding: 5pt 8pt; text-align: left; }
          th { background-color: #f1f5f9; }
          blockquote { border-left: 3pt solid #2563eb; padding-left: 10pt; margin: 8pt 0; background: #f8fafc; }
          .card { border: 1px solid #e2e8f0; padding: 10pt; margin-bottom: 10pt; }
          .badge { display: inline-block; padding: 2pt 6pt; background: #eef2ff; color: #3730a3; font-size: 10pt; margin-right: 4pt; }
        </style>
      </head>
      <body>
        ${bodyHtml}
      </body>
      </html>
    `;

    const blob = new Blob(['\ufeff', wordDoc], { type: 'application/msword;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${safeName}.doc`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(`Đã xuất file Word: ${safeName}.doc`, 'success');
  }

  function bindEvents() {
    const openBtn = document.getElementById('btn-open-sidebar');
    const closeBtn = document.getElementById('btn-close-sidebar');
    const backdrop = document.getElementById('sidebar-backdrop');
    if (openBtn) openBtn.onclick = () => { ui.sidebarOpen = true; render(); };
    if (closeBtn) closeBtn.onclick = () => { ui.sidebarOpen = false; render(); };
    if (backdrop) backdrop.onclick = () => { ui.sidebarOpen = false; render(); };

    ROOT.querySelectorAll('[data-back-fallback]').forEach((btn) => {
      btn.onclick = () => {
        const fallback = btn.getAttribute('data-back-fallback') || '#/';
        if (navHistory.length > 1) {
          navHistory.pop();
          isGoingBack = true;
          window.history.back();
        } else {
          navigate(fallback);
        }
      };
    });

    const treeExpandBtn = document.getElementById('btn-tree-expand-all');
    const treeCollapseBtn = document.getElementById('btn-tree-collapse-all');
    if (treeExpandBtn) {
      treeExpandBtn.onclick = () => {
        const root = document.getElementById('doc-tree-root');
        if (root) root.querySelectorAll('details').forEach((d) => { d.open = true; });
      };
    }
    if (treeCollapseBtn) {
      treeCollapseBtn.onclick = () => {
        const root = document.getElementById('doc-tree-root');
        if (root) {
          root.querySelectorAll('details').forEach((d, idx) => {
            d.open = idx === 0;
          });
        }
      };
    }

    const themeBtn = document.getElementById('btn-theme');
    if (themeBtn) {
      themeBtn.onclick = () => {
        darkMode = !darkMode;
        saveDarkMode();
        render();
      };
    }

    const doLogout = () => {
      switchLoggedInUser(null);
      ui.returnAfterAuth = null;
      ui.pendingLessonTab = null;
      ui.authMsg = { ok: true, text: 'Bạn đã đăng xuất thành công.' };
      navigate('#/dang-nhap');
      render();
    };
    const logoutBtn = document.getElementById('btn-logout');
    const sideLogoutBtn = document.getElementById('btn-sidebar-logout');
    const topLogoutBtn = document.getElementById('btn-topbar-logout');
    if (logoutBtn) logoutBtn.onclick = doLogout;
    if (sideLogoutBtn) sideLogoutBtn.onclick = doLogout;
    if (topLogoutBtn) topLogoutBtn.onclick = doLogout;

    const goTeacherLogin = document.getElementById('btn-go-teacher-login');
    if (goTeacherLogin) {
      goTeacherLogin.onclick = () => {
        ui.authRole = 'teacher';
        ui.authMode = 'login';
        ui.authMsg = null;
        navigate('#/dang-nhap');
      };
    }

    // Auth page bindings
    ROOT.querySelectorAll('[data-auth-role]').forEach((el) => {
      el.onclick = () => {
        ui.authRole = el.getAttribute('data-auth-role');
        ui.authMsg = null;
        render();
      };
    });
    const swReg = document.getElementById('btn-switch-register');
    const swLog = document.getElementById('btn-switch-login');
    if (swReg) swReg.onclick = () => { ui.authMode = 'register'; ui.authMsg = null; render(); };
    if (swLog) swLog.onclick = () => { ui.authMode = 'login'; ui.authMsg = null; render(); };

    ROOT.querySelectorAll('[data-gate-auth]').forEach((el) => {
      el.onclick = () => {
        const mode = el.getAttribute('data-gate-auth') === 'register' ? 'register' : 'login';
        const retHash = el.getAttribute('data-gate-hash') || window.location.hash || '#/';
        const retTab = el.getAttribute('data-gate-tab') || null;
        const retTitle = el.getAttribute('data-gate-title') || '';
        ui.returnAfterAuth = { hash: retHash, lessonTab: retTab, title: retTitle };
        ui.authRole = 'student';
        ui.authMode = mode;
        ui.authMsg = null;
        navigate('#/dang-nhap');
      };
    });

    ROOT.querySelectorAll('[data-quick-login]').forEach((el) => {
      el.onclick = () => {
        const uname = el.getAttribute('data-quick-login');
        const found = auth.users.find((u) => u.username === uname && u.role === 'student');
        if (found) {
          switchLoggedInUser(found);
          ui.authMsg = null;
          navigateAfterAuth(found);
        }
      };
    });

    const pickClsEl = document.getElementById('login-pick-class');
    if (pickClsEl) {
      pickClsEl.onchange = (e) => {
        ui.loginPickClass = e.target.value;
        ui.loginUsernameDraft = '';
        render();
      };
    }
    const pickStuEl = document.getElementById('login-pick-student');
    if (pickStuEl) {
      pickStuEl.onchange = (e) => {
        ui.loginUsernameDraft = e.target.value;
        const uInp = document.getElementById('login-username');
        if (uInp) uInp.value = e.target.value;
        const pInp = document.getElementById('login-password');
        if (pInp && e.target.value) pInp.focus();
      };
    }
    const loginUserInp = document.getElementById('login-username');
    if (loginUserInp && ui.authRole === 'student') {
      loginUserInp.oninput = (e) => {
        ui.loginUsernameDraft = e.target.value;
      };
    }

    const loginForm = document.getElementById('form-login');
    if (loginForm) {
      loginForm.onsubmit = (e) => {
        e.preventDefault();
        const username = document.getElementById('login-username').value.trim().toLowerCase();
        const pwd = document.getElementById('login-password').value;
        const found = auth.users.find(
          (u) => u.username.toLowerCase() === username && u.role === ui.authRole,
        );
        if (!found || found.passwordHash !== hashPassword(pwd)) {
          ui.authMsg = {
            ok: false,
            text: `Sai tên đăng nhập hoặc mật khẩu cho vai trò ${ui.authRole === 'teacher' ? 'Giáo viên' : 'Học sinh'}.`,
          };
          render();
          return;
        }
        switchLoggedInUser(found);
        ui.authMsg = null;
        navigateAfterAuth(found);
      };
    }

    const regGradeEl = document.getElementById('reg-grade');
    if (regGradeEl) {
      regGradeEl.onchange = (e) => {
        ui.regGradeSelected = e.target.value;
        const list = getClassesForGrade(ui.regGradeSelected);
        ui.regClassChoice = list[0] || '__other__';
        render();
      };
    }
    const regClassSel = document.getElementById('reg-class-select');
    if (regClassSel) {
      regClassSel.onchange = (e) => {
        ui.regClassChoice = e.target.value;
        render();
      };
    }

    const regForm = document.getElementById('form-register');
    if (regForm) {
      regForm.onsubmit = (e) => {
        e.preventDefault();
        const fullName = document.getElementById('reg-fullname').value.trim();
        const username = document.getElementById('reg-username').value.trim().toLowerCase().replace(/\s+/g, '');
        const pwd = document.getElementById('reg-password').value;

        if (!fullName || !username || pwd.length < 4) {
          ui.authMsg = { ok: false, text: 'Vui lòng nhập đầy đủ thông tin (mật khẩu từ 4 kí tự).' };
          render();
          return;
        }
        if (auth.users.some((u) => u.username.toLowerCase() === username)) {
          ui.authMsg = { ok: false, text: `Tên đăng nhập "${username}" đã tồn tại.` };
          render();
          return;
        }

        if (ui.authRole === 'teacher') {
          const invite = document.getElementById('reg-invite').value.trim().toUpperCase();
          if (invite !== TEACHER_INVITE_CODE) {
            ui.authMsg = { ok: false, text: 'Mã xác nhận Giáo viên không chính xác. Vui lòng liên hệ quản trị viên.' };
            render();
            return;
          }
          const newUser = {
            id: `gv-${Date.now()}`,
            role: 'teacher',
            username,
            passwordHash: hashPassword(pwd),
            fullName,
            subjectNote: (document.getElementById('reg-subject-note').value || '').trim(),
            createdAt: new Date().toISOString(),
          };
          auth.users.push(newUser);
          switchLoggedInUser(newUser);
          ui.authMsg = null;
          navigateAfterAuth(newUser);
        } else {
          const gradeVal = document.getElementById('reg-grade').value;
          const selEl = document.getElementById('reg-class-select');
          const txtEl = document.getElementById('reg-class');
          const rawClass =
            selEl && selEl.value !== '__other__'
              ? selEl.value
              : txtEl
                ? txtEl.value
                : '';
          const className = rawClass.trim().toUpperCase();
          if (!className) {
            ui.authMsg = { ok: false, text: 'Vui lòng chọn hoặc nhập tên lớp.' };
            render();
            return;
          }
          const newUser = {
            id: `hs-${Date.now()}`,
            role: 'student',
            username,
            passwordHash: hashPassword(pwd),
            fullName,
            grade: gradeVal,
            className,
            createdAt: new Date().toISOString(),
          };
          auth.users.push(newUser);
          switchLoggedInUser(newUser);
          ui.authMsg = null;
          navigateAfterAuth(newUser);
        }
      };
    }

    const changePwdForm = document.getElementById('form-change-pwd');
    if (changePwdForm) {
      changePwdForm.onsubmit = (e) => {
        e.preventDefault();
        const user = getCurrentUser();
        if (!user) return;
        const oldPwd = document.getElementById('pwd-old').value;
        const newPwd = document.getElementById('pwd-new').value;
        if (user.passwordHash !== hashPassword(oldPwd)) {
          ui.authMsg = { ok: false, text: 'Mật khẩu hiện tại không chính xác.' };
          render();
          return;
        }
        user.passwordHash = hashPassword(newPwd);
        saveAuth();
        ui.authMsg = { ok: true, text: 'Đã cập nhật mật khẩu thành công!' };
        render();
      };
    }

    // Teacher portal bindings
    ROOT.querySelectorAll('[data-teacher-tab]').forEach((el) => {
      el.onclick = () => {
        ui.teacherTab = el.getAttribute('data-teacher-tab');
        ui.teacherMsg = null;
        render();
      };
    });
    ROOT.querySelectorAll('[data-teacher-grade]').forEach((el) => {
      el.onclick = () => {
        ui.teacherGradeFilter = el.getAttribute('data-teacher-grade');
        ui.teacherClassFilter = 'all';
        render();
      };
    });
    const tClassFilter = document.getElementById('teacher-class-filter');
    if (tClassFilter) {
      tClassFilter.onchange = (e) => {
        ui.teacherClassFilter = e.target.value;
        render();
      };
    }
    const sSubjFilter = document.getElementById('stats-subject-filter');
    if (sSubjFilter) {
      sSubjFilter.onchange = (e) => {
        ui.statsSubjectFilter = e.target.value;
        render();
      };
    }
    const sStatusFilter = document.getElementById('stats-status-filter');
    if (sStatusFilter) {
      sStatusFilter.onchange = (e) => {
        ui.statsStatusFilter = e.target.value;
        render();
      };
    }
    const printStatsBtn = document.getElementById('btn-print-stats');
    if (printStatsBtn) {
      printStatsBtn.onclick = () => window.print();
    }
    const expStatsCsvBtn = document.getElementById('btn-export-stats-csv');
    if (expStatsCsvBtn) {
      expStatsCsvBtn.onclick = () => {
        const allSt = collectAllStudentRecords().filter((st) => {
          if (ui.teacherGradeFilter !== 'all' && st.grade !== ui.teacherGradeFilter) return false;
          if (ui.teacherClassFilter !== 'all' && st.className.toUpperCase() !== ui.teacherClassFilter.toUpperCase()) return false;
          const q = ui.teacherSearch.trim().toLowerCase();
          if (q) {
            return st.fullName.toLowerCase().includes(q) || st.className.toLowerCase().includes(q) || st.username.toLowerCase().includes(q);
          }
          return true;
        });
        const rows = [['Ho va ten', 'Tai khoan', 'Lop', 'Khoi', 'Bai da hoc', 'Luot lam bai', 'Diem cao nhat', 'Diem TB', 'Trang thai']];
        allSt.forEach((st) => {
          const best = st.quizHistory.length ? Math.max(...st.quizHistory.map((x) => Number(x.scoreTen) || 0)).toFixed(2) : '';
          const avg = st.quizHistory.length ? (st.quizHistory.reduce((s, x) => s + x.scoreTen, 0) / st.quizHistory.length).toFixed(2) : '';
          rows.push([
            st.fullName,
            st.username,
            st.className,
            getGradeLabel(st.grade),
            `${st.completedLessons.length}/${INDEX.stats.totalLessons}`,
            String(st.quizHistory.length),
            best,
            avg,
            st.quizHistory.length > 0 ? 'Da lam bai' : 'Chua lam bai',
          ]);
        });
        const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\r\n');
        const blob = new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `thong-ke-hoc-sinh-${new Date().toISOString().slice(0, 10)}.csv`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        showToast('Đã xuất file thống kê học sinh (.csv)!', 'success');
      };
    }
    const tSearch = document.getElementById('teacher-search-input');
    if (tSearch) {
      tSearch.oninput = (e) => {
        ui.teacherSearch = e.target.value;
        render();
        const restored = document.getElementById('teacher-search-input');
        if (restored) {
          restored.focus();
          restored.setSelectionRange(ui.teacherSearch.length, ui.teacherSearch.length);
        }
      };
    }

    const tImportBtn = document.getElementById('btn-teacher-import');
    const tImportInput = document.getElementById('teacher-import-input');
    if (tImportBtn && tImportInput) {
      tImportBtn.onclick = () => tImportInput.click();
      tImportInput.onchange = (e) => {
        const files = Array.from(e.target.files || []);
        if (!files.length) return;
        let importedCount = 0;
        let done = 0;
        for (const file of files) {
          const reader = new FileReader();
          reader.onload = () => {
            try {
              const p = JSON.parse(String(reader.result || ''));
              if (Array.isArray(p.quizHistory)) {
                const info = p.studentInfo || {};
                teacherImports.unshift({
                  id: `imp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                  fullName: info.fullName || file.name.replace(/\.json$/i, ''),
                  username: info.username || 'file-json',
                  className: info.className || '—',
                  grade: info.grade || 'lop-11',
                  completedLessons: Array.isArray(p.completedLessons) ? p.completedLessons : [],
                  masteredCards: Array.isArray(p.masteredCards) ? p.masteredCards : [],
                  quizHistory: p.quizHistory,
                  importedAt: new Date().toISOString(),
                });
                importedCount++;
              }
            } catch {
              // Skip invalid file
            }
            done++;
            if (done === files.length) {
              saveTeacherImports();
              ui.teacherMsg = importedCount
                ? { ok: true, text: `Đã nhập thành công ${importedCount} báo cáo học sinh vào bảng điểm!` }
                : { ok: false, text: 'Không có tệp báo cáo JSON hợp lệ nào được nhập.' };
              render();
            }
          };
          reader.readAsText(file);
        }
      };
    }

    const csvBtn = document.getElementById('btn-export-csv');
    if (csvBtn) {
      csvBtn.onclick = () => {
        const rows = [['Ho va ten', 'Lop', 'Khoi', 'Bai da hoc', 'Luot thi', 'Diem TB', 'Nguon']];
        const filtered = collectAllStudentRecords().filter((st) => {
          if (ui.teacherGradeFilter !== 'all' && st.grade !== ui.teacherGradeFilter) return false;
          if (ui.teacherClassFilter !== 'all' && st.className.toUpperCase() !== ui.teacherClassFilter.toUpperCase()) return false;
          const q = ui.teacherSearch.trim().toLowerCase();
          if (q) {
            return (
              st.fullName.toLowerCase().includes(q) ||
              st.className.toLowerCase().includes(q) ||
              st.username.toLowerCase().includes(q)
            );
          }
          return true;
        });
        for (const st of filtered) {
          const avg = st.quizHistory.length
            ? (st.quizHistory.reduce((s, x) => s + x.scoreTen, 0) / st.quizHistory.length).toFixed(2)
            : '';
          rows.push([
            st.fullName,
            st.className,
            getGradeLabel(st.grade),
            `${st.completedLessons.length}/${INDEX.stats.totalLessons}`,
            String(st.quizHistory.length),
            avg,
            st.source,
          ]);
        }
        const csv =
          '\uFEFF' +
          rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\r\n');
        const suffix = ui.teacherClassFilter !== 'all' ? ui.teacherClassFilter : ui.teacherGradeFilter;
        triggerDownload(`bang-diem-${slugifyHeading(suffix)}-${new Date().toISOString().slice(0, 10)}.csv`, csv, 'text/csv;charset=utf-8');
        ui.teacherMsg = { ok: true, text: `Đã xuất bảng điểm Excel (.csv) gồm ${filtered.length} học sinh!` };
        render();
      };
    }

    // Grade & Class Manager bindings
    const cmGradeSel = document.getElementById('cm-grade-select');
    if (cmGradeSel) cmGradeSel.onchange = (e) => { ui.classMgrGradeId = e.target.value; };

    const addClassesForm = document.getElementById('form-add-classes');
    if (addClassesForm) {
      addClassesForm.onsubmit = (e) => {
        e.preventDefault();
        const gid = document.getElementById('cm-grade-select').value;
        const raw = document.getElementById('cm-classes-input').value;
        const gradeObj = schoolClasses.find((g) => g.id === gid);
        if (!gradeObj) return;
        const tokens = raw
          .split(/[,;\n]+/)
          .map((s) => s.trim().toUpperCase())
          .filter(Boolean);
        let added = 0;
        for (const t of tokens) {
          if (!gradeObj.classes.includes(t)) {
            gradeObj.classes.push(t);
            added++;
          }
        }
        gradeObj.classes = naturalSortClasses(gradeObj.classes);
        ui.classMgrGradeId = gid;
        saveSchoolClasses();
        ui.teacherMsg = added
          ? { ok: true, text: `Đã thêm ${added} lớp mới vào ${gradeObj.name}!` }
          : { ok: false, text: 'Các lớp bạn nhập đã có sẵn trong khối này.' };
        render();
      };
    }

    const rangeClassesForm = document.getElementById('form-range-classes');
    if (rangeClassesForm) {
      rangeClassesForm.onsubmit = (e) => {
        e.preventDefault();
        const gid = document.getElementById('cm-range-grade').value;
        const prefix = document.getElementById('cm-range-prefix').value.trim().toUpperCase();
        const fromN = Number(document.getElementById('cm-range-from').value);
        const toN = Number(document.getElementById('cm-range-to').value);
        const gradeObj = schoolClasses.find((g) => g.id === gid);
        if (!gradeObj || !prefix || Number.isNaN(fromN) || Number.isNaN(toN) || toN < fromN) {
          ui.teacherMsg = { ok: false, text: 'Vui lòng nhập dải số hợp lệ (Từ số ≤ Đến số).' };
          render();
          return;
        }
        let added = 0;
        for (let n = fromN; n <= Math.min(toN, fromN + 50); n++) {
          const cls = `${prefix}${n}`;
          if (!gradeObj.classes.includes(cls)) {
            gradeObj.classes.push(cls);
            added++;
          }
        }
        gradeObj.classes = naturalSortClasses(gradeObj.classes);
        ui.classMgrGradeId = gid;
        saveSchoolClasses();
        ui.teacherMsg = { ok: true, text: `Đã tạo nhanh ${added} lớp mới trong ${gradeObj.name}!` };
        render();
      };
    }

    const addGradeForm = document.getElementById('form-add-grade');
    if (addGradeForm) {
      addGradeForm.onsubmit = (e) => {
        e.preventDefault();
        const name = document.getElementById('cm-new-grade-name').value.trim();
        if (!name) return;
        const baseId = slugifyHeading(name) || `khoi-${Date.now()}`;
        const id = schoolClasses.some((g) => g.id === baseId) ? `${baseId}-${Date.now().toString().slice(-3)}` : baseId;
        schoolClasses.push({ id, name, isSystem: false, classes: [] });
        ui.classMgrGradeId = id;
        saveSchoolClasses();
        ui.teacherMsg = { ok: true, text: `Đã tạo mới khối "${name}"!` };
        render();
      };
    }

    ROOT.querySelectorAll('[data-del-grade]').forEach((el) => {
      el.onclick = () => {
        const gid = el.getAttribute('data-del-grade');
        const g = schoolClasses.find((x) => x.id === gid);
        if (!g || g.isSystem) return;
        if (window.confirm(`Xóa khối "${g.name}" và toàn bộ danh sách lớp trong khối này?`)) {
          schoolClasses = schoolClasses.filter((x) => x.id !== gid);
          saveSchoolClasses();
          ui.teacherMsg = { ok: true, text: `Đã xóa khối "${g.name}".` };
          render();
        }
      };
    });

    ROOT.querySelectorAll('[data-del-class]').forEach((el) => {
      el.onclick = () => {
        const gid = el.getAttribute('data-del-class-grade');
        const cls = el.getAttribute('data-del-class');
        const g = schoolClasses.find((x) => x.id === gid);
        if (!g) return;
        g.classes = g.classes.filter((c) => c !== cls);
        saveSchoolClasses();
        ui.teacherMsg = { ok: true, text: `Đã xóa lớp ${cls} khỏi ${g.name}.` };
        render();
      };
    });

    ROOT.querySelectorAll('[data-jump-class]').forEach((el) => {
      el.onclick = () => {
        ui.teacherGradeFilter = el.getAttribute('data-jump-class-grade');
        ui.teacherClassFilter = el.getAttribute('data-jump-class');
        ui.teacherTab = 'grades';
        ui.teacherMsg = null;
        render();
      };
    });

    const expClassesBtn = document.getElementById('btn-export-classes');
    if (expClassesBtn) {
      expClassesBtn.onclick = () => {
        triggerDownload(
          `danh-sach-khoi-lop-${new Date().toISOString().slice(0, 10)}.json`,
          JSON.stringify(schoolClasses, null, 2),
          'application/json',
        );
        ui.teacherMsg = { ok: true, text: 'Đã xuất danh sách Khối & Lớp (.json).' };
        render();
      };
    }

    const impClassesBtn = document.getElementById('btn-import-classes');
    const impClassesInput = document.getElementById('import-classes-input');
    if (impClassesBtn && impClassesInput) {
      impClassesBtn.onclick = () => impClassesInput.click();
      impClassesInput.onchange = (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          try {
            const parsed = JSON.parse(String(reader.result || ''));
            if (!Array.isArray(parsed) || !parsed.length) throw new Error('invalid');
            schoolClasses = parsed.map((g) => ({
              id: String(g.id),
              name: String(g.name),
              isSystem: Boolean(g.isSystem),
              classes: naturalSortClasses(Array.isArray(g.classes) ? g.classes.map((c) => String(c).trim().toUpperCase()).filter(Boolean) : []),
            }));
            saveSchoolClasses();
            ui.teacherMsg = { ok: true, text: `Đã nhập thành công ${schoolClasses.length} khối!` };
          } catch {
            ui.teacherMsg = { ok: false, text: 'Tệp danh sách Khối/Lớp không đúng định dạng JSON.' };
          }
          render();
        };
        reader.readAsText(file);
      };
    }

    // Bulk student accounts creation
    const bulkGradeEl = document.getElementById('bulk-grade');
    if (bulkGradeEl) {
      bulkGradeEl.onchange = (e) => {
        ui.bulkAccGradeId = e.target.value;
        const list = getClassesForGrade(ui.bulkAccGradeId);
        ui.bulkAccClass = list[0] || '';
        render();
      };
    }
    const bulkClassSel = document.getElementById('bulk-class-select');
    if (bulkClassSel) {
      bulkClassSel.onchange = (e) => { ui.bulkAccClass = e.target.value; };
    }

    // Import student list from file (CSV / TXT / JSON / XLSX)
    const defPwdEl = document.getElementById('import-default-pwd');
    if (defPwdEl) defPwdEl.oninput = (e) => { ui.importDefaultPwd = e.target.value; };

    const dlTplBtn = document.getElementById('btn-dl-student-template');
    if (dlTplBtn) {
      dlTplBtn.onclick = () => {
        const sampleCsv =
          '\uFEFF' +
          [
            ['STT', 'Họ và tên', 'Lớp', 'Khối', 'Tên đăng nhập', 'Mật khẩu'],
            ['1', 'Nguyễn Văn An', '11A13', 'Khối 11', '', ''],
            ['2', 'Trần Thị Bình', '11A13', 'Khối 11', '', ''],
            ['3', 'Lê Hoàng Cường', '10A1', 'Khối 10', 'cuong10a1', '123456'],
          ]
            .map((r) => r.map((v) => `"${v}"`).join(','))
            .join('\r\n');
        triggerDownload('mau-danh-sach-hoc-sinh.csv', sampleCsv, 'text/csv;charset=utf-8');
      };
    }

    const impStuBtn = document.getElementById('btn-import-students-file');
    const impStuInput = document.getElementById('import-students-file-input');
    if (impStuBtn && impStuInput) {
      impStuBtn.onclick = () => impStuInput.click();
      impStuInput.onchange = (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const gid = (document.getElementById('bulk-grade') || {}).value || ui.bulkAccGradeId;
        const clsSel = document.getElementById('bulk-class-select');
        const clsInp = document.getElementById('bulk-class-input');
        const defClass = (clsSel ? clsSel.value : clsInp ? clsInp.value : '').trim().toUpperCase();
        const defPwd = (ui.importDefaultPwd || '123456').trim() || '123456';
        const defaults = { grade: gid, className: defClass, password: defPwd };
        const ext = file.name.split('.').pop().toLowerCase();

        const finalizeRows = (rows) => {
          const items = buildStudentImportPreview(rows, defaults);
          if (!items.length) {
            ui.importPreview = null;
            ui.teacherMsg = { ok: false, text: `Không đọc được dòng học sinh hợp lệ nào trong tệp "${file.name}".` };
          } else {
            ui.importPreview = { fileName: file.name, items };
            ui.teacherMsg = { ok: true, text: `Đã đọc ${items.length} học sinh từ "${file.name}". Vui lòng kiểm tra bảng xem trước và bấm Xác nhận nhập.` };
          }
          render();
        };

        if (ext === 'xlsx' || ext === 'xls') {
          if (!window.XLSX) {
            ui.teacherMsg = {
              ok: false,
              text: 'Trình duyệt đang offline nên chưa tải được bộ đọc .xlsx. Vui lòng lưu file Excel dưới dạng CSV UTF-8 (.csv) rồi nhập lại (hỗ trợ 100% offline)!',
            };
            render();
            return;
          }
          const reader = new FileReader();
          reader.onload = () => {
            try {
              const wb = window.XLSX.read(new Uint8Array(reader.result), { type: 'array' });
              const firstSheet = wb.Sheets[wb.SheetNames[0]];
              const rows = window.XLSX.utils.sheet_to_json(firstSheet, { header: 1, defval: '' });
              finalizeRows(rows);
            } catch {
              ui.teacherMsg = { ok: false, text: 'Không thể đọc tệp Excel này. Hãy thử lưu lại dạng .csv UTF-8.' };
              render();
            }
          };
          reader.readAsArrayBuffer(file);
        } else {
          const reader = new FileReader();
          reader.onload = () => {
            try {
              const text = String(reader.result || '');
              if (ext === 'json') {
                const parsed = JSON.parse(text);
                const arr = Array.isArray(parsed) ? parsed : Array.isArray(parsed.students) ? parsed.students : [];
                finalizeRows(arr);
              } else {
                finalizeRows(parseDelimitedRows(text));
              }
            } catch {
              ui.teacherMsg = { ok: false, text: 'Lỗi định dạng tệp. Vui lòng kiểm tra lại file CSV/TXT/JSON.' };
              render();
            }
          };
          reader.readAsText(file, 'UTF-8');
        }
      };
    }

    const confirmImpBtn = document.getElementById('btn-confirm-student-import');
    if (confirmImpBtn) {
      confirmImpBtn.onclick = () => {
        if (!ui.importPreview || !ui.importPreview.items.length) return;
        let added = 0;
        for (const it of ui.importPreview.items) {
          ensureClassRegistered(it.grade, it.className);
          auth.users.push({
            id: `hs-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            role: 'student',
            username: it.username,
            passwordHash: hashPassword(it.password),
            fullName: it.fullName,
            grade: it.grade,
            className: it.className,
            createdAt: new Date().toISOString(),
          });
          added++;
        }
        saveSchoolClasses();
        saveAuth();
        const fname = ui.importPreview.fileName;
        ui.importPreview = null;
        ui.teacherMsg = { ok: true, text: `Đã nhập thành công ${added} học sinh từ tệp "${fname}" và tự động cập nhật danh sách Lớp!` };
        render();
      };
    }

    const cancelImpBtn = document.getElementById('btn-cancel-student-import');
    if (cancelImpBtn) {
      cancelImpBtn.onclick = () => {
        ui.importPreview = null;
        ui.teacherMsg = null;
        render();
      };
    }

    const expStuAccBtn = document.getElementById('btn-export-student-accounts');
    if (expStuAccBtn) {
      expStuAccBtn.onclick = () => {
        const students = auth.users.filter((u) => u.role === 'student');
        const rows = [['STT', 'Họ và tên', 'Lớp', 'Khối', 'Tên đăng nhập']];
        students.forEach((u, i) => {
          rows.push([String(i + 1), u.fullName, u.className || '', getGradeLabel(u.grade), u.username]);
        });
        const csv = '\uFEFF' + rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\r\n');
        triggerDownload(`tai-khoan-hoc-sinh-${new Date().toISOString().slice(0, 10)}.csv`, csv, 'text/csv;charset=utf-8');
        ui.teacherMsg = { ok: true, text: `Đã xuất danh sách ${students.length} tài khoản học sinh (.csv)!` };
        render();
      };
    }

    const bulkForm = document.getElementById('form-bulk-students');
    if (bulkForm) {
      bulkForm.onsubmit = (e) => {
        e.preventDefault();
        const gid = document.getElementById('bulk-grade').value;
        const clsSel = document.getElementById('bulk-class-select');
        const clsInp = document.getElementById('bulk-class-input');
        const className = (clsSel ? clsSel.value : clsInp ? clsInp.value : '').trim().toUpperCase();
        const defPwd = (ui.importDefaultPwd || '123456').trim() || '123456';
        const names = document
          .getElementById('bulk-names')
          .value.split(/\r?\n/)
          .map((s) => s.trim())
          .filter(Boolean);
        if (!className || !names.length) return;

        ensureClassRegistered(gid, className);
        let created = 0;
        const pwdHash = hashPassword(defPwd);
        for (const fullName of names) {
          const base = `${slugifyHeading(fullName).replace(/-/g, '')}_${slugifyHeading(className).replace(/-/g, '')}` || `hs_${Date.now()}`;
          let username = base;
          let idx = 2;
          while (auth.users.some((u) => u.username.toLowerCase() === username.toLowerCase())) {
            username = `${base}${idx++}`;
          }
          auth.users.push({
            id: `hs-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            role: 'student',
            username,
            passwordHash: pwdHash,
            fullName,
            grade: gid,
            className,
            createdAt: new Date().toISOString(),
          });
          created++;
        }
        saveSchoolClasses();
        saveAuth();
        ui.teacherMsg = {
          ok: true,
          text: `Đã tạo thành công ${created} tài khoản học sinh lớp ${className} (mật khẩu mặc định: ${defPwd})!`,
        };
        render();
      };
    }

    const draftTitleEl = document.getElementById('draft-title');
    if (draftTitleEl) draftTitleEl.oninput = (e) => { ui.draftTitle = e.target.value; };
    const draftTypeEl = document.getElementById('draft-type');
    if (draftTypeEl) {
      draftTypeEl.onchange = (e) => {
        ui.draftType = e.target.value;
        render();
      };
    }

    const addQForm = document.getElementById('form-add-question');
    if (addQForm) {
      addQForm.onsubmit = (e) => {
        e.preventDefault();
        const prompt = document.getElementById('dq-prompt').value.trim();
        const explanation = (document.getElementById('dq-exp').value || '').trim();
        const id = `q-${ui.draftQuestions.length + 1}`;
        let qObj;
        if (ui.draftType === 'single_choice') {
          qObj = {
            id,
            type: 'single_choice',
            level: 'thong_hieu',
            prompt,
            options: [0, 1, 2, 3].map((k) => document.getElementById(`dq-opt${k}`).value.trim()),
            answerIndex: Number(document.getElementById('dq-ans').value),
            explanation,
          };
        } else if (ui.draftType === 'true_false') {
          qObj = {
            id,
            type: 'true_false',
            level: 'thong_hieu',
            prompt,
            statements: ['a', 'b', 'c', 'd'].map((l) => ({
              label: l,
              text: document.getElementById(`dq-tf-${l}`).value.trim(),
              isTrue: document.getElementById(`dq-tfv-${l}`).value === 'true',
            })),
            explanation,
          };
        } else {
          const accepted = document
            .getElementById('dq-sa')
            .value.split(';')
            .map((s) => s.trim())
            .filter(Boolean);
          qObj = {
            id,
            type: 'short_answer',
            level: 'van_dung',
            prompt,
            acceptedAnswers: accepted,
            tolerance: 0.01,
            explanation,
          };
        }
        ui.draftQuestions.push(qObj);
        ui.teacherMsg = { ok: true, text: `Đã thêm câu hỏi thứ ${ui.draftQuestions.length} vào bản nháp.` };
        render();
      };
    }

    ROOT.querySelectorAll('[data-del-draft]').forEach((el) => {
      el.onclick = () => {
        ui.draftQuestions.splice(Number(el.getAttribute('data-del-draft')), 1);
        render();
      };
    });
    const clearDraft = document.getElementById('btn-clear-draft');
    if (clearDraft) clearDraft.onclick = () => { ui.draftQuestions = []; render(); };

    const dlQuiz = document.getElementById('btn-dl-quiz');
    if (dlQuiz) {
      dlQuiz.onclick = () => {
        const slug = slugifyHeading(ui.draftTitle) || 'bai-moi';
        triggerDownload(
          `${slug}.quiz.json`,
          JSON.stringify({ title: ui.draftTitle, questions: ui.draftQuestions }, null, 2) + '\n',
          'application/json',
        );
      };
    }
    const dlExam = document.getElementById('btn-dl-exam');
    if (dlExam) {
      dlExam.onclick = () => {
        const slug = slugifyHeading(ui.draftTitle) || 'de-thi-moi';
        triggerDownload(
          `${slug}.exam.json`,
          JSON.stringify(
            {
              id: `${slug}-${Date.now()}`,
              title: ui.draftTitle,
              examType: 'Đề kiểm tra GV soạn',
              durationMinutes: 45,
              description: 'Đề kiểm tra chuẩn CT 2018 do giáo viên biên soạn.',
              tags: ['ct2018', 'kntt'],
              questions: ui.draftQuestions,
            },
            null,
            2,
          ) + '\n',
          'application/json',
        );
      };
    }

    ROOT.querySelectorAll('[data-del-user]').forEach((el) => {
      el.onclick = () => {
        const uid = el.getAttribute('data-del-user');
        if (window.confirm('Xóa tài khoản này khỏi danh sách trên máy?')) {
          auth.users = auth.users.filter((u) => u.id !== uid);
          saveAuth();
          render();
        }
      };
    });

    // Global Search
    const searchInput = document.getElementById('global-search');
    if (searchInput) {
      searchInput.onfocus = () => {
        if (!ui.searchOpen) {
          ui.searchOpen = true;
          updateSearchDropdown();
        }
      };
      searchInput.oninput = (e) => {
        ui.searchQuery = e.target.value;
        ui.searchOpen = true;
        updateSearchDropdown();
      };
      searchInput.onblur = () => {
        setTimeout(() => {
          ui.searchOpen = false;
          updateSearchDropdown();
        }, 180);
      };
    }
    const clearSearch = document.getElementById('btn-clear-search');
    if (clearSearch) {
      clearSearch.onclick = () => {
        ui.searchQuery = '';
        ui.searchOpen = false;
        render();
      };
    }

    const onlyContent = document.getElementById('toggle-only-content');
    if (onlyContent) {
      onlyContent.onchange = (e) => {
        ui.onlyWithContent = e.target.checked;
        render();
      };
    }

    ROOT.querySelectorAll('[data-nav]').forEach((el) => {
      el.onmousedown = () => {
        const dest = el.getAttribute('data-nav');
        if (el.classList.contains('search-hit')) ui.searchQuery = '';
        navigate(dest);
      };
      if (!el.classList.contains('search-hit')) {
        el.onclick = () => navigate(el.getAttribute('data-nav'));
      }
    });

    ROOT.querySelectorAll('[data-group]').forEach((el) => {
      el.onclick = () => {
        ui.selectedGroup = el.getAttribute('data-group');
        render();
      };
    });

    ROOT.querySelectorAll('[data-subj-tab]').forEach((el) => {
      el.onclick = () => {
        ui.subjectTab = el.getAttribute('data-subj-tab');
        render();
      };
    });

    ROOT.querySelectorAll('[data-lesson-tab]').forEach((el) => {
      el.onclick = () => {
        ui.lessonTab = el.getAttribute('data-lesson-tab');
        render();
      };
    });

    ROOT.querySelectorAll('[data-exam-grade]').forEach((el) => {
      el.onclick = () => {
        ui.examGradeFilter = el.getAttribute('data-exam-grade');
        render();
      };
    });

    ROOT.querySelectorAll('[data-toggle-done]').forEach((el) => {
      el.onclick = () => {
        const id = el.getAttribute('data-toggle-done');
        if (progress.completedLessons.includes(id)) {
          progress.completedLessons = progress.completedLessons.filter((x) => x !== id);
        } else {
          progress.completedLessons.push(id);
        }
        saveProgress();
        render();
      };
    });

    ROOT.querySelectorAll('[data-toggle-bookmark]').forEach((el) => {
      el.onclick = () => {
        const id = el.getAttribute('data-toggle-bookmark');
        if (progress.bookmarks.includes(id)) {
          progress.bookmarks = progress.bookmarks.filter((x) => x !== id);
        } else {
          progress.bookmarks.push(id);
        }
        saveProgress();
        render();
      };
    });

    ROOT.querySelectorAll('[data-scroll-id]').forEach((el) => {
      el.onclick = () => {
        const target = document.getElementById(el.getAttribute('data-scroll-id'));
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      };
    });

    ROOT.querySelectorAll('[data-scroll-q]').forEach((el) => {
      el.onclick = () => {
        const target = document.getElementById(`question-${el.getAttribute('data-scroll-q')}`);
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      };
    });

    // Print / PDF & Export Word (.doc)
    const printBtn = document.getElementById('btn-print-lesson') || document.getElementById('btn-print-quiz');
    if (printBtn) {
      printBtn.onclick = () => window.print();
    }
    const wordBtn = document.getElementById('btn-export-word-lesson') || document.getElementById('btn-export-word-quiz');
    if (wordBtn) {
      wordBtn.onclick = () => exportCurrentViewToWord();
    }

    // Quiz bindings
    ROOT.querySelectorAll('[data-sc-q]').forEach((el) => {
      el.onclick = () => {
        if (ui.quizSubmitted) return;
        ui.quizAnswers[el.getAttribute('data-sc-q')] = Number(el.getAttribute('data-sc-i'));
        render();
      };
    });

    ROOT.querySelectorAll('[data-tf-q]').forEach((el) => {
      el.onclick = () => {
        if (ui.quizSubmitted) return;
        const qId = el.getAttribute('data-tf-q');
        const lbl = el.getAttribute('data-tf-l');
        const val = el.getAttribute('data-tf-v') === 'true';
        const cur = ui.quizAnswers[qId] && typeof ui.quizAnswers[qId] === 'object' ? ui.quizAnswers[qId] : {};
        ui.quizAnswers[qId] = { ...cur, [lbl]: val };
        render();
      };
    });

    ROOT.querySelectorAll('[data-sa-q]').forEach((el) => {
      el.oninput = (e) => {
        ui.quizAnswers[el.getAttribute('data-sa-q')] = e.target.value;
      };
    });

    ROOT.querySelectorAll('[data-flag-q]').forEach((el) => {
      el.onclick = () => {
        const qId = el.getAttribute('data-flag-q');
        ui.quizFlagged[qId] = !ui.quizFlagged[qId];
        render();
      };
    });

    const submitBtn = document.getElementById('btn-submit-quiz');
    if (submitBtn) submitBtn.onclick = submitCurrentAssessment;

    const resetBtn = document.getElementById('btn-reset-quiz');
    if (resetBtn) {
      resetBtn.onclick = () => {
        ui.quizKey = null;
        render();
      };
    }

    // Flashcard bindings
    const fcScene = document.getElementById('fc-scene');
    if (fcScene) {
      fcScene.onclick = () => {
        ui.fcFlipped = !ui.fcFlipped;
        render();
      };
    }
    const fcHint = document.getElementById('fc-hint-btn');
    if (fcHint) {
      fcHint.onclick = (e) => {
        e.stopPropagation();
        ui.fcShowHint = !ui.fcShowHint;
        render();
      };
    }
    const fcPrev = document.getElementById('fc-prev-btn');
    if (fcPrev) {
      fcPrev.onclick = () => {
        ui.fcFlipped = false;
        ui.fcShowHint = false;
        ui.fcIndex = (ui.fcIndex - 1 + ui.fcDeck.length) % Math.max(1, ui.fcDeck.length);
        render();
      };
    }
    const fcNext = document.getElementById('fc-next-btn');
    if (fcNext) {
      fcNext.onclick = () => {
        ui.fcFlipped = false;
        ui.fcShowHint = false;
        ui.fcIndex = (ui.fcIndex + 1) % Math.max(1, ui.fcDeck.length);
        render();
      };
    }
    const fcFilter = document.getElementById('fc-filter-btn');
    if (fcFilter) {
      fcFilter.onclick = () => {
        ui.fcOnlyUnmastered = !ui.fcOnlyUnmastered;
        ui.fcIndex = 0;
        ui.fcFlipped = false;
        render();
      };
    }
    const fcShowAll = document.getElementById('fc-show-all-btn');
    if (fcShowAll) {
      fcShowAll.onclick = () => {
        ui.fcOnlyUnmastered = false;
        ui.fcIndex = 0;
        render();
      };
    }
    const fcShuffle = document.getElementById('fc-shuffle-btn');
    if (fcShuffle) {
      fcShuffle.onclick = () => {
        for (let i = ui.fcDeck.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [ui.fcDeck[i], ui.fcDeck[j]] = [ui.fcDeck[j], ui.fcDeck[i]];
        }
        ui.fcIndex = 0;
        ui.fcFlipped = false;
        ui.fcShowHint = false;
        render();
      };
    }
    ROOT.querySelectorAll('[data-fc-mark]').forEach((el) => {
      el.onclick = () => {
        const key = el.getAttribute('data-fc-key');
        const mastered = el.getAttribute('data-fc-mark') === 'true';
        if (mastered && !progress.masteredCards.includes(key)) {
          progress.masteredCards.push(key);
        } else if (!mastered) {
          progress.masteredCards = progress.masteredCards.filter((k) => k !== key);
        }
        saveProgress();
        ui.fcFlipped = false;
        ui.fcShowHint = false;
        ui.fcIndex = (ui.fcIndex + 1) % Math.max(1, ui.fcDeck.length);
        render();
      };
    });

    // Progress Export / Import / Reset
    const exportBtn = document.getElementById('btn-export-json');
    if (exportBtn) {
      exportBtn.onclick = () => {
        const user = getCurrentUser();
        const payload = {
          studentInfo: user
            ? {
                fullName: user.fullName,
                username: user.username,
                className: user.className || '',
                grade: user.grade || 'lop-11',
                role: user.role,
              }
            : { fullName: 'Học sinh (Khách)', username: 'guest', className: '', grade: 'lop-11', role: 'student' },
          ...progress,
          exportedAt: new Date().toISOString(),
        };
        const fileTag = user ? slugifyHeading(`${user.className || ''}-${user.fullName}`) : 'khach';
        triggerDownload(
          `bao-cao-hoc-tap-${fileTag}-${new Date().toISOString().slice(0, 10)}.json`,
          JSON.stringify(payload, null, 2),
          'application/json',
        );
        ui.statusMsg = { ok: true, text: 'Đã tải xuống tệp báo cáo tiến độ học tập JSON.' };
        render();
      };
    }
    const importTrigger = document.getElementById('btn-import-trigger');
    const importInput = document.getElementById('import-json-input');
    if (importTrigger && importInput) {
      importTrigger.onclick = () => importInput.click();
      importInput.onchange = (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          try {
            const parsed = JSON.parse(String(reader.result || ''));
            if (!Array.isArray(parsed.completedLessons) || !Array.isArray(parsed.quizHistory)) {
              throw new Error('invalid');
            }
            progress = {
              completedLessons: parsed.completedLessons,
              bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : [],
              masteredCards: Array.isArray(parsed.masteredCards) ? parsed.masteredCards : [],
              quizHistory: parsed.quizHistory,
            };
            saveProgress();
            ui.statusMsg = { ok: true, text: 'Khôi phục dữ liệu tiến độ thành công!' };
          } catch {
            ui.statusMsg = { ok: false, text: 'Tệp JSON không hợp lệ.' };
          }
          render();
        };
        reader.readAsText(file);
      };
    }
    const clearBtn = document.getElementById('btn-clear-progress');
    if (clearBtn) {
      clearBtn.onclick = () => {
        if (window.confirm('Bạn có chắc muốn xóa toàn bộ tiến độ học tập của tài khoản này?')) {
          progress = {
            completedLessons: [],
            bookmarks: [],
            masteredCards: [],
            quizHistory: [],
          };
          saveProgress();
          ui.statusMsg = { ok: true, text: 'Đã đặt lại tiến độ học tập.' };
          render();
        }
      };
    }
  }

  function updateSearchDropdown() {
    const box = document.querySelector('.search-box');
    if (!box) return;
    const old = box.querySelector('.search-dropdown');
    if (old) old.remove();
    const html = renderSearchResults();
    if (html) {
      box.insertAdjacentHTML('beforeend', html);
      box.querySelectorAll('[data-nav]').forEach((el) => {
        el.onmousedown = () => {
          ui.searchQuery = '';
          navigate(el.getAttribute('data-nav'));
        };
      });
    }
  }

  window.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') return;
    const route = parseRoute();
    if (route.page === 'lesson' && ui.lessonTab === 'flashcards' && ui.fcDeck.length > 0) {
      if (e.code === 'Space') {
        e.preventDefault();
        ui.fcFlipped = !ui.fcFlipped;
        render();
      } else if (e.code === 'ArrowRight') {
        ui.fcFlipped = false;
        ui.fcShowHint = false;
        ui.fcIndex = (ui.fcIndex + 1) % ui.fcDeck.length;
        render();
      } else if (e.code === 'ArrowLeft') {
        ui.fcFlipped = false;
        ui.fcShowHint = false;
        ui.fcIndex = (ui.fcIndex - 1 + ui.fcDeck.length) % ui.fcDeck.length;
        render();
      }
    }
  });

  window.addEventListener('hashchange', () => {
    const curHash = window.location.hash || '#/';
    if (isGoingBack) {
      isGoingBack = false;
    } else if (navHistory[navHistory.length - 1] !== curHash) {
      navHistory.push(curHash);
    }
    clearExamTimer();
    ui.subjectTab = 'chapters';
    ui.lessonTab = ui.pendingLessonTab || 'theory';
    ui.pendingLessonTab = null;
    ui.statusMsg = null;
    ui.authMsg = null;
    ui.teacherMsg = null;
    ui.quizKey = null;
    ui.fcKey = null;
    render();
    window.scrollTo({ top: 0, behavior: 'instant' });
  });

  window.addEventListener('load', () => {
    if (window.katex) render();
  });

  render();
})();
