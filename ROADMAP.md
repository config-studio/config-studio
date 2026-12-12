# Config Studio Roadmap & Master Architecture Plan 🗺️

План развития экосистемы **Config Studio** и официальных плагинов.

> Регламент разработки, версионирования (`v2.3.x`), релизов и архивирования задач: см. [GEMINI.md](./GEMINI.md).
> Верхние секции содержат только `- [ ]`; завершённые пункты переносятся в архив под `<details>`.

---

## 🎯 ТЕКУЩИЙ ЭТАП / В РАБОТЕ (Current Sprint: v2.4.0 — v3.0.0 Prep)

> **Стратегический приоритет:** Все промежуточные версии ядра до **v3.0.0** выделены под полировку, баг-фиксы стабильности, регрессионное тестирование и подготовку/тестирование нативного десктопного окружения **Wails**.

### 🛠️ Стабилизация, баг-фиксы и Wails Testing (Спринт v2.4.0 - v2.9.x)
- [ ] Тестирование и адаптация Go-бэкенда под Wails v2/v3 desktop shell.
- [ ] Регрессионное тестирование нативных оконных событий, трея и локальных сокетов.
- [ ] Исправление замечаний и багов пользовательского интерфейса.

---

## 🖧 СВОДНЫЙ КАТАЛОГ И СТАТУС ПЛАГИНОВ ЭКОСИСТЕМЫ (Master Plugin Catalog)

### 1. 🚀 Официальные плагины в разработке и поддержке
*Плагины с опубликованными базовыми версиями, находящиеся в активном развитии:*

| Плагин / Репозиторий | Категория | Текущая версия | Реализовано в ядре и плагине | 🔨 В работе / Следующий этап |
|---|---|:---:|---|---|
| **`config-studio-servers`** | Инфраструктура & Флот | `v1.6.9` | Инвентарь `servers.yaml`, Universal Fleet Switcher, SSH Auto-Onboarding, Core Vault, встроенный агент (`v2.3.18`), Batch Provisioning Engine, `@config-studio/plugin-sdk`, `@config-studio/ui` (`Table`/`List`/`ScrollArea`/`Modal`/`Dropdown`/`Toggle`/`Checkbox`/`Button`/`CopyButton`/`Input`/`Textarea`/`PillTabs`/`ProgressBar`/`Collapsible`/`Callout`/`confirm`/`prompt`), `minAppVersion: 2.3.18` | ▫️ Safe Rollout Engine (Diff & Approve, Canary-first)<br/>▫️ Fleet CLI (параллельный запуск сервисных команд) |
| **`config-studio-web-devkit`** | Веб-разработка | `v1.5.4` | Real-Time Live Preview, безопасный прокси процессов ядра + встроенный static HTTP-сервер, автоподбор порта `:8095`, словари HTML5/PHP, Auto-Closing Tags, DOM Linter + панель «Проблемы», настраиваемые Web Blueprints с импортом/экспортом `.json`, `@config-studio/plugin-sdk`, `minAppVersion: 2.3.28` | ▫️ Интеграция с DevTools Console, Emmet abbreviations |
| **`config-studio-traefik`** | Reverse Proxy | `v1.1.6` | Многофайловый провайдер `/etc/traefik/rules/`, Matrix View, Go-to-Def, Linter, Мастер сервисов, Blueprints (7 рецептов), Doctor, `@config-studio/plugin-sdk`, `@config-studio/ui` (`Table`/`List`/`Modal`/`Checkbox`/`Dropdown`/`Toggle`/`FilterBar`/`StatCard`/`CodeBlock`/`PillTabs`/`StatusBadge`/`Callout`/`EmptyState`/`Button`/`Input`/`Textarea`), `minAppVersion: 2.3.18` | ▫️ Инспектор ACME TLS сертификатов, живая сверка метрик Traefik API |
| **`config-studio-glance`** | Дашборды | `v1.0.5` | Split Preview, каталог Community Widgets с Diff и `${ENV_VAR}`, `$include` навигация и линтер, закладки `Alt+B`, Traefik `batchRead`/SFTP синк, Updater Baremetal/Docker (`window.ConfigStudio.targets`), `@config-studio/plugin-sdk`, `@config-studio/ui` (`List`/`ScrollArea`/`Modal`/`Button`/`CopyButton`/`Input`/`PillTabs`/`StatusBadge`/`CodeBlock`/`prompt`), `minAppVersion: 2.3.18` | ▫️ Поллинг обновлений виджетов по расписанию |
| **`config-studio-docker`** | Контейнеры | `v1.0.4` | Неблокирующая проверка `docker compose config` со строками (Warning), `window.ConfigStudio.targets` (Local/SSH/Agent + probe Docker), Split-панель контейнеров и логов, минимальный конструктор, `@config-studio/plugin-sdk`, `@config-studio/ui` (`List`/`ScrollArea`/`Dropdown`/`Button`/`Input`/`StatusBadge`/`CodeBlock`), `minAppVersion: 2.3.18` | ▫️ Редактор `.env` секретов стека |
| **`config-studio-systemd`** | Демоны Linux | `v1.0.5` | Матрица служб на `@config-studio/ui` (`Table`, `Modal` `xxl`, `Toggle`, `Dropdown`, `ScrollArea`, `FilterBar`, `Callout`, `Button`, `Input`), `window.ConfigStudio.targets` (Local/SSH/Agent), `systemd-analyze verify`, конструктор `.service`/`.timer`, `journalctl` в док, `@config-studio/plugin-sdk`, `minAppVersion: 2.3.18` | ▫️ Пресеты Security Hardening в конструкторе |
| **`config-studio-crontab`** | Планировщик | `v1.0.4` | Конструктор интервалов без цифр, русский Humanizer, расчёт 5 запусков, `window.ConfigStudio.targets` (`@reboot`/`crontab -l` Local/SSH/Agent), Linter, тестовый запуск, `@config-studio/plugin-sdk`, `@config-studio/ui` (`List`/`ScrollArea`/`Dropdown`/`Button`/`Input`/`CodeBlock`/`confirm`), `minAppVersion: 2.3.18` | ▫️ Импорт системных systemd-timers в общую ленту |
| **`config-studio-explorer-plus`** | Проводник | `v1.0.2` | Мультивыбор файлов через `Ctrl+Click` в ядре `FileExplorer`, буфер обмена `Ctrl+C`/`X`/`V` по фокусу, вставка с постфиксом `_copy`, групповое удаление через `ui.confirm`, `@config-studio/plugin-sdk`, `minAppVersion: 2.3.18` | ▫️ Операции над директориями |
| **`config-studio-ui`** | Дизайн-система | `v1.0.0` | Автономная библиотека React-компонентов `@config-studio/ui` (`styles.css`, `tokens.css`, `tailwind-preset`), Dual-Mode интеграция с ядром, живая Vite-витрина на GitHub Pages | ▫️ Расширение коллекции паттернов |
| **`config-studio-plugins`** | Каталог & Реестр | `v1.0.0` | Центральный реестр `registry.json`, редирект на витрину `config-studio-ui`, 1-Click синхронизация локальных и удаленных источников GitHub | ▫️ Проверка целостности и подписей сторонних community-источников |
| **Языковые пакеты (`ru`, `en`, `de`)** | Локализация | `v1.1.0` | Внешние словари `local.json`, 100% покрытие интерфейса Core v2.3.6+ без перекомпиляции JS | ▫️ Синхронное обновление словарей при расширении API новых плагинов |

---

### 2. 📋 Новые планируемые плагины (Очередь разработки)
*Очередь разработки перенесена: `glance`, `docker`, `systemd`, `crontab`, `explorer-plus` перешли в статус **`v1.0.0`** (таблица выше); `mcp` и `makefile` отложены в раздел «Отложенные задачи и бэклог» ниже.*

---

### 3. 🛡️ Архитектурная оптимизация: компоненты, поглощенные ядром
<details>
<summary><b>Показать 7 сервисов, перенесенных из плагинов в базовое ядро Config Studio</b></summary>

В процессе эволюции архитектуры Core First следующие 7 направлений были встроены напрямую в ядро для повышения производительности, безопасности и устранения лишних зависимостей:
1. **`Core Secrets & Vault`** (ранее `config-studio-vault`): безопасное хранение ключей и паролей с AES-256-GCM шифрованием и мастер-паролем.
2. **`Headless SSH & SFTP`** (ранее `config-studio-ssh`): неинтерактивное удаленное исполнение команд, SFTP-клиент и Host Storage.
3. **`Web Terminal (PTY)`** (ранее `config-studio-terminal`): эмулятор xterm.js с WebSocket PTY мостом в нижней панели `BottomDockStrip`.
4. **`Log Streaming Engine`** (ранее `config-studio-journal`): Server-Sent Events канал логов `/api/logs/stream` с пресетами Docker, Journalctl, Syslog.
5. **`Time Machine Backups`** (ранее `config-studio-backup`): автоматические ревизии файлов, визуальный DiffEditor и откат изменений в Monaco.
6. **`Hardware Telemetry`** (ранее `config-studio-sysinfo`): сбор метрик CPU/RAM/диска и системный монитор.
7. **`Embedded Agent Engine`** (ранее `config-studio-remote-agent`): бинарный демон consolidated прямо внутрь плагина `servers` с доставкой через `.cspkg`.

</details>

---

## 📜 ПОЛНЫЕ СПЕЦИФИКАЦИИ ПЛАНИРУЕМЫХ И ЧАСТИЧНО РЕАЛИЗОВАННЫХ ПЛАГИНОВ

Ниже зафиксированы детальные архитектурные и функциональные спецификации для всех 13 плагинов, находящихся в стадии разработки или планирования:

---

### 1. `config-studio-servers` («Серверы и Флот» — v1.6.9)
*Единый центр управления физическими серверами, VPS и кластерами с возможностью массового развертывания агентов.*

- **Текущее состояние:** Выпущены версии v1.0.0 — v1.6.9 (YAML инвентарь `servers.yaml`, Universal Fleet Switcher, SSH Auto-Onboarding, Core Vault, встроенный агент v2.3.18 с доставкой через `.cspkg`, модальные формы, `PillTabs`, `ScrollArea` и контролы полностью на `@config-studio/ui`, типизация через `@config-studio/plugin-sdk`, Batch Provisioning Engine и Batch Link Import).
- **Файловые ассоциации (`fileMatches`):** `["servers.yaml", "servers.yml", "fleet.yaml"]`.
- **Требуемые разрешения ядра (`permissions`):** `ssh.exec`, `secrets.read`, `fs.batchRead`, `ui.toolbar`, `ui.bottomDock`, `ui.modal`.

#### 💡 Отложенные задачи в бэклог (Deferred Backlog):
- [ ] **Fleet CLI (Массовое исполнение сервисных команд)** *(Отложено в бэклог)*:
  - [ ] Выполнение сервисных команд обслуживания (`systemctl restart <unit>`, `docker compose pull && docker compose up -d`, `apt update`) одновременно на выбранной группе серверов.
  - [ ] Вывод результатов в нижний док с группировкой по хостам (вкладки хостов, бейджи статуса OK/ERR, цветовая индикация времени отклика).
- [ ] **Массовая раскатка конфигов (Safe Rollout Engine)**:
  - [ ] Сводный предпросмотр Diff & Approve перед применением файла на выбранную группу узлов (эндпоинт `POST /api/fs/diff`).
  - [ ] Canary-first раскатка (1 тестовый узел с тегом `CANARY` -> валидатор `docker compose config` / `nginx -t` / health check -> раскатка на остальные).
  - [ ] Автоматический план отката (1-Click Rollback) при сбое канарейки.

---

### 2. `config-studio-glance` (Glance Dashboard & Smart Bookmarks Studio)
*Интеллектуальная среда настройки персонального дашборда Glance, экосистемы комьюнити-виджетов и сквозных закладок.*

- **Файловые ассоциации (`fileMatches`):** `["glance.yml", "glance.yaml", "widgets/*.yml", "widgets/*.yaml"]`.
- **Требуемые разрешения ядра (`permissions`):** `ui.splitWebview`, `ui.toolbar`, `ui.contextMenu`, `fs.batchRead`, `ssh.exec`, `secrets.read`.

#### Полная функциональная спецификация:
- [ ] **1-Click Baremetal Binary Updater**:
  - [ ] Автоматическая проверка свежих релизов в официальном репозитории `glanceapp/glance` через GitHub Releases API.
  - [ ] Скачивание скомпилированного Go-бинарника под целевую архитектуру сервера (`linux/amd64` или `linux/arm64`).
  - [ ] Атомарная замена исполняемого файла в `/opt/glance/glance` и быстрый перезапуск службы `systemctl restart glance` за <2 секунд (без Node.js, без компиляции и без риска Out-Of-Memory на дешевых VPS с 512MB RAM).
- [ ] **Каталог Community Widgets (`glanceapp/community-widgets`)**:
  - [ ] Встроенная в плагин интерактивная витрина официальных и комьюнити виджетов (Proxmox, Immich, Nextcloud, AdGuard Home, Uptime Kuma, Jellyfin, Pi-hole, Transmission, Portainer) с поиском и превью внешнего вида.
  - [ ] Установка в 1 клик: автоматическая выгрузка YAML-файла виджета в локальную поддиректорию воркспейса `widgets/<name>.yml`.
  - [ ] Автоматическое внедрение директивы `- $include: widgets/<name>.yml` в целевую секцию страниц файла `glance.yml`.
  - [ ] Безопасный мастер ввода конфиденциальных данных: обнаружение токенов и паролей виджета с предложением сохранить их в Core Vault и подставить безопасные переменные `${VAULT_KEY}`.
