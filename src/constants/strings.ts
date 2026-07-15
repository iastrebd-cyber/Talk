// All user-facing UI strings live here so i18n can be added later without hunting through screens.
export const strings = {
  appName: 'Talk',

  auth: {
    welcomeTitle: 'Welcome to Talk',
    welcomeSubtitle: 'Sign in with your school email to continue',
    emailPlaceholder: 'Email address',
    sendCode: 'Send Code',
    codeTitle: 'Check your email',
    codeSubtitle: 'We sent a 6-digit code to',
    codePlaceholder: '6-digit code',
    verify: 'Verify',
    resend: 'Resend code',
    resendIn: (s: number) => `Resend code in ${s}s`,
    invalidEmail: 'Please enter a valid email address.',
    invalidCode: 'Please enter the 6-digit code from the email.',
  },

  pending: {
    title: 'Almost there!',
    message:
      'Your account is not linked to a class group yet. Please contact your school so an administrator can activate your access.',
    refresh: 'Check again',
    signOut: 'Sign Out',
  },

  dashboard: {
    title: 'Dashboard',
    greeting: (name: string) => `Hi, ${name}!`,
    yourGroup: 'Your Group',
    level: 'Level',
    attendanceRate: 'Attendance Rate',
    absencesThisMonth: 'Absences This Month',
    classesTotal: 'Classes Recorded',
    recent: 'Recent Classes',
    noAttendance: 'No attendance records yet. They will appear here after your first class.',
  },

  promo: {
    title: 'Promotions',
    empty: 'No active promotions right now. Check back soon!',
    code: 'Code',
  },

  profile: {
    title: 'Profile',
    fullName: 'Full Name',
    email: 'Email',
    level: 'Level',
    group: 'Group',
    history: 'Attendance History',
    noHistory: 'No attendance records yet.',
    signOut: 'Sign Out',
  },

  calendar: {
    title: 'Year Schedule',
    legendWeekend: 'Weekend',
    legendHoliday: 'Federal holiday',
    close: 'Close',
  },

  admin: {
    title: 'Admin',
    students: 'Students',
    markAttendance: 'Mark Attendance',
    invite: 'Invite Student',
    inviteEmail: 'Student email',
    inviteName: 'Full name',
    inviteLevel: 'Level (e.g. A2)',
    inviteGroup: 'Group',
    inviteSend: 'Create Invite',
    inviteSuccess: 'Invite created. The student can now sign in with this email.',
    pendingInvites: 'Pending Invites',
    noStudents: 'No students yet. Invite the first one!',
    selectGroup: 'Group',
    date: 'Date',
    save: 'Save Attendance',
    saved: 'Attendance saved.',
    studentDetail: 'Student',
    summary: 'Summary',
    error: 'Something went wrong. Please try again.',
  },

  common: {
    loading: 'Loading…',
    error: 'Something went wrong. Please try again.',
    retry: 'Retry',
  },

  status: {
    present: 'Present',
    absent: 'Absent',
    late: 'Late',
    excused: 'Excused',
  },
};
