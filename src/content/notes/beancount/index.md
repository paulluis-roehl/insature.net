---
id: beancount
aliases: []
tags: []
created: 2026-12-06 17:27
modified: 2026-12-13 22:17
title: Beancount
description: The data science of plaintext accounting.
---

There is a certain universality to making sound decisions: the need for a solid foundation to base them on.
In 21st-century rhetoric, this need is called 'having a curated dataset'.
A well-curated dataset is like a genie, answering precisely any question that you have (and nothing more than that).

Since you may think of any collection of information as a dataset, this applies to your decisions, too.
The more practical question is: how well-curated does your dataset have to be for you to make sensible decisions?
The trade-off for curation is the time spent curating.

In this note, we will over-engineer the curation of a dataset for personal finance.

## What makes a good dataset?

The most important thing about a good dataset is that you have all data in one place, in a *usable* way.

In the context of personal finance: the **date** and **amount** of every single transaction you ever made, where the money **came from** and what it was **used for**, as well as what is still owed, reimbursements, tax-deductibles et cetera.

The labour lies in curating this dataset from a disorderly array of bank statements, notes, receipts and memories.
I will refer to the curated dataset as the *ledger*.
Once the ledger is obtained, reports and various graphical representations can be generated at will.
This used to require suitable programs, but the ubiquity of AI makes this nearly frictionless.

```d2 title="Bank statements, receipts, notes and memories are curated into a ledger, from which reports are queried"
direction: right

classes: {
  doc: {
    shape: image
    width: 56
    height: 56
  }
}

sources: "" {
  grid-columns: 2
  grid-gap: 24
  style.fill: transparent

  bank: Bank statements {class: doc; icon: ./assets/bank-statement.svg}
  receipts: Receipts {class: doc; icon: ./assets/receipt.svg}
  notes: Notes {class: doc; icon: ./assets/note.svg}
  memories: Memories {class: doc; icon: ./assets/memory.svg}
}

ledger: Ledger {class: doc; icon: ./assets/ledger.svg; width: 72; height: 72}
reports: Reports {class: doc; icon: ./assets/report.svg; width: 72; height: 72}

sources -> ledger: curate
ledger -> reports: query
```


In the simplest case, you might already have a reasonably well-curated ledger: if you use a single bank account and religiously pay by card, and your bank can track every transaction down to its use-case.
Your bank may even allow you to download all of this data (as `pdf` or `csv`) and do your own data science (i.e. prompting AI to tell you where your money went).

## Curating the data: double-entry bookkeeping

It is perhaps unsurprising (but most definitely underappreciated) that accountants have come up with an ingenious way of keeping track of what happens in transactions, called *double-entry bookkeeping*.

