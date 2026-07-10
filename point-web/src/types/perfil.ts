export interface UserProfile {
  id: number;
  username: string;
  preferredLanguage: string;
  dashboardConfig?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SavedIndicator {
  id: string;
  indicatorId: number;
  name: string;
}

export interface Message {
  id: number;
  senderName: string;
  messageType: 'SYSTEM' | 'ADMIN';
  subject: string;
  content: string;
  isRead: boolean;
  readAt?: string;
  createdAt: string;
  linkUrl?: string;
}

export interface MapBookmark {
  id: string;
  name: string;
  extent: string | null;
  wmsUrl: string | null;
  wmsLayerName: string | null;
  wmsLayerTitle: string | null;
  wmsStyle: string | null;
  createdAt: string;
}

export interface RndgFacetItem {
  name: string;
  label: string;
  count: number;
  recentlyUpdated: boolean;
}

export interface RndgEntryPreview {
  uuid: string;
  title: string | null;
  defaultAbstract: string | null;
  orgName: string | null;
  referenceDate: string | null;
  changeDate: string;
  topicCats: string | null;
  inspireThemeUris: string | null;
}

export interface RndgAlert {
  id: number;
  alertType: string;
  name: string;
  description: string;
  topicCat: string | null;
  rndgEntryUuid: string | null;
  notificationChannels: string[];
  notificationEmail: string | null;
  notificationPhone: string | null;
  isActive: boolean;
  notificationFrequency: string;
  createdAt: string;
}

