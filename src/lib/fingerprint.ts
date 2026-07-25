/**
 * 生成浏览器指纹字符串（用于匿名用户识别）
 * 结合用户代理、屏幕尺寸、语言、平台等信息生成稳定标识
 */
export function getBrowserFingerprint(): string {
  const raw = [
    navigator.userAgent,
    navigator.language,
    screen.width,
    screen.height,
    screen.colorDepth,
    navigator.platform,
    new Date().getTimezoneOffset(),
  ].join('|');

  let hash = 0;
  for (let i = 0; i < raw.length; i++) {
    const char = raw.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash |= 0;
  }
  return `anon_${Math.abs(hash).toString(36)}`;
}

/**
 * 获取当前会话匿名 ID
 * 使用 sessionStorage 保证关闭网页后信息不保留
 */
export function getAnonymousSessionId(): string {
  const key = 'tongue_anonymous_session_id';
  let id = sessionStorage.getItem(key);
  if (!id) {
    id = `${getBrowserFingerprint()}_${Date.now().toString(36)}`;
    sessionStorage.setItem(key, id);
  }
  return id;
}
