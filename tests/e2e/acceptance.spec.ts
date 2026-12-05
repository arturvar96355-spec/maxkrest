// Приёмочные сценарии ТЗ §15. Требуют запущенный сайт (E2E_BASE_URL), БД и админа:
// ADMIN_EMAIL / ADMIN_PASSWORD должны совпадать с созданным администратором.
import { test, expect } from "@playwright/test";
import path from "node:path";
import { writeFileSync, mkdirSync } from "node:fs";

const ADMIN_EMAIL = process.env.ADMIN_EMAIL ?? "admin@example.com";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD ?? "testpassword123";

test("страницы услуг и публичные разделы открываются", async ({ page }) => {
  for (const p of ["/", "/uslugi", "/uslugi/uborka-parkovok", "/kontakty", "/politika-konfidencialnosti"]) {
    const r = await page.goto(p);
    expect(r?.status(), p).toBe(200);
  }
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});

test("форма показывает только релевантные поля", async ({ page }) => {
  await page.goto("/zayavka?service=parking");
  await page.getByRole("button", { name: "Далее" }).click();
  await expect(page.getByLabel("Тип", { exact: true })).toBeVisible();
  await expect(page.getByLabel(/Объём снега|Ориентировочный объём/)).toHaveCount(0);
});

test("валидация: телефон и согласие", async ({ page }) => {
  await page.goto("/zayavka?service=removal");
  for (let i = 0; i < 3; i++) await page.getByRole("button", { name: "Далее" }).click();
  await page.fill("#name", "Иван");
  await page.fill("#phone", "123");
  await page.getByRole("button", { name: "Отправить заявку" }).click();
  await expect(page.getByText(/Введите номер полностью/)).toBeVisible();
  await expect(page.getByText(/Необходимо согласие/)).toBeVisible();
});

test("заявка с фото сохраняется, видна в админке; фото закрыты для анонимов", async ({ page, browser, baseURL }) => {
  const dir = path.join(process.cwd(), "tests/e2e/.tmp");
  mkdirSync(dir, { recursive: true });
  const jpg = path.join(dir, "a.jpg");
  writeFileSync(jpg, Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(64, 1)]));

  await page.goto("/zayavka?service=parking");
  await page.getByRole("button", { name: "Далее" }).click();
  await page.setInputFiles("#photos", [jpg, jpg]);
  await page.getByRole("button", { name: "Далее" }).click();
  await page.fill("#city", "Москва");
  await page.fill("#street", "Тестовая, 1");
  await page.getByRole("button", { name: "Далее" }).click();
  await page.fill("#name", "Тест Е2Е");
  await page.fill("#phone", "89005550123");
  await page.getByRole("checkbox", { name: /согласие/i }).check();
  await page.waitForTimeout(3200); // антиспам: минимальное время заполнения
  await page.getByRole("button", { name: "Отправить заявку" }).click();
  const status = page.getByRole("status");
  await expect(status).toContainText("Заявка отправлена");
  const number = (await status.innerText()).match(/№(\d+)/)?.[1];
  expect(number).toBeTruthy();

  // анонимный доступ к админке закрыт
  const adminCtx = await browser.newContext({ baseURL });
  const ap = await adminCtx.newPage();
  await ap.goto("/admin/zayavki");
  await expect(ap).toHaveURL(/\/admin\/login/);

  // вход администратора
  await ap.fill("#email", ADMIN_EMAIL);
  await ap.fill("#password", ADMIN_PASSWORD);
  await ap.getByRole("button", { name: "Войти" }).click();
  await ap.waitForURL("**/admin/zayavki");
  await ap.getByRole("link", { name: number!, exact: true }).first().click();
  await expect(ap.getByRole("heading", { name: `Заявка №${number}` })).toBeVisible();
  await expect(ap.getByText("Тестовая, 1")).toBeVisible();

  // статус и заметка
  await ap.selectOption("#status", "CONTACTED");
  await ap.getByRole("button", { name: "Сохранить статус" }).click();
  await ap.fill("textarea[name=text]", "e2e заметка");
  await ap.getByRole("button", { name: "Добавить" }).click();
  await expect(ap.getByText("e2e заметка")).toBeVisible();

  // фото: админу доступно, анониму — нет
  const src = await ap.locator("img").first().getAttribute("src");
  const anon = await browser.newContext({ baseURL });
  expect((await anon.request.get(src!)).status()).toBe(403);
  expect((await adminCtx.request.get(src!)).status()).toBe(200);
  await anon.close();
  await adminCtx.close();
});

