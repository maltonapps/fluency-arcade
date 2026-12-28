# Done word lessons belong to the account

A player's done **word lessons** were kept on each device, like a setting (#1299, #1342): a new device showed none and started every topic at lesson 1, and a second account on the same browser saw the first one's squares. They are progress, so they now belong to the account (#1480, Matt, 2026-12-28).

**The table.** `lesson_done` holds one row per lesson done: account, language pack, topic, lesson number and when it was added. The first four are the primary key, so adding a lesson twice changes nothing. It is deleted with the account.

**What the device holds.** The stored value per pack stays, and now means "done here and not yet on the account": all of a guest's lessons, and an account's until they are sent. A guest's have no name, as do those from before this change, and join the account that signs in. An account's own unsent lessons are stored under its id: only that account's page shows or sends them, so they wait for it to come back, and no other account gets them.

**One way to write.** Finishing a lesson, and opening the topics screen, send what the device holds with no name and the account's own, in every pack, then take off exactly what was sent. That covers a new lesson, a guest's after signing in, those from before this change and a send that failed. The send names the account the page shows, and the server refuses it for any other (`playedAs`). Lessons are only ever joined, so no square is lost, and a guest's, once sent, can't go to another account later. What is stored is read afresh each time, as another tab may have changed it; a copy stays in memory only when storage refuses the write.

**Limits.** An unsent lesson waits on its device until its account signs in there again. Lessons done before this change on a browser its player never opens again stay there: the round log doesn't say which lesson an answer came from.

**Rejected.** A field on the user: its session copy can be 5 minutes old. Sending lessons inside the game record: old lessons and failed sends would need a second path. Working lessons out from word history: nothing there names the lesson.
