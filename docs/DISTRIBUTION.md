# Подготовка публикации · Данетки 7.0

## GitHub Pages
Публикация из `main / (root)`, `.nojekyll`. Отдельные SEO-страницы: `/topics/<category>/`; sitemap.xml и robots.txt. Регистрация в поисковых системах требует действий владельца.

## Яндекс Игры
Собрать пакет: `python3 tools/build_yandex.py`. Проверить HTML5 архив, `/sdk.js`, `YaGames.init()`, `LoadingAPI.ready()`, доступность текста на смартфоне. Затем в кабинете разработчика загрузить архив, изображения, описания и пройти модерацию. SDK изолирован от основной версии и не привязан к рекламе. Официальные требования: https://yandex.ru/dev/games/doc/ru/sdk/sdk-about и https://yandex.ru/dev/games/doc/ru/sdk/sdk-game-events .

## Telegram Mini App
Доступная HTTPS-версия: `https://timbadmaev.github.io/danetki/?platform=telegram`. Создать бота в @BotFather и указать URL. В режиме Telegram клиент вызывает `WebApp.ready()` и `expand()`. Без отдельного сервера **не считать Telegram initData удостоверением личности**, не обрабатывать платежи или персональные данные. Ссылка: https://core.telegram.org/bots/webapps .

## Другие каталоги
RuStore нужен подписанный APK и аккаунт разработчика, Google Play отдельный аккаунт и требования публикации, App Store требует Apple Developer и нативную сборку с достаточной функциональностью. Публикация не выполнена автоматически.
