---
id: DEC-040
status: accepted
kind: architecture
adr-test:
  hard-to-reverse: true
  surprising: true
  real-trade-off: true
from: user
evidence: [RES-008]
decided: 2026-12-19 by Peter
---
# DEC-040: History has one entry for each action, with the old and the new values

An action on a to-do is one entry in its History. The entry stands under its time, and has who did it and each fact that changed, with its old and its new value:

```json
"2030-03-29T10:30:00Z": {
  "by": "Claude",
  "changed": {
    "T-001": { "priority": ["P2", "P0"] },
    "T-001.2": { "done": [false, true] }
  }
}
```

The page makes lines from that, one for each thing that the action did. Each type of change has its own icon, the same everywhere, and a value looks as it does on a card: a status, a priority, a category and a due date are badges, a tag is a tag, and a link is a link. An action that completes a to-do has its old and its new status first, and then the steps that it completed. The entry says the day and the time, and has a badge when Claude did it. A to-do or a step whose title or text was blank before is new, so it needs no fact of its own.

When an action changes other to-dos as well, such as one that starts over, each of them gets an entry with the same time, and `because` names the to-do where it started.

What only follows is shown and not saved. When the last open blocker of a to-do is done, the to-do has no changed fact, and only its status is another one. The page works that out from the entries of both, and shows "Unblocked" in the one and what it unblocked in the other.

Peter asked for the old and the new value, and for the whole cascade of an action. Before, each changed step had a row of its own in words, and a new title did not say what the old one was.

## Considered options

- **Words, as before.** An agent has to get them right, nothing can be taken back from them, and the page can't tell which rows belong together.
- **Save what follows too.** The page can't write several to-dos as one, so a lost connection would leave half of it. An agent would have to work it out in a voice call. And it would go on saying "Unblocked" after somebody changes the blockers.
- **Only the old value.** The new one is in the next entry. But then nothing shows that a change was made without an entry.
- **A data list in each entry**, with a name beside each value. Many lines have no value to stand there, such as "Completed step 2", so a list with an icon for each line fits better.

## Consequences

- No entry is edited or deleted. The one exception is an entry that the page can't read, such as one with a time in another form: Claude writes it again with the person's yes, because the to-do stays damaged until then.
- An action has a later time than every other entry in its to-do, also when that is a moment after the real time. An agent that writes by hand can guess a time that is ahead, and a revert goes by the order. The script takes the time from the computer's clock (DEC-059). A time more than a day ahead is not read, and its to-do is named as damaged. A new entry doesn’t go behind such a time, because then it would not be read either.
- An entry has only facts that exist, with values of their kind. Anything else is named and left out, so that a revert can never write it.
- `check` and the page compare the entries with each other and with the to-do. A value that doesn't fit the entry before it is named, and can't be reverted.
- A change of long details holds them twice. A document has room for 256 KiB, which is still more than a hundred rewrites of a long text.
- One write for each to-do, with its entry in it, stays as DEC-033 says.
