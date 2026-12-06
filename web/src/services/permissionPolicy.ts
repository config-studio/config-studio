export type PermRisk = 'safe' | 'low' | 'medium' | 'critical';
export type PermIconType =
  | 'shield-alert'
  | 'file'
  | 'edit'
  | 'terminal'
  | 'server'
  | 'globe'
  | 'key'
  | 'layers';

export interface PermMeta {
  label: string;
  desc: string;
  risk: PermRisk;
  riskLabel: string;
  iconType: PermIconType;
  isUnknown?: boolean;
}

export interface PermissionEvaluation {
  metas: PermMeta[];
  hasCritical: boolean;
  hasUnknown: boolean;
}

/**
 * Evaluates a single declared permission string against the Config Studio capability policy.
 */
export function getPermissionMeta(perm: string, lang: string = 'ru'): PermMeta {
  const isEn = lang === 'en';
  if (!perm || typeof perm !== 'string') {
    return {
      label: 'Invalid Permission',
      desc: isEn ? 'Malformed or empty permission declaration' : 'Некорректное или пустое объявление разрешения',
      risk: 'critical',
      riskLabel: isEn ? 'Invalid / Critical' : 'Ошибка / Критический риск',
      iconType: 'shield-alert',
      isUnknown: true,
    };
  }

  const normalized = perm.trim().toLowerCase();

  switch (normalized) {
    case '*':
      return {
        label: isEn ? 'Full Unrestricted Access (*)' : 'Полный неограниченный доступ (*)',
        desc: isEn
          ? 'Grants unlimited access to all system, terminal, secrets, and files'
          : 'Предоставляет неограниченный доступ ко всей системе, терминалу, секретам и файлам',
        risk: 'critical',
        riskLabel: isEn ? 'Critical (Full Access)' : 'Критический (Полный доступ)',
        iconType: 'shield-alert',
      };
    case 'fs.read':
    case 'fs:read':
      return {
        label: isEn ? 'Read project files' : 'Чтение файлов проекта',
        desc: isEn
          ? 'View configuration and file contents in the working directory'
          : 'Просмотр содержимого конфигураций и файлов в рабочей директории',
        risk: 'low',
        riskLabel: isEn ? 'Low risk' : 'Низкий риск',
        iconType: 'file',
      };
    case 'fs.write':
    case 'fs:write':
      return {
        label: isEn ? 'Write & modify files' : 'Запись и изменение файлов',
        desc: isEn
          ? 'Create, edit, and overwrite configuration files'
          : 'Создание, редактирование и перезапись файлов конфигурации',
        risk: 'medium',
        riskLabel: isEn ? 'Medium risk' : 'Средний риск',
        iconType: 'edit',
      };
    case 'shell.exec':
    case 'terminal.exec':
    case 'process:exec':
      return {
        label: isEn ? 'Execute host terminal commands' : 'Выполнение консольных команд на хосте',
        desc: isEn
          ? 'Run CLI utilities (make, docker, git) and OS processes'
          : 'Запуск CLI-утилит (make, docker, git) и системных процессов в ОС',
        risk: 'critical',
        riskLabel: isEn ? 'High risk' : 'Высокий риск',
        iconType: 'terminal',
      };
    case 'remote.exec':
      return {
        label: isEn ? 'Remote command execution (SSH)' : 'Удаленное выполнение команд (SSH)',
        desc: isEn
          ? 'Initiate commands and sync configs on remote servers'
          : 'Инициация команд и синхронизация конфигов на удаленных серверах',
        risk: 'critical',
        riskLabel: isEn ? 'High risk' : 'Высокий риск',
        iconType: 'server',
      };
    case 'network':
    case 'network.bind':
    case 'network:listen':
    case 'network:fetch':
      return {
        label: isEn ? 'Network access & local servers' : 'Сетевой доступ и локальные серверы',
        desc: isEn
          ? 'Start embedded web servers and send network requests'
          : 'Запуск встроенных веб-серверов и отправка сетевых запросов',
        risk: 'medium',
        riskLabel: isEn ? 'Medium risk' : 'Средний риск',
        iconType: 'globe',
      };
    case 'secrets':
    case 'secrets.access':
      return {
        label: isEn ? 'Access protected credentials' : 'Доступ к защищенным учетным данным',
        desc: isEn
          ? 'Read tokens, access keys, and SSH passwords'
          : 'Чтение токенов, ключей доступа и SSH-паролей',
        risk: 'critical',
        riskLabel: isEn ? 'Critical risk' : 'Критический риск',
        iconType: 'key',
      };
    case 'contextmenu':
      return {
        label: isEn ? 'File explorer context menu' : 'Контекстное меню проводника',
        desc: isEn
          ? 'Add custom actions to the file explorer right-click menu'
          : 'Добавление пользовательских действий в контекстное меню проводника файлов',
        risk: 'safe',
        riskLabel: isEn ? 'Safe' : 'Безопасно',
        iconType: 'layers',
      };
    case 'toolbar':
    case 'ui:toolbar-button':
      return {
        label: isEn ? 'Action toolbar integration' : 'Интеграция в панель действий (Toolbar)',
        desc: isEn
          ? 'Add 1-click action buttons and dropdowns to the top toolbar'
          : 'Добавление кнопок быстрых действий в верхнюю панель инструментов',
        risk: 'safe',
        riskLabel: isEn ? 'Safe' : 'Безопасно',
        iconType: 'layers',
      };
    default:
      if (normalized.startsWith('service:') || normalized.startsWith('service.')) {
        const svc = perm.replace(/^service[:.]/i, '');
        return {
          label: isEn ? `Inter-plugin Service: ${svc}` : `Межплагинный сервис: ${svc}`,
          desc: isEn
            ? `Calls '${svc}' API methods exposed by dependency plugin`
            : `Вызовы API методов сервиса '${svc}', предоставляемого зависимым плагином`,
          risk: 'medium',
          riskLabel: isEn ? 'Medium risk' : 'Средний риск',
          iconType: 'layers',
        };
      }
      if (normalized.startsWith('ui.') || normalized.startsWith('ui:')) {
        return {
          label: isEn ? `Interface: ${perm}` : `Интерфейс: ${perm}`,
          desc: isEn
            ? 'Embed panels, buttons, and tabs into Config Studio UI'
            : 'Встраивание панелей, кнопок и вкладок в интерфейс Config Studio',
          risk: 'safe',
          riskLabel: isEn ? 'Safe' : 'Безопасно',
          iconType: 'layers',
        };
      }
      return {
        label: isEn ? `Unknown Permission: ${perm}` : `Неизвестное разрешение: ${perm}`,
        desc: isEn
          ? 'Unrecognized capability not defined in Config Studio specification. Exercise extreme caution!'
          : 'Нераспознанное ядром разрешение вне официальной спецификации Config Studio. Требуется предельное внимание!',
        risk: 'critical',
        riskLabel: isEn ? 'Unknown / High Risk' : 'Неизвестно / Высокий риск',
        iconType: 'shield-alert',
        isUnknown: true,
      };
  }
}

/**
 * Evaluates a list of permissions and summarizes critical/unknown risk flags.
 */
export function evaluatePermissionsRisk(permissions: string[], lang: string = 'ru'): PermissionEvaluation {
  const metas = permissions.map((p) => getPermissionMeta(p, lang));
  return {
    metas,
    hasCritical: metas.some((m) => m.risk === 'critical'),
    hasUnknown: metas.some((m) => Boolean(m.isUnknown)),
  };
}