- [ ] **Поддержка многофайловой архитектуры директивы `$include`**:
  - [ ] Быстрый переход к определению (Go to Definition): клик по ссылке `- $include: widgets/file.yml` или нажатие `F12` открывает включаемый файл виджета в редакторе с импульсной подсветкой.
  - [ ] Линтер целостности связей: однопроходная проверка физического существования файлов инклюдов через `fs.batchRead` и предупреждение о битых ссылках с помощью маркеров Monaco.
  - [ ] Рефакторинг в 1 клик: действие «Вынести виджет в отдельный файл $include» с автоматическим переносом YAML-блока в `widgets/` и заменой на директиву включения.
- [ ] **Универсальный генератор закладок в любом документе (Any-Document Bookmark Generator)**:
  - [ ] Автодетекция веб-сервисов: при редактировании файлов Docker Compose, Nginx `.conf`, Traefik `ser-*.yml`, Kubernetes или Markdown плагин парсит директивы портов (`ports: 8080:80`), внешние хосты `Host(example.com)` и веб-ссылки `http://...`.
  - [ ] Пункт контекстного меню редактора и кнопка тулбара: «🔖 Добавить закладку в Glance».
  - [ ] Горячая клавиша `Alt+B`: мгновенный вызов модального окна добавления закладки с автозаполнением URL, заголовка и выбором группы в `glance.yml`.
  - [ ] Пакетный импортер (Batch Bookmark Importer): генерация группы закладок в Glance из всех веб-сервисов открытого проекта в 1 клик.
- [ ] **1-Click синхронизация с Traefik**:
  - [x] Межплагинная интеграция: пакетное чтение файлов каталога `/etc/traefik/rules/ser-*.yml` через `fs.batchRead` *(Реализовано в ядре v2.3.3)*.
  - [ ] Автоматическая генерация или обновление карточек сервисов с иконками и доменами в `glance.yml`.
- [x] **Живой Split-Screen предпросмотр дашборда и AST Outline** *(Реализовано в ядре v2.3.4)*:
  - [x] Регистрация правой панели через Core Split API (`window.ConfigStudio.registerSplitWebview`).
  - [x] Отображение живого веб-интерфейса Glance (`http://<host>:8080`) бок о бок с редактором YAML с сохранением скролла.
  - [x] Автоматическая перезагрузка фрейма (`refreshOnSave: true`) при каждом сохранении `Ctrl+S` в `glance.yml` или файлах `widgets/*.yml`.
  - [x] Поддержка пользовательских провайдеров AST Outline в ядре (`outlineProviders`) с навигацией по клику.

---

### 3. `config-studio-docker` (Docker & Compose Studio)
*Профессиональная среда разработки, валидации и управления контейнеризированными стеками Docker Compose.*

- **Файловые ассоциации (`fileMatches`):** `["docker-compose.yml", "docker-compose.yaml", "compose.yml", "compose.yaml", "Dockerfile", "Dockerfile.*"]`.
- **Требуемые разрешения ядра (`permissions`):** `ui.toolbar`, `ui.contextMenu`, `ui.bottomDock`, `ssh.exec`, `logs.stream`, `fs.batchRead`.

#### Полная функциональная спецификация:
- [ ] **Интерактивный конструктор Compose-файлов**:
  - [ ] Визуальные формы настройки сервисов (`services`), постоянных хранилищ (`volumes`), изолированных сетей (`networks`) и переменных окружения (`environment`, `env_file`).
  - [ ] Двунаправленная синхронизация (Bi-directional Binding): любые изменения в визуальной форме мгновенно обновляют YAML в Monaco Editor и наоборот.
  - [ ] Интеллектуальный автокомплит популярных образов Docker Hub с версиями (tags) и синтаксиса монтирования томов.
- [ ] **Каталог шаблонов лучших практик (Blueprints)**:
  - [ ] Готовые проверенные конфигурации:
    - Стек СУБД: PostgreSQL + PgAdmin / Redis + Redis Commander.
    - Веб-стек: Traefik v3 + Whoami + SSL ACME.
    - Стек мониторинга: Prometheus + Grafana + Node Exporter.
    - Стек бэкапов: Restic / BorgBackup с расписанием.
- [ ] **Pre-Save Remote Validation (`docker compose config`)**:
  - [ ] При нажатии `Ctrl+S` или попытке отправки файла по SFTP на целевом хосте неинтерактивно вызывается `docker compose config` через Headless SSH API.
  - [ ] В случае синтаксических ошибок, циклических зависимостей `depends_on`, невалидных портов или незаданных переменных окружения всплывает Pre-Save Guard с блокировкой записи и строчной подсветкой ошибок.
- [ ] **Action Toolbar (1-Click панель управления стеком)**:
  - [ ] Кнопки быстрых действий в шапке редактора: `[ ▶ Compose Up -d ]`, `[ ⏹ Down ]`, `[ 🔄 Restart ]`, `[ ⬇ Pull ]`.
  - [ ] Индикатор текущего статуса стека: Running / Stopped / Degraded.
- [x] **Стриминг логов в реальном времени (Bottom Dock)** *(Реализовано в ядре v2.3.5)*:
  - [x] Потоковый вывод `docker compose logs -f --tail=200` через потоковый сервис ядра (Log Streaming Service v2.3.5) без искажений PTY.
  - [x] Фильтрация потока по уровням, пауза автопрокрутки, полнотекстовый поиск, лаунчер пресетов Docker Compose в нижнем доке.
- [ ] **Интерактивный Dashboard контейнеров и портов**:
  - [ ] Вкладка в нижней панели: список активных контейнеров, статус healthcheck, потребление памяти/CPU и кликабельные сетевые порты (`http://localhost:XXXX`).

---

### 4. `config-studio-nginx` (Nginx & Web Server Studio)
*Инструмент конструирования, удаленной проверки синтаксиса и управления виртуальными хостами веб-сервера Nginx.*

- **Файловые ассоциации (`fileMatches`):** `["nginx.conf", "*.conf", "/etc/nginx/**"]`.
- **Требуемые разрешения ядра (`permissions`):** `ui.toolbar`, `ui.contextMenu`, `ssh.exec`, `fs.batchRead`, `secrets.read`.

#### Полная функциональная спецификация:
- [ ] **Визуальный конструктор блоков конфигурации**:
  - [ ] Генератор секций `http`, `server`, `location`, `upstream`.
  - [ ] Интеллектуальный справочник директив с валидацией контекста использования (запрет директив уровня `http` внутри `location`).
  - [ ] Автокомплит заголовков безопасности: HSTS, X-Frame-Options, CSP, Referrer-Policy, CORS.
- [ ] **Каталог архитектурных шаблонов (Blueprints)**:
  - [ ] Реверс-прокси для современных веб-приложений (Next.js, Node.js, Go, Python) с поддержкой WebSocket и апстримов.
  - [ ] Оптимальный хостинг Single Page Applications (SPA) с корректным роутингом `try_files $uri /index.html`.
  - [ ] Конфигурация статического кэширования медиа-файлов со сжатием Brotli/Gzip.
  - [ ] SSL/TLS профили безопасности от Mozilla (Modern / Intermediate).
- [ ] **Pre-Save Syntax Check (`nginx -t`)**:
  - [ ] Автоматическое выполнение команды `sudo nginx -t` на удаленном сервере перед сохранением или выгрузкой конфига.
  - [ ] При обнаружении ошибок парсинга (пропущенная точка с запятой, незакрытая скобка, конфликт портов) выдается предупреждение с точным указанием номера строки и имени файла.
- [ ] **1-Click Управление сайтами (`sites-available` ➔ `sites-enabled`)**:
  - [ ] Обзор всех доступных виртуальных хостов на сервере.
  - [ ] Включение и отключение сайтов в 1 клик через создание/удаление символических ссылок в `/etc/nginx/sites-enabled/`.
  - [ ] Кнопка безопасного применения изменений `[ 🔄 Nginx Reload ]` (выполняет цепочку `nginx -t && systemctl reload nginx`).
- [ ] **Монитор срока годности SSL/TLS сертификатов**:
  - [ ] Автоматическое извлечение путей `ssl_certificate` из активного конфига.
  - [ ] Запрос срока окончания сертификата через SSH (`openssl x509 -enddate -noout`).
  - [ ] Предупреждающие цветовые бейджи за 30, 14 и 3 дня до истечения срока действия с рекомендацией обновления Certbot.

---

### 5. `config-studio-systemd` (Systemd Service & Timer Studio)
*Генератор надежных Unit-файлов, аудит изолированности сервисов и оперативное управление демонами Linux.*

- **Файловые ассоциации (`fileMatches`):** `["*.service", "*.timer", "*.mount", "*.socket", "/etc/systemd/system/**", "/lib/systemd/system/**"]`.
- **Требуемые разрешения ядра (`permissions`):** `ui.toolbar`, `ui.contextMenu`, `ui.bottomDock`, `ssh.exec`, `logs.stream`.

#### Полная функциональная спецификация:
- [ ] **Конструктор Unit-файлов с лучшими практиками надежности**:
  - [ ] Визуальные формы создания секций `[Unit]`, `[Service]`, `[Install]`, `[Timer]`.
  - [ ] Готовые пресеты отказоустойчивости: автоматический перезапуск (`Restart=always`, `RestartSec=5s`), ограничения потребления ресурсов (`MemoryMax=512M`, `CPUQuota=50%`).
  - [ ] Пресеты песочницы безопасности (Hardening): `ProtectSystem=strict`, `ProtectHome=yes`, `NoNewPrivileges=yes`, `PrivateTmp=yes`.
- [ ] **Удаленная валидация синтаксиса (`systemd-analyze verify`)**:
  - [ ] Проверка корректности структуры юнита на целевом хосте перед сохранением файла.
- [ ] **Контекстная автодетекция службы**:
  - [ ] Определение ассоциированного сервиса из любого открытого в редакторе конфигурационного файла:
    - `nginx.conf` ➔ `nginx.service`
    - `postgresql.conf` ➔ `postgresql.service`
    - `redis.conf` ➔ `redis-server.service`
- [ ] **Action Toolbar & Жизненный цикл службы**:
  - [ ] Кнопки в тулбаре редактора: `[ ⚡ daemon-reload ]`, `[ ▶ Start ]`, `[ ⏹ Stop ]`, `[ 🔄 Restart ]`, `[ 📊 Status ]`.
  - [ ] Статусный бейдж в строке состояния (`active (running)`, `inactive (dead)`, `failed`).
- [ ] **Превью логов службы в Bottom Dock**:
  - [ ] Однокликовое открытие журнала службы `journalctl -u <unit> -n 50 --no-pager` в нижней док-панели.

---

### 6. `config-studio-journal` (Journalctl & Syslog Streamer) — 🛡️ ПОГЛОЩЕН ЯДРОМ (v2.3.5)
*Высокопроизводительный просмотрщик и стример системных логов в реальном времени. Полностью реализован как встроенный компонент нижней док-панели ядра (Bottom Dock Strip).*

- **Статус:** **100% ВЫПОЛНЕНО И ПОГЛОЩЕНО ЯДРОМ (v2.3.5)**.
- **Файловые ассоциации (`fileMatches`):** `["*.log", "/var/log/**"]` (а также пресеты лаунчера логов ядра).

#### Реализованный функционал ядра:
- [x] **Потоковый стриминг системных логов в реальном времени**: подключение к `journalctl -f`, `/var/log/syslog`, `dmesg`, `docker compose logs` через Log Streaming Service ядра v2.3.5 (SSE `GET /api/logs/stream`).
- [x] **Чистый рендеринг без управляющих символов терминала**: очистка PTY через `StripANSI`.
- [x] **Интеллектуальная фильтрация и уровни важности**: Emergency/Crit, Error, Warning, Info, Debug в компоненте `LogViewer`.
- [x] **Эргономика анализа логов**: пауза потока при наведении/клике (Freeze Stream), полнотекстовый поиск, цветовая дифференциация.
- [x] **Встроенный лаунчер логов (`LogStreamLauncher.tsx`)**: выбор локального узла или любого SSH-хоста ядра, запуск системных пресетов (Docker, Systemd Journal, Syslog, Dmesg) с поддержкой sudo и кастомных команд.

---

### 7. `config-studio-crontab` (Crontab & Timers Visualizer)
*Визуальный планировщик периодических задач с расшифровкой выражений на естественный язык.*

- **Файловые ассоциации (`fileMatches`):** `["crontab", "cron.*", "/etc/cron*/**", "/etc/crontab"]`.
- **Требуемые разрешения ядра (`permissions`):** `ui.toolbar`, `ui.panels`, `ssh.exec`.

#### Полная функциональная спецификация:
- [ ] **Визуальный редактор расписаний Cron**:
  - [ ] Управление пользовательскими расписаниями (`crontab -l`, `crontab -e`) и системными файлами (`/etc/cron.d/*`, `/etc/crontab`).
  - [ ] Конструктор интервалов: выбор периодичности кликом мыши (минуты, часы, дни месяца, месяцы, дни недели) без необходимости ручного ввода пяти звездочек.
- [ ] **Человекочитаемый перевод расписания (Cron Humanizer)**:
  - [ ] Интеллектуальный транслятор синтаксиса на естественный русский язык (например, `*/15 0-4 * * 1-5` ➔ *«Каждые 15 минут с 00:00 до 04:59, с понедельника по пятницу»*).
  - [ ] Визуальный календарь: расчет и вывод точного расписания следующих 5 запусков задачи.
- [ ] **Тестовый запуск и аудит (Test Run & Lint)**:
  - [ ] Кнопка `[ ▶ Тестовый запуск ]` для проверки выполнения команды на удаленном сервере с фиксацией кода возврата, времени работы и вывода stdout/stderr.
  - [ ] Linter предупреждений: подсветка отсутствия абсолютных путей к утилитам (`curl` вместо `/usr/bin/curl`), предупреждение о пропущенном символе новой строки в конце crontab.

