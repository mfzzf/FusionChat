import React from 'react';
import { Plus, Settings, Trash2, Edit2, AlertTriangle } from 'lucide-react';
import type { ChatSessionWithMessages } from '@/types';
import { Modal } from '@/components/ui/Modal';

interface SidebarProps {
  isOpen: boolean;
  sessions: ChatSessionWithMessages[];
  activeSessionId?: string;
  onNewSession: () => void;
  onSelectSession: (id: string) => void;
  onDeleteSession: (id: string) => void;
  onRenameSession: (id: string, title: string) => void;
  onClose: () => void;
  children?: React.ReactNode;
}

export function Sidebar({
  isOpen,
  sessions,
  activeSessionId,
  onNewSession,
  onSelectSession,
  onDeleteSession,
  onRenameSession,
  onClose,
  children,
}: SidebarProps) {
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [editTitle, setEditTitle] = React.useState('');
  const [deleteConfirmation, setDeleteConfirmation] = React.useState<{ isOpen: boolean; sessionId: string | null; sessionTitle: string }>({
    isOpen: false,
    sessionId: null,
    sessionTitle: '',
  });

  const startEdit = (id: string, currentTitle: string) => {
    setEditingId(id);
    setEditTitle(currentTitle);
  };

  const saveEdit = (id: string) => {
    if (editTitle.trim()) {
      onRenameSession(id, editTitle.trim());
    }
    setEditingId(null);
    setEditTitle('');
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditTitle('');
  };

  const handleDeleteClick = (id: string, title: string) => {
    setDeleteConfirmation({
      isOpen: true,
      sessionId: id,
      sessionTitle: title,
    });
  };

  const confirmDelete = () => {
    if (deleteConfirmation.sessionId) {
      onDeleteSession(deleteConfirmation.sessionId);
    }
    setDeleteConfirmation({ isOpen: false, sessionId: null, sessionTitle: '' });
  };

  // Group by date
  const groupedSessions = React.useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const weekAgo = new Date(today);
    weekAgo.setDate(weekAgo.getDate() - 7);

    const groups: { label: string; sessions: ChatSessionWithMessages[] }[] = [
      { label: '今天', sessions: [] },
      { label: '昨天', sessions: [] },
      { label: '过去 7 天', sessions: [] },
      { label: '更早', sessions: [] },
    ];

    sessions.forEach((session) => {
      const date = new Date(session.updatedAt);
      date.setHours(0, 0, 0, 0);

      if (date >= today) {
        groups[0].sessions.push(session);
      } else if (date >= yesterday) {
        groups[1].sessions.push(session);
      } else if (date >= weekAgo) {
        groups[2].sessions.push(session);
      } else {
        groups[3].sessions.push(session);
      }
    });

    return groups.filter((g) => g.sessions.length > 0);
  }, [sessions]);

  return (
    <>
      {/* Sidebar */}
      <div
        className={`
          ${isOpen ? 'w-[260px]' : 'w-0'}
          bg-[#f9f9f9] flex flex-col transition-all duration-300 ease-in-out
          fixed md:relative z-30 h-screen md:h-full
          overflow-hidden
        `}
      >
        {/* New chat button - sticky top */}
        <div className="p-3 flex-none sticky top-0 z-10 bg-[#f9f9f9]">
          <button
            onClick={onNewSession}
            className="flex items-center justify-between px-3 py-2 w-full text-sm
                       hover:bg-gray-200/60 rounded-lg
                       transition-all duration-200 group"
          >
            <div className="flex items-center gap-3">
              <div className="p-1 rounded-full border border-gray-300 bg-white text-black">
                <Plus size={14} />
              </div>
              <span className="text-gray-700 font-medium group-hover:text-gray-900">新聊天</span>
            </div>
            <Edit2 size={16} className="text-gray-400 group-hover:text-gray-600" />
          </button>
        </div>

        {/* Scrollable area */}
        <div className="flex-1 flex flex-col overflow-y-auto custom-scrollbar">
          {/* Session list */}
          <div className="flex-1 px-2 pb-3 pt-1">
            {groupedSessions.length === 0 ? (
              <div className="flex flex-col items-center justify-center text-center py-12 px-4">
                <p className="text-gray-400 text-sm">暂无历史记录</p>
              </div>
            ) : (
              groupedSessions.map((group) => (
                <div key={group.label} className="mb-6">
                  <div className="text-xs font-medium text-gray-500 mb-2 px-3">
                    {group.label}
                  </div>
                  <div className="space-y-0.5">
                    {group.sessions.map((session) => {
                      const isActive = activeSessionId === session.id;
                      const isEditing = editingId === session.id;

                      return (
                        <div
                          key={session.id}
                          className={`
                            group flex items-center gap-2 px-3 py-2 w-full text-sm rounded-lg
                            transition-all duration-200 cursor-pointer relative
                            ${isActive
                              ? 'bg-gray-200/60'
                              : 'hover:bg-gray-100'
                            }
                          `}
                          onClick={() => !isEditing && onSelectSession(session.id)}
                        >
                          {isEditing ? (
                            <div className="flex-1 flex items-center gap-1">
                              <input
                                type="text"
                                value={editTitle}
                                onChange={(e) => setEditTitle(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') saveEdit(session.id);
                                  if (e.key === 'Escape') cancelEdit();
                                }}
                                className="flex-1 bg-white border border-blue-500 rounded px-2 py-1 text-sm text-gray-900 outline-none"
                                autoFocus
                                onClick={(e) => e.stopPropagation()}
                              />
                            </div>
                          ) : (
                            <>
                              <span className={`flex-1 truncate text-left ${isActive ? 'text-gray-900' : 'text-gray-700'}`}>
                                {session.title}
                              </span>

                              {/* Action buttons - show on hover or active */}
                              {(isActive) && (
                                <div className="hidden group-hover:flex items-center absolute right-2 bg-gradient-to-l from-[#f9f9f9] via-[#f9f9f9] to-transparent pl-4">
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      startEdit(session.id, session.title);
                                    }}
                                    className="p-1 hover:text-gray-900 text-gray-400 transition-colors"
                                  >
                                    <Edit2 size={14} />
                                  </button>
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleDeleteClick(session.id, session.title);
                                    }}
                                    className="p-1 hover:text-red-600 text-gray-400 transition-colors"
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                </div>
                              )}
                            </>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Bottom area - render children if provided, otherwise show user info */}
        {children || (
          <div className="p-3 border-t border-gray-200">
            <button className="flex items-center gap-3 px-2 py-2 w-full text-sm hover:bg-gray-100 rounded-xl transition-all duration-200 group">
              <div className="w-8 h-8 rounded-full bg-orange-500 flex items-center justify-center text-white font-medium text-xs">
                U
              </div>
              <div className="flex-1 text-left">
                <div className="font-medium text-gray-900">本地用户</div>
              </div>
              <Settings size={16} className="text-gray-400 group-hover:text-gray-600 transition-colors" />
            </button>
          </div>
        )}
      </div>

      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-20 md:hidden"
          onClick={onClose}
        />
      )}

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={deleteConfirmation.isOpen}
        onClose={() => setDeleteConfirmation({ isOpen: false, sessionId: null, sessionTitle: '' })}
        title="删除会话"
        size="sm"
      >
        <div className="flex flex-col gap-4">
          <div className="flex items-start gap-3 text-gray-600">
            <div className="p-2 bg-red-50 rounded-full text-red-500 shrink-0">
              <AlertTriangle size={20} />
            </div>
            <div>
              <p className="text-sm leading-relaxed">
                确定要删除会话 <span className="font-medium text-gray-900">"{deleteConfirmation.sessionTitle}"</span> 吗？
              </p>
              <p className="text-xs text-gray-500 mt-1">此操作无法撤销。</p>
            </div>
          </div>
          <div className="flex justify-end gap-3 mt-2">
            <button
              onClick={() => setDeleteConfirmation({ isOpen: false, sessionId: null, sessionTitle: '' })}
              className="px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
            >
              取消
            </button>
            <button
              onClick={confirmDelete}
              className="px-3 py-1.5 text-sm text-white bg-red-500 hover:bg-red-600 rounded-lg transition-colors"
            >
              确认删除
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
}
