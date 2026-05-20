import { defineConfig } from '@umijs/max'

export default defineConfig({
  npmClient: 'npm',
  antd: {},
  model: {},
  define: {
    'process.env.VITE_AGENT_MODE': process.env.VITE_AGENT_MODE ?? process.env.UMI_APP_AGENT_MODE ?? 'mock',
    'process.env.VITE_DEEPSEEK_API_KEY':
      process.env.VITE_DEEPSEEK_API_KEY ?? process.env.UMI_APP_DEEPSEEK_API_KEY ?? '',
    'process.env.VITE_DEEPSEEK_BASE_URL':
      process.env.VITE_DEEPSEEK_BASE_URL ?? process.env.UMI_APP_DEEPSEEK_BASE_URL ?? '',
    'process.env.VITE_DEEPSEEK_MODEL':
      process.env.VITE_DEEPSEEK_MODEL ?? process.env.UMI_APP_DEEPSEEK_MODEL ?? '',
    'process.env.VITE_API_BASE_URL':
      process.env.VITE_API_BASE_URL ?? process.env.UMI_APP_API_BASE_URL ?? 'http://127.0.0.1:3001',
  },
  routes: [
    {
      path: '/',
      redirect: '/ai/workspace',
    },
    {
      path: '/ai/workspace',
      component: '@/pages/ai/workspace',
    },
    {
      path: '/ai/workspace/:conversationId',
      component: '@/pages/ai/workspace',
    },
  ],
})
