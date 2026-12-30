---
title: Supporting UTF-16/32 in Clickhouse 
date: 2026-12-31
description: Year long journey on adding support to load CSV which are encoded other than UTF-8 
visible: false
tags: database, clickhouse, cpp 
---

I picked [this issue](https://github.com/ClickHouse/ClickHouse/issues/6476) after my PR for adding `conv` function was merged in Clickhouse. I was really excited to continue the journey of contribution in Clickhouse. Little did I know that it will take me more than year to bring this issue to closure.
Yesterday my [PR](https://github.com/ClickHouse/ClickHouse/pull/89360) was merged and I thought I will write about the effort and what I learnt in the process.


## Issue detail

This was an Issue created by Alexey Milovidov himself to add support for UTF-16 in Clickhouse. If you ever tried to use a CSV/TSV file which 
had an encoding other than UTF-8, you would see something like following:

![error-on-utf-16-use](https://res.cloudinary.com/ddq6sqvno/image/upload/v1798379836/WhatsApp_Image_2026-12-27_at_19.25.47_pskfrg.jpg)

This is a nice to have feature to facilitate use of different files which support encodings other than UTF-8.


### Aside for Unicode
Before we go ahead with discussion on approach and what was done to implement, I would like to talk a little about Unicode and why is Unicode needed at all.

To read in detail, you can refer Joe Spolsky's blog on this topic - [The Absolute Minimum Every Software Developer Absolutely, Positively Needs To Know About Unicode](https://www.joelonsoftware.com/2003/10/01/the-absolute-minimum-every-software-developer-absolutely-positively-needs-to-know-about-unicode/)

Unicode is a number which is assigned to every possible character that you can think of all alphabets of different languages and special characters are given a number which is called as `codepoint`

This codepoint can be represented as U+XXXX in hexadecimal where U represents Unicode and XXXX is the hexadecimal representation of the codepoint.

We have one unicode but there are different ways to implement it. We have 8 bit implementation which we call as UTF-8, then there is 16 bit UTF-16, we have 32 bit UTF-32.

In hexadecimal form, all codepoints will look like any other encoding but the number of bits used to represent the codepoint will differ. In UTF-8, A will be 0x41, in UTF-16 it will be 0x0041 and in UTF-32 it will be 0x00000041.

When a Database(or any program which reads these files) gets a file as an input it needs a way to identify what encoding is it. 

To fix this problem, we have something called as `Byte Order Mark` or `BOM` in short. Each encoding file has some prefix byte which represents what encoding it is, for UTF-8, there is none

for UTF-16, we have 0xFFFE 
but now it has 2 different ways, it can either be in Little Endian (LSB first) or Big Endian (MSB first), so either 0xFFFE or 0xFEFF. 

Same goes for UTF-32, it has 0x0000 FEFF (Little Endian) and 0xFFFE 0000 (Big Endian)

So, we have UTF-8, UTF-16LE, UTF-16BE, UTF-32LE, UTF-32BE.
This doesn't just end here. UTF-16 can only represent codepoints from U+0000 to U+FFFF which is roughly 65,336 characters but there are more than 1 million codepoints in Unicode.
To represent all these characters, we have something called as surrogate pairs where characters are represented as a pair of codepoints.
This issue is only in UTF-16 and not in UTF-8 and UTF-32. UTF-8 has 8 bits, so it can represent all codepoints by combining multiple bytes.UTF-32 uses 32 bits, so it can represent all codepoints by using a single codepoint. 
To enable UTF-16 to represent all characters, a range of 0xD800–0xDFFF is reserved for surrogate pairs. Two codepoints in this range form a single surrogate pair.  
Using `(high_surrogate & 0x3FF) << 10` + `(low_surrogate & 0x3FF) + 0x10000` we can get the actual codepoint.


Back to the issue, So now you know about UTF-8, UTF-16, UTF-32 and their respective BOMs. Let's talk about how ClickHouse reads CSV files.

### How files are read in ClickHouse 

When you enter a query

```sql
SELECT * FROM file('$CLICKHOUSE_TEST_UNIQUE_NAME/csv_with_utf8-bom.csv', CSVWithNames) ORDER BY id
```


## Closing thoughts

This particular PR took me more than a year to get it merged. In the process, I learnt a lot about encodings and how those should be handled, something about Clickhouse's handling of different files.
Asynchronous insertions in Clickhouse. It also kind of
made me think that this is second that I am working on
parsing related issue in Database, first was reading 
`frm` files in `MariaDB` and now this. Also not to 
forget I also had some feature fix at my organization
related to parsing. 
I think universe is trying to tell me something XD.

Anyways, Happy New Year. Hopefully 2027 will be bit more optimistic then 2026, We have begun to understand and realize capability of agents, 2027 will be when they will become more accessible.

To many more contributions

>  hp77

---

## References

1. [The Absolute Minimum Every Software Developer Absolutely, Positively Needs To Know About Unicode](https://www.joelonsoftware.com/2003/10/01/the-absolute-minimum-every-software-developer-absolutely-positively-needs-to-know-about-unicode/)

2. https://stackoverflow.com/questions/2223882/whats-the-difference-between-utf-8-and-utf-8-with-bom 
3. https://clickhouse.com/docs/concepts/features/operations/insert/asyncinserts