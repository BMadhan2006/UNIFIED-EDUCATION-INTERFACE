import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, PieChart, Pie, Cell } from 'recharts';
import api from '../services/api';
import '../styles/staffDashboard.css';

const pages = ['Overview', 'My Profile', 'My Courses', 'My Students', 'Attendance', 'Marks', 'Performance', 'Assignments'];
const colors = ['#34d399', '#ef4444', '#94a3b8'];
const fmt = (v) => v == null ? '-' : Number(v).toLocaleString('en-IN');
const pct = (v) => v == null ? '-' : v + String.fromCharCode(37);

function Stats({items}) {
  return <div className='stf-stats-grid'>{items.map(([label,value]) => <article className='stf-stat-card' key={label}><span>{label}</span><h2>{value}</h2></article>)}</div>;
}

function Table({rows, columns}) {
  return <div className='stf-table-wrapper'><table className='stf-table'><thead><tr>{columns.map(([key,label]) => <th key={key}>{label}</th>)}</tr></thead><tbody>{rows.map((row,i) => <tr key={i}>{columns.map(([key]) => <td key={key}>{Array.isArray(row[key]) ? row[key].join(', ') : row[key] ?? '-'}</td>)}</tr>)}{!rows.length && <tr><td colSpan={columns.length}>No matching records</td></tr>}</tbody></table></div>;
}

function CourseChart({courses}) {
  return <section className='stf-panel'><h3>Course-wise Performance</h3><ResponsiveContainer width={String(100)+String.fromCharCode(37)} height={300}><BarChart data={courses}><CartesianGrid strokeDasharray='3 3' stroke='#334155'/><XAxis dataKey='courseCode' stroke='#94a3b8'/><YAxis domain={[0,100]} stroke='#94a3b8'/><Tooltip/><Legend/><Bar dataKey='attendancePercentage' name='Attendance' fill='#818cf8'/><Bar dataKey='averageMarks' name='Average Marks' fill='#34d399'/></BarChart></ResponsiveContainer></section>;
}

function AttendanceChart({attendance}) {
  const data = [{name:'Present',value:attendance.presentRecords || 0},{name:'Absent',value:attendance.absentRecords || 0},{name:'Other',value:attendance.otherRecords || 0}];
  return <section className='stf-panel'><h3>Attendance Distribution</h3><ResponsiveContainer width={String(100)+String.fromCharCode(37)} height={300}><PieChart><Pie data={data} dataKey='value' nameKey='name' innerRadius={60} outerRadius={95}>{data.map((item,i) => <Cell key={item.name} fill={colors[i]}/>)}</Pie><Tooltip/><Legend/></PieChart></ResponsiveContainer><h2>{pct(attendance.attendancePercentage)}</h2></section>;
}

