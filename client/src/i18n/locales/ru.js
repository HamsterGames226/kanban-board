const ru = {
  // ===== ОБЩЕЕ =====
  common: {
    save: 'Сохранить',
    cancel: 'Отмена',
    delete: 'Удалить',
    edit: 'Изменить',
    close: 'Закрыть',
    confirm: 'Подтвердить',
    loading: 'Загрузка...',
    search: 'Поиск',
    add: 'Добавить',
    create: 'Создать',
    copy: 'Копировать',
    copied: '✓ Скопировано!',
    yes: 'Да',
    no: 'Нет',
    or: 'или',
    back: 'Назад',
    next: 'Далее',
    done: 'Готово',
    error: 'Ошибка',
    success: 'Успешно',
    warning: 'Внимание',
    noData: 'Нет данных',
    required: '*',
    reconnecting: '⚠️ Переподключение...',
    zoom: 'Масштаб',
    pan: 'Перемещение',
  },

  // ===== АВТОРИЗАЦИЯ =====
  auth: {
    login: 'Войти',
    register: 'Зарегистрироваться',
    logout: 'Выйти',
    welcomeBack: 'С возвращением!',
    welcomeSubtitle: 'Мы рады видеть тебя снова!',
    createAccount: 'Создать аккаунт',
    createSubtitle: 'Начни работать с командой!',
    email: 'Email',
    password: 'Пароль',
    confirmPassword: 'Подтвердите пароль',
    username: 'Имя пользователя',
    enterEmail: 'Введите email',
    enterPassword: 'Введите пароль',
    chooseName: 'Придумайте имя',
    createPassword: 'Придумайте пароль',
    repeatPassword: 'Повторите пароль',
    loggingIn: 'Вход...',
    creatingAccount: 'Создание...',
    noAccount: 'Нет аккаунта?',
    hasAccount: 'Уже есть аккаунт?',
    passwordsNotMatch: 'Пароли не совпадают',
    passwordMinLength: 'Пароль должен быть минимум 6 символов',
    loginError: 'Ошибка входа',
    registerError: 'Ошибка регистрации',
    invalidCredentials: 'Неверный email или пароль',
    emailInUse: 'Этот email уже используется',
    usernameTaken: 'Это имя уже занято',
    serverError: 'Ошибка сервера',
  },

  // ===== НАВИГАЦИЯ =====
  nav: {
    home: 'Главная',
    settings: 'Настройки',
    dashboard: 'Панель управления',
  },

  // ===== ДАШБОРД =====
  dashboard: {
    welcome: 'Добро пожаловать, {name}! 👋',
    subtitle: 'Ваши доски и проекты',
    quickActions: 'Быстрые действия',
    createBoard: 'Создать доску',
    joinBoard: 'Присоединиться',
    yourBoards: 'Ваши доски',
    noBoards: 'Досок пока нет',
    noBoardsDesc: 'Создайте первую доску для организации задач',
    members: '{count} участников',
    noDescription: 'Без описания',

    // Создание доски
    createBoardTitle: 'Создать доску',
    createBoardSubtitle: 'Организуйте задачи на новой доске',
    boardName: 'Название',
    boardNamePlaceholder: 'Например: Проект Альфа',
    boardDescription: 'Описание',
    boardDescPlaceholder: 'О чём эта доска?',

    // Присоединение
    joinBoardTitle: 'Присоединиться к доске',
    joinBoardSubtitle: 'Введите код приглашения',
    inviteCode: 'Код приглашения',
    inviteCodePlaceholder: 'Введите код',
    join: 'Присоединиться',

    // Удаление
    deleteBoardConfirm: 'Удалить эту доску и все её данные?',
    deleteError: 'Ошибка удаления',
    createError: 'Ошибка создания доски',
  },

  // ===== ДОСКА =====
  board: {
    editBoardTitle: 'Редактировать доску',
    boardTitleLabel: 'Название доски',
    boardDescLabel: 'Описание доски',
    boardBackground: 'Фон доски',
    bgColor: 'Цвет',
    bgGradient: 'Градиент',
    bgImage: 'Изображение',
    bgImageUrl: 'URL изображения',
    bgImagePlaceholder: 'Вставьте ссылку на изображение...',
    viewerCantEdit: 'Вы наблюдатель — только просмотр',

    cardTitlePlaceholder: 'Введите название задачи...',

    members: 'Участники',
    invite: 'Пригласить',
    addColumn: 'Добавить столбец',
    columnTitle: 'Название столбца...',
    addCard: 'Добавить карточку',
    cardTitle: 'Название карточки...',
    deleteColumnConfirm: 'Удалить "{name}" и все карточки?',
    loadingBoard: 'Загрузка доски...',
    boardNotFound: 'Доска не найдена',
    editBoard: 'Редактировать доску',

    // Столбцы по умолчанию
    defaultColumns: {
      todo: 'Надо сделать',
      inProgress: 'В работе',
      review: 'На проверке',
      done: 'Готово',
    },

    // Сроки
    due: {
      overdue: 'Просрочено',
      today: 'Сегодня',
      tomorrow: 'Завтра',
      days: '{count} дн.',
    },
    column: 'Колонка',
    card: 'Задача',
    kanban: 'Канбан',
    calendar: 'Календарь',
    graph: 'Граф',
  },

  // ===== КАРТОЧКА =====
  card: {
    labels: 'Метки',
    assignees: 'Исполнители',
    description: 'Описание',
    descriptionPlaceholder: 'Добавьте описание...',
    checklist: 'Чеклист',
    checklistItem: 'Добавить пункт...',
    comments: 'Комментарии',
    commentPlaceholder: 'Напишите комментарий...',
    priority: 'Приоритет',
    dueDate: 'Срок',
    addLabel: 'Добавить метку',
    labelText: 'Текст метки',
    deleteCard: 'Удалить карточку',
    deleteCardConfirm: 'Удалить эту карточку?',
    justNow: 'только что',
    minutesAgo: '{count}м назад',
    hoursAgo: '{count}ч назад',

    quickLabels: 'Быстрые теги',
    templates: 'Шаблоны карточки',
    attachments: 'Вложения',
    addAttachment: 'Прикрепить файл',
    noAttachments: 'Вложений пока нет',
    uploading: 'Загрузка...',
    fileUploaded: 'Файл загружен',
    fileTooLarge: 'Файл слишком большой (макс. 10 МБ)',
    deleteAttachmentConfirm: 'Удалить это вложение?',
    cover: 'Обложка',
    makeCover: 'Сделать обложкой',
    removeCover: 'Убрать обложку',
    coverSet: 'Обложка установлена',
    coverRemoved: 'Обложка удалена',
    download: 'Скачать',

    // Приоритеты
    priorities: {
      none: 'Без приоритета',
      low: 'Низкий',
      medium: 'Средний',
      high: 'Высокий',
      critical: 'Критический',
    },
    priorityLabels: {
      none: 'нет',
      low: 'низкий',
      medium: 'средний',
      high: 'высокий',
      critical: 'критический',
    },
  },

  // ===== ПРИГЛАШЕНИЕ =====
  invite: {
    title: 'Пригласить в {name}',
    searchUsers: 'Поиск пользователей',
    searchPlaceholder: 'Поиск по имени или email...',
    shareCode: 'Или поделитесь кодом приглашения',
    generateNew: 'Сгенерировать новый код',
    inviteBtn: 'Пригласить',
    invalidCode: 'Неверный код приглашения',
    alreadyMember: 'Вы уже участник',
  },

  // ===== УЧАСТНИКИ =====
  members: {
    title: 'Участники',
    online: 'В сети',
    offline: 'Не в сети',
    you: '(вы)',
    leaveBoard: 'Покинуть доску',
    leaveBoardConfirm: 'Покинуть доску?',
    removeMember: 'Удалить с доски',
    removeMemberConfirm: 'Удалить {name} с доски?',
    changeRole: 'Изменить роль',

    // Роли
    roles: {
      owner: '👑 Владелец',
      admin: '🛡️ Админ',
      member: '👤 Участник',
      viewer: '👁️ Наблюдатель',
    },
    roleNames: {
      owner: 'Владелец',
      admin: 'Администратор',
      member: 'Участник',
      viewer: 'Наблюдатель',
    },

    // Ошибки ролей
    onlyOwnerAdmin: 'Только владелец может назначать администраторов',
    noPermission: 'Нет прав для изменения ролей',
    cantChangeOwner: 'Нельзя изменить роль владельца',
    cantKickOwner: 'Нельзя удалить владельца',
    adminCantKickAdmin: 'Администратор не может удалить другого администратора',
    noKickPermission: 'Нет прав для удаления участников',
    onlyOwnerDelete: 'Только владелец может удалить доску',
    onlyAdminEdit: 'Только владелец или администратор может изменять доску',
    noInvitePermission: 'Нет прав для приглашения',
    userAlreadyMember: 'Пользователь уже участник',
  },

  // ===== ТУТОРИАЛ =====
  tutorial: {
    welcome: 'Добро пожаловать в TaskBoard!',
    welcomeDesc: 'TaskBoard — это инструмент для управления задачами в команде. Давайте быстро разберёмся, как всё работает.',
    createBoard: 'Создайте доску',
    createBoardDesc: 'Доска — это ваш проект. Нажмите "Создать доску" на главной. Каждая доска содержит колонки и карточки задач.',
    dragDrop: 'Перетаскивайте задачи',
    dragDropDesc: 'Перетащите карточку из одного столбца в другой, чтобы обновить статус задачи. Можно также перетаскивать сами столбцы.',
    cards: 'Настраивайте карточки',
    cardsDesc: 'Кликните на карточку, чтобы добавить описание, приоритет, чек-лист, метки и назначить исполнителей.',
    views: 'Разные режимы просмотра',
    viewsDesc: 'Переключайтесь между Канбан-доской, Календарем и Графом в шапке сайта, чтобы взглянуть на проект под другим углом.',
    contextMenu: 'Контекстные действия',
    contextMenuDesc: 'Нажмите правой кнопкой мыши по любой карточке для быстрого перемещения, смены приоритета или копирования ссылки.',
    hotkeys: 'Горячие клавиши',
    hotkeysDesc: 'Используйте "1", "2", "3" для смены видов или "Ctrl+K" для быстрого поиска. Полный список доступен в меню справки.',
    collaborate: 'Работа в команде',
    collaborateDesc: 'Приглашайте коллег по коду или поиску. Все изменения синхронизируются мгновенно у всех участников.',
    customize: 'Персонализация',
    customizeDesc: 'Загружайте аватар, выбирайте фон досок, настраивайте профиль. Приложение доступно на многих языках.',
    getStarted: 'Начать работу',
  },
  // ===== ПРОФИЛЬ =====
  profile: {
    title: 'Настройки аккаунта',
    saved: 'Профиль сохранён',

    // Аватар
    avatar: 'Аватарка',
    uploadPhoto: 'Загрузить фото',
    removePhoto: 'Удалить',
    avatarColor: 'Цвет аватарки (если нет фото)',
    avatarUploaded: 'Аватарка загружена',
    avatarRemoved: 'Аватарка удалена',
    uploadError: 'Ошибка загрузки',
    memberSince: 'Участник с',

    // Профиль
    profileSection: 'Профиль',
    displayName: 'Отображаемое имя',
    displayNamePlaceholder: 'Как вас называть?',
    bio: 'О себе',
    bioPlaceholder: 'Расскажите о себе...',
    statusText: 'Статус',
    statusPlaceholder: 'Что делаете?',
    saveProfile: 'Сохранить профиль',
    saving: 'Сохранение...',

    // Язык
    language: 'Язык интерфейса',
    languageDesc: 'Выберите язык отображения',

    // Видимость у доски
    boardPreferences: 'Настройки доски',
    showDescPreview: 'Показывать описание на карточках',
    showDescPreviewDesc: 'Отображать превью описания прямо на карточках доски',

    // Аккаунт
    account: 'Аккаунт',
    changeUsername: 'Изменить имя пользователя',
    newUsername: 'Новое имя',
    usernameChanged: 'Имя изменено',
    usernameMinLength: 'Имя должно быть минимум 3 символа',
    usernameTaken: 'Это имя уже занято',

    changeEmail: 'Изменить Email',
    newEmail: 'Новый email',
    currentPassword: 'Текущий пароль',
    emailChanged: 'Email изменён',
    emailInUse: 'Этот email уже используется',
    wrongPassword: 'Неверный пароль',

    changePassword: 'Изменить пароль',
    newPassword: 'Новый пароль (мин. 6 символов)',
    confirmNewPassword: 'Подтвердите новый пароль',
    passwordChanged: 'Пароль изменён',
    passwordMinLength: 'Пароль должен быть минимум 6 символов',
    currentPasswordWrong: 'Текущий пароль неверный',

    // Удаление аккаунта
    dangerZone: 'Опасная зона',
    dangerDesc: 'Удаление аккаунта необратимо. Все ваши данные будут потеряны.',
    deleteAccount: 'Удалить аккаунт',
    deleteConfirmText: 'Введите пароль для подтверждения:',
    deleteForever: 'Удалить навсегда',
    accountDeleted: 'Аккаунт удалён',
  },

  contextMenu: {
    open: 'Открыть карточку',
    moveTo: 'Переместить в...',
    setPriority: 'Установить приоритет',
    assign: 'Назначить',
    duplicate: 'Дублировать',
    copyLink: 'Скопировать ссылку',
    delete: 'Удалить карточку',
    current: 'текущий',
    copyLabel: 'копия',
  },

  hotkeys: {
    title: 'Горячие клавиши',
    navigation: 'Навигация',
    board: 'Доска',
    general: 'Общие',
    goHome: 'На главную',
    goProfile: 'Профиль',
    closeModal: 'Закрыть окно',
    newCard: 'Новая карточка',
    newColumn: 'Новый столбец',
    toggleMembers: 'Панель участников',
    invite: 'Пригласить',
    boardSettings: 'Board settings',
    showHelp: 'Show this help',
    openNewTab: 'Open in new tab',
    views: 'Виды',
    viewKanban: 'Вид: Канбан',
    viewCalendar: 'Вид: Календарь',
    viewGraph: 'Вид: Граф',
  },

  column: {
    rename: 'Переименовать',
    changeColor: 'Цвет столбца',
    collapse: 'Свернуть',
    duplicate: 'Дублировать',
    delete: 'Удалить столбец',
  },

  boardSettings: {
    general: 'Основное',
    background: 'Фон',
    labels: 'Теги',
    labelsHint: 'Создайте теги для доски. Участники смогут быстро добавлять их на карточки в один клик.',
    noLabels: 'Тегов пока нет',
    addLabel: 'Добавить тег',
    labelTextPlaceholder: 'Название тега...',
  },


  markdown: { write: 'Редактор', preview: 'Просмотр' },
  toggleDescPreview: 'Показать/скрыть описание карточек',

  notifications: {
    title: 'Уведомления',
    empty: 'Пока нет уведомлений',
    markAllRead: 'Отметить все прочитанными',
    clearAll: 'Очистить все',
  },

  activity: {
    title: 'Активность',
    empty: 'Событий пока нет',
    actions: {
      board_created: 'создал доску',
      column_created: 'добавил столбец',
      column_deleted: 'удалил столбец',
      card_created: 'создал задачу',
      card_deleted: 'удалил задачу',
      card_moved: 'переместил задачу',
      card_assigned: 'обновил исполнителей',
      card_priority: 'изменил приоритет',
      comment_added: 'прокомментировал',
      attachment_added: 'прикрепил файл к',
      member_joined: 'добавил участника',
      member_left: 'покинул доску',
      member_removed: 'удалил участника',
      role_changed: 'изменил роль участника',
    },
  },

  stats: {
    title: 'Статистика доски',
    totalCards: 'Всего задач',
    completed: 'Готово',
    overdue: 'Просрочено',
    dueToday: 'На сегодня',
    completionRate: 'Общий прогресс',
    checklistProgress: 'Прогресс чеклистов',
    byColumn: 'По столбцам',
    byPriority: 'По приоритетам',
    byMember: 'Нагрузка участников',
  },

  filters: {
    title: 'Фильтры и поиск',
    searchPlaceholder: 'Поиск по задачам...',
    allPriorities: 'Все приоритеты',
    allMembers: 'Все участники',
    allLabels: 'Все теги',
    onlyMine: 'Мои задачи',
    onlyOverdue: 'Просроченные',
    reset: 'Сброс',
  },

  templates: {
    title: 'Шаблон доски',
    blank: 'Пустая',
    kanban: 'Канбан',
    sprint: 'Спринт',
    bugs: 'Баг-трекер',
    study: 'Учёба',
  },

  calendar: {
    prevMonth: 'Предыдущий месяц',
    nextMonth: 'Следующий месяц',
    noTasksDay: 'Нет задач на этот день',
    days: ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'],
    months: ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'],
  },
};

export default ru;