---

### 8. `config-studio-wireguard` (WireGuard VPN & Tunnel Studio)
*Визуальный конфигуратор защищенных туннелей WireGuard, генератор ключей и QR-кодов для клиентов.*

- **Файловые ассоциации (`fileMatches`):** `["wg0.conf", "wg*.conf", "/etc/wireguard/**"]`.
- **Требуемые разрешения ядра (`permissions`):** `ui.toolbar`, `ui.splitWebview`, `ssh.exec`, `secrets.read`.

#### Полная функциональная спецификация:
- [ ] **Визуальный конфигуратор интерфейса и клиентов**:
  - [ ] Настройка секции сервера `[Interface]`: приватный ключ, IP-подсеть (`10.8.0.1/24`), порт прослушивания (`51820`), правила iptables для NAT (`PostUp` / `PostDown`).
  - [ ] Табличный менеджер клиентов `[Peer]`: имя клиента, автоматическое назначение свободного IP без коллизий, список разрешенных IP (`AllowedIPs`), Endpoint и Keepalive.
- [ ] **Генератор ключей и QR-кодов в 1 клик**:
  - [x] Поддержка безопасного хранения ключевых пар Curve25519 в Core Vault *(Реализовано в ядре)*.
  - [x] Правая сплит-панель редактора для вывода QR-кода готового конфига через Core Split API (`registerSplitWebview`) *(Реализовано в ядре v2.3.4)*.
  - [ ] Локальная криптографическая генерация ключевых пар Curve25519 (Private / Public Key) и PresharedKey.
  - [ ] Скачивание готового файла `client.conf` в 1 клик.
- [ ] **Мониторинг рукопожатий и трафика (Handshake Monitor)**:
  - [ ] Чтение телеметрии `wg show` через Headless SSH API.
  - [ ] Отображение актуального статуса каждого пира: время последнего рукопожатия (Last Handshake), объем переданных и принятых байт, статус онлайн/офлайн.

---

### 9. `config-studio-singbox` (Sing-box Rule Routing Studio)
*Интеллектуальный конструктор узлов и матричного роутинга для универсального прокси-клиента Sing-box.*

- **Файловые ассоциации (`fileMatches`):** `["sing-box.json", "config.json", "*.json", "*.json5"]`.
- **Требуемые разрешения ядра (`permissions`):** `ui.toolbar`, `ui.panels`, `ssh.exec`, `fs.batchRead`.

#### Полная функциональная спецификация:
- [ ] **Интеллектуальный редактор структуры JSON / JSON5**:
  - [ ] Парсинг и валидация схемы Sing-box с поддержкой комментариев (JSON5).
  - [ ] Иерархическое дерево навигации по ключевым секциям: `inbounds`, `outbounds`, `route`, `dns`, `experimental`.
- [ ] **Конструктор протоколов и входящих/исходящих узлов**:
  - [ ] Готовые формы добавления узлов: VLESS (Reality, XTLS), Shadowsocks (2022), Trojan, Hysteria 2, TUIC, WireGuard.
  - [ ] Проверка обязательных параметров: UUID, публичный ключ Reality, SNI, порты и алгоритмы шифрования.
- [ ] **Визуальный матричный роутинг (Route Rules Configurator)**:
  - [ ] Интерактивный конструктор правил: маршрутизация по категориям `geosite` (`geosite:category-ads-all`, `geosite:google`), базам `geoip` (`geoip:ru`, `geoip:private`), портам и доменным суффиксам.
  - [ ] Наглядная матрица привязки правил к исходящим узлам (`outbounds`: Direct, Block, Proxy, Warp).
- [ ] **Pre-Save Remote Validation (`sing-box check`)**:
  - [ ] Выполнение проверки синтаксиса и схемы на сервере перед сохранением файла.

---

### 10. `config-studio-makefile` (Makefile Runner & Build Streamer)
*Автоматизация выполнения сборочных сценариев и DevOps-команд со строгой файловой привязкой.*

- **Файловые ассоциации (`fileMatches`):** `["Makefile", "makefile", "GNUmakefile", "*.mk"]`.
- **Требуемые разрешения ядра (`permissions`):** `ui.toolbar`, `ui.panels`, `ui.bottomDock`, `terminal.exec`, `logs.stream`.

#### Полная функциональная спецификация:
- [ ] **Строгая файловая ассоциация (`fileMatches`)**:
  - [ ] Кнопки и панели плагина активируются строго при открытии файлов Makefile, гарантируя нулевое визуальное захламление интерфейса при редактировании обычных конфигов.
- [ ] **Автопарсинг целей и документации (Targets & Docstrings)**:
  - [ ] Автоматическое извлечение всех объявленных целей (`build`, `test`, `run`, `deploy`, `lint`, `clean`).
  - [ ] Считывание однострочных комментариев-описаний к целям (например, `## Build production binary`).
- [ ] **Action Toolbar со сплит-кнопкой запуска**:
  - [ ] Кнопка в тулбаре редактора `[ ▶ Run: default ▾ ]` с выпадающим списком всех найденных целей.
  - [ ] Нажатие клавиши `F5` запускает выполнение дефолтной или последней выбранной цели.
  - [ ] Отображение дерева целей в панели структуры (Outline) с возможностью запуска по двойному клику.
- [ ] **Потоковый стриминг сборки в Bottom Dock**:
  - [ ] Вывод stdout/stderr компилятора в реальном времени с подсветкой синтаксиса ошибок, фиксацией затраченного времени и итогового кода возврата.

---

### 11. `config-studio-mcp` (Model Context Protocol & Code Mode Engine)
*Превращение Config Studio в официальный MCP-сервер и локальную песочницу для ИИ-ассистентов.*

- **Файловые ассоциации (`fileMatches`):** `["*"]` (глобальный инфраструктурный плагин).
- **Требуемые разрешения ядра (`permissions`):** `secrets.read`, `fs.batchRead`, `ssh.exec`.

#### Полная функциональная спецификация:
- [ ] **Стандартный MCP-сервер для внешних ИИ (Claude Desktop, Cursor, Antigravity, Ollama)**:
  - [ ] Экспорт стандартных инструментов MCP:
    - `read_config(path)`: чтение файла с извлечением структуры AST.
    - `validate_structure(content, format)`: валидация синтаксиса встроенным ядром Config Studio (YAML, JSON, TOML, ENV).
    - `diff_config(path, new_content)`: генерация безопасного side-by-side diff.
    - `deploy_remote(server_id, path)`: доставка файла на целевой узел через флотовый механизм.
  - [ ] Экспорт ресурсов MCP:
    - `config-studio://projects/tree`: актуальное дерево файлов открытого воркспейса.
    - `config-studio://servers/status`: список подключенных серверов и их доступность.
- [ ] **Изоляция и Human-in-the-loop Approve Guard**:
  - [ ] По умолчанию все инструменты MCP функционируют строго в режиме Read-Only.
  - [ ] Любое деструктивное действие (запись файла, выполнение shell-команды, раскатка конфига) блокируется до явного подтверждения пользователем в модальном диалоге Config Studio.
- [x] **Архитектура Code Mode (Эфемерная песочница Goja в ядре)** *(Реализовано в ядре v2.3.7)*:
  - [x] Интеграция чистого Go-интерпретатора JS `github.com/dop251/goja` в пакете ядра `internal/sandbox`.
  - [x] Zero-Overhead в покое: 0 байт heap памяти, пока нет вызовов; инициализация и очистка за <1 мс через GC Go.
  - [x] Безопасный фасад ядра `cs.*`: строго изолированный доступ к инвентарю серверов (`cs.servers`), SSH-хостам (`cs.hosts`), SSH-командам (`cs.ssh`), файловой системе (`cs.fs`) и хранилищу секретов (`cs.vault`) с таймаутом (10 сек) и лимитом глубины стека.
  - [x] REST API `POST /api/sandbox/eval` для изолированного выполнения скриптов.
  - [ ] Мета-инструмент `execute_script(code)` и пользовательские макросы автоматизации в интерфейсе (Script Book).

---

### 12. `config-studio-explorer-plus` (Dev & File Tools)
*Расширенные операции над файлами, групповые действия и буфер обмена в проводнике редактора.*

- **Файловые ассоциации (`fileMatches`):** `["*"]` (проводник файлов).
- **Требуемые разрешения ядра (`permissions`):** `ui.contextMenu`, `fs.operations`.

#### Полная функциональная спецификация:
- [ ] **Полноценный буфер обмена в проводнике**:
  - [ ] Поддержка горячих клавиш `Ctrl+C` (копировать), `Ctrl+X` (вырезать), `Ctrl+V` (вставить) при фокусе на дереве файлов.
  - [ ] Вставка скопированного файла в выбранную папку с автоматическим разрешением коллизий (`filename_copy.yaml`).
- [ ] **Дублирование в 1 клик (Duplicate)**:
  - [ ] Мгновенное клонирование файла с генерацией суффикса копии для быстрого тестирования альтернативных конфигов.
- [ ] **Быстрые бэкапы (.bak / Quick Backup)**:
  - [x] Автоматические снимки Time Machine с DiffEditor и откатом в 2 клика *(Реализовано в ядре v2.0+)*.
  - [ ] Создание локальной резервной копии перед опасными правками с временной меткой (`nginx.conf.bak` или `app.2026-11-16.bak`).
- [ ] **Групповые операции (Multi-select)**:
  - [ ] Выделение группы файлов через `Shift` / `Ctrl` для массового копирования, перемещения или удаления.
- [x] **Расширение контекстного меню проводника** *(Реализовано в ядре v2.3.0+)*:
  - [x] Интеграция со слотом Context Menu Provider (`window.ConfigStudio.contextMenu`): вызов внешних плагинных действий.

---

### 13. `config-studio-web-devkit` (Web DevKit & Live Environment — v1.5.3 выпущен)
*Полноценная среда веб-верстки и PHP-разработки: словари тегов, автозакрытие парных тегов, DOM-валидация и веб-шаблоны.*

- **Текущее состояние:** Выпущены версии v1.0.0 — v1.5.3 (Live Preview в iframe со Split API v2.3.4, посимвольный рендеринг в реальном времени Real-Time Live Preview без сохранения в v1.4.0, Zero-Jitter скролл, динамический заголовок `<title>` и фавиконка, имитация панели Chrome Browser и Blueprints на `@config-studio/ui` Button/ScrollArea/Modal, выбор устройств Desktop / Tablet / Mobile, запуск встроенного сервера :8085, AST Outline HTML/PHP, словари HTML5 с 110+ тегами и атрибутами, словари PHP с суперглобалами и 100+ функциями, Auto-Closing Tags, клиентский DOM Structure Linter с Warning-маркерами, библиотека веб-шаблонов Blueprints, Zero-Binary сборщик `pack.js`, внешняя локализация `local.json`, SDK `@config-studio/plugin-sdk`).
- **Файловые ассоциации (`fileMatches`):** `[".html", ".htm", ".xhtml", ".php", ".phtml", ".svg", ".vue", ".css", ".js"]`.
- **Требуемые разрешения ядра (`permissions`):** `ui.splitWebview`, `ui.panels`, `ui.toolbar`, `ui.contextMenu`, `terminal.exec`, `network.bind`.

#### 📋 Запланированный функционал следующих этапов:
- [ ] **Интеграция с DevTools Console**: перехват и отображение логов `console.log`, `console.error` из iframe прямо во встроенную панель терминала/дока.
- [ ] **Поддержка Emmet-сокращений**: разворачивание аббревиатур (например, `div.container>ul>li*3`) по клавише Tab в Monaco Editor.

---

## 🗄️ АРХИВ ВЫПОЛНЕННЫХ ЭТАПОВ (Released)

<details>
<summary><b>🌐 Детали релиза v2.3.28: Прокси процессов плагинов, встроенный static HTTP-сервер и маркеры Monaco в «Проблемах» (`web-devkit` v1.5.4)</b></summary>

- [x] **Ядро Go (`internal/plugin`, `internal/server`)**:
  - [x] В `Runner` добавлены `StartProcessWithOptions`, `StartStaticServer` (`mode: "static"` без внешней зависимости от Python), `pickFreeLoopbackPort` (`autoPort`), `WaitReady`, подстановка `{port}` и криптографический 256-bit `ProxyToken` / `ProxyURL`.
  - [x] Безопасный reverse proxy `/api/plugin-processes/{id}/p/{token}/{path...}` для изолированных превью-`iframe` (в т.ч. за HTTPS/Traefik) со снятием чувствительных заголовков (`Cookie`/`Authorization`/`X-API-Key`), удалением `X-Frame-Options`, переписыванием `Location` и резолвом `rootId` (с защитой от path traversal).
- [x] **Frontend ядра & Контракты (`config-studio-plugin-docs`)**:
  - [x] Хук `useMonacoMarkers` и прокручиваемый `ProblemsTab` (счётчик ошибок/предупреждений и бейдж источника в `BottomDockStrip`).
  - [x] В `window.ConfigStudio` добавлены `listProcesses`, `getProcessLogs` и расширенные опции `startProcess`; в `Editor.tsx` зафиксированы `quickSuggestions` + `suggestOnTriggerCharacters`.
  - [x] Синхронизированы определения типов `types/config-studio.d.ts` в `config-studio-plugin-docs`.
