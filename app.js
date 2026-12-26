import "telekit/css";
import { titleBar, section, row, mount, delegate, initData, user, haptic, toast, tg, icons, glyph } from "telekit";
import "./style.css";

const API_BASE = String(window.WIXASSIST_API_BASE || "").replace(/\/$/, "");
const state = { page: "home", data: null, notes: [], error: "" };
const esc = (value = "") => String(value).replace(/[&<>"']/g, ch => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[ch]));
const money = value => `${Number(value || 0).toLocaleString("ru-RU")} ◈`;

if (tg) {
  tg.ready();
  tg.expand();
}

function icon(name, fallback, color = "#8b91ff") {
  const path = icons?.[name];
  return path ? glyph(path, color) : `<span class="emoji-glyph">${fallback}</span>`;
}
function balanceCard(title, value, subtitle) {
  return `<div class="balance-card"><span>${esc(title)}</span><strong>${esc(value)}</strong><small>${esc(subtitle)}</small></div>`;
}
function infoCard(title, text) {
  return `<div class="info-card"><strong>${esc(title)}</strong><p>${esc(text)}</p></div>`;
}
function api(path, method = "GET", body = null) {
  if (!initData) throw new Error("Открой WixAssist через Telegram.");
  return fetch(`${API_BASE}${path}`, {
    method,
    headers: { "Authorization": `tma ${initData}`, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined
  }).then(async response => {
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || `Ошибка сервера: ${response.status}`);
    return data;
  });
}
function title(name, subtitle) { return titleBar(name, subtitle); }

function homePage() {
  if (!state.data) return `${title("WixAssist", "Твой центр управления")}
    ${infoCard("Открой через Telegram", state.error || "Для входа и загрузки данных открой мини-приложение из меню бота.")}`;
  const d = state.data;
  const firstName = d.user?.name || user?.first_name || "Пользователь";
  const bonus = d.bonus_ready
    ? row({ glyph: icon("bell", "🎁", "#ffb84d"), label: "Ежедневный бонус", sub: "Забери награду на сегодня", badge: `+${d.premium_active ? 100 : 50} ◈`, action: "bonus", id: "bonus", chevron: true })
    : row({ glyph: icon("bell", "✓", "#39c98a"), label: "Бонус получен", sub: "Следующий будет доступен завтра", value: "Готово" });
  return `${title("WixAssist", `Рады видеть, ${firstName}!`)}
    ${balanceCard("ТВОЙ БАЛАНС", money(d.balance), d.premium_active ? "Premium активен" : "Центр управления аккаунтом")}
    ${section([
      row({ glyph: icon("bell", "♢", "#ffb84d"), label: "Уведомления", sub: `${d.unread || 0} непрочитанных`, action: "page", id: "notifications", chevron: true }),
      row({ glyph: icon("clock", "▦", "#7c8cff"), label: "Магазин", sub: "Темы, шаблоны и дополнения", action: "page", id: "shop", chevron: true }),
      row({ glyph: icon("bell", "✦", "#d9a5ff"), label: "WixAssist Premium", sub: "Дополнительные возможности", action: "page", id: "premium", chevron: true })
    ])}
    ${section([bonus])}
    <p class="muted footnote">Баланс и покупки сохраняются на сервере.</p>`;
}

function shopPage() {
  const d = state.data;
  if (!d) return `${title("Магазин", "Покупки за внутренние монеты")}${infoCard("Нет данных", "Сначала открой приложение через Telegram.")}`;
  const rows = (d.shop || []).map(item => row({
    glyph: icon("clock", "▦"),
    label: item.title,
    sub: item.desc,
    value: money(item.price),
    badge: (d.owned || []).includes(item.id) ? "Куплено" : "",
    action: (d.owned || []).includes(item.id) ? undefined : "buy",
    id: item.id,
    chevron: !(d.owned || []).includes(item.id)
  }));
  return `${title("Магазин", "Полезные дополнения для WixAssist")}
    ${balanceCard("ТВОЙ БАЛАНС", money(d.balance), "Монеты списываются только после подтверждения")}
    ${section(rows.length ? rows : [row({ label: "Пока пусто", sub: "Каталог скоро появится" })])}`;
}

function premiumPage() {
  const d = state.data;
  if (!d) return `${title("Premium", "Больше возможностей")}${infoCard("Нет данных", "Открой приложение через Telegram.")}`;
  const plans = (d.plans || []).map(plan => row({
    glyph: icon("bell", "✦", "#d9a5ff"),
    label: plan.title,
    sub: plan.note,
    value: money(plan.price),
    badge: plan.best ? "Выгодно" : "",
    action: "premium-buy",
    id: plan.id,
    chevron: true
  }));
  const perks = (d.perks || []).map((perk, i) => row({ glyph: icon("bell", "✓", "#39c98a"), label: perk, id: `perk-${i}` }));
  const until = d.premium_active ? new Date(d.premium_until * 1000).toLocaleDateString("ru-RU") : "Не активен";
  return `${title("Premium", "Расширь возможности WixAssist")}
    ${balanceCard("СТАТУС PREMIUM", d.premium_active ? "Активен" : "Не активен", d.premium_active ? `Действует до ${until}` : "Выбери подходящий тариф")}
    ${section(plans)}
    <h3 class="group-caption">Преимущества</h3>${section(perks)}`;
}

function profilePage() {
  const d = state.data;
  if (!d) return `${title("Профиль", "Твой аккаунт")}${infoCard("Нет данных", "Открой приложение через Telegram.")}`;
  const name = d.user?.name || "Пользователь";
  const handle = d.user?.username ? `@${d.user.username}` : `ID: ${d.user?.id || "—"}`;
  const created = d.created ? new Date(d.created * 1000).toLocaleDateString("ru-RU") : "—";
  return `${title("Профиль", "Информация об аккаунте")}
    ${balanceCard(esc(name), money(d.balance), handle)}
    ${section([
      row({ label: "Telegram ID", value: String(d.user?.id || "—"), mono: true }),
      row({ label: "Дата регистрации", value: created }),
      row({ label: "Premium", value: d.premium_active ? "Активен" : "Не активен" }),
      row({ label: "Покупок", value: String((d.owned || []).length) })
    ])}`;
}

function morePage() {
  const d = state.data;
  if (!d) return `${title("Ещё", "Настройки и информация")}${infoCard("Нет данных", "Открой приложение через Telegram.")}`;
  return `${title("Ещё", "Настройки WixAssist")}
    ${section([
      row({ glyph: icon("bell", "♢", "#ffb84d"), label: "Уведомления", sub: d.settings?.notify ? "Включены" : "Выключены", toggle: !!d.settings?.notify, action: "setting", id: "notify" }),
      row({ glyph: icon("clock", "⌁", "#7c8cff"), label: "Вибрация", sub: d.settings?.haptics ? "Включена" : "Выключена", toggle: !!d.settings?.haptics, action: "setting", id: "haptics" }),
      row({ glyph: icon("bell", "▤", "#39c98a"), label: "История уведомлений", sub: "Сообщения от WixAssist", action: "page", id: "notifications", chevron: true })
    ])}
    <p class="muted footnote">WixAssist · Mini App</p>`;
}

function notificationsPage() {
  const items = state.notes || [];
  const content = items.length ? items.map(n => `
    <article class="note-card ${n.read ? "" : "unread"}">
      <div class="note-top"><strong>${esc(n.title)}</strong><time>${new Date(n.ts * 1000).toLocaleString("ru-RU")}</time></div>
      <p>${esc(n.text)}</p>
    </article>`).join("") : infoCard("Пока нет уведомлений", "Новые сообщения от WixAssist появятся здесь.");
  return `${title("Уведомления", "Сообщения от WixAssist")}
    <div class="note-actions">
      <button class="tk-button secondary" data-action="notes-read">Отметить прочитанными</button>
      <button class="tk-button ghost" data-action="notes-clear">Очистить</button>
    </div>${content}`;
}

function render() {
  const pages = { home: homePage, shop: shopPage, premium: premiumPage, profile: profilePage, more: morePage, notifications: notificationsPage };
  mount("#view", (pages[state.page] || homePage)(), "fade");
  document.querySelectorAll(".nav-item").forEach(el => el.classList.toggle("active", el.dataset.page === state.page));
}

function message(text) { toast(text); }

async function refresh() {
  if (!initData) {
    state.error = "Открой WixAssist через Telegram, чтобы войти в аккаунт.";
    state.data = null;
    render();
    return;
  }
  try {
    const [me, notes] = await Promise.all([api("/api/me"), api("/api/notifications").catch(() => ({ items: [] }))]);
    state.data = me;
    state.notes = notes.items || [];
    state.error = "";
  } catch (error) {
    state.error = error.message;
    state.data = null;
  }
  render();
  if (state.error) message(state.error);
}

async function handleAction(action, id) {
  if (action === "page") {
    state.page = id;
    if (id === "notifications") {
      try { state.notes = (await api("/api/notifications")).items || []; }
      catch (error) { message(error.message); }
    }
    render();
    return;
  }
  if (action === "bonus") {
    try {
      const result = await api("/api/bonus", "POST", {});
      state.data = result.state;
      message(`Начислено ${result.amount} ◈`);
      haptic?.notify("success");
      render();
    } catch (error) { message(error.message); }
    return;
  }
  if (action === "buy" || action === "premium-buy") {
    const item = action === "buy"
      ? (state.data?.shop || []).find(x => x.id === id)
      : (state.data?.plans || []).find(x => x.id === id);
    if (!item || !window.confirm(`Подтвердить покупку «${item.title}» за ${money(item.price)}?`)) return;
    try {
      const result = action === "buy"
        ? await api("/api/shop/buy", "POST", { id })
        : await api("/api/premium/buy", "POST", { plan: id });
      state.data = result.state;
      message("Покупка успешно оформлена.");
      haptic?.notify("success");
      render();
    } catch (error) { message(error.message); }
    return;
  }
  if (action === "setting") {
    const next = !state.data?.settings?.[id];
    try {
      const result = await api("/api/settings", "POST", { [id]: next });
      state.data = result.state;
      if (id === "haptics" && next) haptic?.tap("light");
      render();
    } catch (error) { message(error.message); }
    return;
  }
  if (action === "notes-read") {
    try {
      await api("/api/notifications/read", "POST", {});
      state.notes = state.notes.map(n => ({ ...n, read: 1 }));
      render();
      message("Уведомления отмечены прочитанными.");
    } catch (error) { message(error.message); }
    return;
  }
  if (action === "notes-clear") {
    if (!window.confirm("Очистить все уведомления?")) return;
    try {
      await api("/api/notifications/clear", "POST", {});
      state.notes = [];
      render();
      message("Уведомления очищены.");
    } catch (error) { message(error.message); }
  }
}

delegate("#view", "data-action", (action, id) => {
  haptic?.tap("light");
  void handleAction(action, id);
});
$("#bottom-nav").addEventListener("click", event => {
  const button = event.target.closest("[data-page]");
  if (!button) return;
  state.page = button.dataset.page;
  render();
  haptic?.select();
});

window.addEventListener("online", refresh);
refresh();