test("быстрая форма «Заказать звонок» на главной создаёт заявку", async ({ page }) => {
  await page.goto("/");
  await page.fill("#cb-name", "Звонок Е2Е");
  await page.fill("#cb-phone", "89005550999");
  await page.getByRole("checkbox", { name: /согласие/i }).check();
  await page.waitForTimeout(3200); // антиспам: минимальное время заполнения
  await page.getByRole("button", { name: "Перезвоните мне" }).click();
  await expect(page.getByRole("status")).toContainText("Мы перезвоним");
});

test("мобильное меню открывается и ведёт по разделам", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Открыть меню" }).click();
  await page.getByRole("link", { name: "Услуги" }).first().click();
  await expect(page).toHaveURL(/\/uslugi$/);
});

test("фоновое видео играет и плавно проявляется", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("video.hero-video")).toHaveAttribute("data-playing", "1", { timeout: 10_000 });
  await expect(page.locator("video.hero-video")).toHaveCSS("opacity", "1", { timeout: 5_000 });
});

test("если видео не может играть (энергосбережение/блокировка) — остаётся статичная картинка без кнопки play", async ({ page }) => {
  await page.route(/\/hero\/hero\.(webm|mp4)/, (r) => r.abort());
  await page.goto("/");
  await page.waitForTimeout(2500);
  await expect(page.locator("video.hero-video")).toHaveAttribute("data-playing", "0");
  await expect(page.locator("video.hero-video")).toHaveCSS("opacity", "0");
  await expect(page.locator('img[src="/hero/hero-poster.jpg"]')).toBeVisible();
});

test("в контактах указан телефон заказчика и ссылка tel: работает", async ({ page }) => {
  await page.goto("/kontakty");
  const link = page.getByRole("link", { name: "+7 (991) 959-89-85" }).first();
  await expect(link).toBeVisible();
  await expect(link).toHaveAttribute("href", "tel:+79919598985");
});

test("после отправки формы с ботом: «Заявка принята», кнопка и переход в Telegram", async ({ page }) => {
  const link = "https://t.me/royal_snow_bot?start=lead_7_AAAAAAAAAAAA";
  await page.route("**/api/leads", (r) => r.fulfill({ json: { ok: true, number: 7, botLink: link } }));
  let opened = false;
  await page.route("https://t.me/**", (r) => { opened = true; return r.abort(); });
  await page.goto("/zayavka?service=removal");
  for (let i = 0; i < 3; i++) await page.getByRole("button", { name: "Далее" }).click();
  await page.fill("#name", "Бот Тест");
  await page.fill("#phone", "89005550777");
  await page.getByRole("checkbox", { name: /согласие/i }).check();
  await page.waitForTimeout(3200);
  await page.getByRole("button", { name: "Отправить заявку" }).click();
  const status = page.getByRole("status");
  await expect(status).toContainText("Заявка принята");
  await expect(status).toContainText("№7");
  await expect(page.getByRole("link", { name: "Открыть Telegram" })).toHaveAttribute("href", link);
  await expect.poll(() => opened, { timeout: 5000 }).toBe(true); // автоматический переход через ~1,5 с
});

test("страница согласия существует и чекбокс формы ссылается на неё", async ({ page }) => {
  expect((await page.goto("/soglasie"))?.status()).toBe(200);
  await page.goto("/zayavka?service=removal");
  for (let i = 0; i < 3; i++) await page.getByRole("button", { name: "Далее" }).click();
  await expect(page.getByRole("checkbox", { name: /согласие/i })).not.toBeChecked(); // по умолчанию не отмечен
  await expect(page.getByRole("link", { name: "согласие на обработку персональных данных" })).toHaveAttribute("href", "/soglasie");
});

test("на первом экране есть кнопки «Оставить заявку» и «Заказать звонок» (ТЗ п. 3.1)", async ({ page }) => {
  await page.goto("/");
  const hero = page.locator("section").first();
  await expect(hero.getByRole("link", { name: /Оставить заявку/ })).toBeVisible();
  const call = hero.getByRole("link", { name: "Заказать звонок" });
  await expect(call).toBeVisible();
  await call.click();
  await expect(page.locator("#cb-phone")).toBeInViewport();
});

