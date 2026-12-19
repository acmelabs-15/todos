# The sync

The page can't edit the doc, so it starts a scheduled task that can. The task has no schedule: it runs only when the page asks, 20 seconds after the last change. Each run brings the waiting changes into the doc, adds their History rows, and updates the page.

## Create the sync task

1. Run `bun <skill>/scripts/todo-list.ts sync <list>`. It needs `docUrl` and `pageUrl` in the list, and prints `{name, prompt}`.
2. Create a scheduled task with that name and that prompt, word for word. Give it no schedule and no start time. Let it run in a new session each time, without the person's computer.
3. Look at the approval setting in the result. A run that stops to ask has nobody to answer it. When the task isn't set to approve automatically, tell the person where to change that: in the task's own settings.

The prompt limits a run to this one doc and this one page, because a run can reach every app that the account has connected. Leave those limits in.

## Bring in waiting changes

A change is `{id, fact, value, at}`. The table in [`../assets/sync-prompt.md`](../assets/sync-prompt.md) says what each `fact` does to the doc and what History says about it. You do what a run would do:

1. Read all of `changes`, with their versions, and then the doc.
2. Make each change in the doc, oldest first, with its History row in the same edit. The doc already says so? Then leave it.
3. Update the page as [Update the page](page.md#update-the-page) says.
4. Delete each change you brought in, at the version you read. The version is another one now? The person changed it again, so leave it.

A `review` change asks whether other to-dos still fit, because the one it names is open again. Look at them and tell the person what you would change. Change nothing until they agree.

## When a sync fails

The changes are safe: they wait on the page until a run or an agent brings them in. Do that first, with the steps above. Then look for the reason.

| What you find | What it means | What to do |
| --- | --- | --- |
| No task with the ID in the doc | It was deleted | Create it again, and put the new ID into the doc and into `meta/list` |
| The task is off | Someone paused it | Ask whether to turn it on |
| Its last run failed, or `meta/sync` has `failedAt` | The run could not edit the doc or the page | Open both. Check that the prompt names the right two addresses, and replace it with a new one from `sync` |
| The task never ran | The page may not start it | The person has to allow it: press Resync on the page, then Allow |
| The run waits for approval | The task asks before it acts | The person changes that in the task's settings |

Afterwards, change something small on the page with the person, or ask them to, and see it arrive in the doc.
