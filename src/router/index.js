import { createRouter, createWebHistory } from 'vue-router'
import LoginView from '../views/LoginView.vue'
import Layout from '../components/Layout.vue'
import { checkPageAccess } from '../utils/page-permission.js'

// 动态导入（懒加载）
const ChangePasswordView = () => import('../views/ChangePasswordView.vue')

// 学生端
const ResumeView = () => import('../views/student/ResumeView.vue')
const JobsView = () => import('../views/student/JobsView.vue')
const ApplicationsView = () => import('../views/student/ApplicationsView.vue')
const ScoreView = () => import('../views/student/ScoreView.vue')
const StudentHelpView = () => import('../views/student/HelpView.vue')
const StudentInterviewView = () => import('../views/student/InterviewView.vue')
const SignInView = () => import('../views/student/SignInView.vue')
const PageNotAvailableView = () => import('../views/student/PageNotAvailableView.vue')

// 教师端
const ReviewView = () => import('../views/teacher/ReviewView.vue')
const InterviewView = () => import('../views/teacher/InterviewView.vue')
const TeacherScoresView = () => import('../views/teacher/ScoresView.vue')
const ResumeScoresView = () => import('../views/teacher/ResumeScoresView.vue')
const TeacherHelpView = () => import('../views/teacher/HelpView.vue')

// 管理员端
const UsersView = () => import('../views/admin/UsersView.vue')
const AdminJobsView = () => import('../views/admin/JobsView.vue')
const AdminScoresView = () => import('../views/admin/ScoresView.vue')
const AIConfigView = () => import('../views/admin/AIConfigView.vue')
const AIPromptConfigView = () => import('../views/admin/AIPromptConfigView.vue')
const PagePermissionConfigView = () => import('../views/admin/PagePermissionConfigView.vue')
const WelcomeConfigView = () => import('../views/admin/WelcomeConfigView.vue')
const LogsView = () => import('../views/admin/LogsView.vue')
const InterviewsView = () => import('../views/admin/InterviewsView.vue')
const AdminSignInView = () => import('../views/admin/SignInView.vue')
const AdminHelpView = () => import('../views/admin/HelpView.vue')

// 面试官端
const InterviewerScoresView = () => import('../views/interviewer/ScoresView.vue')
const InterviewerHelpView = () => import('../views/interviewer/HelpView.vue')

function requireRole(roles) {
  return (to, from) => {
    const r = localStorage.getItem('role')
    if (!r) return '/login'
    if (!roles.includes(r)) return '/login'
  }
}

// 学生端页面权限检查
function requireStudentPage(pageKey) {
  return async (to, from) => {
    // 先检查角色
    const r = localStorage.getItem('role')
    if (!r) return '/login'
    if (!['student'].includes(r)) return '/login'

    // 再检查页面权限
    const accessible = await checkPageAccess(pageKey)
    if (!accessible) {
      // 跳转到禁用提示页面
      return { path: '/student/not-available', query: { page: pageKey } }
    }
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
      { path: 'student/resume', component: ResumeView, beforeEnter: requireStudentPage('resume') },
      { path: 'student/jobs', component: JobsView, beforeEnter: requireStudentPage('jobs') },
      { path: 'student/applications', component: ApplicationsView, beforeEnter: requireStudentPage('applications') },
      { path: 'student/interview', component: StudentInterviewView, beforeEnter: requireStudentPage('interview') },
      { path: 'student/signin', component: SignInView, beforeEnter: requireStudentPage('signin') },
      { path: 'student/score', component: ScoreView, beforeEnter: requireStudentPage('score') },
      { path: 'student/help', component: StudentHelpView, beforeEnter: requireRole(['student']) },
      { path: 'student/not-available', component: PageNotAvailableView, beforeEnter: requireRole(['student']) },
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
      { path: 'admin/ai-prompts', component: AIPromptConfigView, beforeEnter: requireRole(['admin']) },
      { path: 'admin/page-permissions', component: PagePermissionConfigView, beforeEnter: requireRole(['admin']) },
      { path: 'admin/welcome-config', component: WelcomeConfigView, beforeEnter: requireRole(['admin']) },
      { path: 'admin/logs', component: LogsView, beforeEnter: requireRole(['admin']) },
      { path: 'admin/interviews', component: InterviewsView, beforeEnter: requireRole(['admin']) },
      { path: 'admin/signin', component: AdminSignInView, beforeEnter: requireRole(['admin']) },
      { path: 'admin/help', component: AdminHelpView, beforeEnter: requireRole(['admin']) }
    ]
  }
]

export default createRouter({ history: createWebHistory(), routes })
