import { useEffect, useState } from 'react'
import { Button, Dropdown, Flex, Input, Modal, Typography } from 'antd'
import type { MenuProps } from 'antd'
import {
  DeleteOutlined,
  EditOutlined,
  LeftOutlined,
  MessageOutlined,
  MoreOutlined,
  PlusOutlined,
  RightOutlined,
} from '@ant-design/icons'
import type { ConversationEntity } from '../shared/protocols'

interface ConversationHistoryRailProps {
  conversations: ConversationEntity[]
  activeConversationId?: string
  collapsed: boolean
  onToggleCollapsed: () => void
  onConversationChange: (conversationId: string) => void
  onCreateConversation: () => void
  onRenameConversation: (conversationId: string, title: string) => void
  onDeleteConversation: (conversationId: string) => void
}

export const ConversationHistoryRail = ({
  conversations,
  activeConversationId,
  collapsed,
  onToggleCollapsed,
  onConversationChange,
  onCreateConversation,
  onRenameConversation,
  onDeleteConversation,
}: ConversationHistoryRailProps) => {
  const [renameTarget, setRenameTarget] = useState<ConversationEntity>()
  const [renameValue, setRenameValue] = useState('')
  const [hoveredConversationId, setHoveredConversationId] = useState<string>()
  const [menuOpenConversationId, setMenuOpenConversationId] = useState<string>()

  useEffect(() => {
    if (!renameTarget) {
      setRenameValue('')
      return
    }

    setRenameValue(renameTarget.title)
  }, [renameTarget])

  const buildMenuItems = (conversation: ConversationEntity): MenuProps['items'] => [
    {
      key: 'rename',
      label: '重命名',
      icon: <EditOutlined />,
      onClick: () => setRenameTarget(conversation),
    },
    {
      key: 'delete',
      label: '删除',
      icon: <DeleteOutlined />,
      danger: true,
      onClick: () => onDeleteConversation(conversation.id),
    },
  ]

  const submitRename = () => {
    if (!renameTarget) {
      return
    }

    const nextTitle = renameValue.trim()
    if (!nextTitle) {
      return
    }

    onRenameConversation(renameTarget.id, nextTitle)
    setRenameTarget(undefined)
  }

  return (
    <>
      <Flex
        vertical
        style={{
          width: collapsed ? 72 : 288,
          transition: 'width 240ms ease',
          borderRight: '1px solid rgba(15, 108, 189, 0.08)',
          background: 'rgba(255,255,255,0.86)',
          backdropFilter: 'blur(18px)',
          padding: collapsed ? '14px 10px' : 16,
          overflow: 'hidden',
        }}
        data-testid="conversation-history-rail"
      >
        {collapsed ? (
          <Flex vertical align="center" gap={10} style={{ marginBottom: 12 }}>
            <Button
              type="text"
              icon={<RightOutlined style={{ fontSize: 16 }} />}
              onClick={onToggleCollapsed}
              aria-label="展开历史侧栏"
              style={{
                width: 40,
                minWidth: 40,
                height: 40,
                borderRadius: 14,
                color: '#0f172a',
                background: 'rgba(255,255,255,0.86)',
                boxShadow: '0 10px 24px rgba(15, 76, 129, 0.08)',
              }}
            />
            <Button
              type="primary"
              icon={<PlusOutlined style={{ fontSize: 16 }} />}
              onClick={onCreateConversation}
              aria-label="新建会话"
              style={{
                width: 40,
                minWidth: 40,
                height: 40,
                borderRadius: 14,
                boxShadow: '0 12px 24px rgba(22,119,255,0.18)',
              }}
            />
          </Flex>
        ) : (
          <Flex justify="space-between" align="center" gap={12} style={{ marginBottom: 18 }}>
            <Flex align="center" gap={10}>
              <div
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 12,
                  background: 'linear-gradient(135deg, #0f6cbd 0%, #4f9df0 100%)',
                  color: '#fff',
                  display: 'grid',
                  placeItems: 'center',
                  flexShrink: 0,
                }}
              >
                <MessageOutlined />
              </div>
              <Typography.Title level={4} style={{ margin: 0 }}>
                AI助手
              </Typography.Title>
            </Flex>

            <Button
              type="text"
              icon={<LeftOutlined />}
              onClick={onToggleCollapsed}
              aria-label="收起历史侧栏"
              style={{
                flexShrink: 0,
                width: 36,
                minWidth: 36,
                height: 36,
              }}
            />
          </Flex>
        )}

        {collapsed ? null : (
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={onCreateConversation}
            style={{ marginBottom: 16 }}
          >
            新建会话
          </Button>
        )}

        {collapsed ? null : (
          <Flex vertical gap={8} style={{ minHeight: 0, overflowY: 'auto', paddingRight: 4 }}>
            {conversations.map((conversation) => {
              const active = conversation.id === activeConversationId
              const showMenuButton =
                hoveredConversationId === conversation.id || menuOpenConversationId === conversation.id

              return (
                <Dropdown
                  key={conversation.id}
                  trigger={['contextMenu']}
                  menu={{ items: buildMenuItems(conversation) }}
                >
                  <div
                    data-testid={`conversation-item-${conversation.id}`}
                    onClick={() => onConversationChange(conversation.id)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      minHeight: 48,
                      padding: '0 14px 0 16px',
                      borderRadius: 18,
                      cursor: 'pointer',
                      background: active ? 'rgba(15, 23, 42, 0.08)' : 'transparent',
                      transition: 'background 180ms ease',
                    }}
                    onContextMenu={(event) => {
                      event.preventDefault()
                    }}
                    onMouseEnter={() => setHoveredConversationId(conversation.id)}
                    onMouseLeave={() =>
                      setHoveredConversationId((current) =>
                        current === conversation.id ? undefined : current,
                      )
                    }
                  >
                    <MessageOutlined style={{ fontSize: 18, flexShrink: 0 }} />
                    <Typography.Text
                      ellipsis
                      style={{
                        flex: 1,
                        minWidth: 0,
                        fontSize: 16,
                        fontWeight: active ? 600 : 500,
                      }}
                    >
                      {conversation.title}
                    </Typography.Text>
                    <Dropdown
                      trigger={['click']}
                      menu={{ items: buildMenuItems(conversation) }}
                      onOpenChange={(open) => {
                        setMenuOpenConversationId(open ? conversation.id : undefined)
                      }}
                    >
                      <Button
                        type="text"
                        size="small"
                        icon={<MoreOutlined />}
                        aria-label={`会话菜单-${conversation.title}`}
                        onClick={(event) => event.stopPropagation()}
                        onFocus={() => setMenuOpenConversationId(conversation.id)}
                        onBlur={() =>
                          setMenuOpenConversationId((current) =>
                            current === conversation.id ? undefined : current,
                          )
                        }
                        style={{
                          opacity: showMenuButton ? 1 : 0,
                          visibility: showMenuButton ? 'visible' : 'hidden',
                          pointerEvents: showMenuButton ? 'auto' : 'none',
                          transition: 'opacity 160ms ease, visibility 160ms ease',
                        }}
                      />
                    </Dropdown>
                  </div>
                </Dropdown>
              )
            })}
          </Flex>
        )}
      </Flex>

      <Modal
        open={Boolean(renameTarget)}
        title="重命名会话"
        okText="保存"
        cancelText="取消"
        onCancel={() => setRenameTarget(undefined)}
        onOk={submitRename}
      >
        <Input
          autoFocus
          value={renameValue}
          maxLength={50}
          onChange={(event) => setRenameValue(event.target.value)}
          onPressEnter={submitRename}
          placeholder="输入会话名称"
          data-testid="rename-conversation-input"
        />
      </Modal>
    </>
  )
}
