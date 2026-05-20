import type { PropsWithChildren } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { App as AntdApp, ConfigProvider, theme } from 'antd'

const queryClient = new QueryClient()

export const AppProviders = ({ children }: PropsWithChildren) => (
  <ConfigProvider
    theme={{
      algorithm: theme.defaultAlgorithm,
      token: {
        colorPrimary: '#0f6cbd',
        borderRadius: 18,
        colorBgLayout: '#eef3f9',
      },
    }}
  >
    <AntdApp>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </AntdApp>
  </ConfigProvider>
)