- [x] **Плагин `config-studio-web-devkit` `v1.5.4`**:
  - [x] Цепочка сервера `php` → встроенный static-сервер ядра с портом `:8095`, автоподбором порта, корректным кодированием подпутей и устранением конфликта `src`/`srcdoc`.
  - [x] Исправлено автодополнение HTML5 (`<br` без двойного `<<`) и PHP (`$_` без двойного `$$` и пробельного спама), синхронизация адресной строки превью.
  - [x] Панель настроек плагина (`data/plugin-settings/web-devkit.json`): порт, тумблеры и полный CRUD + экспорт/копирование/импорт Blueprints (`.json`).

</details>

<details>
<summary><b>🔐 Детали релиза v2.3.23: Единое кроссбраузерное маскирование паролей (`@config-studio/ui` v1.0.2)</b></summary>

- [x] **Дизайн-система `@config-studio/ui` `v1.0.2`**:
  - [x] В `Input` добавлен `maskMode` (`auto` | `css` | `native`) и CSS-класс `.cs-password-masked` (`-webkit-text-security: disc`), устраняющий двойную иконку «глаз» в Firefox/Edge на полях с `peekable` при сохранении нативного `type="password"` для менеджеров паролей на `LoginScreen`.
  - [x] Блокировка `onCopy`/`onCut` при скрытом тексте, динамический правый отступ под 1 или 2+ кнопки, юнит-тесты `Input.test.tsx` и примеры в витрине.
- [x] **Ядро `config-studio/web`**:
  - [x] Выровнены `VaultUnlockModal` (`autoComplete="off"`), `EditHostModal` (`peekable`) и `mountInput` (`maskMode`).

</details>

<details>
<summary><b>✨ Детали релиза v2.3.22: Багфиксы `v2.3.21`, карточка ошибки AST и новый логотип `AppLogo`</b></summary>

- [x] **Безопасность и настройки (`BUG-002`)**:
  - [x] Убран скрытый дефолтный пароль на чистой установке, сброс `AuthPass` при отключении авторизации, частичный `POST /api/settings` без затирания булевых флагов.
  - [x] Бейджи статуса пароля (`passwordSet`/`passwordNotSet`), валидация `authPassError` и подсказка сброса в `SecurityTab`.
- [x] **Экран входа и частицы (`BUG-001`, `UX-001`)**:
  - [x] Убрана блокировка анимации частиц по `prefers-reduced-motion`, удалена нижняя строка `Config Studio • Cloud Config Editor` с карточки входа.
- [x] **AST и «Быстрый переход» (`StructureOutline`, `Editor`)**:
  - [x] Перенос длинных токенов в карточке ошибки AST + кнопка перехода на точную строку/колонку с подсветкой.
  - [x] Фильтрация ленты «Быстрый переход» (первый элемент + структурные узлы) и бейдж `+{overflowCount}`.
- [x] **Новый базовый логотип `AppLogo` (`FEAT-001`)**:
  - [x] Компонент `AppLogo` с динамическим градиентом от `accentColor`, замена старых квадратов `CS` в `Header`, `LoginScreen`, `GeneralTab`, favicon и `README.md`, эндпоинт `DELETE /api/branding/icon` + кнопка «Сбросить на базовую».

</details>

<details>
<summary><b>🛡️ Детали релиза v2.3.21: Системные багфиксы ядра (`BUG-001..015`), UX-улучшения (`UX-001..004`) и `@config-studio/ui` v1.0.1</b></summary>

- [x] **Безопасность и бэкенд (`BUG-006`, `BUG-010`, `BUG-011`)**:
  - [x] Единый маппер `HostToSSHConfig`, закрытие спуфинга заголовков и явная обработка `403 untrusted_proxy` в `/api/auth/status` и `authMiddleware`.
  - [x] Хеширование `auth_pass` через `bcrypt` с автомиграцией, `hasAuthPass`, запрет включения `AuthEnabled` без пароля и инвалидация прочих сессий при смене учётных данных.
  - [x] Публичный безопасный `branding` в `GET /api/auth/status` и настройка `login_particles_enabled`.
- [x] **Фронтенд, i18n и дизайн-система (`@config-studio/ui` `v1.0.1`)**:
  - [x] Портальный `Dropdown`, padding `Modal.Body`, контраст активной строки `DataTable`, новый `ColorPicker`, скрытие нативного reveal в password-инпутах.
  - [x] SSE-стрим логов через `webFetch`, передача `SSHHost` в терминал, экран блокировки `403`, `autoComplete` на всех паролях, чистка `DiffEditor`, стабильный `iconVersion`, `StatCard`/`CopyButton` в свойствах файла и аудите, 35 новых ключей i18n + тест паритета `ru.json`/`en.json`.
- [x] **UX-улучшения (`UX-001..004`)**:
  - [x] Восстановление открытых вкладок и блок «Недавние файлы» через серверный `GET/PUT /api/ui-state` (`ui_state.json`) с настройкой `startupBehavior`.
  - [x] Сохранение настроек без закрытия `SettingsModal` и без сброса активной вкладки; 2-колоночная раскладка «Язык + Тема».
  - [x] Интерактивный Canvas 2D Particle Mesh фон на `LoginScreen` в цветах текущей темы с поддержкой `prefers-reduced-motion`, `visibilitychange` и тумблером в настройках.

</details>

<details>
<summary><b>🧩 Детали релиза v2.3.20: Внешний @config-studio/ui v1.0.0 & Сквозная модуляризация</b></summary>

- [x] **Вынос дизайн-системы `@config-studio/ui` (`config-studio-ui` `v1.0.0`)**:
  - [x] Репозиторий `config-studio/config-studio-ui` с Dual-Mode (`UI_LOCAL=1`/`0`), автономным `styles.css` без сброса стилей, `tokens.css`, `tailwind-preset` и живой Vite-витриной на GitHub Pages.
  - [x] Адаптер плагинного моста перенесён в `web/src/services/uiBridge/`.
- [x] **Go-бэкенд (швы DI и структурированные ошибки)**:
  - [x] Введён слой `internal/apperr`, DI `HTTPDoer` в `internal/fleet`, `nullSandboxFS` в `internal/server`, декомпозиция `internal/fs` (`pathguard.go`, `search.go`, `batch.go`) и `internal/plugin` (`registry.go`, `locales.go`, `lifecycle.go`).
- [x] **Фронтенд и SDK плагинов**:
  - [x] Включён `strict: true`, настроен `eslint.config.js` с архитектурными границами, изолированы области в `App.tsx` через компактный `ErrorBoundary`, вынесены чистые сервисы (`permissionPolicy`, `outlineTree`, `treeOperations`, `editorThemes`, `terminalSocket`).
  - [x] `@config-studio/plugin-sdk` обновлён до `v2.4.0` (транспортный фасад и `@config-studio/plugin-sdk/testing`), обновлены `config-studio-plugin-template` и `config-studio-servers`.

</details>

<details>
<summary><b>⚡ Детали релиза v2.3.19: SSH Pool, SHA-256 CSPKG, Scoped Hot-Unload, Code-Splitting & Clean Code</b></summary>

- [x] **TTL-пул SSH/SFTP-соединений (`internal/ssh/pool.go`)**:
  - [x] Добавлен мультиплексированный пул `*gossh.Client` (`idleTTL = 3m`, `keepalive = 30s`, `maxConns = 32`) с привязкой ключа к `ResolveCredentials` и прозрачным ретраем при обрыве транспорта для SFTP и `ExecuteCommand`.
- [x] **Сквозная проверка `.cspkg` по SHA-256 (`internal/plugin`, `PluginConsentModal`)**:
  - [x] Вычисление SHA-256 до распаковки, автоподхват `<url>.sha256` и `CatalogItem.SHA256`, жёсткая блокировка (`security violation`) при несовпадении, отображение `SHA-256 Verified` / `Unverified checksum` в окне подтверждения.
- [x] **Лимиты HTTP-запросов, `decodeJSON[T]`, таймауты агента и ротация `audit.jsonl`**:
  - [x] Унифицировано декодирование JSON (`2 MB` для API, `64 MB` для файлов/SFTP/профилей, `413 Payload Too Large`), добавлены `ReadHeaderTimeout`/`IdleTimeout` в `internal/agent`, ротация `audit.jsonl` (`10 MB × 2`) и чтение хвоста `<= 2 MB` на старте.
- [x] **Типизированный `bridge/*` и Scoped Hot-Unload (`@config-studio/plugin-sdk` `v2.3.20`)**:
  - [x] Разбит `pluginBridge.ts` на модули `services/bridge/*`, добавлен `ConfigStudio.onUnload` и автоматическая очистка подписок (`onFileOpen`, `onFileSave`, `outlineProviders`, Monaco completion providers) при выгрузке плагина.
- [x] **Декомпозиция UI, `React.lazy` и защита деревьев (`DIR_RENDER_BATCH = 300`)**:
  - [x] Переведены на `React.lazy` модалки `AppModals` и `SftpDualPaneModal` (стартовый чанк `index-*.js` снижен с `536 KB` до `372 KB`), добавлена порционная догрузка `+300` в `FileExplorer` и `SftpTreeExplorer`, декомпозированы `SftpDualPaneModal`, `BottomDockStrip`, `SecretsTab`, `PluginsTab`.

</details>

<details>
<summary><b>🧩 Детали релиза v2.3.18: Unified Targets API, тотальный ScrollArea, модульный Vanilla SDK и Vitest</b></summary>

- [x] **Core Targets API (`window.ConfigStudio.targets`)**:
  - [x] Добавлен нативный API `targets.list(pluginId, opts)` (объединение Local, Remote Agent из `fleet-manager` и SSH Host Storage) и `targets.exec(pluginId, target, command, opts)` (единая маршрутизация Local/Agent/SSH с confirm-защитой и `parseTargetExecResponse`).
- [x] **Полная миграция ядра на `<ScrollArea>`**:
  - [x] Переведены все оставшиеся прокручиваемые области ядра (`ErrorBoundary`, `CommandConfirmModal`, `OutputTab`, `ProfileImportModal`, `Editor`, `ActionToolbar`, `TerminalHostLauncher`, `SettingsModal`, вкладки настроек, `LogStreamLauncher`, `BottomDockStrip`, `FileExplorer`, `SftpTreeExplorer`, `SftpDualPaneModal`, `StructureOutline`) и сами примитивы `@config-studio/ui` (`PillTabs`, `Dropdown`, `LogViewer`) на `<ScrollArea>`.
- [x] **Декомпозиция `@config-studio/ui` (`vanillaControls.tsx` → `vanilla/*`)**:
  - [x] Разбит `vanillaControls.tsx` (2046 строк) на модули (`utils.tsx`, `forms.tsx`, `dialogs.tsx`, `data.tsx`, `feedback.tsx`, `index.ts`) с единым `createMountRoot` и сохранением всех ре-экспортов.
- [x] **Unit-тестирование и CI (`Vitest` + `jsdom`)**:
  - [x] Подключены `vitest` + `jsdom` в `web/`, добавлены тесты для `@config-studio/ui` контролов, `window.ConfigStudio.targets` и `pathSecurity` (14 тестов), включены `typecheck`, `vitest`, `test:security` и `go test ./...` в `.github/workflows/build.yml`.
- [x] **Единый `@config-studio/plugin-sdk` (`config-studio-plugin-docs` `v2.3.19`) и миграция экосистемы**:
  - [x] Опубликован NPM/Git пакет `@config-studio/plugin-sdk` с общими типами и runtime-утилитами (`getCS`, `requireCS`, `escapeHtml`, `shellQuote`, Base64 UTF-8).
  - [x] Шаблон и все 8 официальных плагинов (`crontab` v1.0.4, `docker` v1.0.4, `systemd` v1.0.5, `explorer-plus` v1.0.2, `glance` v1.0.5, `web-devkit` v1.5.3, `traefik` v1.1.6, `servers` v1.6.9) переведены на `@config-studio/plugin-sdk`, `minAppVersion: 2.3.18`, нативный `targets` и `@config-studio/ui`, синхронизирован `config-studio-plugins/registry.json`.

</details>

<details>
<summary><b>📊 Детали релиза v2.3.17: @config-studio/ui Wave 2 — ProgressBar, StatCard, FilterBar, CodeBlock, Collapsible & Display SDK</b></summary>

- [x] **Новые React-примитивы (`@config-studio/ui`)**:
  - [x] `ProgressBar` — линейный индикатор загрузки с автоматическими порогами (`warnThreshold`, `criticalThreshold`) и явными вариантами.
  - [x] `StatCard` / `StatGrid` — компактные карточки метрик/KPI со статусным тоном, `ProgressBar`, подписью и строкой метаданных.
  - [x] `FilterBar` — композитный тулбар фильтрации (`SearchInput` + `PillTabs` + счётчик + правые действия).
  - [x] `CodeBlock` — статичный блок кода/вывода на базе `ScrollArea` с `CopyButton`, номерами строк и подсветкой строк.
  - [x] `Collapsible` — контролируемая и локальная сворачиваемая секция.
- [x] **Vanilla SDK (`window.ConfigStudio.ui`)**:
  - [x] Проброшены отображающие примитивы и метрики: `renderStatusBadge`, `renderStatusDot`, `renderPillTabs`, `renderCallout`, `renderEmptyState`, `renderProgressBar`, `renderStatCard`, `renderFilterBar`, `renderCodeBlock`, `renderCollapsible`.
- [x] **Миграция ядра `config-studio`**:
  - [x] `SysInfoPanel.tsx` и `SysInfoModal.tsx` переведены на `StatGrid`, `StatCard`, `ProgressBar` и `Callout` (устранено ~180 строк дублирующегося кода в `SysInfoModal`).
  - [x] `<pre>`-блоки и раскрывающиеся детали (`PreSaveGuardModal.tsx`, `ProblemsTab.tsx`, `AuditTab.tsx`, `ErrorBoundary.tsx`, `GeneralTab.tsx`) переведены на `CodeBlock` и `Collapsible`.
