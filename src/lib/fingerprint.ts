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
 * 获取匿名设备 ID
 * 使用 localStorage 保证同一设备上长期稳定（关闭浏览器后仍保留），
 * 这样匿名用户的舌诊记录可以在本设备上持久保存，
 * 后续登录时再迁移到云端账号。
 */
export function getAnonymousSessionId(): string {
  const key = 'tongue_device_id';
  let id = localStorage.getItem(key);
  if (!id) {
    id = `${getBrowserFingerprint()}_${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(key, id);
  }
  return id;
}
