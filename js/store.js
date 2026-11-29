/* =========================================================
   store.js — The app's notebook.
   This is the ONLY file that reads and writes saved data.
   Today it saves into the browser (localStorage).
   Later we can change just this file to use a real server
   (like Firebase or Supabase) and the screens stay the same.
   ========================================================= */

const STORAGE_KEY = 'muad-lost-and-found-v1';

// Make a date name like "2026-11-20".
// daysAgo = 0 means today, 1 means yesterday, and so on.
function makeDateKey(daysAgo) {
  const date = new Date();
  date.setDate(date.getDate() - (daysAgo || 0));
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return date.getFullYear() + '-' + month + '-' + day;
}

// Make a new unique id, like "s-lq3x9a2b"
function newId(prefix) {
  return prefix + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

// What the notebook looks like when it is empty
function emptyData() {
  return {
    lang: 'ar',          // "ar" or "en"
    // Secret numbers (PINs). The admin sets them. The first admin PIN is 1234.
    pins: { admin: '1234', entry: '', exit: '' },
    parents: [],         // families: { id, nameAr, nameEn, pin }
    students: [],        // { id, nameAr, nameEn, className, avatar, parentId }
    customItems: [],     // { id, ar, en, colour, photo, icon }
    days: {},            // days["2026-11-20"]["studentId"]["itemId"] = record
    found: [],           // found items posted by teachers
    // The school's own data, typed in by the admin (the trusted source):
    subjects: [],        // { id, ar, en, icon, grams } grams = weight of that subject's books
    timetable: {},       // timetable["3A"][weekday 0-6] = [subjectId, ...]
    timetableUpdated: {},// timetableUpdated["3A"] = time it was last changed
    homework: [],        // { id, className, subjectId, kind: 'homework'|'test', due, textAr, textEn, time }
    bagGrams: 700,       // the empty bag
    measured: {},        // measured[date][studentId] = grams read on a real scale at home
  };
}

// A new item record for one day.
// null = not checked yet, true = confirmed, false = missing
// times = when each checkpoint was saved (to know when and where it was last seen)
function newRecord() {
  return { checkedIn: null, checkedOut: null, home: null, recovered: false, times: { declared: Date.now() } };
}

const Store = (function () {
  let firstVisit = false; // true when this device has never opened the app
  let data = load();

  // Read the notebook from the browser
  function load() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return Object.assign(emptyData(), JSON.parse(saved));
    } catch (error) {
      // If something goes wrong, we just start with an empty notebook
    }
    firstVisit = true;
    return emptyData();
  }

  // Write the notebook into the browser. Returns true if it worked.
  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      return true;
    } catch (error) {
      return false; // for example: the photo was too big
    }
  }

  const api = {
    // ----- Language -----
    getLang() { return data.lang; },
    setLang(lang) { data.lang = lang; save(); },

    // ----- Secret numbers (PINs) -----
    // role is "admin", "entry", "exit" or "parent" (then parentId says which family)
    getPin(role, parentId) {
      if (role === 'parent') {
        const family = this.getParent(parentId);
        return family ? (family.pin || '') : '';
      }
      return (data.pins && data.pins[role]) || '';
    },
    setPin(role, pin) {
      data.pins = Object.assign({ admin: '1234', entry: '', exit: '' }, data.pins);
      data.pins[role] = pin;
      save();
    },
    setParentPin(parentId, pin) {
      const family = this.getParent(parentId);
      if (family) { family.pin = pin; save(); }
    },
    // Is this the right PIN? An empty PIN never works.
    checkPin(role, parentId, pin) {
      const rightPin = this.getPin(role, parentId);
      return rightPin !== '' && rightPin === pin;
    },

    // ----- Families (parents) -----
    getParents() { return data.parents; },
    getParent(id) { return data.parents.find(p => p.id === id) || null; },
    addParent(info) {
      data.parents.push(Object.assign({ id: newId('p') }, info));
      return save();
    },
    // Removing a family keeps its children, but they have no family any more
    removeParent(id) {
      data.parents = data.parents.filter(p => p.id !== id);
      data.students.forEach(s => { if (s.parentId === id) s.parentId = null; });
      save();
    },
    getChildrenOf(parentId) { return data.students.filter(s => s.parentId === parentId); },
    // The child's own body weight (kg), only to check the 10% bag rule
    setStudentBodyKg(studentId, kg) {
      const student = data.students.find(s => s.id === studentId);
      if (student) { student.bodyKg = kg || null; save(); }
    },
    setStudentParent(studentId, parentId) {
      const student = data.students.find(s => s.id === studentId);
      if (student) { student.parentId = parentId || null; save(); }
    },

    // ----- Students -----
    getStudents() { return data.students; },
    getStudent(id) { return data.students.find(s => s.id === id) || null; },
    addStudent(info) {
      data.students.push(Object.assign({ id: newId('s') }, info));
      return save();
    },
    removeStudent(id) {
      data.students = data.students.filter(s => s.id !== id);
      Object.values(data.days).forEach(day => { delete day[id]; });
      data.found.forEach(f => { if (f.claimedBy === id) f.claimedBy = null; });
      save();
    },

    // ----- Custom items -----
    getCustomItems() { return data.customItems; },
    addCustomItem(info) {
      data.customItems.push(Object.assign({ id: newId('c'), icon: '🏷️' }, info));
      if (save()) return true;
      data.customItems.pop(); // undo if it could not be saved
      return false;
    },
    removeCustomItem(id) {
      data.customItems = data.customItems.filter(i => i.id !== id);
      save();
    },

    // ----- Days and checks -----
    getAllDays() { return data.days; },
    getDates() { return Object.keys(data.days).sort().reverse(); },
    getStudentDay(date, studentId) {
      return (data.days[date] && data.days[date][studentId]) || {};
    },

    // Morning: the parent says which items the child takes today
    declareItems(date, studentId, itemIds) {
      if (!data.days[date]) data.days[date] = {};
      const oldDay = data.days[date][studentId] || {};
      const newDay = {};
      itemIds.forEach(id => { newDay[id] = oldDay[id] || newRecord(); });
      data.days[date][studentId] = newDay;
      save();
    },

    // A checkpoint: results looks like { bag: true, jacket: false }
    saveCheck(date, studentId, step, results) {
      const day = data.days[date] && data.days[date][studentId];
      if (!day) return;
      const order = ['checkedIn', 'checkedOut', 'home'];
      Object.keys(results).forEach(itemId => {
        const record = day[itemId];
        if (!record) return;
        record[step] = results[itemId];
        record.times = Object.assign({}, record.times);
        record.times[step] = Date.now();
        // If an item is missing, the later steps cannot have happened
        if (results[itemId] === false) {
          order.slice(order.indexOf(step) + 1).forEach(later => { record[later] = null; delete record.times[later]; });
        }
        record.recovered = false;
      });
      save();
    },

    // A missing item turned up again
    markRecovered(date, studentId, itemId) {
      const record = this.getStudentDay(date, studentId)[itemId];
      if (record) {
        record.recovered = true;
        record.times = Object.assign({}, record.times, { recovered: Date.now() });
        save();
      }
    },

    // ----- Timetable, books and homework (typed in by the school admin) -----
    getSubjects() { return data.subjects; },
    getSubject(id) { return data.subjects.find(s => s.id === id) || null; },
    setSubjectGrams(id, grams) {
      const subject = this.getSubject(id);
      if (subject) { subject.grams = grams; save(); }
    },
    addSubject(info) {
      data.subjects.push(Object.assign({ id: newId('sub'), icon: '📘' }, info));
      save();
    },
    removeSubject(id) {
      data.subjects = data.subjects.filter(s => s.id !== id);
      Object.values(data.timetable).forEach(week => Object.keys(week).forEach(d => {
        week[d] = week[d].filter(x => x !== id);
      }));
      data.homework = data.homework.filter(h => h.subjectId !== id);
      save();
    },
    getBagGrams() { return data.bagGrams; },
    setBagGrams(grams) { data.bagGrams = grams; save(); },
    // Every class name the students have, like ["3A", "3B"]
    getClasses() {
      return Array.from(new Set(data.students.map(s => s.className).filter(Boolean))).sort();
    },
    getTimetable(className, weekday) {
      return ((data.timetable[className] || {})[weekday] || []).slice();
    },
    setTimetable(className, weekday, subjectIds) {
      if (!data.timetable[className]) data.timetable[className] = {};
      data.timetable[className][weekday] = subjectIds;
      data.timetableUpdated[className] = Date.now();
      save();
    },
    getTimetableUpdated(className) { return data.timetableUpdated[className] || 0; },
    getHomework() { return data.homework; },
    addHomework(info) {
      data.homework.push(Object.assign({ id: newId('h'), time: Date.now() }, info));
      save();
    },
    removeHomework(id) {
      data.homework = data.homework.filter(h => h.id !== id);
      save();
    },
    // A real reading from a scale at home (grams), or null to clear it
    getMeasured(date, studentId) { return (data.measured[date] || {})[studentId] || null; },
    setMeasured(date, studentId, grams) {
      if (!data.measured[date]) data.measured[date] = {};
      if (grams) data.measured[date][studentId] = grams;
      else delete data.measured[date][studentId];
      save();
    },

    // ----- Lost & Found posts -----
    getFound() { return data.found; },
    addFound(info) {
      data.found.unshift(Object.assign(
        { id: newId('f'), time: Date.now(), claimedBy: null, returned: false }, info));
      if (save()) return true;
      data.found.shift();
      return false;
    },
    claimFound(foundId, studentId) {
      const post = data.found.find(f => f.id === foundId);
      if (post) { post.claimedBy = studentId; save(); }
    },
    returnFound(foundId) {
      const post = data.found.find(f => f.id === foundId);
      if (post) { post.returned = true; save(); }
    },

    // ----- Demo data and reset -----
    loadDemo() {
      const lang = data.lang;
      data = emptyData();
      data.lang = lang;

      // Demo PINs (also written in README.md)
      data.pins = { admin: '1234', entry: '1111', exit: '2222' };

      // Three families. The Ahmed family has two children.
      data.parents = [
        { id: 'p1', nameAr: 'عائلة أحمد', nameEn: 'Ahmed family',  pin: '1001' },
        { id: 'p2', nameAr: 'عائلة خالد', nameEn: 'Khalid family', pin: '1002' },
        { id: 'p3', nameAr: 'عائلة سالم', nameEn: 'Salem family',  pin: '1003' },
      ];
      data.students = [
        { id: 's1', nameAr: 'سارة', nameEn: 'Sara',   className: '3A', avatar: '🦄', parentId: 'p1', bodyKg: 27 },
        { id: 's2', nameAr: 'عمر',  nameEn: 'Omar',   className: '3A', avatar: '🦁', parentId: 'p1', bodyKg: 30 },
        { id: 's3', nameAr: 'لينا', nameEn: 'Lina',   className: '3B', avatar: '🐼', parentId: 'p2' },
        { id: 's4', nameAr: 'يوسف', nameEn: 'Yousef', className: '3B', avatar: '🐸', parentId: 'p3' },
      ];
      data.customItems = [
        { id: 'c1', ar: 'قبعة الشمس', en: 'Sun hat', colour: '#fdd835', icon: '👒', photo: null },
      ];

      // R(entry, exit, home) makes one item record quickly
      // The times are made up for the demo: 6:50 packed, 7:10 entry, 12:30 exit, 13:15 home
      const at = (daysAgo, hour, minute) => {
        const d = new Date(); d.setDate(d.getDate() - daysAgo); d.setHours(hour, minute, 0, 0); return d.getTime();
      };
      let demoDay = 0;
      const R = (i, o, h) => {
        const times = { declared: at(demoDay, 6, 50) };
        if (i !== null) times.checkedIn = at(demoDay, 7, 10);
        if (o !== null) times.checkedOut = at(demoDay, 12, 30);
        if (h !== null) times.home = at(demoDay, 13, 15);
        return { checkedIn: i, checkedOut: o, home: h, recovered: false, times: times };
      };

      demoDay = 2;
      data.days[makeDateKey(2)] = {
        s1: { bag: R(true, true, true), bottle: R(true, true, true) },
        s2: { bag: R(true, true, true), glasses: R(true, true, true) },
        s3: { bag: R(true, true, true) },
        s4: { bag: R(true, true, true), lunchBox: R(true, true, true) },
      };
      demoDay = 1;
      data.days[makeDateKey(1)] = {
        s1: { bag: R(true, true, true), pencilCase: R(true, true, true), jacket: R(true, true, true) },
        s2: { bag: R(true, true, true), glasses: R(true, false, null), lunchBox: R(true, true, true) },
        s3: { bag: R(true, true, true), bottle: R(true, true, false) },
        s4: { bag: R(true, true, true), c1: R(true, true, true) },
      };
      demoDay = 0;
      data.days[makeDateKey(0)] = {
        // Sara: everything is home safely
        s1: { bag: R(true, true, true), pencilCase: R(true, true, true),
              bottle: R(true, true, true), lunchBox: R(true, true, true) },
        // Omar: left school, but his jacket is missing
        s2: { bag: R(true, true, null), jacket: R(true, false, null), bottle: R(true, true, null) },
        // Lina: arrived at school, not checked out yet
        s3: { bag: R(true, null, null), pencilCase: R(true, null, null), c1: R(true, null, null) },
        // Yousef: parent sent the list, teacher has not checked yet
        s4: { bag: R(null, null, null), lunchBox: R(null, null, null), cap: R(null, null, null) },
      };

      data.found = [
        { id: 'f1', time: Date.now() - 60 * 60 * 1000, photo: null, icon: '🥤', itemId: 'bottle',
          descAr: 'قارورة ماء زرقاء وُجدت في الملعب', descEn: 'Blue water bottle found in the playground',
          claimedBy: null, returned: false },
        { id: 'f2', time: Date.now() - 24 * 60 * 60 * 1000, photo: null, icon: '👓', itemId: 'glasses',
          descAr: 'نظارة في علبة حمراء', descEn: 'Glasses in a red case',
          claimedBy: 's2', returned: false },
        { id: 'f3', time: Date.now() - 20 * 60 * 1000, photo: null, icon: '🧥', itemId: 'jacket',
          descAr: 'جاكيت كحلي على كرسي في الفصل', descEn: 'Navy jacket on a chair in the classroom',
          claimedBy: null, returned: false },
      ];

      // School subjects and the weight of their books (grams), as weighed by the school
      data.subjects = [
        { id: 'quran',   ar: 'القرآن الكريم', en: 'Quran',          icon: '📗', grams: 350 },
        { id: 'arabic',  ar: 'لغتي',          en: 'Arabic',         icon: '📕', grams: 450 },
        { id: 'math',    ar: 'الرياضيات',     en: 'Maths',          icon: '📐', grams: 500 },
        { id: 'science', ar: 'العلوم',        en: 'Science',        icon: '🔬', grams: 420 },
        { id: 'english', ar: 'الإنجليزي',     en: 'English',        icon: '🔤', grams: 380 },
        { id: 'social',  ar: 'الدراسات الاجتماعية', en: 'Social studies', icon: '🌍', grams: 300 },
        { id: 'art',     ar: 'التربية الفنية', en: 'Art',           icon: '🎨', grams: 150 },
        { id: 'pe',      ar: 'التربية البدنية', en: 'PE',            icon: '⚽', grams: 0 },
      ];
      data.bagGrams = 700;
      // Sunday (0) to Thursday (4), the Saudi school week
      const week = {
        0: ['quran', 'arabic', 'math', 'science'],
        1: ['arabic', 'english', 'math', 'art'],
        2: ['quran', 'science', 'social', 'pe'],
        3: ['arabic', 'math', 'english', 'science'],
        4: ['quran', 'social', 'arabic', 'pe'],
      };
      data.timetable = { '3A': week, '3B': JSON.parse(JSON.stringify(week)) };
      data.timetable['3B'][1] = ['math', 'arabic', 'science', 'english'];
      data.timetableUpdated = { '3A': at(3, 9, 0), '3B': at(3, 9, 5) };
      data.homework = [
        { id: 'h1', className: '3A', subjectId: 'math', kind: 'homework', due: makeDateKey(-1),
          textAr: 'حل تمارين صفحة 42', textEn: 'Do the exercises on page 42', time: at(0, 11, 0) },
        { id: 'h2', className: '3A', subjectId: 'science', kind: 'test', due: makeDateKey(-3),
          textAr: 'اختبار قصير: الوحدة الثانية', textEn: 'Short test: unit 2', time: at(1, 10, 0) },
        { id: 'h3', className: '3B', subjectId: 'english', kind: 'homework', due: makeDateKey(-1),
          textAr: 'اكتب 5 كلمات جديدة', textEn: 'Write 5 new words', time: at(0, 10, 30) },
      ];
      save();
    },

    resetAll() {
      const lang = data.lang; // keep the language the user chose
      data = emptyData();
      data.lang = lang;
      save();
    },
  };

  // The very first time the app opens on a device, fill it with demo data,
  // so it is ready to try straight away. (After "Reset all data" it stays empty.)
  if (firstVisit) api.loadDemo();

  return api;
})();
