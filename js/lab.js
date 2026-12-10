/* ==========================================================================
   КиберКомпас — Интерактивная лаборатория и чек-лист цифровой гигиены
   Privacy by Design: 0 исходящих запросов, XSS-безопасный рендеринг (textContent)
   ========================================================================== */

(() => {
  /* =========================================================
     МОДУЛЬ 1. ЛОКАЛЬНЫЙ АНАЛИЗАТОР ЭНТРОПИИ ПАРОЛЯ (lab.html)
     ========================================================= */
  function analyzePassword(pwd) {
    let pool = 0;
    const hasLower = /[a-z]/.test(pwd);
    const hasUpper = /[A-Z]/.test(pwd);
    const hasDigit = /[0-9]/.test(pwd);
    const hasSpec = /[^a-zA-Z0-9а-яА-ЯёЁ]/.test(pwd);
    const hasCyr = /[а-яё]/i.test(pwd);

    if (hasLower) pool += 26;
    if (hasUpper) pool += 26;
    if (hasDigit) pool += 10;
    if (hasSpec) pool += 32;
    if (hasCyr) pool += 33;

    const entropy = pool > 0 ? Math.round(pwd.length * Math.log2(pool)) : 0;
    const hasWeakPattern = /(1234|2345|qwerty|asdf|password|admin|пароль|1111|0000)/i.test(pwd);

    let level = 'Введите пароль';
    let colorVar = 'var(--status-danger)';
    let crackHint = '—';
    let percent = 0;

    if (pwd.length > 0) {
      if (entropy >= 80 && !hasWeakPattern && pwd.length >= 14) {
        level = 'Высокая стойкость';
        colorVar = 'var(--status-ok)';
        crackHint = 'Века / нереалистично';
        percent = 100;
      } else if (entropy >= 60 && !hasWeakPattern && pwd.length >= 10) {
        level = 'Средняя стойкость';
        colorVar = 'var(--accent-primary)';
        crackHint = 'Годы (зависит от хеша)';
        percent = 72;
      } else if (entropy >= 40 && !hasWeakPattern) {
        level = 'Слабый (риск подбора)';
        colorVar = 'var(--status-warn)';
        crackHint = 'Часы / дни на GPU';
        percent = 42;
      } else {
        level = hasWeakPattern ? 'Уязвим (шаблонная строка)' : 'Критически слабый';
        colorVar = 'var(--status-danger)';
        crackHint = 'Секунды / минуты';
        percent = 18;
      }
    }

    return {
      length: pwd.length,
      pool,
      entropy,
      level,
      colorVar,
      crackHint,
      percent,
      hasLower,
      hasUpper,
      hasDigit,
      hasSpec,
      hasWeakPattern
    };
  }

  function generateStrongPassword(len = 18) {
    const alphabet = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*()-_=+';
    const bytes = new Uint32Array(len);
    window.crypto.getRandomValues(bytes);
    let out = '';
    for (let i = 0; i < len; i++) {
      out += alphabet[bytes[i] % alphabet.length];
    }
    return out;
  }

  const pwdInput = document.getElementById('pwd-input');
  if (pwdInput) {
    const meterFill = document.getElementById('pwd-meter-fill');
    const elLevel = document.getElementById('pwd-level');
    const elEntropy = document.getElementById('pwd-entropy');
    const elPool = document.getElementById('pwd-pool');
    const elCrack = document.getElementById('pwd-crack');
    const chipsWrap = document.getElementById('pwd-chips');
    const toggleBtn = document.getElementById('pwd-toggle');
    const genBtn = document.getElementById('pwd-generate');

    const renderChips = (res) => {
      while (chipsWrap.firstChild) chipsWrap.removeChild(chipsWrap.firstChild);
      const items = [
        { label: `Длина ≥ 14 (${res.length})`, ok: res.length >= 14 },
        { label: 'Строчные a–z', ok: res.hasLower },
        { label: 'Заглавные A–Z', ok: res.hasUpper },
        { label: 'Цифры 0–9', ok: res.hasDigit },
        { label: 'Спецсимволы !@#$', ok: res.hasSpec }
      ];
      items.forEach((item) => {
        const span = document.createElement('span');
        span.className = item.ok ? 'chip ok' : 'chip';
        span.textContent = (item.ok ? '✓ ' : '○ ') + item.label;
        chipsWrap.appendChild(span);
      });
      if (res.hasWeakPattern) {
        const warnChip = document.createElement('span');
        warnChip.className = 'chip warn';
        warnChip.textContent = '⚠ Обнаружен шаблон (qwerty / 1234 / password)';
        chipsWrap.appendChild(warnChip);
      }
    };

    const updatePwdUI = () => {
      const res = analyzePassword(pwdInput.value);
      meterFill.style.width = `${res.percent}%`;
      meterFill.style.backgroundColor = res.colorVar;
      elLevel.textContent = res.level;
      elLevel.style.color = res.length ? res.colorVar : 'var(--text-main)';
      elEntropy.textContent = `${res.entropy} бит`;
      elPool.textContent = `${res.pool} симв.`;
      elCrack.textContent = res.crackHint;
      renderChips(res);
    };

    pwdInput.addEventListener('input', updatePwdUI);

    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => {
        const isPass = pwdInput.type === 'password';
        pwdInput.type = isPass ? 'text' : 'password';
        toggleBtn.textContent = isPass ? 'скрыть' : 'показать';
      });
    }

    if (genBtn) {
      genBtn.addEventListener('click', () => {
        pwdInput.value = generateStrongPassword(18);
        pwdInput.type = 'text';
        if (toggleBtn) toggleBtn.textContent = 'скрыть';
        updatePwdUI();
      });
    }

    updatePwdUI();
  }

  /* =========================================================
     МОДУЛЬ 2. ТРЕНАЖЁР «РАСПОЗНАЙ СКАМ» (10 КЕЙСОВ, lab.html)
     ========================================================= */
  const SCAM_CASES = [
    {
      channel: 'Telegram · Сообщение от знакомого',
      text: 'Привет! Проголосуй, пожалуйста, за мою сестру в конкурсе танцев: https://vote-kids-2026.ru/tg-auth — нужно просто войти через Telegram, займёт 10 секунд.',
      isScam: true,
      flags: [
        'Сторонний домен запрашивает авторизацию и код входа в Telegram',
        'Классический сценарий массового угона аккаунтов (рассылается с уже взломанной страницы)'
      ],
      explain: 'Настоящие конкурсы не просят вводить код подтверждения Telegram на стороннем сайте. По правилу Zero Trust перезвоните знакомому по обычной связи и предупредите о взломе.'
    },
    {
      channel: 'Discord / Steam · Личное сообщение от тиммейта',
      text: 'Бро, не хватает 1 игрока на фаст-турнир по CS2, призовой 50$. Зарегайся на нашей сетке https://esl-fastcup-team.org/steam-login — зайди через Steam, чтобы подтянулся твой ранг.',
      isScam: true,
      flags: [
        'Неизвестный домен имитирует форму входа Steam (фейковое всплывающее окно)',
        'Срочность и обещание лёгкого выигрыша для отключения критического мышления'
      ],
      explain: 'Это фишинг Steam с перехватом логина, пароля и кода Steam Guard (либо подменой Web API-ключа для перехвата обменов). Проверяйте домен в адресной строке: настоящий вход — только на steamcommunity.com.'
    },
    {
      channel: 'Telegram · Голосовое сообщение + текст от одноклассника',
      text: '[Голосовое 12 сек, голос очень похож на друга, но слегка монотонный]\n«Слушай, срочно выручи, у меня карта заблокировалась, кинь 3500 ₽ на номер +7 (900) 555-XX-XX (Олег В.), вечером верну 4000!»',
      isScam: true,
      flags: [
        'Просьба перевести деньги на карту незнакомого третьего лица',
        'Короткое голосовое легко клонируется нейросетью по старым аудио из чатов'
      ],
      explain: 'ИИ-дипфейки голоса стали массовым инструментом мошенников. Всегда перезванивайте человеку сами на его сотовый номер или задайте личный вопрос, ответ на который знает только он.'
    },
    {
      channel: 'Электронная почта · Уведомление GitHub',
      text: 'От: noreply@github.com\nТема: [GitHub] A new passkey was added to your account\n«Вы добавили новый ключ доступа (Passkey) для аккаунта. Если это были вы — никаких действий не требуется. Настройки безопасности: https://github.com/settings/security»',
      isScam: false,
      flags: [
        'Официальный домен отправителя (github.com) и точная ссылка на официальный раздел настроек',
        'Нет давления, угроз блокировки и просьбы ввести пароль или код прямо в письме'
      ],
      explain: 'Это корректное системное уведомление безопасности. Если вы действительно только что добавляли Passkey — всё в порядке (а если не добавляли — зайдите в настройки вручную через закладку браузера).'
    },
    {
      channel: 'YouTube · Ссылка в описании ролика «FPS Boost / Бесплатный мод»',
      text: '«Скачать обновлённый оптимизатор + приватный мод 2026: archive-files.cc/boost_v4.zip. Пароль от архива: 2026 (отключите антивирус, он ругается на обфускацию кода!)»',
      isScam: true,
      flags: [
        'Запароленный архив используется, чтобы облачные антивирусы не смогли просканировать файл',
        'Просьба отключить защитник ОС — верный признак инфостилера (RedLine / Lumma)'
      ],
      explain: 'Инфостилер за секунды похищает cookies браузера, токены Discord/Telegram и пароли — злоумышленник войдёт в аккаунты даже без знания 2FA. Проверяйте файлы на VirusTotal и не качайте «кряки».'
    },
    {
      channel: 'Telegram-канал · Объявление «Подработка 16+»',
      text: '«Нужны ребята с картой любого банка для приёма переводов от обменника. 5000 ₽ в день, ничего делать не надо — просто передаёшь данные или переводишь дальше по реквизитам. Всё легально!»',
      isScam: true,
      flags: [
        'Классическая вербовка дропперов для отмывания похищенных мошенниками средств',
        'Обещание высокого дохода «ни за что» с формулировкой «всё легально»'
      ],
      explain: 'Передача карты или транзит чужих денег ведёт к блокировке всех счетов через базу ЦБ РФ (ФЗ № 161-ФЗ), взысканию ущерба через суд и уголовной ответственности (ст. 187 / 159 УК РФ).'
    },
    {
      channel: 'Telegram · Сообщение с кнопкой «Активировать подарок»',
      text: '🎁 Поздравляем! Пользователь подарил вам Telegram Premium на 12 месяцев.\nДля активации перейдите в @PremiumGiftOfficial_bot и введите 5-значный код, который придёт в системный чат Telegram.',
      isScam: true,
      flags: [
        'Настоящий подарок Telegram Premium активируется одним нажатием внутри чата без ботов',
        'Запрос 5-значного кода входа от официального аккаунта Telegram — прямой захват сессии'
      ],
      explain: 'Код из сервисного чата Telegram — это ключ от вашего аккаунта. Ни один бот, модератор или сервис подарков никогда не имеет права его запрашивать.'
    },
    {
      channel: 'Входящий звонок · «Техподдержка электронного дневника»',
      text: '«Здравствуйте, это технический отдел школы. Мы переносим базу оценок на новый сервер, сейчас вам придёт SMS от Госуслуг с кодом привязки — продиктуйте его, иначе аккаунт обнулится.»',
      isScam: true,
      flags: [
        'Попытка выманить код подтверждения от Госуслуг под предлогом «школьного сервиса»',
        'Искусственная паника и угроза потери данных («аккаунт обнулится»)'
      ],
      explain: 'Сотрудники школ, банков и госорганов никогда не запрашивают коды из SMS. Просто положите трубку и при сомнениях уточните информацию у классного руководителя.'
    },
    {
      channel: 'Официальное приложение банка · Push-уведомление',
      text: '«Завершён выпуск виртуальной карты для онлайн-покупок. Установите лимит трат в разделе „Карты → Настройки безопасности“ в приложении банка.»',
      isScam: false,
      flags: [
        'Уведомление пришло внутри официального банковского приложения, без сторонних ссылок',
        'Не запрашиваются коды, PIN, CVV или переводы — даётся полезная рекомендация по лимитам'
      ],
      explain: 'Безопасное информационное уведомление. Использование отдельной виртуальной карты с жёстким лимитом для онлайн-покупок — отличная привычка цифровой гигиены.'
    },
    {
      channel: 'Telegram · Сообщение от «Администрации канала»',
      text: '«Для получения доступа в закрытый чат класса отсканируйте этот QR-код через Telegram: Настройки → Устройства → Подключить устройство.»',
      isScam: true,
      flags: [
        'Раздел «Устройства → Подключить устройство» нужен только для входа в ваш аккаунт с нового ПК',
        'После сканирования чужого QR-кода злоумышленник мгновенно окажется внутри вашего Telegram'
      ],
      explain: 'QR-ловушка (QRLJacking) — популярная схема 2025–2026 годов. Никогда не сканируйте чужие QR-коды через меню привязки устройств в мессенджерах.'
    }
  ];

  const scamRoot = document.getElementById('scam-trainer');
  if (scamRoot) {
    let idx = 0;
    let score = 0;
    let answered = false;

    const elCounter = document.getElementById('scam-counter');
    const elScoreLive = document.getElementById('scam-score-live');
    const elProgress = document.getElementById('scam-progress');
    const elStage = document.getElementById('scam-stage');
    const elChannel = document.getElementById('scam-channel');
    const elText = document.getElementById('scam-text');
    const btnSafe = document.getElementById('btn-safe');
    const btnScam = document.getElementById('btn-scam');
    const elFeedback = document.getElementById('scam-feedback');
    const elFeedbackTitle = document.getElementById('scam-feedback-title');
    const elFlags = document.getElementById('scam-flags');
    const elExplain = document.getElementById('scam-explain');
    const btnNext = document.getElementById('btn-next-case');
    const elResult = document.getElementById('scam-result');
    const elFinalScore = document.getElementById('scam-final-score');
    const elFinalRank = document.getElementById('scam-final-rank');
    const elFinalText = document.getElementById('scam-final-text');
    const btnRestart = document.getElementById('btn-restart-scam');

    const renderCase = () => {
      answered = false;
      const item = SCAM_CASES[idx];
      elCounter.textContent = `Кейс ${idx + 1} из ${SCAM_CASES.length}`;
      elScoreLive.textContent = `Верно: ${score}`;
      elProgress.style.width = `${(idx / SCAM_CASES.length) * 100}%`;
      elChannel.textContent = item.channel;
      elText.textContent = item.text;

      btnSafe.disabled = false;
      btnScam.disabled = false;
      elFeedback.className = 'scam-feedback';
      elStage.style.display = 'block';
      elResult.classList.remove('show');
    };

    const handleChoice = (userThinksScam) => {
      if (answered) return;
      answered = true;
      const item = SCAM_CASES[idx];
      const isCorrect = userThinksScam === item.isScam;
      if (isCorrect) score += 1;

      btnSafe.disabled = true;
      btnScam.disabled = true;
      elScoreLive.textContent = `Верно: ${score}`;

      elFeedback.className = `scam-feedback show ${isCorrect ? 'correct' : 'wrong'}`;
      elFeedbackTitle.textContent = isCorrect
        ? (item.isScam ? '✓ Верно! Это мошенническая схема.' : '✓ Верно! Сообщение безопасно.')
        : (item.isScam ? '✕ Ошибка! Перед вами мошенники.' : '✕ Ошибка! Это было безопасное уведомление.');

      while (elFlags.firstChild) elFlags.removeChild(elFlags.firstChild);
      item.flags.forEach((flagText) => {
        const li = document.createElement('li');
        li.textContent = flagText;
        elFlags.appendChild(li);
      });

      elExplain.textContent = item.explain;
      btnNext.textContent = idx + 1 < SCAM_CASES.length ? 'Следующий кейс →' : 'Показать результат →';
    };

    const showFinal = () => {
      elProgress.style.width = '100%';
      elStage.style.display = 'none';
      elResult.classList.add('show');
      const pct = Math.round((score / SCAM_CASES.length) * 100);
      elFinalScore.textContent = `${score} / ${SCAM_CASES.length} (${pct}%)`;

      if (pct >= 90) {
        elFinalRank.textContent = 'Уровень: Кибер-эксперт (Zero Trust)';
        elFinalText.textContent = 'Отличный результат! Вы уверенно отличаете современные ИИ-схемы, QR-ловушки и стилеры от легитимных уведомлений.';
      } else if (pct >= 70) {
        elFinalRank.textContent = 'Уровень: Уверенный пользователь';
        elFinalText.textContent = 'Хорошая база! Обратите внимание на кейсы, в которых ошиблись, и повторите раздел «Угрозы 2025–2026».';
      } else if (pct >= 50) {
        elFinalRank.textContent = 'Уровень: Есть уязвимые места';
        elFinalText.textContent = 'Часть современных уловок вас запутала. Рекомендуем изучить разделы «Угрозы» и «Защита» и пройти тренажёр повторно.';
      } else {
        elFinalRank.textContent = 'Уровень: Высокий риск';
        elFinalText.textContent = 'Мошенники 2026 года действуют очень убедительно. Обязательно разберите все 5 правил защиты и алгоритм действий при взломе.';
      }
    };

    btnSafe.addEventListener('click', () => handleChoice(false));
    btnScam.addEventListener('click', () => handleChoice(true));
    btnNext.addEventListener('click', () => {
      if (idx + 1 < SCAM_CASES.length) {
        idx += 1;
        renderCase();
      } else {
        showFinal();
      }
    });
    btnRestart.addEventListener('click', () => {
      idx = 0;
      score = 0;
      renderCase();
    });

    renderCase();
  }

  /* =========================================================
     МОДУЛЬ 3. ЧЕК-ЛИСТ ЦИФРОВОЙ ГИГИЕНЫ (defense.html)
     ========================================================= */
  const checklistContainer = document.getElementById('hygiene-checklist');
  if (checklistContainer) {
    const STORAGE_KEY = 'cybercompass-checklist';
    const checkboxes = Array.from(checklistContainer.querySelectorAll('input[type="checkbox"]'));
    const fillBar = document.getElementById('checklist-fill');
    const statusText = document.getElementById('checklist-status');
    const resetBtn = document.getElementById('checklist-reset');

    let saved = {};
    try {
      saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    } catch {
      saved = {};
    }

    const updateChecklist = () => {
      let done = 0;
      checkboxes.forEach((cb) => {
        const label = cb.closest('.check-item');
        if (cb.checked) {
          done += 1;
          label?.classList.add('checked');
        } else {
          label?.classList.remove('checked');
        }
        saved[cb.id] = cb.checked;
      });
      localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
      const pct = Math.round((done / checkboxes.length) * 100);
      if (fillBar) fillBar.style.width = `${pct}%`;
      if (statusText) {
        statusText.textContent = `Выполнено: ${done} из ${checkboxes.length} (${pct}%)`;
      }
    };

    checkboxes.forEach((cb) => {
      if (saved[cb.id]) cb.checked = true;
      cb.addEventListener('change', updateChecklist);
    });

    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        checkboxes.forEach((cb) => { cb.checked = false; });
        updateChecklist();
      });
    }

    updateChecklist();
  }
})();
