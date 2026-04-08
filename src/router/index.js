import { createRouter, createWebHistory } from 'vue-router'
import LoginView from '../views/LoginView.vue'
import ResumeView from '../views/student/ResumeView.vue'
import JobsView from '../views/student/JobsView.vue'
import ApplicationsView from '../views/student/ApplicationsView.vue'
import ScoreView from '../views/student/ScoreView.vue'
import StudentHelpView from '../views/student/HelpView.vue'
import ReviewView from '../views/teacher/ReviewView.vue'
import InterviewView from '../views/teacher/InterviewView.vue'
import TeacherScoresView from '../views/teacher/ScoresView.vue'
import ResumeScoresView from '../views/teacher/ResumeScoresView.vue'
import TeacherHelpView from '../views/teacher/HelpView.vue'
import UsersView from '../views/admin/UsersView.vue'
import AdminJobsView from '../views/admin/JobsView.vue'
import AdminScoresView from '../views/admin/ScoresView.vue'
import AIConfigView from '../views/admin/AIConfigView.vue'
import WelcomeConfigView from '../views/admin/WelcomeConfigView.vue'
import LogsView from '../views/admin/LogsView.vue'
import InterviewsView from '../views/admin/InterviewsView.vue'
import AdminSignInView from '../views/admin/SignInView.vue'
import AdminHelpView from '../views/admin/HelpView.vue'
import InterviewerScoresView from '../views/interviewer/ScoresView.vue'
import InterviewerHelpView from '../views/interviewer/HelpView.vue'
import StudentInterviewView from '../views/student/InterviewView.vue'
import SignInView from '../views/student/SignInView.vue'
import ChangePasswordView from '../views/ChangePasswordView.vue'
import Layout from '../components/Layout.vue'

function requireRole(roles) {
  return (to, from) => {
    const r = localStorage.getItem('role')
    if (!r) return '/login'
    if (!roles.includes(r)) return '/login'
  }
}

const routes = [
  { path: '/login', component: LoginView },
  { path: '/change-password', component: ChangePasswordView },
  {
    path: '/',
    component: Layout,
    redirect: () => {
      const r = localStorage.getItem('role')
      if (r === 'student') return '/student/resume'
      if (r === 'teacher') return '/teacher/review'
      if (r === 'interviewer') return '/interviewer/interview'
      if (r === 'admin') return '/admin/users'
      return '/login'
    },
    children: [
      { path: 'student/resume', component: ResumeView, beforeEnter: requireRole(['student']) },
      { path: 'student/jobs', component: JobsView, beforeEnter: requireRole(['student']) },
      { path: 'student/applications', component: ApplicationsView, beforeEnter: requireRole(['student']) },
      { path: 'student/interview', component: StudentInterviewView, beforeEnter: requireRole(['student']) },
      { path: 'student/signin', component: SignInView, beforeEnter: requireRole(['student']) },
      { path: 'student/score', component: ScoreView, beforeEnter: requireRole(['student']) },
      { path: 'student/help', component: StudentHelpView, beforeEnter: requireRole(['student']) },
      { path: 'teacher/review', component: ReviewView, beforeEnter: requireRole(['teacher', 'admin']) },
      { path: 'teacher/interview', component: InterviewView, beforeEnter: requireRole(['teacher', 'admin', 'interviewer']) },
      { path: 'teacher/scores', component: TeacherScoresView, beforeEnter: requireRole(['teacher', 'admin']) },
      { path: 'teacher/resume-scores', component: ResumeScoresView, beforeEnter: requireRole(['teacher', 'admin']) },
      { path: 'teacher/help', component: TeacherHelpView, beforeEnter: requireRole(['teacher', 'admin']) },
      { path: 'interviewer/interview', component: InterviewView, beforeEnter: requireRole(['interviewer', 'admin']) },
      { path: 'interviewer/scores', component: InterviewerScoresView, beforeEnter: requireRole(['interviewer', 'admin']) },
      { path: 'interviewer/help', component: InterviewerHelpView, beforeEnter: requireRole(['interviewer']) },
      { path: 'admin/users', component: UsersView, beforeEnter: requireRole(['admin']) },
      { path: 'admin/jobs', component: AdminJobsView, beforeEnter: requireRole(['admin']) },
      { path: 'admin/scores', component: AdminScoresView, beforeEnter: requireRole(['admin']) },
      { path: 'admin/ai-config', component: AIConfigView, beforeEnter: requireRole(['admin']) },
      { path: 'admin/welcome-config', component: WelcomeConfigView, beforeEnter: requireRole(['admin']) },
      { path: 'admin/logs', component: LogsView, beforeEnter: requireRole(['admin']) },
      { path: 'admin/interviews', component: InterviewsView, beforeEnter: requireRole(['admin']) },
      { path: 'admin/signin', component: AdminSignInView, beforeEnter: requireRole(['admin']) },
      { path: 'admin/help', component: AdminHelpView, beforeEnter: requireRole(['admin']) }
    ]
  }
]

export default createRouter({ history: createWebHistory(), routes })
