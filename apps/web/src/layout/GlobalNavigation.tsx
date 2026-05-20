import {
  AppstoreOutlined,
  CodeSandboxOutlined,
} from '@ant-design/icons'
import { Button, Flex, Typography } from 'antd'
import type { AppSurface } from '../shared/protocols'

const navItems = [
  { key: 'my_workbench' as const, label: '我的工作台', icon: <AppstoreOutlined /> },
  { key: 'ai' as const, label: 'AI助手', icon: <CodeSandboxOutlined /> },
]

export const GlobalNavigation = ({
  activeSurface,
  onSurfaceChange,
}: {
  activeSurface: AppSurface
  onSurfaceChange: (surface: AppSurface) => void
}) => (
  <Flex
    vertical
    justify="space-between"
    style={{
      height: '100vh',
      width: 176,
      padding: '18px 14px',
      background: 'rgba(255,255,255,0.92)',
      borderRight: '1px solid rgba(15, 108, 189, 0.08)',
      backdropFilter: 'blur(18px)',
    }}
    data-testid="global-nav"
  >
    <Flex vertical gap={16}>
      <Flex align="center" gap={10} style={{ padding: '4px 8px 18px' }}>
        <div
          style={{
            width: 28,
            height: 28,
            borderRadius: 8,
            display: 'grid',
            placeItems: 'center',
            color: '#fff',
            background: 'linear-gradient(135deg, #1677ff 0%, #56a6ff 100%)',
          }}
        >
          <CodeSandboxOutlined />
        </div>
        <Typography.Title level={3} style={{ margin: 0, fontSize: 20, color: '#1677ff' }}>
          iSmart
        </Typography.Title>
      </Flex>

      <Flex vertical gap={6}>
        {navItems.map((item) => {
          const active = item.key === activeSurface
          return (
            <Button
              key={item.key}
              type={active ? 'primary' : 'text'}
              icon={item.icon}
              onClick={() => onSurfaceChange(item.key)}
              style={{
                justifyContent: 'flex-start',
                height: 44,
                borderRadius: 12,
                fontWeight: active ? 600 : 500,
              }}
              data-testid={`global-nav-item-${item.key}`}
            >
              {item.label}
            </Button>
          )
        })}
      </Flex>
    </Flex>

  </Flex>
)