- [x] **Синхронизация документации и витрины**:
  - [x] Обновлены `config-studio-plugin-docs/types/config-studio.d.ts`, `docs/03-javascript-api.md` и секции 26–30 в `config-studio-plugins/ui.html`.

</details>

<details>
<summary><b>🎨 Детали релиза v2.3.16: @config-studio/ui Wave 1 — PromptModal, CopyButton, FormField, Vanilla Form/Dialog SDK</b></summary>

- [x] **Новые React-примитивы (`@config-studio/ui`)**:
  - [x] `PromptModal` — неблокирующая модалка ввода (однострочный/multiline режим, `required`, sync/async `validate`, автофокус и сабмит по Enter / Ctrl+Enter).
  - [x] `CopyButton` + общий `clipboard.ts` (`copyToClipboard` с `execCommand` fallback для HTTP/iframe).
  - [x] `FormField` — единая вертикальная обёртка (`label`, `required`, `rightSlot`, `error`, `hint`/`description`).
- [x] **Vanilla SDK (`window.ConfigStudio.ui`)**:
  - [x] Добавлены Promise-диалоги `confirm(...)` и `prompt(...)`, а также `renderInput`, `renderTextarea`, `renderSearchInput`, `renderButton`, `renderCopyButton`, `renderFormField` (`vanillaControls.tsx`, `pluginBridge.ts`).
- [x] **Миграция ядра `config-studio`**:
  - [x] Полностью удалены нативные `confirm()`, `prompt()` и `alert()` в UI ядра (заменены на `openConfirmDialog`, `openPromptDialog` и `showGlobalToast`).
  - [x] Кнопки копирования и клипборд в SFTP, настройках безопасности и SSH-ключах переведены на `CopyButton` / `copyToClipboard`.
- [x] **Синхронизация документации и витрины**:
  - [x] Обновлены типы `config-studio-plugin-docs/types/config-studio.d.ts`, `docs/03-javascript-api.md` и секции 23–25 в `config-studio-plugins/ui.html`.

</details>

<details>
<summary><b>🚀 Детали волны релизов плагинов v1.0.0: glance, docker, systemd, crontab, explorer-plus + Core FileExplorer Ctrl+Click</b></summary>

- [x] **Core First (`config-studio`)**:
  - [x] Поддержка `Ctrl+Click` мультивыбора файлов в `FileExplorer.tsx` с визуальной подсветкой и передачей `selectedPaths` / `selectedItems` в `ContextMenuTarget` (`types.ts`, `config-studio.d.ts`).
  - [x] Экспозиция фокусированного контейнера `[data-cs-explorer="true"]` и `window.__CS_EXPLORER_SELECTION__` для безопасных горячих клавиш буфера обмена.
- [x] **`config-studio-glance v1.0.0` (P1)**:
  - [x] Правая Split-панель Live Preview с Chrome Bar, выбором ширины устройств, кнопками быстрого запуска.
  - [x] Каталог Community Widgets с поддержкой оффлайн-шаблонов и Diff-сверкой из `github.com/glanceapp/community-widgets` перед установкой в `widgets/*.yml` (`$include`), плюс сохранение секретов в Core Vault со стандартным синтаксисом `${ENV_VAR}` и `.env`.
  - [x] Поддержка `$include`: Go to Definition (`F12`), предупреждающий линтер (`fs.batchRead`) и вынос выделения в `widgets/*.yml`.
  - [x] Умный генератор закладок `Alt+B` + синхронизация с Traefik через `fs.batchRead` / `sftpBatchRead` с отдельным IP хоста Traefik.
  - [x] Нативный и скриптовый Updater Glance (Baremetal `/opt/glance/glance` + `systemctl` и Docker Compose) для Local / SSH / Agent.
- [x] **`config-studio-docker v1.0.0` (P1)**:
  - [x] Сканер Compose-стеков по папкам (`**/docker-compose.yml`, `**/compose.yaml`), проба доступности Docker (`docker compose version`) на Local / SSH / Agent.
  - [x] Неблокирующий валидатор `docker compose config` (`onFileSave` + кнопка) с парсингом номеров строк в Warning-маркеры Monaco.
  - [x] Правая Split-панель управления стеком (`Up -d`, `Down`, `Restart`, `Pull`), список контейнеров, порты и логи в Bottom Dock (`logs.openStream`).
  - [x] Минимальный конструктор сервиса (`name`, `image`, `network`, `volume`).
- [x] **`config-studio-systemd v1.0.1` (P2)**:
  - [x] Матричная панель служб в стиле Traefik (`xxl`-окно, внутренний скролл, максимизация) с фильтрами, `sudo`, автодетектом юнита (`nginx.conf` → `nginx.service`) и кнопками Start/Stop/Restart/Enable/Disable/`daemon-reload` для Local / SSH / Agent.
  - [x] Валидатор `systemd-analyze verify` + оффлайн-линтер, базовый конструктор `.service`/`.timer`, стриминг `journalctl` в Bottom Dock и исправление Split-кнопки `ActionToolbar` (иконки, высота chevron, `opt.onClick`) в ядре `v2.3.11`.
- [x] **`config-studio-crontab v1.0.0` (P3)**:
  - [x] Простой человекочитаемый конструктор интервалов без заучивания цифр, русский Humanizer и расчёт ближайших 5 запусков.
  - [x] Загрузка и применение `crontab -l` / `/etc/crontab` (Local / SSH / Agent) во вкладку `openCustomTab`, макросы (`@reboot`, `@daily`...), Linter и `[ ▶ Тестовый запуск ]`.
- [x] **`config-studio-explorer-plus v1.0.0` (P3)**:
  - [x] Групповое копирование, вырезание и удаление файлов (`Ctrl+Click` мультивыбор), фокус-безопасные горячие клавиши `Ctrl+C`/`X`/`V` и вставка с постфиксом `_copy`.

</details>

<details>
<summary><b>🌐 Детали релиза config-studio-web-devkit v1.5.0: HTML5/PHP Dictionaries, Autoclose, DOM Linter, Blueprints (ПОЛНОСТЬЮ РЕАЛИЗОВАНО И ВЫПУЩЕНО В РЕЛИЗ)</b></summary>

- [x] **Словари тегов и атрибутов HTML5 (HTML5 Dictionaries & Completions)**:
  - [x] Полная модульная база всех 110+ стандартных тегов HTML5 (W3C/WHATWG) с описаниями, сниппетами и поддержкой пустого статуса (void).
  - [x] Контекстный автокомплит глобальных (`id`, `class`, `style`, `title`, `aria-*`), формных (`action`, `method`, `type`, `placeholder`, `required`) и медиа (`src`, `href`, `alt`, `loading="lazy"`) атрибутов.
  - [x] Готовые сниппеты: полноценный HTML5 шаблон с Tailwind CDN, формы с методом POST, карточки и навигационные панели.
- [x] **Словари функций и суперглобалов PHP (PHP Dictionaries & IntelliSense)**:
  - [x] Справочник и автодополнение всех 9 суперглобальных массивов PHP с подробной документацией: `$_GET`, `$_POST`, `$_SERVER`, `$_SESSION`, `$_COOKIE`, `$_FILES`, `$_ENV`, `$_REQUEST`, `$GLOBALS`.
  - [x] Словарь 100+ функций стандартной библиотеки PHP с типами аргументов и возвращаемых значений: строки, массивы, JSON, даты, cURL, PDO, HTTP-заголовки и валидация.
- [x] **Автоматическое закрытие тегов (Auto-Closing Tags)**:
  - [x] Интеллектуальный слушатель Monaco Editor: при вводе завершающего символа `>` открывающего не-void тега автоматически подставляется `</tag>`.
  - [x] Курсор остается точно между тегами: `<tag>|</tag>`.
  - [x] Защита от дублирования и исключение пустых тегов (`img`, `input`, `br`, `hr`, `meta`, `link`), комментариев и самозакрывающихся тегов.
- [x] **Клиентский DOM-линтер структуры документа (DOM Structure Linter)**:
  - [x] Клиентский парсер сбалансированности тегов на чистом JS без тяжелых зависимостей с дебаунсом 300 мс.
  - [x] Обнаружение незакрытых тегов, нарушений вложенности (`<b><i></b></i>`) и лишних закрывающих тегов.
  - [x] Неблокирующие предупреждающие маркеры (`Warning`) в редакторе Monaco с номерами строк и столбцов.
- [x] **Библиотека веб-шаблонов (Web Blueprints Library)**:
  - [x] Кнопка быстрого вызова «Шаблоны» в панели Chrome Browser Bar.
  - [x] Каталог готовых шаблонов: Tailwind Landing Page, Auth Screen, Admin Dashboard Layout, PHP REST API Endpoint, Semantic Article.
  - [x] 1-Click вставка в активный редактор или создание отдельного файла проекта.
- [x] **Модульная архитектура и тестирование**:
  - [x] Декомпозиция `main.js` на модульные файлы в `src/` (`dictionaries/`, `features/`, `index.js`), сборка бандла через `build.js` (esbuild).
  - [x] 100% прохождение сьюта unit-тестов `node --test test/*.test.js` (8/8 тестов успешно).
  - [x] Сборка релизного пакета `web-devkit-1.5.0.cspkg` (83.4 KB, SHA-256 проверен) и обновление каталога `registry.json`.

</details>

<details>
<summary><b>🏗️ Детали: Дорожная карта улучшений ядра (Core Evolution Roadmap v2.3.0 — v2.3.9, 100% ВЫПОЛНЕНО И ВЫПУЩЕНО В РЕЛИЗ)</b></summary>

```mermaid
graph TD
    Core["Фундаментальные улучшения Core (Go & Web)<br/><b>[100% ВЫПОЛНЕНО И ВЫПУЩЕНО]</b>"]
    
    C1["1. Headless SSH Exec & Host Storage<br/>(Выпущено в v2.3.0 - v2.3.2)"]
    C2["2. Editor Navigation & Custom Tabs<br/>(Выпущено в v2.2.0 - v2.3.2)"]
    C3["3. Smart Embedded Agent Distribution<br/>(Выпущено в v2.3.1)"]
    C4["4. Batch File Read & Discovery<br/>(Выпущено в v2.3.3)"]
    C5["5. Split-Screen Layout<br/>(Выпущено в v2.3.4)"]
    C6["6. Log Streaming Service<br/>(Выпущено в v2.3.5)"]
    C7["7. Fleet Batch Provisioning Engine<br/>(Выпущено в v2.3.6)"]
    C8["8. Goja Code Mode Sandbox<br/>(Выпущено в v2.3.7)"]
    C9["9. Modular Architecture Splitting & Zero-Binary Registry<br/>(Выпущено в v2.3.8)"]
    C10["10. Dual-Pane SFTP Manager & Custom Context Menus<br/>(Выпущено в v2.3.9)"]
    
    Core --> C1
    Core --> C2
    Core --> C3
    Core --> C4
    Core --> C5
    Core --> C6
    Core --> C7
    Core --> C8
    Core --> C9
    Core --> C10
    
    C4 --> P1["Traefik & Glance (Мгновенная индексация правил)"]
    C5 --> P2["Glance (Live Dashboard Preview :8080)"]
    C5 --> P3["Web-DevKit & Markdown Previews"]
    C6 --> P4["Docker & Journalctl (Стриминг логов в Bottom Dock)"]
    C7 --> P5["Servers (Safe Rollout & Fleet CLI)"]
    C8 --> P6["MCP & Автоматизация"]
    C9 --> P7["Clean Code, SSO & Zero-Binary Ecosystem"]
    C10 --> P8["SFTP & Fleet Storage (Двухпанельная передача)"]
```

#### Спецификация выполненных улучшений ядра (Пункты 1–7: v2.3.3 — v2.3.9):
- [x] **1. Пакетное чтение файлов и кросс-файловый поиск (Batch File Read & Discovery)** *(v2.3.3)*: `POST /api/fs/batch-read` и `POST /api/sftp/batch-read` с поддержкой glob-масок (`rules/mw-*.yml`).
- [x] **2. Разделенный экран (Split-Screen Workspace Layout)** *(v2.3.4)*: двухпанельный сплит (Editor слева, Webview справа), плагинное API `window.ConfigStudio.registerSplitWebview`.
- [x] **3. Структурированный потоковый логгер (Log Streaming Service)** *(v2.3.5)*: Server-Sent Events канал `GET /api/logs/stream`, Log Viewer в `@config-studio/ui`, Bottom Dock лаунчер пресетов (Docker, Journalctl, Syslog, Dmesg).
- [x] **4. Воркер-пул флота и массовое развертывание агентов (Fleet Batch Provisioning)** *(v2.3.6)*: `BatchInstallAgents` до 10 потоков, `POST /api/servers/batch-install`, автогенерация TOTP-секретов в Core Vault, модальный интерфейс в плагине `servers`.
- [x] **5. Эфемерная песочница Goja (Code Mode Sandbox)** *(v2.3.7)*: безопасный фасад ядра `cs.*` (`cs.servers`, `cs.ssh`, `cs.fs`, `cs.vault`), лимит времени 10s, эндпоинт `POST /api/sandbox/eval`.
- [x] **6. Монолитная декомпозиция ядра, Trusted Proxies & Zero-Binary Registry** *(v2.3.8)*: распил `App.tsx` и `api.ts` на чистые хуки и модульные клиенты, поддержка `trustedProxies` / `trustForwardAuth`, автогенерация slug в Vault, Zero-Binary Registry.
- [x] **7. Двухпанельный SFTP Файловый Менеджер ядра (Dual-Pane SFTP File Manager)** *(v2.3.9)*: полноэкранный `SftpDualPaneModal.tsx`, Local ↔ Remote и Server ↔ Server, двунаправленный Drag-and-Drop, тулбар и хоткеи (`F5-F8`, `F2`).