test("в подвале и мобильном меню есть ссылки на все услуги", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("footer").getByRole("link", { name: "Уборка парковок и проездов" })).toBeVisible();
  await page.getByRole("button", { name: "Открыть меню" }).click();
  await expect(page.locator("#mobile-menu").getByRole("link", { name: "Вывоз снега" })).toBeVisible();
});

test("отзыв: попадает на модерацию, виден на сайте только после публикации в админке", async ({ page, browser, baseURL }) => {
  const author = `Тест${Date.now() % 100000}`;
  await page.goto("/otzyvy");
  await page.getByLabel("5 из 5").check({ force: true });
  await page.fill("#rv-author", author);
  await page.fill("#rv-text", "Проверочный отзыв: работу выполнили аккуратно и в срок, всё устроило.");
  await page.getByRole("checkbox", { name: /обработку персональных данных/i }).check();
  await page.getByRole("checkbox", { name: /публикацию отзыва/i }).check();
  await page.waitForTimeout(4300); // антиспам: минимальное время заполнения
  await page.getByRole("button", { name: "Отправить отзыв" }).click();
  await expect(page.getByRole("status")).toContainText("Спасибо за отзыв");

  // до публикации посетитель отзыв не видит
  await page.goto("/otzyvy");
  await expect(page.getByText(author)).toHaveCount(0);

  // менеджер публикует
  const adminCtx = await browser.newContext({ baseURL });
  const ap = await adminCtx.newPage();
  await ap.goto("/admin/login");
  await ap.fill("#email", ADMIN_EMAIL);
  await ap.fill("#password", ADMIN_PASSWORD);
  await ap.getByRole("button", { name: "Войти" }).click();
  await ap.waitForURL("**/admin/zayavki");
  await ap.goto("/admin/otzyvy");
  const card = ap.locator("div.rounded-xl", { has: ap.locator(`input[name=author][value="${author}"]`) }).first();
  await card.getByRole("button", { name: "Опубликовать" }).click();
  await ap.waitForTimeout(800);

  // теперь виден всем
  await page.goto("/otzyvy");
  await expect(page.getByText(author)).toBeVisible();
  await page.goto("/");
  await expect(page.getByText(author).first()).toBeVisible();

  // убираем за собой
  await ap.goto("/admin/otzyvy?status=APPROVED");
  const del = ap.locator("div.rounded-xl", { has: ap.locator(`input[name=author][value="${author}"]`) }).first();
  await del.getByRole("checkbox", { name: /Подтверждаю удаление/ }).check();
  await del.getByRole("button", { name: "Удалить" }).click();
  await ap.waitForTimeout(500);
  await adminCtx.close();
});

test("отзыв: без согласия отправить нельзя", async ({ page }) => {
  await page.goto("/otzyvy");
  await page.getByLabel("4 из 5").check({ force: true });
  await page.fill("#rv-author", "Бот");
  await page.fill("#rv-text", "Автоматический текст отзыва, который должен быть отклонён антиспамом.");
  await page.getByRole("button", { name: "Отправить отзыв" }).click();
  await expect(page.getByText("Необходимо согласие на обработку персональных данных")).toBeVisible();
  await expect(page.getByText("Необходимо согласие на публикацию отзыва")).toBeVisible();
});

test("в «Услугах» на главной нет единственной выделенной плитки: синие и белые чередуются", async ({ page }) => {
  await page.goto("/");
  const tones = await page.$$eval(".tiles .tile", (els) => els.map((e) => getComputedStyle(e).backgroundColor));
  expect(tones.length).toBeGreaterThanOrEqual(7); // 6 услуг + плитка «другая задача»
  const dark = tones.filter((c) => c !== "rgb(255, 255, 255)").length;
  expect(dark).toBeGreaterThanOrEqual(3);          // не одна синяя
  expect(dark).toBeLessThanOrEqual(tones.length - 3); // и не все
});

test("юридические документы: политика, согласие и согласие на публикацию открываются, без пометки «Шаблон»", async ({ page }) => {
  for (const [url, h1] of [["/politika-konfidencialnosti", "Политика обработки персональных данных"], ["/soglasie", "Согласие на обработку персональных данных"], ["/soglasie-na-publikaciyu", "Согласие на публикацию отзыва"]] as const) {
    expect((await page.goto(url))?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(h1);
    await expect(page.getByText("Шаблон")).toHaveCount(0);
    await expect(page.getByText(/нужно согласовать с заказчиком/)).toHaveCount(0);
    await expect(page.getByRole("heading", { level: 2 }).first()).toBeVisible();
  }
});
