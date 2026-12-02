"""Admin dashboard: «إجمالي الطلاب» (every teacher's class lists added up) instead of «حصة هذا الشهر».
Each teacher's count is refreshed whenever he starts a class."""


def apply(s, rep):
    s = rep(s, "newSession: async () => (await RT.api('session', { lang: LANG })).code",
            "newSession: async () => { let stu; try { const c = await DB.get(BANK() + '/classes'); stu = Object.values(c || {}).reduce((n, x) => n + (Array.isArray(x && x.names) ? x.names.length : 0), 0) } catch (e) {} return (await RT.api('session', { lang: LANG, stu })).code }")
    s = rep(s, "[(stats.months || {})[mon] || 0, 'حصة هذا الشهر']",
            "[Object.values(list).reduce((n, t) => n + (+(t && t.students) || 0), 0), 'إجمالي الطلاب']")
    return s