This secret trick includes a way to handle all the seemingly extra information we found above (money that isn't where it should be: lending and borrowing, reimbursements, taxes).
All we need to do is expand the notion of 'account'.

Your bank accounts still (ac)count, but so does every other pot where money comes from or goes to.
'Groceries' is an account, and so is 'job income' or 'subscriptions'.
Since honourable citizens cannot create money out of thin air or vanish it into unaccountable blackness, the money for every transaction must come from somewhere and go somewhere: *transactions are the flow of money between accounts*.

```d2 title="Transactions as flows of money between accounts" width=560
grid-rows: 3
vertical-gap: 70
horizontal-gap: 150

classes: {
  pot: {
    shape: circle
    width: 140
    height: 140
    style.font-size: 18
  }
  gap: {
    width: 140
    height: 140
    style.opacity: 0
  }
}

(* -> *)[*].style.font-size: 18

income: Job income {class: pot}
gap1: "" {class: gap}
groceries: Groceries {class: pot}

gap2: "" {class: gap}
bank: Bank account {class: pot}
subscriptions: Subscriptions {class: pot}

credit: Credit card {class: pot}
purchases: Purchases {class: pot}
gap3: "" {class: gap}

income -> bank: "Income\n2000€"
bank -> groceries: "Weekly shopping\n200€"
bank -> subscriptions: "Gym\n30€"
bank -> subscriptions: "Streaming services\n20€"
bank -> credit: "Liabilities November\n150€"
credit -> purchases: "Phone\n800€"
bank -> purchases: "Book\n15€"
```

The fact that every amount shows up twice (once on the account it comes from and once on the account it goes to) is what makes this *double-entry* bookkeeping.

This takes a bit of getting used to: in order for your actual bank account to make sense, income accounts need to be counted negatively and expense accounts positively:

```beancount
2026-12-01 * "Income"
  Assets:BankAccount     2000.00 EUR
  Income:Job            -2000.00 EUR

2026-12-04 * "Gym"
  Assets:BankAccount      -30.00 EUR
  Expenses:Subscriptions   30.00 EUR

2026-12-04 * "Liabilities November"
  Assets:BankAccount     -150.00 EUR
  Liabilities:CreditCard  150.00 EUR

2026-12-06 * "Phone"
  Liabilities:CreditCard -800.00 EUR
  Expenses:Purchases      800.00 EUR
```

Every transaction sums to zero: this embodies the principle that money cannot be created or vanish.
Double-entry bookkeeping becomes especially powerful if a single transaction has to be split up over multiple accounts.
What happens, for example, if you paid 50€ at dinner, but your friend owes you 25€ back?
But you have a membership card, and 10% of the spending goes there?
And you forgot this and later realise you owe your friend 2.50€?
As simple as:[^a]

```beancount
2026-12-05 * "dinner with XY Z"
  Assets:BankAccount   -50.00 EUR
  Expenses:Dining       25.00 EUR
  Assets:Receivable     25.00 EUR ; owed by XY Z

2026-12-06 * "forgot about membership"
  Assets:Membership      5.00 EUR
  Assets:Receivable     -2.50 EUR ; owed to XY Z
  Expenses:Dining       -2.50 EUR
```

A report on your assets would now immediately tell you you're 50€ short on your bank account, but there is still 22.50€ receivable from your good friend XY Z and another 5€ on your membership balance.

There are tons of ways of writing such ledger entries.
The above syntax does actually exist in exactly this form: it is that of a program called `beancount`.
It has multiple key advantages:

- it is easily human-readable
- it can be written into a plain text file, so is accessible and future-proof (and in particular does not depend on any specific program like `beancount`)
- it is highly structured and therefore easily machine-readable


> [!info]- LLMs for data curation
> These days, I mostly let AI do the tedious step of curating my ledger.
> I point it at the todo-folder with unprocessed bank statements, receipts and notes and the agent reads them and brings them all into a unified format in the ledger.
> My job is reduced to downloading bank statements once a month, filling in some of the use-cases from memory and (of course) double-checking that the AI didn't make any mistakes.
> Often, it makes fewer than I do.[^b]
> 
> This works well for the following reasons:
> 1. I invested time in writing careful instructions for the AI on how to do things
> 2. I have years of human-written entries, which the agent can emulate (just as they say 'garbage in, garbage out', a 'good dataset in' can help get a 'good dataset out')
> 3. accounting has a built-in way of checking for the crudest of errors: if you start from last month's balance and add this month's transactions, you should arrive at the current balance.
>
> In `beancount`, this last check can be enforced by reading the monthly balances from the bank statement and adding *balance assertions*, e.g.
> ```beancount
> 2026-12-01 balance Assets:BankAccount 3400.00 EUR
> 2026-12-11 balance Assets:BankAccount 5220.00 EUR
> ```
> If any of these assertions are violated, `beancount` will produce an error just like a computer program that doesn't compile.


## Querying the data: generating reports

For `beancount`, there is a nice graphical version called `fava` that displays diagrams of all sorts.
For any wishes left open, you can use the command-line interface (CLI) or, rather, just ask AI (which will then use the CLI for you).

Some of the questions you can now have visualised are:
- how much did I spend on food every month in the last year?
- how many active subscriptions do I currently have?
- are there any recurring transactions that I cannot identify?
- how much did my savings grow over the last six months?
- am I consistently earning more than I am spending?
- what are the three expense categories I am spending most on?
- what is my total current net worth, over all accounts and currencies?
- how did my monthly income change over the last five years?
- does my increased income exceed my increased expenses?
- how much do I currently owe / am I still owed?
- how much did my mini-job earn me in total?

Their answers can then inform your decision-making.

## References

- `beancount`: [github.com/beancount/beancount](https://github.com/beancount/beancount/)
- `fava`: [github.com/beancount/fava](https://github.com/beancount/fava)

---

[^a]: Note the division of (mental) labour: curating a dataset simply requires writing down exactly what happened, in an orderly format. It does not require any multi-step calculations or tallies in your head, save for what that single transaction needs.
[^b]: In my opinion, this is the metric that counts: not whether AI makes mistakes, but whether it makes fewer (and less severe) mistakes than I do.
