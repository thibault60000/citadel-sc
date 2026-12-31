// marks the pieces of the bug report, so its inspector and its pictures leave them out
export const UI = 'data-bug-ui'

// opens and closes the panel from anywhere (bug-report.tsx listens)
export const BUG_REPORT = 'bug-report'
export const openBugReport = () => window.dispatchEvent(new Event(BUG_REPORT))