</details>

<details open>
<summary><b>🛡️ Детали: Сквозной аудит всей кодовой базы субагентом @code-auditor (Gemini 4 Hydrogen), Hardening и пользовательское тестирование (100% ВЫПОЛНЕНО И ПОКРЫТО ТЕСТАМИ)</b></summary>

- [x] **Тотальный экспертный аудит всей кодовой базы субагентом `@code-auditor` (Gemini 4 Hydrogen)**:
  - Проведен 2-раундовый сквозной статический, динамический и архитектурный аудит всей кодовой базы ядра Go и React/TS Web UI.
  - Выявлено и полностью устранено **82 дефекта и уязвимости**:
    - **18 CRITICAL** (SSRF-обходы в прокси, privilege escalation при запуске процессов, RCE в стриминге логов, утечки Vault в Goja, Path Traversal в `.cspkg` манифестах).
    - **28 HIGH** (дедлоки SSH PTY, потеря данных при `.csbak` бэкапах, Windows file sharing violations при сохранении `servers.yaml`, нарушение `io.Writer` контракта в gzip).
    - **24 MEDIUM** (логические ошибки в `atomic.go`, утечки TCP-сокетов в прокси, неконсистентные заголовки SFTP).
    - **12 LOW** (рассинхронизация версий, заморозка пространств имен `pluginBridge.ts`).
  - **100% закрытие дефектов (82 из 82)** с обязательным покрытием TDD / Pinning Tests по методологии `ub-mode`.
- [x] **Пользовательское тестирование и устранение дефектов (UT-01 — UT-08)**:
  - **UT-01**: Автозагрузка плагинов в UI при инициализации (`pluginManager.loadPlugins()`).
  - **UT-02**: Разрешение WebSocket Upgrade для шлюза SSH (`/api/ssh/ws?web=1`).
  - **UT-03**: Интерактивная настройка доверенных прокси (`trustedProxies`, `trustForwardAuth`) в UI.
  - **UT-04**: Автоматическая fallback-генерация ID секрета из названия на бэкенде и фронтенде.
  - **UT-05**: Полноценная телеметрия WebSocket и SSH-терминала в отладочный сервер.
  - **UT-06**: Поддержка стриминга телеметрии через Reverse Proxy домены (`config.ibella.ru`).
  - **UT-07**: Открытие виртуальных документов флота (`openCustomTab`) в главном таб-баре редактора.
  - **UT-08**: Принудительная синхронизация удаленного каталога и локальных плагинов в 1 клик (`handleRefreshAll`).
- [x] **Верификация ядра и артефакты сборки**:
  - Все 15 Go-пакетов ядра проходят `go test -count=1 ./...` (100% PASS).
  - Web UI собирается без единой ошибки TypeScript и Vite (`npm run build`).
  - Вердикт субагента `@code-auditor`: **100% PASS — PRODUCTION READY / RELEASE CANDIDATE (v2.3.6 / v2.3.8)**.

</details>

<details>
<summary><b>🚀 Детали релиза v2.3.8: Монолитная декомпозиция (Code Splitting), Trusted Proxies & Forward Auth, Zero-Binary Registry и Web-DevKit v1.4.0 (ПОЛНОСТЬЮ РЕАЛИЗОВАНО И ВЫПУЩЕНО В РЕЛИЗ)</b></summary>

- [x] **Архитектурная декомпозиция монолитов ядра (Monolithic Code Splitting)**:
  - Полный распил гигантского монолитного `App.tsx` на изолированные доменные React-хуки:
    - `useTabsManager.ts` — управление вкладками, виртуальные вкладки `openCustomTab` (`fleet://servers.yaml`), навигация, dirty-трекинг и история.
    - `useFileExplorer.ts` — дерево каталогов воркспейса, создание, переименование, удаление и drag-and-drop загрузка файлов.
    - `useModalManager.ts` — централизованное управление состоянием всех модальных диалогов.
    - `useWorkspacesManager.ts` — подключение и переключение мульти-рут рабочих областей.
  - Декомпозиция монолитного `api.ts` на модульные клиенты в `web/src/services/api/`:
    - `client.ts` (`webFetch`, guard-интерцепторы, авторизационные токены).
    - `fsApi.ts` (файловые операции, пакетное чтение `batchRead`).
    - `pluginsApi.ts` (управление плагинами, источниками и синхронизацией каталога).
    - `serverApi.ts`, `secretsApi.ts`, `sysinfoApi.ts`.
  - Декомпозиция модулей `pluginLoader.ts` и `BottomDockStrip.tsx` на самостоятельные подсистемы.
- [x] **Безопасность, Trusted Proxies и Forward Auth (UT-02, UT-03, UT-06)**:
  - Добавлена поддержка доверенных подсетей CIDR (`trustedProxies`) и тумблер сквозной авторизации (`trustForwardAuth`) во вкладку настроек «Безопасность», в конфигурацию ядра и в `authMiddleware`.
  - Корректная обработка заголовка `X-Forwarded-User` для интеграции с Traefik, Authentik, Authelia.
  - Разрешение WebSocket Upgrade для шлюза SSH (`/api/ssh/ws?web=1`) и стриминга телеметрии при проксировании.
- [x] **Хранилище секретов Core Vault (UT-04)**:
  - Автоматическая генерация валидного слага ID из названия секрета (`item.Title`) при сохранении на бэкенде и фронтенде, если поле оставлено пустым.
  - Разделение секретов по областям применения (`scope`: `servers`, `providers`, `tokens`, `custom`).
- [x] **Синхронизация каталога и плагинов в 1 клик (UT-08)**:
  - Объединенный метод `handleRefreshAll` в `PluginsTab.tsx`: одновременный опрос локального диска (`api.getPlugins()`) и принудительная синхронизация удаленных источников GitHub (`api.syncSources()` / `api.getCatalog(true)`).
  - Моментальное появление кнопок «Обновить до v...» в реальном времени без физического перезапуска приложения.
  - Добавлен бэкенд unit-тест `TestServerSourcesAndCatalog` в `internal/server/sources_test.go`.
- [x] **Политика Zero-Binary Registry и очистка репозиториев**:
  - Полное удаление отслеживаемых бинарных `.cspkg` файлов из всех 10 git-репозиториев организации.
  - Обновление `config-studio-plugins/registry.json` со ссылками на официальные ассеты GitHub Releases.
  - Полная поддержка вынесенных словарей локализации `local.json` в ядре, шаблоне `plugin-template` и документации `plugin-docs`.
- [x] **Выпуск официальных версий экосистемы плагинов**:
  - `config-studio-web-devkit v1.4.0` (Real-Time Live Preview)
  - `config-studio-servers v1.5.2` (Fleet Batch Provisioning)
  - `config-studio-traefik v1.2.0` (Traefik Manager)
  - `config-studio-lang-ru v1.1.0`, `config-studio-lang-en v1.1.0`, `config-studio-lang-de v1.1.0` (Языковые пакеты)

</details>

<details>
<summary><b>⚡ Детали релиза v2.3.7: Goja Code Mode Sandbox & Secure JS Facade (ПОЛНОСТЬЮ РЕАЛИЗОВАНО И ВЫПУЩЕНО В РЕЛИЗ)</b></summary>

- [x] **Go Core Backend (`internal/sandbox` & `internal/server`)**:
  - Встроен сверхбыстрый ECMAScript 5.1+ движок `github.com/dop251/goja` с концепцией **эфемерости** (нулевое потребление heap в покое, создание под каждый вызов и мгновенный сборщик мусора).
  - Реализован безопасный фасад ядра `cs.*`:
    - `cs.servers.list()` / `cs.servers.get(id)` — инвентарь серверов флота с маппингом JSON-тегов.
    - `cs.hosts.list()` / `cs.hosts.get(id)` — база хостов SSH ядра.
    - `cs.ssh.exec(hostId, cmd, timeoutSec)` — безопасное headless исполнение команд локально или по SSH с возвратом `{ stdout, stderr, exitCode, error }`.
    - `cs.fs.readFile(path)` / `cs.fs.listFiles(dir)` — безопасное чтение файлов проекта.
    - `cs.fs.writeFile(path, content)` — защищенная запись с обязательной проверкой политики безопасности `allowWrite: true`.
    - `cs.vault.list()` / `cs.vault.getSecret(id)` — зашифрованное хранилище секретов.
    - `console.log`, `console.info`, `console.warn`, `console.error` — сбор логов выполнения в массив `logs`.
  - Защита от зависания и бесконечных циклов: прерывание по таймауту через `vm.Interrupt("execution timeout exceeded")` (по умолчанию 10с, максимум 30с).
  - Защита от переполнения стека и рекурсий: лимит глубины вызовов `vm.SetMaxCallStackSize(256)`.
  - Автоматический маппинг JSON-тегов Go-структур (`goja.TagFieldNameMapper("json", true)`).
  - Эндпоинт `POST /api/sandbox/eval` с изоляцией контекста, передачей входных переменных через `context.*` и возвратом `EvalResult` (`success`, `value`, `logs`, `durationMs`, `error`).
  - 100% покрытие unit-тестами пакетов `internal/sandbox` и `internal/server` (`TestSandbox_*`, `TestServer_SandboxEvalEndpoint`).

</details>

<details>
<summary><b>⚡ Детали релиза v2.3.6: Fleet Batch Provisioning Engine & Servers v1.5.0 (ПОЛНОСТЬЮ РЕАЛИЗОВАНО И ВЫПУЩЕНО В РЕЛИЗ)</b></summary>

- [x] **Go Core Backend (`internal/fleet` & `internal/server`)**:
  - Реализован параллельный воркер-пул `BatchInstallAgents(ctx, opts, sshMgr, secMgr, onProgress)` с настраиваемым лимитом параллелизма (по умолчанию 4 потока, от 1 до 10).
  - Эндпоинты `POST /api/servers/batch-install` и потоковый `GET /api/servers/batch-install/stream` с поддержкой передачи параметров через JSON или query string.
  - Полноценная поддержка Server-Sent Events (SSE): события `progress` с шагами развертывания (`pending`, `connecting`, `installing`, `success`, `skipped`, `error`) и событие завершения `done` со сводкой.
  - Умный пропуск узлов с уже работающим агентом (`skipHealthy: true`) через валидацию `/api/health`.
  - Автоматическая изоляция localhost (защита от удаленной установки на локальный узел).
  - Автоматическая генерация уникальных TOTP-ключей и сохранение учетных записей агентов в Core Vault (`agent:<srvID>`).
  - Комплексное покрытие модульными и интеграционными тестами (`TestBatchInstallAgents_ValidationAndSkipping`, `TestFleetServerEndpoints`).
- [x] **Плагин `config-studio-servers v1.5.0`**:
  - Реализовано модальное окно массового онбординга `openBatchInstallModal`:
    - Выбор целевых серверов флота с быстрыми фильтрами («Только без агента», «Все», «Снять»).
    - Настройки порта агента, числа потоков параллелизма, типа службы (auto, systemd, openrc, none) и флагов sudo / пропуска активных узлов.
    - Живой анимированный прогресс-бар (`completed / total * 100%`) со счетчиками успешных, пропущенных и ошибочных установок.
    - Детальные карточки узлов со статусными бейджами и раскрываемыми аккордеонами логов установки для каждого сервера.
    - Автоматическая актуализация инвентаря `loadServers()` по завершении массовой раскатки.
  - Добавлены кнопки быстрого вызова «Массовая установка» в шапку сайдбара и футер выпадающего списка флота.
  - Метод `openBatchInstall(ids)` зарегистрирован в Inter-Plugin Service `fleet-manager`.
  - Скомпилирован и проверен бинарный пакет `servers.cspkg` v1.5.0 (SHA-256).

</details>

<details>
<summary><b>📜 Детали релиза v2.3.5: Структурированный потоковый логгер (Log Streaming Service) (ПОЛНОСТЬЮ РЕАЛИЗОВАНО И ВЫПУЩЕНО В РЕЛИЗ)</b></summary>

- [x] **Go Core Backend (`internal/logs` & `internal/server`)**:
  - Модель `LogEntry`: структурированная запись с полями `id`, `timestamp`, `level` (`crit`, `error`, `warn`, `info`, `debug`), `source`, `message`, `raw`, `stream`.
  - Удаление ANSI-мусора (`StripANSI`): надежная очистка 8-bit, 24-bit SGR цветов, кодов перемещения курсора и управляющих последовательностей терминала.
  - Автоопределение уровня важности (`DetectLevel`): анализ ключевых слов (FATAL, CRIT, ERROR, WARN, INFO, DEBUG), парсинг JSON-логов (Zap, Logrus, Zerolog, Bunyan) и фоллбек на поток `stderr`.
  - Потоковый сервис `StreamService`: поддержка локального исполнения (`os/exec`) и удаленного исполнения через Headless SSH (`ssh.ClientManager`).
  - Протокол Server-Sent Events (SSE): события `ready`, `log`, `ping`, `end` с немедленным флашингом буферов (`http.Flusher`) и отменой контекста процесса при отключении клиента.
  - HTTP эндпоинты `GET /api/logs/stream` (для нативного браузерного `EventSource`) и `POST /api/logs/stream` с валидацией прав доступа и заголовком `X-ConfigStudio-Web: 1`.
