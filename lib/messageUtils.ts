import type { MessageContent } from '@/types';

/**
 * 从 MessageContent 中提取纯文本内容
 * @param content 消息内容，可能是字符串或对象
 * @returns 提取出的文本字符串
 */
export function extractTextFromContent(content: MessageContent): string {
  if (content === null || content === undefined) {
    return '';
  }
  if (typeof content === 'string') {
    return content;
  }
  return content.text || '';
}
