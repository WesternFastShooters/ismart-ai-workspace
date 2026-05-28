import { useState } from 'react'
import { Bubble, Prompts, Sender, ThoughtChain } from '@ant-design/x'
import { Avatar, Button, Card, Empty, Flex, Space, Tag, Typography } from 'antd'
import {
  CaretRightOutlined,
  CloseOutlined,
  CopyOutlined,
  RobotOutlined,
  UserOutlined,
} from '@ant-design/icons'
import type { ChatMessage, PendingApproval, ShellStage, ToolTrace } from '../shared/protocols'

interface ChatPaneProps {
  conversationId?: string
  messages: ChatMessage[]
  pendingApproval: PendingApproval | null
  traces: ToolTrace[]
  promptItems: string[]
  shellStage: ShellStage
  onSubmit: (value: string) => void | Promise<void>
  onApprove: () => void
  onCancelApproval: () => void
  onPlayRender: (messageId: string) => void
}

export const ChatPane = ({
  conversationId,
  messages,
  pendingApproval,
  traces,
  promptItems,
  shellStage,
  onSubmit,
  onApprove,
  onCancelApproval,
  onPlayRender,
}: ChatPaneProps) => {
  const [draft, setDraft] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [promptState, setPromptState] = useState<{ conversationId?: string; dismissed: boolean }>({
    conversationId,
    dismissed: false,
  })
  const promptDismissed =
    promptState.conversationId === conversationId ? promptState.dismissed : false

  const handleSubmit = async (value: string) => {
    const nextValue = value.trim()
    if (!nextValue || submitting) {
      return
    }

    setSubmitting(true)
    setDraft('')

    try {
      await onSubmit(nextValue)
    } catch (error) {
      setDraft(value)
      throw error
    } finally {
      setSubmitting(false)
    }
  }

  const showPromptPanel = messages.length === 0 && promptItems.length > 0 && !promptDismissed

  return (
    <div
      data-testid="chat-pane"
      style={{
        minHeight: 0,
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <div
        data-testid="chat-message-stream"
        style={{
          flex: 1,
          minHeight: 0,
          overflowY: 'auto',
          padding: '8px 6px 18px 2px',
        }}
      >
        {showPromptPanel ? (
          <div
            data-testid="chat-prompt-panel"
            style={{
              position: 'relative',
              maxWidth: 760,
              margin: '0 auto 24px',
              padding: '18px 18px 12px',
              borderRadius: 20,
              background: 'rgba(255,255,255,0.9)',
              border: '1px solid rgba(15, 23, 42, 0.08)',
              boxShadow: '0 16px 38px rgba(15, 76, 129, 0.08)',
            }}
          >
            <Button
              type="text"
              size="small"
              icon={<CloseOutlined />}
              aria-label="关闭推荐问题"
              data-testid="dismiss-prompt-panel"
              onClick={() => setPromptState({ conversationId, dismissed: true })}
              style={{
                position: 'absolute',
                top: 10,
                right: 10,
                color: 'rgba(15, 23, 42, 0.55)',
              }}
            />
            <Prompts
              title="推荐问题"
              items={promptItems.map((item) => ({
                key: item,
                label: item,
                description: '点击发送',
              }))}
              onItemClick={(info) => void handleSubmit(info.data.label as string)}
            />
          </div>
        ) : null}

        <Flex
          vertical
          gap={12}
          style={{
            minHeight: messages.length === 0 ? '100%' : undefined,
            justifyContent: messages.length === 0 ? 'center' : undefined,
            paddingRight: 6,
          }}
        >
          {messages.length === 0 ? (
            <Empty
              image={Empty.PRESENTED_IMAGE_SIMPLE}
              description="开始一段对话，或让 AI 生成一个工作台视图"
            />
          ) : (
            messages.map((message) => {
              const showPlay =
                message.role === 'assistant' &&
                Boolean(message.renderContract) &&
                shellStage !== 'workbench_open'

              return (
                <Bubble
                  key={message.id}
                  placement={message.role === 'user' ? 'end' : 'start'}
                  variant={message.role === 'user' ? 'filled' : 'borderless'}
                  avatar={<Avatar icon={message.role === 'user' ? <UserOutlined /> : <RobotOutlined />} />}
                  content={
                    <div style={{ whiteSpace: 'pre-wrap' }}>
                      {message.content}
                      {message.kind === 'approval' ? (
                        <div style={{ marginTop: 8 }}>
                          <Tag color="orange">待审批写操作</Tag>
                        </div>
                      ) : null}
                      {message.renderContract ? (
                        <Flex gap={8} style={{ marginTop: 12 }}>
                          <Button size="small" icon={<CopyOutlined />} disabled>
                            复制
                          </Button>
                          {showPlay ? (
                            <Button
                              type="primary"
                              size="small"
                              icon={<CaretRightOutlined />}
                              onClick={() => onPlayRender(message.id)}
                              data-testid={`play-render-${message.id}`}
                            >
                              播放到工作台
                            </Button>
                          ) : null}
                        </Flex>
                      ) : null}
                    </div>
                  }
                />
              )
            })
          )}

          {pendingApproval ? (
            <Card
              size="small"
              style={{ background: '#fff7e6', borderColor: '#ffd591' }}
              title="待审批写操作"
              data-testid="pending-approval-card"
            >
              <Typography.Paragraph style={{ marginBottom: 0 }}>
                {pendingApproval.summary}
              </Typography.Paragraph>
              <Flex justify="space-between" align="center" gap={12}>
                <Typography.Text type="secondary">
                  你可以继续输入“确认执行”或“取消”，也可以直接点下面按钮。
                </Typography.Text>
                <Space>
                  <Button size="small" onClick={onCancelApproval}>
                    取消
                  </Button>
                  <Button type="primary" size="small" onClick={onApprove}>
                    确认执行
                  </Button>
                </Space>
              </Flex>
            </Card>
          ) : null}

          {traces.length ? (
            <ThoughtChain
              items={traces.slice(-5).map((item) => ({
                key: item.id,
                title: item.title,
                description: item.detail,
                status:
                  item.status === 'warning'
                    ? 'error'
                    : 'success',
              }))}
            />
          ) : null}
        </Flex>
      </div>

      <div
        data-testid="chat-composer-dock"
        style={{
          flexShrink: 0,
          paddingTop: 14,
          borderTop: '1px solid rgba(15, 23, 42, 0.08)',
          background: 'transparent',
        }}
      >
        <Sender
          className="ismart-chat-sender"
          placeholder="例如：展示 5 月到 6 月的 bug 列表"
          value={draft}
          loading={submitting}
          onChange={(value) => setDraft(value)}
          onSubmit={(message) => void handleSubmit(message)}
          submitType="enter"
          autoSize={{ minRows: 2, maxRows: 5 }}
        />
      </div>
    </div>
  )
}
