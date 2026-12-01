# Calendar export / 行事曆匯出

在 E3 Helper 掃描出的考試建議卡片選擇日期，或從已儲存的課業卡片，按「加入 Google 行事曆」開啟預填事件。**必須由使用者在 Google Calendar 按「儲存」**，目前不會自動寫入使用者的日曆。另一個「下載 .ics」按鈕可匯入 Apple Calendar、Outlook 等。

- 日期已知、時間未知的考試會建立全天事件，不以內部預設 08:00 或 23:59 當作正式時間。
- 若開始時間來自課表推估，事件說明會標示；沒有結束時間時考試暫以兩小時、一般作業暫以 15 分鐘顯示。
- 匯出時附帶課程、名稱、地點、來源網址；僅在使用者選擇 Google Calendar 時，資訊才會放入 Google Calendar 的預填網址。
- 使用現有腳本，不需 OAuth 或額外瀏覽器權限。ICS 以 UTF-8、RFC 5545 CRLF、事件 UID 與 UTF-8 行折疊產生。重複匯入可能形成重複事件；事件改期不會自動同步。

測試：`node --test tests/calendar-export.test.cjs`，以及既有的擴充功能回歸測試。Safari 的同步及實機驗證應另行處理。
