// apiConfig.ts (Root level)
export const API_BASE_URL = 'http://192.168.1.6:3003';

export const API_ENDPOINTS = {
  AUTO_CATEGORIZE: `${API_BASE_URL}/api/auto-categorize`,
  RESURFACE_IDEA: `${API_BASE_URL}/api/resurface-idea`,
  VOICE_TO_TEXT: `${API_BASE_URL}/api/voice-to-text`,
  UPLOAD_IMAGE: `${API_BASE_URL}/api/upload-image`,
  PUSH_POLL: `${API_BASE_URL}/api/push/poll`,
  MODERATE: `${API_BASE_URL}/api/moderate`,
};