export default function TeacherDashboard() {
  const navigate = useNavigate();
  const [data,setData] = useState(null);
  const [page,setPage] = useState('Overview');
  const [search,setSearch] = useState('');
  const [course,setCourse] = useState('all');
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState('');
  const logout = useCallback(() => { ['token','role','username','profileImage'].forEach(k => sessionStorage.removeItem(k)); navigate('/',{replace:true}); },[navigate]);
  const load = useCallback(async(signal) => {
    const token = sessionStorage.getItem('token');
    if(!token || !['STAFF','TEACHER'].includes(sessionStorage.getItem('role'))) { navigate('/',{replace:true}); return; }
    setLoading(true); setError('');
    try { const response = await api.get('/staff/dashboard',{headers:{Authorization:'Bearer '+token},signal}); setData(response.data); }
    catch(e) { if(e.code === 'ERR_CANCELED') return; setData(null); if(e.response?.status === 401) logout(); else setError(e.response?.status === 403 ? 'Access denied' : 'Unable to connect to backend'); }
    finally { if(!signal?.aborted) setLoading(false); }
  },[navigate,logout]);
  useEffect(() => { const controller = new AbortController(); const timer = setTimeout(() => load(controller.signal),0); return () => {clearTimeout(timer);controller.abort();}; },[load]);
  const staff = data?.staff || {};
  const s = data?.summary || {};
  const courses = data?.courses || [];
  const students = data?.students || [];
  const a = data?.attendance || {};
  const m = data?.academics || {};
  const assignments = data?.assignments || [];
  const filter = rows => rows.filter(r => Object.values(r).some(v => String(v ?? '').toLowerCase().includes(search.toLowerCase())) && (course === 'all' || r.courseCode === course || r.courseCodes?.includes(course)));
  const filters = <div className='stf-filters'><input placeholder='Search records...' value={search} onChange={e => setSearch(e.target.value)}/><select value={course} onChange={e => setCourse(e.target.value)}><option value='all'>All courses</option>{courses.map(c => <option key={c.courseCode} value={c.courseCode}>{c.courseName}</option>)}</select></div>;
  const courseColumns = [['courseCode','Code'],['courseName','Course'],['semester','Semester'],['credits','Credits'],['totalStudents','Students'],['attendancePercentage','Attendance'],['averageMarks','Average Marks']];

  function renderPage() {
    switch(page) {
      case 'My Profile': return <section className='stf-panel'><h2>{staff.fullName}</h2><div className='stf-profile-grid'>{Object.entries(staff).map(([k,v]) => <article key={k}><span>{k}</span><strong>{v || '-'}</strong></article>)}</div></section>;
      case 'My Courses': return <section className='stf-panel'><h3>Assigned Courses</h3>{filters}<Table rows={filter(courses)} columns={courseColumns}/></section>;
      case 'My Students': return <section className='stf-panel'><h3>My Students</h3>{filters}<Table rows={filter(students)} columns={[[ 'studentId','Student ID'],['fullName','Name'],['department','Department'],['year','Year'],['semester','Semester'],['courseCodes','Courses'],['attendancePercentage','Attendance'],['averageMarks','Marks']]}/></section>;
      case 'Attendance': return <><Stats items={[[ 'Total Records',fmt(a.totalRecords)],['Present',fmt(a.presentRecords)],['Absent',fmt(a.absentRecords)],['Attendance',pct(a.attendancePercentage)]]}/><AttendanceChart attendance={a}/><section className='stf-panel'><h3>Attendance Records</h3>{filters}<Table rows={filter(a.records || [])} columns={[[ 'studentId','Student ID'],['studentName','Name'],['courseName','Course'],['attendanceDate','Date'],['status','Status']]}/></section></>;
      case 'Marks': return <><Stats items={[[ 'Average Marks',fmt(m.averageMarks)],['Highest',fmt(m.highestMarks)],['Lowest',fmt(m.lowestMarks)],['Records',fmt(m.totalRecords)]]}/><section className='stf-panel'><h3>Student Marks</h3>{filters}<Table rows={filter(m.records || [])} columns={[[ 'studentId','Student ID'],['studentName','Name'],['courseName','Course'],['internalMarks','Internal'],['externalMarks','External'],['totalMarks','Total'],['grade','Grade']]}/></section></>;
      case 'Performance': return <><Stats items={[[ 'Passed Records',fmt(m.passedRecords)],['Failed Records',fmt(m.failedRecords)],['Pass Rate',pct(m.passPercentage)]]}/><CourseChart courses={courses}/><section className='stf-panel'><h3>Grade Distribution</h3><ResponsiveContainer width={String(100)+String.fromCharCode(37)} height={280}><BarChart data={m.gradeDistribution || []}><XAxis dataKey='grade' stroke='#94a3b8'/><YAxis allowDecimals={false} stroke='#94a3b8'/><Tooltip/><Bar dataKey='total' fill='#818cf8'/></BarChart></ResponsiveContainer></section><section className='stf-panel'><h3>Course Performance Report</h3>{filters}<Table rows={filter(m.courseWise || [])} columns={[[ 'courseName','Course'],['averageMarks','Average'],['highestMarks','Highest'],['lowestMarks','Lowest'],['passedRecords','Passed'],['failedRecords','Failed'],['passPercentage','Pass Rate']]}/><p>Demo pass threshold: 40 marks.</p></section></>;
      case 'Assignments': return <><Stats items={[[ 'Total Assignments',fmt(s.totalAssignments)],['Pending',fmt(s.pendingAssignments)],['Completed',fmt(assignments.filter(x => String(x.status).toLowerCase() === 'completed').length)]]}/><section className='stf-panel'><h3>Course Assignments</h3>{filters}<Table rows={filter(assignments)} columns={[[ 'assignmentId','ID'],['assignmentTitle','Title'],['courseName','Course'],['dueDate','Due Date'],['totalMarks','Marks'],['status','Status']]}/></section></>;
      default: return <><section className='stf-welcome'><span>UNIFIED EDUCATION INTERFACE</span><h1>Welcome, {staff.fullName}</h1><p>{staff.department}</p><p>Monitor your assigned academic records.</p></section><Stats items={[[ 'Assigned Courses',fmt(s.totalCourses)],['My Students',fmt(s.totalStudents)],['Enrollments',fmt(s.totalEnrollments)],['Credits',fmt(s.totalCredits)],['Attendance',pct(s.averageAttendance)],['Average Marks',fmt(s.averageMarks)],['Assignments',fmt(s.totalAssignments)],['Pending Assignments',fmt(s.pendingAssignments)]]}/>{s.averageAttendance != null && s.averageAttendance < 75 && <div className='stf-alert'>Attendance is below the illustrative 75 percent target.</div>}<div className='stf-chart-grid'><AttendanceChart attendance={a}/><CourseChart courses={courses}/></div><section className='stf-panel'><h3>Assigned Courses</h3><Table rows={courses} columns={courseColumns}/></section></>;
    }
  }

  return <div className='stf-layout'>
    <aside className='stf-sidebar'>
      <h1>UEI</h1>
      <p>Staff Portal</p>
      <div className='stf-identity'>
        <strong>{staff.fullName || 'Staff'}</strong>
        <span>{staff.teacherId}</span>
      </div>
      <nav>{pages.map(p => <button key={p} className={page === p ? 'active' : ''} onClick={() => {setPage(p);setSearch('');setCourse('all');}}>{p}</button>)}</nav>
      <button className='stf-logout' onClick={logout}>Logout</button>
    </aside>
    <main className='stf-main'>
      <header className='stf-topbar'>
        <div><h2>{page}</h2><span>Unified Education Interface</span></div>
        <button disabled={loading} onClick={() => load()}>Refresh</button>
      </header>
      <div className='stf-content'>
        {loading ? <section className='stf-panel'>Loading Staff Dashboard...</section> : error ? <section className='stf-panel'><h3>{error}</h3><button onClick={() => load()}>Try Again</button></section> : data ? renderPage() : null}
      </div>
      <footer>Unified Education Interface - Staff Portal</footer>
    </main>
  </div>;
}
