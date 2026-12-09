(() => {
  'use strict';

  const config = window.PRAVOSTATE_CONFIG || {};
  const form = document.querySelector('.lead-form');
  const menuButton = document.querySelector('.menu-button');
  const navigation = document.querySelector('.nav');
  const statusBox = document.querySelector('.form-status');
  const topicSelect = document.querySelector('#topic');
  const phoneInput = document.querySelector('#phone');
  const submitButton = form?.querySelector('button[type="submit"]');
  const submitButtonHtml = submitButton?.innerHTML || '';
  const attributionKeys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'yclid'];

  const createLeadId = () => {
    if (window.crypto?.randomUUID) return window.crypto.randomUUID();
    return `housing-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  };

  const reachGoal = (goal, params = {}) => {
    const counterId = Number(config.metricaId);
    if (!counterId || typeof window.ym !== 'function') return;
    window.ym(counterId, 'reachGoal', goal, params);
  };

  const updateContacts = () => {
    const phoneDisplay = config.phoneDisplay || '+7 (968) 358-78-14';
    const phoneHref = (config.phoneHref || '+79683587814').replace(/[^+\d]/g, '');
    document.querySelectorAll('[data-phone-link]').forEach((link) => {
      link.href = `tel:${phoneHref}`;
    });
    document.querySelectorAll('[data-phone-text]').forEach((node) => {
      node.textContent = phoneDisplay;
    });
    document.querySelectorAll('[data-messenger-link]').forEach((link) => {
      link.href = config.whatsappUrl || `https://wa.me/${phoneHref.replace(/\D/g, '')}`;
    });
  };

  const saveAttribution = () => {
    const params = new URLSearchParams(window.location.search);
    attributionKeys.forEach((key) => {
      const current = params.get(key);
      if (current) sessionStorage.setItem(`pravostate_${key}`, current);
      const field = form?.elements.namedItem(key);
      if (field) field.value = current || sessionStorage.getItem(`pravostate_${key}`) || '';
    });
    if (form) {
      form.elements.pageUrl.value = window.location.href;
      form.elements.leadId.value ||= createLeadId();
    }
  };

  const setLandEntry = () => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('practice') !== 'land' && params.get('topic') !== 'land') return;
    const title = document.querySelector('[data-hero-title]');
    const lead = document.querySelector('[data-hero-lead]');
    if (title) title.textContent = 'Юрист по земельным спорам в Москве и Московской области';
    if (lead) lead.textContent = 'Помогаем в спорах о границах и порядке пользования участком. Посмотрим выписку ЕГРН, план и документы и подскажем, с чего начать.';
    if (topicSelect) topicSelect.value = 'land';
    document.title = 'Юрист по земельным спорам в Москве и МО | Статус Права';
  };

  const showStatus = (message, type = '') => {
    if (!statusBox) return;
    statusBox.className = `form-status visible ${type}`.trim();
    statusBox.innerHTML = message;
  };

  const clearError = (field) => {
    field.removeAttribute('aria-invalid');
    const error = document.querySelector(`#${field.name}-error`);
    if (error) error.textContent = '';
  };

  const setError = (field, message) => {
    field.setAttribute('aria-invalid', 'true');
    const error = document.querySelector(`#${field.name}-error`);
    if (error) error.textContent = message;
  };

  const normalizePhone = (value) => {
    const digits = value.replace(/\D/g, '');
    if (digits.length === 11 && (digits.startsWith('7') || digits.startsWith('8'))) return `+7${digits.slice(1)}`;
    if (digits.length === 10) return `+7${digits}`;
    return digits ? `+${digits}` : '';
  };

  const validate = () => {
    if (!form || !phoneInput || !topicSelect) return false;
    let valid = true;
    clearError(phoneInput);
    clearError(topicSelect);
    const normalized = normalizePhone(phoneInput.value);
    if (!/^\+7\d{10}$/.test(normalized)) {
      setError(phoneInput, 'Укажите российский номер из 10 цифр после +7.');
      valid = false;
    }
    if (!topicSelect.value) {
      setError(topicSelect, 'Выберите тему обращения.');
      valid = false;
    }
    const consent = form.elements.consent;
    if (!consent.checked) {
      showStatus('Чтобы отправить заявку, подтвердите согласие на обработку персональных данных.', 'error');
      valid = false;
    }
    if (!valid) form.querySelector('[aria-invalid="true"]')?.focus();
    return valid;
  };

  const getClientId = () => {
    const counterId = Number(config.metricaId);
    if (!counterId || typeof window.ym !== 'function' || !form) return;
    window.ym(counterId, 'getClientID', (clientId) => {
      form.elements.clientId.value = clientId || '';
    });
  };

  const buildPayload = () => {
    const data = Object.fromEntries(new FormData(form).entries());
    delete data.consent;
    data.phoneRaw = data.phone;
    data.phone = normalizePhone(data.phone);
    data.createdAt = new Date().toISOString();
    data.createdAtMoscow = new Intl.DateTimeFormat('ru-RU', {
      timeZone: 'Europe/Moscow', dateStyle: 'short', timeStyle: 'medium'
    }).format(new Date());
    data.source = 'pravostate-housing-disputes';
    return data;
  };

  menuButton?.addEventListener('click', () => {
    const isOpen = navigation?.classList.toggle('open') || false;
    menuButton.setAttribute('aria-expanded', String(isOpen));
    menuButton.setAttribute('aria-label', isOpen ? 'Закрыть меню' : 'Открыть меню');
  });

  navigation?.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => {
    navigation.classList.remove('open');
    menuButton?.setAttribute('aria-expanded', 'false');
  }));

  document.querySelectorAll('.service-select').forEach((link) => link.addEventListener('click', () => {
    if (topicSelect) {
      topicSelect.value = link.dataset.topic || '';
      clearError(topicSelect);
    }
  }));

  phoneInput?.addEventListener('input', () => clearError(phoneInput));
  topicSelect?.addEventListener('change', () => clearError(topicSelect));

  document.querySelectorAll('[data-phone-link]').forEach((link) => link.addEventListener('click', () => reachGoal('housing_phone_click')));
  document.querySelectorAll('[data-messenger-link]').forEach((link) => link.addEventListener('click', () => reachGoal('housing_messenger_click')));

  form?.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!validate()) return;

    const endpoint = String(config.formEndpoint || '').trim();
    if (!endpoint) {
      const phoneHref = (config.phoneHref || '+79683587814').replace(/[^+\d]/g, '');
      showStatus(`Онлайн-отправка сейчас настраивается. Позвоните по номеру <a href="tel:${phoneHref}">${config.phoneDisplay || '+7 (968) 358-78-14'}</a> или <a href="${config.whatsappUrl || 'https://wa.me/79683587814'}" target="_blank" rel="noopener">напишите в WhatsApp</a>. Введённые данные сохранены в форме.`, 'error');
      return;
    }

    const payload = buildPayload();
    submitButton.disabled = true;
    submitButton.textContent = 'Отправляем…';
    showStatus('Отправляем заявку…');

    try {
      const isFormSubmit = new URL(endpoint, window.location.href).origin === 'https://formsubmit.co';
      const headers = {'Content-Type': 'application/json', 'Accept': 'application/json'};
      // FormSubmit's CORS policy does not allow the custom idempotency header.
      if (!isFormSubmit) headers['Idempotency-Key'] = payload.leadId;
      const response = await fetch(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload)
      });
      const result = await response.json();
      const accepted = isFormSubmit
        ? result?.success === true || result?.success === 'true'
        : result && result.accepted !== false;
      if (!response.ok || !accepted) throw new Error(result?.message || `HTTP ${response.status}`);

      const goalKey = `pravostate_goal_${payload.leadId}`;
      if (!sessionStorage.getItem(goalKey)) {
        reachGoal('housing_lead_sent', {lead_id: payload.leadId, topic: payload.topic});
        sessionStorage.setItem(goalKey, '1');
      }
      showStatus('Заявка отправлена. Свяжемся с вами, чтобы уточнить детали и согласовать консультацию.', 'success');
      form.reset();
      form.elements.leadId.value = createLeadId();
      saveAttribution();
    } catch (error) {
      const phoneHref = (config.phoneHref || '+79683587814').replace(/[^+\d]/g, '');
      showStatus(`Не удалось отправить заявку. Проверьте соединение и попробуйте ещё раз — введённые данные сохранены. Можно сразу <a href="tel:${phoneHref}">позвонить нам</a>.`, 'error');
      console.error('Lead submit failed:', error);
    } finally {
      submitButton.disabled = false;
      submitButton.innerHTML = submitButtonHtml;
    }
  });

  updateContacts();
  saveAttribution();
  setLandEntry();
  getClientId();
})();