- [x] **Frontend UI & Сервисы (`web/src/components/ui/LogViewer.tsx`, `logStream.ts`, `BottomDockStrip.tsx`)**:
  - Компонент `LogViewer`: потоковый терминал с поиском, подсветкой совпадений, выпадающим списком фильтрации по уровням (Все, CRIT, ERROR, WARN, INFO, DEBUG), счетчиком строк, заморозкой автоскролла и плавающей кнопкой возобновления, копированием очищенного текста и экспортом в `.log`.
  - Сервис `logStreamService`: реактивная шина подписки, нативное подключение к `/api/logs/stream`, кольцевой буфер на 2000 строк (Ring Buffer) для защиты от зависания браузера, переподключение и очистка.
  - Мульти-сессионная панель в `BottomDockStrip`: системная вкладка «Логи» рядом с Терминалом, Проблемами и Выводом с динамическими вкладками сессий (`PillTabs`), статусной индикацией и кнопками перезапуска/очистки.
  - Лаунчер `LogStreamLauncher`: выбор хоста (локальный или SSH флот), быстрые пресеты в 1 клик (Docker Compose, Systemd Journalctl, Syslog, Dmesg) и кастомная команда с поддержкой sudo.
- [x] **Плагинное API (`window.ConfigStudio.logs`)**:
  - Методы `openStream(options)`, `closeStream(id)`, `getSessions()`, `clear(id)`, `reconnect(id)`, `subscribe(fn)`.
  - Синхронизированы типы TypeScript в `config-studio-plugin-docs/types/config-studio.d.ts` (`LogEntryItem`, `OpenLogStreamOptions`, `LogStreamSession`, `LogsAPI`).
  - Добавлена интерактивная демонстрационная секция 20 в витрину компонентов `config-studio-plugins/ui.html` с эмуляцией записей Nginx, Docker, Systemd, Redis и фильтрацией.

</details>

<details>
<summary><b>🚀 Детали релиза v2.3.4: Split-Screen Workspace Layout & Live Webview (ПОЛНОСТЬЮ РЕАЛИЗОВАНО И ВЫПУЩЕНО В РЕЛИЗ)</b></summary>

- [x] **Перетаскиваемый разделитель (Draggable Resizer) в `@config-studio/ui`**:
  - Компонент `SplitPanel` оснащен интерактивным ресайзером на левой границе с плавной регулировкой ширины (min 320px).
  - Персистентное сохранение выбранной ширины в `localStorage` (`cs_split_panel_width`).
  - Полноэкранный прозрачный оверлей во время перетаскивания (исключает потерю событий мыши над `iframe` и внешними виджетами).
  - Полная поддержка кнопки развертывания на весь экран Maximize / Restore.
- [x] **Универсальный селектор открытых сплит-панелей (`PluginSplitPanel.tsx`)**:
  - Реализован утвержденный Вариант В (Гибрид): компактный выпадающий селектор при нескольких открытых панелях, не загромождающий шапку.
  - Сохранение DOM-состояния и содержимого (`SinglePanelMount` с `display: none` для неактивных панелей — фреймы и виджеты не сбрасывают состояние и скролл при переключении).
  - Кнопки быстрого действия: ручной перезапуск (`RotateCw`) и переход в новую вкладку браузера (`ExternalLink`).
- [x] **Плагинное API и автоматический авторелоад при сохранении (`pluginLoader.ts`)**:
  - Методы фасада: `window.ConfigStudio.registerSplitWebview`, `toggleSplitWebview`, `closeSplitWebview`, `reloadSplitWebview`, `setActiveSplitPanel`.
  - Встроенный хук: при сохранении файлов редактора (`onFileSave` / `Ctrl+S`) все активные сплит-панели с флагом `refreshOnSave: true` автоматически перезагружают свое содержимое.
- [x] **Синхронизация витрины и типизации**:
  - Обновлена интерактивная витрина `config-studio-plugins/ui.html` (Секция 18) с поддержкой живого Drag-and-Drop ресайзера.
  - Добавлена типизация `SplitWebviewDef`, обновлены методы в `config-studio-plugin-docs/types/config-studio.d.ts`.
</details>

<details>
<summary><b>🚀 Детали релиза v2.3.3: Batch File Read, Glob Indexing & Traefik Acceleration (ПОЛНОСТЬЮ РЕАЛИЗОВАНО И ВЫПУЩЕНО В РЕЛИЗ)</b></summary>

- [x] **Пакетное чтение файлов каталога на бэкенде (Go Core)**:
  - Эндпоинты `POST /api/fs/batch-read` и `POST /api/ssh/sftp/batch-read` (также алиас `POST /api/sftp/batch-read`).
  - Поддержка точных путей (`paths: [...]`) и рекурсивных glob-шаблонов (`patterns: ["rules/**/*.yml", "conf.d/*.yml"]`).
  - Полноценный компилятор glob-масок `matchGlob` с поддержкой `**`, `*`, `?` и регистронезависимости в Windows и Linux.
  - Встроенный фильтр бинарных файлов (проверка первых 512 байт на `0x00`), защита от выхода за пределы рабочей директории (Path Traversal Protection через `SafePathRoot`) и ограничение `maxFiles` / `maxSizeBytes`.
  - Покрытие юнит-тестами `TestBatchReadRoot` и `TestFSBatchReadEndpoint` (100% зеленые тесты).
- [x] **Фронтенд и плагинный фасад (`web/src/services/api.ts` & `pluginLoader.ts`)**:
  - Методы клиента `api.batchReadFiles` и `api.sftpBatchRead`.
  - Экспорт в глобальный фасад плагинов: `window.ConfigStudio.fs.batchRead(options)`, `window.ConfigStudio.fs.readFile(path, root)`, `window.ConfigStudio.batchReadFiles(options)` и `window.ConfigStudio.sftpBatchRead(options)`.
- [x] **Официальная типизация (`config-studio-plugin-docs/types/config-studio.d.ts`)**:
  - Описаны интерфейсы `BatchReadOptions`, `BatchReadResult`, `SFTPBatchReadOptions`, `SFTPBatchReadResult` и `FsAPI`.
- [x] **Ускорение плагина `config-studio-traefik` (v1.1.2)**:
  - `TraefikWorkspaceIndexer` переведен на однопроходную пакетную загрузку файлов конфигурации через `fs.batchRead` вместо $N+1$ последовательных HTTP-запросов `readFile`.
  - Бесшовный fallback на пофайловое чтение в случае недоступности эндпоинта.
  - Добавлены юнит-тесты на пакетное чтение (34 теста пройдены успешно, сборка `main.js` завершена).
</details>

<details>
<summary><b>🚀 Детали релиза v2.3.2: Core Host Storage, Unification, Custom Tabs & Plugin Docs Overhaul (ПОЛНОСТЬЮ РЕАЛИЗОВАНО И ВЫПУЩЕНО В РЕЛИЗ)</b></summary>

- [x] **Централизованное хранилище узлов Core Host Storage (`data/hosts.json`)**:
  - Перенос инвентаря серверов из разрозненных локальных `localStorage` браузера в надежный персистентный Go-бэкенд (`internal/server/hosts.go`).
  - REST API: `GET /api/hosts`, `POST /api/hosts`, `DELETE /api/hosts/:id`.
  - Автоматическая бесшовная миграция старых записей хостов при первом старте.
- [x] **Клиентский сервис `sshHostService` (`sshHosts.ts`)**:
  - Единая точка правды для терминала, SFTP, флота серверов и плагинов.
  - Реактивная подписка на изменения (`subscribe`), кэширование и экспорт в формат OpenSSH (`~/.ssh/config`).
  - Экспорт в глобальный фасад: `window.ConfigStudio.ssh`.
- [x] **Виртуальные пользовательские вкладки (`openCustomTab`)**:
  - Реализован метод `openCustomTab({ path, name, content, language, readOnly, badge, onSave })` для отображения виртуальных документов, Diff-сравнений и сводок в главном таб-баре редактора.
- [x] **Фирменный компонент Dropdown для ванильного JS (`ui.renderDropdown`)**:
  - Реализован `mountDropdown(container, config)` с поддержкой `openUpward`, статусов подключения, бейджей, поиска и программного контроллера `VanillaDropdownController`.
- [x] **Интерактивная витрина дизайн-системы (`config-studio-plugins/ui.html`)**:
  - Модернизирована пропорциональная сетка модальных окон с шагом 20%: `sm (24vw ≥480px)`, `md (32vw ≥540px)`, `lg (45vw ≥500×400px)`, `xl (60vw ≥620×480px)`, `xxl (80vw ≥780×580px)` и `fullscreen (100vw×vh)`.
  - Реализована динамическая кнопка Maximize / Restore (`toggleModalMaximize`) с переключателем `allowMaximize` и мобильной адаптивностью.
  - Интегрированы секции новых компонентов: `ConfirmModal` (варианты danger, warning, primary с имитацией выполнения), `EmptyState` (пустые списки, загрузка со спиннером, сброс фильтров), `SearchInput` (лупа, кнопка очистки ✕, реактивный лог событий), `SectionHeader` (шапки секций с бейджами и переключателями), `ScrollArea` (горизонтальный скролл на колесико мыши без зажатия Shift).
- [x] **Унификация UI и возврат списка плагинов**:
  - Возврат чистого сбалансированного списочного вида на вкладке «Плагины» (`PluginsTab.tsx`) с сохранением всех фильтров и мгновенным откликом.
  - Унификация дизайн-токенов Core Design System v2 в `config-studio-traefik v1.1.1` и `config-studio-web-devkit v1.3.3`.
- [x] **Ревизия режима повышенных привилегий и очистка UI (Privileged Mode Cleanup)**:
  - Удален неиспользуемый декоративный баннер с тумблером «Режим повышенных привилегий («Я знаю, что делаю»)» на вкладке плагинов (`PluginsTab.tsx`), не имевший практического действия в ядре.
  - Устранен вводящий в заблуждение ложный баннер «Управление секретами заблокировано» на вкладке `SecretsTab.tsx` при локальной работе без мастер-пароля; заменен на информационный Callout локального режима.
- [x] **Глобальная синхронизация репозитория документации `config-studio-plugin-docs`**:
  - Полное обновление TypeScript-определений `types/config-studio.d.ts` (14 новых API-методов, полные типы `secrets`, `sysinfo`, `agent`, `ssh`).
  - Актуализация всех 7 глав руководства `docs/`, шаблона `template/` и примеров `examples/`.
  - Все изменения закоммичены и отправлены в `origin/main`.

</details>

<details>
<summary><b>📦 Детали релиза v2.3.1: Smart Plugin-Embedded Agent Distribution (ПОЛНОСТЬЮ РЕАЛИЗОВАНО И ВЫПУЩЕНО В РЕЛИЗ)</b></summary>

- [x] **Smart Plugin-Embedded Agent Distribution**:
  - Встраивание скомпилированных бинарников удаленного агента `config-studio-agent` внутрь `.cspkg` для архитектур `linux/amd64` и `linux/arm64`.
  - Стриминг `ZIP -> SFTP` напрямую из архива в удаленный файл через `io.Reader` без промежуточной распаковки на диск клиента (чистота системы и обход антивирусных ложных срабатываний).
  - Спецификация секции `agent` в `plugin.json` с двойным версионированием (версия плагина `version: "1.4.0"` и версия бинарника `agent.version: "2.3.0"` с хэшем `commit: "1fe3dc3"`).
  - Защита ядра от ошибки ядра Linux `EXDEV (Invalid cross-device link)` путем размещения временных `.tmp` файлов строго в той же директории, что и целевой бинарник.
  - Механизм ротации с созданием резервной копии `.bak`, проверкой эндпоинта `/api/health` и мгновенным откатом при сбое запуска.
  - Автоматизированная сборка бинарников агента в GitHub Actions репозитория `config-studio`.
  - Релиз плагина `config-studio-servers v1.4.0` со встроенным агентом `v2.3.0`.
  - Полный перевод селекторов модальных окон `servers` на компонент `@config-studio/ui` Dropdown (выбор SSH-хостов ядра с бейджами, выбор секретов Vault с категориями AGENT/TOKEN/PASSWORD/NONE, выбор целевого сервера деплоя и выбор типа службы systemd/OpenRC/nohup с поиском).

</details>

<details>
<summary><b>🎉 Детали релиза v2.3.0: Core UI Design System v2, Web/SSH Terminal, Headless SSH API & Secrets Types (ПОЛНОСТЬЮ РЕАЛИЗОВАНО И ВЫПУЩЕНО В РЕЛИЗ)</b></summary>

- [x] **Дизайн-система ядра v2 (`@config-studio/ui`)**:
  - Создана и развернута библиотека из 28 готовых компонентов: `Callout`, `IconButton`, `Dropzone`, `Checkbox`, `SplitPanel`, `PillTabs`, `NumberInput`, `StatusBadge`, `StatusDot`, `StatusCard`, `Card`, `Button`, `Input`, `Textarea`, `Modal`, `Dropdown`, `Badge`, `EmptyState` и др.
  - 100% паритетная поддержка светлой и темной тем (Light / Dark) со строгим соблюдением WCAG AAA контрастности.
  - Ликвидировано более 320+ разрозненных захардкоженных классов и самописных стилевых оберток, сокращение бойлерплейта экранов на 35–55%.
- [x] **Встроенный Web/SSH Терминал и SFTP (`xterm.js` + Go PTY Stream)**:
  - Мульти-сессионный терминал в нижнем доке (`BottomDockStrip`) с вкладками сессий, статусными индикаторами подключения и автоподгонкой размера (`@xterm/addon-fit`).
  - Интерактивный лаунчер серверов (`TerminalHostLauncher`) и быстрое подключение в 1 клик.
  - Полноценное управление SSH-хостами: создание, редактирование и безопасное связывание с записями Core Vault (`identityId`).
  - Потоковый бинарный WebSocket-мост между браузером и `golang.org/x/crypto/ssh` с корректной передачей управляющих байт.
  - Модальное окно SFTP отправки (`SftpSendModal`) для выгрузки файлов конфигурации на удаленные серверы.
