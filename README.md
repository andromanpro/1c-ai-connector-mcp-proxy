# ИИкона · MCP-прокси для stdio

Прокси запускается на компьютере клиента, принимает команды через стандартные потоки ввода и вывода и передаёт их HTTP-сервису 1С.

**Если клиент поддерживает Streamable HTTP и Basic Auth**, начните с [прямого подключения](https://github.com/andromanpro/1c-ai-connector-guide/tree/main/mcp-сервер). В ИИконе 1.9.8 исправлено согласование версии. Для первой пробы server/discover отдельный мост больше не нужен.

## Чат, совет и внешние клиенты

Для [совета экспертов в 1.11.0](https://github.com/andromanpro/1c-ai-connector-guide/blob/v1.11.0/%D0%BF%D1%80%D0%B0%D0%BA%D1%82%D0%B8%D0%BA%D1%83%D0%BC/%D0%A1%D0%BE%D0%B2%D0%B5%D1%82.md) отдельный прокси не требуется. Чат обращается к настроенным моделям из 1С. Этот процесс нужен внешним клиентам, которые запускают MCP через stdio.

Перед подключением проверьте публикацию HTTP-сервиса и права пользователя 1С. Выполните ping, затем запросите список инструментов. Права на чтение данных проверяйте отдельно. Ограничения передачи данных описаны в [правилах безопасности](https://github.com/andromanpro/1c-ai-connector/blob/main/SECURITY.md).

## Установка

Используйте Node.js 24 с npm. На этой ветке запускаются проверки проекта. Из каталога клона выполните установку с зафиксированными версиями зависимостей.

~~~bash
git clone https://github.com/andromanpro/1c-ai-connector-mcp-proxy.git
cd 1c-ai-connector-mcp-proxy
npm ci
npm test
~~~

В настройках клиента укажите абсолютный путь к src/index.js. Файл запускает Node.js, отдельная публикация пакета в npm не требуется.

## Конфигурация

Задайте переменные окружения там, где запускается клиент.

- **IIKONA_MCP_URL** — полный адрес сервиса. Пример для локального стенда приведён ниже.
- **IIKONA_MCP_USER** — имя пользователя API ИИконы.
- **IIKONA_MCP_PASS** — пароль API ИИконы.
- **IIKONA_MCP_TIMEOUT_MS** — необязательный таймаут HTTP-запроса в миллисекундах. По умолчанию 30000. Укажите целое число больше нуля.

## Авторизация и проверка подключения

`IIKONA_MCP_USER` и `IIKONA_MCP_PASS` — отдельные логин и пароль API,
сохраненные в форме «Сервер MCP: настройки» ИИконы. Прокси передает их
в HTTP-заголовке Basic Auth. Это не имя и пароль пользователя информационной базы.

Сервисный пользователь ИБ, под которым публикация открывает сеанс 1С,
настраивается в базе и веб-публикации. Ему нужны роль
`КИИ_СерверMCPДиагностика` и базовые права ИИконы. Настройка реквизитов API
не заменяет настройку пользователя ИБ и его прав.

Внутренний тест проверяет работу MCP в текущей базе.
Внешняя HTTP-проверка обращается к указанному адресу публикации и проверяет
маршрут подключения. Для прокси используйте адрес
`http(s)://<сервер>/<публикация>/hs/iikona-mcp/rpc`.
Ответ 401 означает отказ авторизации; при 404 проверьте адрес и публикацию
HTTP-сервиса. Для подключения через внешнюю сеть используйте HTTPS.

Подробнее — в [разделе руководства о MCP-сервере](https://github.com/andromanpro/1c-ai-connector-guide/tree/main/mcp-сервер).

## Использование с Claude Desktop

В `claude_desktop_config.json` добавить:

```json
{
  "mcpServers": {
    "iikona": {
      "command": "node",
      "args": ["<путь-к-клону>/src/index.js"],
      "env": {
        "IIKONA_MCP_URL": "http://localhost/iikona-dev/hs/iikona-mcp/rpc",
        "IIKONA_MCP_USER": "mcp-client",
        "IIKONA_MCP_PASS": "...",
        "IIKONA_MCP_TIMEOUT_MS": "30000"
      }
    }
  }
}
```

Замените примеры адреса, пути и реквизитов. Реальный файл с паролем храните вне репозитория и ограничьте доступ к нему. Перезапустите клиент и запросите список инструментов.

Прокси пересылает список из 1С. В выпуске 1.9.8 проверены ping, get_configuration_info, get_metadata_tree, get_object_structure, execute_query и generate_diagram. Фактический набор зависит от установленного расширения.

## Проверка подключения

Задайте переменные окружения из таблицы в текущем сеансе терминала. Из каталога проекта выполните команды по очереди.

~~~bash
node tools/test-call.js tools/list
node tools/test-call.js ping
node tools/test-call.js tools/call get_configuration_info
~~~

Первая команда запрашивает список, вторая вызывает инструмент ping, третья получает сведения о конфигурации. Это прямые HTTP-вызовы. Для проверки всей цепочки дополнительно вызовите ping из подключённого клиента. Если HTTP работает, а инструменты в клиенте не появились, проверьте путь к Node.js, путь к src/index.js и переменные окружения именно процесса клиента.

## О проекте

[ИИкона](https://github.com/andromanpro/1c-ai-connector) — расширение для работы с ИИ в 1С.

<a href="https://infostart.ru/1c/articles/2585691/">
  <img src="https://infostart.ru/bitrix/templates/sandbox_empty/assets/tpl/abo/img/logo.svg" alt="Инфостарт" width="140">
</a>

[ИИкона на Инфостарте — описание и файл](https://infostart.ru/1c/articles/2585691/).

## Лицензия

MIT — см. [LICENSE](./LICENSE).

## Связанные проекты

- [`1c-ai-connector`](https://github.com/andromanpro/1c-ai-connector) — ИИкона: расширение 1С с сервером MCP
- [`1c-ai-connector-tests`](https://github.com/andromanpro/1c-ai-connector-tests) — YAxUnit-тесты
- [`1c-ai-connector-guide`](https://github.com/andromanpro/1c-ai-connector-guide) — руководство пользователя (раздел про MCP-сервер)

---

🌐 [androman.pro](https://androman.pro) · ✈ [Telegram](https://t.me/andromanpro1c)
