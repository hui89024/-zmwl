import { createRouter, createWebHistory } from 'vue-router'
import LoginView from '../views/LoginView.vue'
import ResumeView from '../views/student/ResumeView.vue'
import JobsView from '../views/student/JobsView.vue'
import ApplicationsView from '../views/student/ApplicationsView.vue'
import ScoreView from '../views/student/ScoreView.vue'
import ReviewView from '../views/teacher/ReviewView.vue'
import InterviewView from '../views/teacher/InterviewView.vue'
import TeacherScoresView from '../views/teacher/ScoresView.vue'
import UsersView from '../views/admin/UsersView.vue'
import AdminJobsView from '../views/admin/JobsView.vue'
import AdminScoresView from '../views/admin/ScoresView.vue'
import AIConfigView from '../views/admin/AIConfigView.vue'
import WelcomeConfigView from '../views/admin/WelcomeConfigView.vue'
import LogsView from '../views/admin/LogsView.vue'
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
      if (r === 'admin') return '/admin/users'
      return '/login'
    },
    children: [
      { path: 'student/resume', component: ResumeView, beforeEnter: requireRole(['student']) },
      { path: 'student/jobs', component: JobsView, beforeEnter: requireRole(['student']) },
      { path: 'student/applications', component: ApplicationsView, beforeEnter: requireRole(['student']) },
      { path: 'student/score', component: ScoreView, beforeEnter: requireRole(['student']) },
      { path: 'teacher/review', component: ReviewView, beforeEnter: requireRole(['teacher', 'admin']) },
      { path: 'teacher/interview', component: InterviewView, beforeEnter: requireRole(['teacher', 'admin']) },
      { path: 'teacher/scores', component: TeacherScoresView, beforeEnter: requireRole(['teacher', 'admin']) },
      { path: 'admin/users', component: UsersView, beforeEnter: requireRole(['admin']) },
      { path: 'admin/jobs', component: AdminJobsView, beforeEnter: requireRole(['admin']) },
      { path: 'admin/scores', component: AdminScoresView, beforeEnter: requireRole(['admin']) },
      { path: 'admin/ai-config', component: AIConfigView, beforeEnter: requireRole(['admin']) },
      { path: 'admin/welcome-config', component: WelcomeConfigView, beforeEnter: requireRole(['admin']) },
      { path: 'admin/logs', component: LogsView, beforeEnter: requireRole(['admin']) }
    ]
  }
]

export default createRouter({ history: createWebHistory(), routes })