- [x] **Headless Remote SSH Execution API**:
  - Сервис неинтерактивного исполнения `internal/ssh.ExecuteCommand(ctx, cfg, req)` с чистой сессией без PTY-мусора.
  - REST API `POST /api/ssh/exec` с разделением буферов stdout/stderr, кодами возврата, замером времени и таймаутами.
  - Sudo Elevation Helper: автоматическая подстановка пароля из Core Vault для непривилегированных пользователей.
  - Модульные тесты `internal/ssh/exec_test.go` и `internal/server/ssh_test.go`.
- [x] **Реворк экосистемы плагинов**:
  - Полный рефакторинг экранов плагинов (`PluginsTab`, `PluginSettingsTab`, `PluginSplitPanel`, `PluginConsentModal`) на компоненты `@config-studio/ui`.
- [x] **Категоризация секретов по типам**:
  - Структурирование и фильтрация секретов в реестре «Секреты и Ключи» по типам (`Пароль`, `SSH-ключ`, `API токен`, `Сертификат`).
- [x] **Телеметрия ядра и отладчик**:
  - Реализован `debugRecorder.ts`, бейдж Debug Build и перехват сетевых событий.
- [x] **Развертывание и тестирование**:
  - Скомпилирован и протестирован бинарник `config-studio-debug.exe`, все Go и React тесты пройдены.

</details>

<details>
<summary><b>🌐 Детали релиза config-studio-traefik v1.1.0: Blueprints, Traefik Doctor и Action Toolbar (ВЫПУЩЕНО В РЕЛИЗ)</b></summary>

- [x] **Каталог рецептов Middleware (Blueprints)**:
  - Интегрирован прямо в модальное окно Мастера («Мастер Traefik Dynamic & Blueprints») в виде двухрежимного переключателя:
    - **Сервис (`ser-*.yml`)**: конструктор роутера, сервиса бэкенда, EntryPoint и привязки мидлварей.
    - **Рецепты Middleware (`mw-*.yml`)**: 7 готовых динамических рецептов лучших практик:
      1. `Security Headers` (HSTS, SAMEORIGIN, nosniff, XSS protection, Referrer-Policy).
      2. `Rate Limit` (защита от DDoS и брутфорса: average, burst, period).
      3. `Basic Auth` (HTTP Basic авторизация с хешами htpasswd).
      4. `IP AllowList` (белый список доверенных CIDR подсетей).
      5. `Redirect Scheme` (постоянный 301 редирект HTTP -> HTTPS).
      6. `Compress` (сжатие ответов Gzip / Deflate).
      7. `CrowdSec Bouncer` (интеграция с CrowdSec для блокировки ботнетов).
  - Интерактивная настройка параметров каждого рецепта и живой предпросмотр YAML в реальном времени.
  - Мгновенное создание файла `rules/mw-<name>.yml`, автоматическая переиндексация и открытие в Monaco Editor с подсветкой.
- [x] **Traefik Doctor & Diagnostics**:
  - Локальный аудит целостности ссылок и коллизий: обнаружение битых связей `UNRESOLVED_MIDDLEWARE`, `UNRESOLVED_SERVICE`, `DUPLICATE_HOST` с кнопкой перехода в файл:строку.
  - Интеграция с Traefik REST API (`/api/version`, `/api/overview`, `/api/rawdata`):
    - Проверка версии и времени работы Traefik.
    - Сводка активных HTTP роутеров, сервисов и мидлварей.
    - Обнаружение ошибок рантайма Traefik (роутеры со статусом `disabled` или ошибками компиляции `err: [...]`).
    - Сверка состояния Traefik в памяти с файлами воркспейса (обнаружение незагруженных конфигураций).
    - Информативная обработка недоступности API с понятными подсказками по включению (`api.insecure=true`).
- [x] **Action Toolbar & Context Menus**:
  - Кнопка тулбара **Traefik Matrix** — быстрый вызов интерактивной матрицы правил.
  - Кнопка тулбара **Traefik Doctor** — вызов диагностического центра в 1 клик.
  - Кнопка тулбара **Dashboard** — переход в Web UI Traefik Dashboard в новой вкладке браузера.
  - Контекстные меню для файлов `.yml`/`.yaml` в дереве и редакторе: Doctor, Dashboard, Wizard, Matrix.
  - Регистрация в Inter-Plugin Service `traefik-manager` (`openDoctor`, `openDashboard`, `openWizard`, `openMatrix`).
- [x] **Автоматизированный релиз v1.1.0**:
  - 31 из 31 unit-тестов успешно пройдены (`npm run test:ts`).
  - Собран бинарный пакет `traefik-1.1.0.cspkg` (37 KB).
  - Опубликован официальный релиз на GitHub Releases через GitHub Actions workflow.
  - Обновлен центральный каталог `config-studio-plugins/registry.json`.

</details>

<details>
<summary><b>🌐 Детали релиза v2.2-dev: config-studio-traefik v1.0.0 & Core Editor Navigation (ПОЛНОСТЬЮ ПРОТЕСТИРОВАНО И ВЫПУЩЕНО)</b></summary>

- [x] **Core Editor Navigation API & Workspace Synchronization**:
  - Расширен метод `openFile(path, { line, column, highlight })` в Monaco Editor и Plugin SDK.
  - Реализован плавный jump-to-line с импульсной анимацией подсветки строки (`.cs-line-highlight-flash`) для открытых и лениво монтируемых файлов.
  - Устранена рассинхронизация активных воркспейсов: нормализация путей и удаление дублирующихся префиксов (`default:`, `test_test:`) в Go-бэкенде (`ResolveRootAndRel`) и `App.tsx` (`createItem`, `saveFile`, `openFile`, `loadDir`).
  - Добавлена поддержка нормализации алиасов языка (`.yml` ↔ `.yaml`) в реестре `outlineProviders` ядра (`pluginLoader.ts`).
  - В панель `StructureOutline.tsx` добавлены специализированные бейджи типов `Router`, `Service`, `Middleware`.
  - Обновлены официальные определения типов в `config-studio-plugin-docs/types/config-studio.d.ts`.
- [x] **config-studio-traefik v1.0.0 (Все 7 компонентов протестированы и подтверждены)**:
  - **1. Multi-File Directory Provider (`/etc/traefik/rules/`)**: автоматическое сканирование и связывание графа раздельных файлов правил `mw-*.yml` (Middlewares) и `ser-*.yml` (Сервисы и Маршрутизаторы) с точной строчной привязкой.
  - **2. Кросс-файловый IntelliSense & Monaco Autocompletion**: автодополнение доступных мидлварей и сервисов в блоках `middlewares:` и `service:`, поддержка списков `- ` без искажения пробелов, приоритет чистых объявленных имен без избыточного `@file`.
  - **3. Go to Definition с импульсной подсветкой**: переход к строке объявления мидлвари или сервиса (`F12`, клик, контекстное меню `Traefik: Перейти к определению`) с плавной подсветкой строки `.cs-line-highlight-flash` без побочного создания пустых файлов.
  - **4. Матрица правил (Rules Matrix View)**: интерактивная сводная таблица всех роутеров, доменов `Host(...)`, EntryPoints, TLS-резолверов, бэкендов и цепочек мидлварей с поиском, фильтрами («Все», «TLS», «Проблемы») и переходом в файл в 1 клик.
  - **5. Linter целостности ссылок и коллизий**: обнаружение отсутствующих мидлварей (`UNRESOLVED_MIDDLEWARE`), несуществующих бэкендов (`UNRESOLVED_SERVICE`) и дублирующихся хостов (`DUPLICATE_HOST`) с отображением волнистых маркеров ошибок в редакторе Monaco.
  - **6. Мастер создания сервисов (New Service Wizard)**: генерация `ser-<name>.yml` с интерактивным выбором существующих мидлварей без мусорных суффиксов, живым YAML-превью и мгновенным открытием в активном воркспейсе.
  - **7. Иерархический YAML Outline**: специализированное дерево Traefik (🌐 Маршрутизаторы, ⚙️ Сервисы, 🛡️ Middlewares) с бейджами `Router`/`Service`/`Middleware`, поддержкой файлов `.yml`/`.yaml` и точной навигацией по строкам.
  - **8. Упаковка, тестирование и дистрибуция**: 26 из 26 unit-тестов успешно пройдены (`npm run test:ts`), собран пакет `traefik-1.0.0.cspkg` (26 KB, 4 файла), пакет зарегистрирован в `config-studio-plugins/registry.json`.

</details>

<details>
<summary><b>🚀 Детали релиза v2.1.0: Аппаратная телеметрия и системный монитор</b></summary>

- [x] **Нативный сборщик метрик ядра (Hardware Telemetry Collector)**:
  - Мониторинг CPU (ядра, загрузка %), RAM (total, used, free), дисковых разделов и аптайма.
  - REST API `GET /api/sysinfo` и агентский эндпоинт с поддержкой кросс-серверного проксирования.
  - Плагинное API `window.ConfigStudio.sysinfo`.
- [x] **Интерфейс системного монитора в `config-studio-servers` v1.2.0**:
  - Вкладка «Система» в карточке каждого узла флота.
  - Анимированные мини-индикаторы нагрузки в хедере и карточках флота.

</details>

<details>
<summary><b>📊 Детали релиза v2.0.0: Единая система аудита и телеметрии</b></summary>

- [x] **Единый структурированный поток `audit.jsonl` (Unified Observability Stream)**:
  - Единый файл журнала без дробления на разрозненные файлы логов.
  - Категоризация: `user`, `system`, `error`, `network`, `plugin`.
- [x] **Служба телеметрии на клиенте (`telemetry.ts`)**:
  - In-memory кольцевой буфер последних 50 событий.
  - Перехват сетевых HTTP ошибок и 100% Zero-Secret санитизация.
- [x] **Диагностический отчёт для ИИ и крэш-репорт в 1 клик**:
  - `ErrorBoundary.tsx`: кнопка **«📋 Скопировать диагностический отчёт для ИИ»** и **«💾 Crash Report»**.

</details>

<details>
<summary><b>📦 Детали релиза v1.9.5: Бинарный формат библиотеки плагинов (.cspkg)</b></summary>

- [x] **Бинарный контейнер по аналогии с MRS**:
  - Компиляция в единый компактный бинарный файл с расширением `.cspkg`.
  - Zero-Disk / In-Memory монтирование.
  - CLI-утилита `cmd/cspkg` (`pack`, `inspect`, `unpack`, `validate`).
- [x] **Синхронизация документации плагинов (`config-studio-plugin-docs`)**:
  - Спецификация манифеста `plugin.json` и формата `.cspkg`.

</details>

<details>
<summary><b>🛡️ Детали Фазы 1: Базовый фундамент ядра редактора (1.0 — 1.9)</b></summary>

- [x] **1.0 Core Security & Audit Trail**: журнал аудита, манифест разрешений, Keychain/Vault.
- [x] **1.1 Core Config Guard & Pre-Save Guard**: гибридная валидация, Pre-Save Guard.
- [x] **1.2 Core Templates & Dictionaries**: вынос шаблонов в плагины.
- [x] **1.3 Portability & Sources**: `sources.json`, экспорт профиля.
- [x] **1.4 1-Click Action Toolbar API**: кнопки быстрых действий с шорткатами.
- [x] **1.5 Visible Bottom Dock Strip**: нижняя полоса вкладок `Ctrl+~`.
- [x] **1.6 Context Menu Provider**: расширяемое контекстное меню.
- [x] **1.7 Plugin Dependencies & Inter-Plugin Services**: топологический порядок загрузки и DAG.
- [x] **1.8 Plugin i18n & UI Language Packs**: языковые пакеты и локализация.

</details>

---

## 💡 ОТЛОЖЕННЫЕ ЗАДАЧИ И БЭКЛОГ (Deferred Backlog)

> Задачи, отложенные до завершения основного пула работ:

- [ ] **config-studio-nginx**: Конструктор блоков Nginx и проверка синтаксиса `nginx -t` (отложено в бэклог; базовое редактирование закрывается встроенной подсветкой `.conf` и терминалом).
- [ ] **config-studio-wireguard**: Настройка VPN WireGuard и табличный менеджер пиров (отложено в бэклог; сложная предметная область со специализированными внешними решениями WireGuard UI / WG-Easy).
- [ ] **config-studio-singbox**: Конструктор деревьев JSON/JSON5 и правил маршрутизации sing-box (отложено в бэклог; узкоспециализированный инструмент проксирования).
- [ ] **Глобальный реестр горячих клавиш плагинов**: `window.ConfigStudio.registerShortcut(key, handler)` для вызова плагинных действий с клавиатуры (отложено до расширения каталога плагинов; текущее управление полностью закрывается верхним тулбаром и клавишей `F5`).
- [ ] **Массовая раскатка конфигов (Safe Rollout Engine)**: Двухэтапная раскатка Canary-first с Diff & Approve и автоматическим rollback (отложено до масштабирования флота).
- [ ] **Fleet CLI (Массовое исполнение сервисных команд)**: Параллельный запуск сервисных команд на группе узлов (отложено в бэклог).
- [ ] **config-studio-mcp**: Официальный MCP-сервер и Goja Script Book для внешних ИИ-ассистентов (отложено по итогам планирования до расширения базовой экосистемы плагинов).
- [ ] **config-studio-makefile**: Раннер целей `Makefile` / `F5` и парсер компиляции (отложено в бэклог).
- [ ] **Diff Engine (`POST /api/fs/diff`)**: Визуальное сравнение файлов перед раскаткой (отложено вместе с Safe Rollout).

