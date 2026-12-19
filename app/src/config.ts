/**
 * Конфигурация Jetson Messenger согласно бизнес-плану
 */

export interface AppConfiguration {
  /**
   * Базовые настройки приложения
   */
  base: {
    name: string;
    version: string;
    description: string;
  };

  /**
   * Настройки взаимности и согласия
   */
  consent: {
    mutualConsent: boolean;
    maxLimits: boolean;
    userPreferences: boolean;
    businessOffers: boolean;
  };

  /**
   * Настройки массовых рассылок
   */
  notifications: {
    campaignQueue: boolean;
    segmentation: boolean;
    consentCheck: boolean;
    monitoring: boolean;
  };

  /**
   * Настройки безопасности и конфиденциальности
   */
  security: {
    encryption: boolean;
    auditLogging: boolean;
    dataProtection: boolean;
  };

  /**
   * Настройки AI
   */
  ai: {
    integration: boolean;
    automation: boolean;
    personalization: boolean;
  };
}

/**
 * Конфигурация по умолчанию
 */
export const defaultConfig: AppConfiguration = {
  base: {
    name: 'Jetson Messenger',
    version: '1.0.0',
    description: 'Универсальный мессенджер для личного общения и работы бизнеса с клиентами'
  },
  consent: {
    mutualConsent: true,
    maxLimits: true,
    userPreferences: true,
    businessOffers: true
  },
  notifications: {
    campaignQueue: true,
    segmentation: true,
    consentCheck: true,
    monitoring: true
  },
  security: {
    encryption: true,
    auditLogging: true,
    dataProtection: true
  },
  ai: {
    integration: true,
    automation: true,
    personalization: true
  }
};

/**
 * Конфигурация для бесплатной версии
 */
export const freeVersionConfig: AppConfiguration = {
  ...defaultConfig,
  base: {
    ...defaultConfig.base,
    description: 'Бесплатная версия Jetson Messenger с базовыми функциями'
  },
  consent: {
    ...defaultConfig.consent,
    mutualConsent: true,
    maxLimits: true
  },
  notifications: {
    ...defaultConfig.notifications,
    campaignQueue: false, // Ограниченные возможности в бесплатной версии
    segmentation: false,
    consentCheck: true
  },
  ai: {
    ...defaultConfig.ai,
    integration: false, // Ограниченная интеграция AI в бесплатной версии
    automation: false,
    personalization: false
  }
};

/**
 * Конфигурация для платной версии
 */
export const paidVersionConfig: AppConfiguration = {
  ...defaultConfig,
  base: {
    ...defaultConfig.base,
    description: 'Платная версия Jetson Messenger с полным функционалом'
  },
  consent: {
    ...defaultConfig.consent,
    mutualConsent: true,
    maxLimits: true,
    userPreferences: true,
    businessOffers: true
  },
  notifications: {
    ...defaultConfig.notifications,
    campaignQueue: true,
    segmentation: true,
    consentCheck: true,
    monitoring: true
  },
  ai: {
    ...defaultConfig.ai,
    integration: true,
    automation: true,
    personalization: true
  }
};