---
title: Winter Night Book Talk
date: 2027-01-23T19:00
author: Corner Bookshop
place: Corner Bookshop, ground floor
tags: [book talk, January, twenty seats]
---

# Winter Night Book Talk

On the fourth Saturday evening of January we close the shop, and twenty of us sit in a circle to read **one novel, slowly**. Everything you need is in this one document.

> Less about talking a lot, more about staying a while.

## The evening

| Time | What | Who |
|:--|:--|:--|
| 18:30 | Doors open, hot tea | Shop |
| 19:00 | Read the first chapter together | Host |
| 19:40 | Questions | Everyone |
| 20:30 | Signing, tidying up | Shop |

## To do

- [x] Confirm the date with the author
- [x] Borrow twenty chairs
- [ ] Check the sign-up form once more — [참가신청서.hwpx](./참가신청서.hwpx)
- [ ] Send reminder texts on ~~Wednesday~~ **Thursday**

## When a sign-up arrives

```mermaid
flowchart LR
  A[Get the form] --> B{Any seats left?}
  B -- Yes --> C[Confirm by text]
  B -- No --> D[Waiting list]
  D -.When a seat opens.-> C
```

## How many rows of chairs

With five people to a row, the number of rows is:

$$
\text{rows} = \left\lceil \frac{20}{5} \right\rceil = 4
$$

## The reminder

```js
const remind = (name) =>
  `Hi ${name}, see you on Saturday at 7 pm.`
```

---

Afterwards, a few photos and a **look back** go below.
