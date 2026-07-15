export type RootStackParamList = {
  EnterEmail: undefined;
  VerifyOtp: { email: string };
  PendingAccess: undefined;
  Main: undefined;
  YearCalendar: undefined;
};

export type AdminStackParamList = {
  AdminStudents: undefined;
  AdminAttendance: undefined;
  StudentDetail: { studentId: string; name: string };
};
