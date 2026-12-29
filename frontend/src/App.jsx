import ProtectedRoute from "./components/ProtectedRoute";
import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";

import Login from "./pages/Login";
const Signup = lazy(() => import("./pages/Signup"));
const ActivationManagement = lazy(() => import("./pages/ActivationManagement"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const AdvancedAdminDashboard = lazy(() => import("./pages/AdvancedAdminDashboard"));

const Students = lazy(() => import("./pages/Students"));
const Teachers = lazy(() => import("./pages/Teachers"));
const Courses = lazy(() => import("./pages/Courses"));
const Enrollments = lazy(() => import("./pages/Enrollments"));
const Attendance = lazy(() => import("./pages/Attendance"));
const Marks = lazy(() => import("./pages/Marks"));
const Examinations = lazy(() => import("./pages/Examinations"));
const Timetable = lazy(() => import("./pages/Timetable"));
const Assignment = lazy(() => import("./pages/Assignment"));
const Fee = lazy(() => import("./pages/Fee"));
const Library = lazy(() => import("./pages/Library"));
const Notification = lazy(() => import("./pages/Notification"));

const AdminDashboard = lazy(() => import("./pages/AdminDashboard"));
const TeacherDashboard = lazy(() => import("./pages/TeacherDashboard"));
const StudentDashboard = lazy(() => import("./pages/StudentDashboard"));
const ParentDashboard = lazy(() => import("./pages/ParentDashboard"));

const MyCourses = lazy(() => import("./pages/MyCourses"));
const MyTimetable = lazy(() => import("./pages/MyTimetable"));
const MyAttendance = lazy(() => import("./pages/MyAttendance"));
const MyMarks = lazy(() => import("./pages/MyMarks"));
const MyAssignments = lazy(() => import("./pages/MyAssignments"));
const MyFeeStatus = lazy(() => import("./pages/MyFeeStatus"));
const MyNotifications = lazy(() => import("./pages/MyNotifications"));
const MyLibrary = lazy(() => import("./pages/MyLibrary"));

const TeacherCourses = lazy(() => import("./pages/TeacherCourses"));
const TeacherTimetable = lazy(() => import("./pages/TeacherTimetable"));
const TeacherAttendance = lazy(() => import("./pages/TeacherAttendance"));
const TeacherMarks = lazy(() => import("./pages/TeacherMarks"));
const TeacherAssignments = lazy(() => import("./pages/TeacherAssignments"));
const TeacherNotifications = lazy(() => import("./pages/TeacherNotifications"));
const Profile = lazy(() => import("./pages/Profile"));
const Reports = lazy(() => import("./pages/Reports"));
const Settings = lazy(() => import("./pages/Settings"));
const About = lazy(() => import("./pages/About"));
const NotFound = lazy(() => import("./pages/NotFound"));
const Admissions = lazy(() => import("./pages/Admissions"));
const AdmissionManagement = lazy(() => import("./pages/AdmissionManagement"));
const AdmissionForm = lazy(() => import("./pages/AdmissionForm"));
const AdmissionView = lazy(() => import("./pages/AdmissionView"));
const ContactUs = lazy(() => import("./pages/ContactUs"));
const Placement = lazy(() => import("./pages/Placement"));
function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<div role="status" style={{padding:32,textAlign:"center"}}>Loading page...</div>}>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/activation-management" element={<ProtectedRoute allowedRole="ADMIN"><ActivationManagement /></ProtectedRoute>} />

        <Route path="/dashboard" element={<ProtectedRoute allowedRole="ADMIN"><Dashboard /></ProtectedRoute>} />

        <Route path="/students" element={<ProtectedRoute allowedRole="ADMIN"><Students /></ProtectedRoute>} />
        <Route path="/teachers" element={<ProtectedRoute allowedRole="ADMIN"><Teachers /></ProtectedRoute>} />
        <Route path="/courses" element={<ProtectedRoute allowedRole="ADMIN"><Courses /></ProtectedRoute>} />
        <Route path="/enrollments" element={<ProtectedRoute allowedRole="ADMIN"><Enrollments /></ProtectedRoute>} />
        <Route path="/attendance" element={<ProtectedRoute allowedRole="ADMIN"><Attendance /></ProtectedRoute>} />
        <Route path="/marks" element={<ProtectedRoute allowedRole="ADMIN"><Marks /></ProtectedRoute>} />
        <Route path="/examinations" element={<ProtectedRoute allowedRole="ADMIN"><Examinations /></ProtectedRoute>} />
        <Route path="/timetable" element={<ProtectedRoute allowedRole="ADMIN"><Timetable /></ProtectedRoute>} />
        <Route path="/assignments" element={<ProtectedRoute allowedRole="ADMIN"><Assignment /></ProtectedRoute>} />
        <Route path="/fees" element={<ProtectedRoute allowedRole="ADMIN"><Fee /></ProtectedRoute>} />
        <Route path="/library" element={<ProtectedRoute allowedRole="ADMIN"><Library /></ProtectedRoute>} />
        <Route path="/notifications" element={<ProtectedRoute allowedRole="ADMIN"><Notification /></ProtectedRoute>} />
        <Route path="/admin-dashboard" element={<ProtectedRoute allowedRole="ADMIN"><AdminDashboard /></ProtectedRoute>} />
        <Route path="/advanced-admin-dashboard" element={<ProtectedRoute allowedRole="ADMIN"><AdvancedAdminDashboard /></ProtectedRoute>} />
        <Route path="/teacher-dashboard" element={<ProtectedRoute allowedRole="STAFF"><TeacherDashboard /></ProtectedRoute>} />
        <Route path="/student-dashboard" element={<ProtectedRoute allowedRole="STUDENT"><StudentDashboard /></ProtectedRoute>} />
        <Route path="/parent-dashboard" element={<ProtectedRoute allowedRole="PARENT"><ParentDashboard /></ProtectedRoute>} />

        <Route path="/my-courses" element={<ProtectedRoute allowedRole="STUDENT"><MyCourses /></ProtectedRoute>} />
        <Route path="/my-timetable" element={<ProtectedRoute allowedRole="STUDENT"><MyTimetable /></ProtectedRoute>} />
        <Route path="/my-attendance" element={<ProtectedRoute allowedRole="STUDENT"><MyAttendance /></ProtectedRoute>} />
        <Route path="/my-marks" element={<ProtectedRoute allowedRole="STUDENT"><MyMarks /></ProtectedRoute>} />
        <Route path="/my-assignments" element={<ProtectedRoute allowedRole="STUDENT"><MyAssignments /></ProtectedRoute>} />
        <Route path="/my-fee-status" element={<ProtectedRoute allowedRole="STUDENT"><MyFeeStatus /></ProtectedRoute>} />
        <Route path="/my-notifications" element={<ProtectedRoute allowedRole="STUDENT"><MyNotifications /></ProtectedRoute>} />
        <Route path="/my-library" element={<ProtectedRoute allowedRole="STUDENT"><MyLibrary /></ProtectedRoute>} />

        <Route path="/teacher-courses" element={<ProtectedRoute allowedRole="STAFF"><TeacherCourses /></ProtectedRoute>} />
        <Route path="/teacher-timetable" element={<ProtectedRoute allowedRole="STAFF"><TeacherTimetable /></ProtectedRoute>} />
        <Route path="/teacher-attendance" element={<ProtectedRoute allowedRole="STAFF"><TeacherAttendance /></ProtectedRoute>} />
        <Route path="/teacher-marks" element={<ProtectedRoute allowedRole="STAFF"><TeacherMarks /></ProtectedRoute>} />
        <Route path="/teacher-assignments" element={<ProtectedRoute allowedRole="STAFF"><TeacherAssignments /></ProtectedRoute>} />
        <Route path="/teacher-notifications" element={<ProtectedRoute allowedRole="STAFF"><TeacherNotifications /></ProtectedRoute>} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/reports" element={<Reports />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/about" element={<About />} />
        <Route path="*" element={<NotFound />} />
        <Route path="/admissions" element={<Admissions />} />
        <Route
  path="/admission-management"
  element={<ProtectedRoute allowedRole="ADMIN"><AdmissionManagement /></ProtectedRoute>}
/>
<Route path="/admission-form" element={<AdmissionForm />} />
<Route path="/admission-view" element={<AdmissionView />} />
<Route path="/contact" element={<ContactUs />} />
<Route path="/placement" element={<Placement />} />
      </Routes>
      </Suspense>
    </BrowserRouter>
  );
}

export default App;