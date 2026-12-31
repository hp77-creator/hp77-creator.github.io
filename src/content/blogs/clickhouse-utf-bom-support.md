---
title: Supporting UTF-16/32 in ClickHouse
date: 2026-12-31
description: A year-long ClickHouse PR to support UTF-16/32 files, and the 6 sneaky buffer, streaming, and accounting bugs along the way
visible: true
tags: database, clickhouse, cpp
---

> *AI disclosure: This post is AI-assisted. The narrative, learnings, and edits are my own; the technical breakdowns, Mermaid diagrams, and PR issue summaries were drafted and polished with AI.*

I picked [this issue](https://github.com/ClickHouse/ClickHouse/issues/6476) after my PR for adding `conv` function was merged in ClickHouse. 
I was really excited to continue the journey of contribution in ClickHouse.
Little did I know that it will take me more than a year to bring it to closure.
Today my [PR](https://github.com/ClickHouse/ClickHouse/pull/89360) is merged in the codebase and I thought I will write about the process and what I learnt during this journey.


# Issue detail

This was a Github issue created by Alexey Milovidov himself to add support for UTF-16 in ClickHouse.
If you ever tried to use a CSV/TSV file with an encoding other than UTF-8 in ClickHouse, you would see something like the following:

![error-on-utf-16-use (ClickHouse failing to parse a UTF-16 encoded CSV file)](https://res.cloudinary.com/ddq6sqvno/image/upload/v1798379836/WhatsApp_Image_2026-12-27_at_19.25.47_pskfrg.jpg)

It is a nice feature to have so people can load files encoded in something other than UTF-8 without converting them first at their end.


## Aside on Unicode

Before going into the approach and implementation, I want to briefly gloss over Unicode and its significance.

For the full picture, refer to Joel Spolsky's classic blog post: [The Absolute Minimum Every Software Developer Absolutely, Positively Needs To Know About Unicode](https://www.joelonsoftware.com/2003/10/01/the-absolute-minimum-every-software-developer-absolutely-positively-needs-to-know-about-unicode/).

Unicode assigns a unique number to every character. That number is called a `codepoint`, written as `U+XXXX` in hexadecimal.

There is one Unicode standard, but multiple ways to encode those codepoints into bytes: `UTF-8`, `UTF-16`, and `UTF-32`.

For plain ASCII characters(128 characters), the bytes look very similar. Take `A` (`U+0041`):
- UTF-8: `0x41` (1 byte)
- UTF-16: `0x0041` (2 bytes)
- UTF-32: `0x00000041` (4 bytes)

For characters outside ASCII limit we see less zeroes in encoding. For example: take `é` (`U+00E9`):
- UTF-8: `0xC3 0xA9` (2 bytes, using UTF-8's variable-length bit prefixes)
- UTF-16: `0x00E9` (2 bytes)
- UTF-32: `0x000000E9` (4 bytes)

When a database (or any program reading text files) receives a file, it needs a way to know which encoding and byte order(or endianness) the file uses to correctly parse it.

That is what a **Byte Order Mark** (**BOM**) is for. It is simply the character `U+FEFF` placed at the start of a file, and its raw bytes tell you both the encoding and endianness:

- **UTF-8:** doesn't really need a BOM since byte order doesn't apply(it's just a single byte :p ),
 though an optional `0xEF 0xBB 0xBF` BOM shows up in the wild (for example, in files exported by Excel).
- **UTF-16:** `0xFF 0xFE` for Little Endian (LSB first, `UTF-16LE`), and `0xFE 0xFF` for Big Endian (MSB first, `UTF-16BE`).
- **UTF-32:** `0xFF 0xFE 0x00 0x00` for Little Endian (`UTF-32LE`), and `0x00 0x00 0xFE 0xFF` for Big Endian (`UTF-32BE`).

So altogether, we have these encodings possible in Unicode for a file: `UTF-8`, `UTF-16LE`, `UTF-16BE`, `UTF-32LE`, and `UTF-32BE`.

One more thing with UTF-16 is that a single 16-bit unit can only hold values from `0x0000` to `0xFFFF` (65,536 values),
while Unicode has more than 1 million codepoints. So, to fix this we have something known as **surrogate pairs**. It is a reserved range of `0xD800-0xDFFF` 
where two 16-bit code units denote one codepoint (high surrogate is from `0xD800-0xDBFF` range while low surrogate is from `0xDC00-0xDFFF`). 
Emojis are some of the characters which are outside typical UTF-16 range.
UTF-8 avoids this with variable-length [1–4 byte sequences](https://www.youtube.com/watch?v=MijmeoH9LT4&t=1s), and UTF-32 avoids it by giving every codepoint a full 32 bits.

You can reconstruct the actual codepoint with:

```text
0x10000 + ((high_surrogate & 0x3FF) << 10) + (low_surrogate & 0x3FF)
```

For example, `😀` (`U+1F600`) is stored in UTF-16 as `0xD83D` followed by `0xDE00`, which gives `0x10000 + (0x3D << 10) + 0x200 = 0x1F600`.

We saw how Unicode is represented in files but how does ClickHouse read them is something we should familiarize with before moving to seeing the fix.


## How files are read in ClickHouse

Any file when you pass in a query like following:

```sql
SELECT * FROM file('csv_with_utf8-bom.csv', CSVWithNames) ORDER BY id
```
goes through 2 passes. One is for inferring the schema and second is for reading
the input data.

There are three main pieces involved when ClickHouse reads a text file:
- `ReadBuffer`
   ClickHouse's replacement for `std::istream`. It uses optimization like SIMD to make stream ingestion fast. Examples include `PeekableReadBuffer`, `ParallelReadBuffer`
- `FormatFactory`
   Factory pattern inside ClickHouse wherein there are different implementations for various file formats like `CSV`, `TSV`, etc. 
- `ISchemaReader` / `IInputFormat` depending on which pass(inferring schema or reading data) ClickHouse is at. `ISchemaReader` infers column names and types when you don't specify a schema, and `IInputFormat` produces `Chunk`.

> `Chunk` is columnar batch of rows which flows between stages of query execution pipeline

Continuing the above SQL example. Let's say that the file contains 
`\xEF\xBB\xBFid,name\n1,Alice\n2,Bob\n`.

Before my fix for detection of UTF-16/32, Data was loaded in memory by following:

1. **Schema inference:** Since no schema was given, `StorageFile` opens the file and asks `FormatFactory::getSchemaReader` for a `CSVSchemaReader`. You can see code to understand why directly `CSVSchemaReader` but TLDR; code also checks extensions. 
It calls `skipBOMIfExists` to strip the 3-byte UTF-8 BOM (`\xEF\xBB\xBF`) because we saw above already that `UTF-8` doesn't really need BOM, reads the header `id, name`, and samples the rows to guess column types.
It returns the inferred `ColumnsDescription` in memory (and also saves it to `SchemaCache` so future queries on the same unchanged file can skip this pass).
2. **Reading data:** Next, `StorageFile` builds the read plan using that in-memory schema, opens a fresh file buffer, wraps it in a `PeekableReadBuffer`, and asks `FormatFactory::getInputImpl` for a `CSVRowInputFormat`.
That calls `skipBOMIfExists` again, reads the header row to map columns, and parses `1,Alice` and `2,Bob` into chunks for `ORDER BY id`.

So the pipeline looks like this:

```mermaid
flowchart LR
    subgraph P1["Pass 1: Schema Inference"]
        F1["ReadBufferFromFile"] --> SR["CSVSchemaReader (skipBOMIfExists)"]
        SR --> CD["ColumnsDescription"]
        CD -.->|"cached for future queries"| SC["SchemaCache"]
    end

    subgraph P2["Pass 2: Reading Data"]
        F2["ReadBufferFromFile"] --> PB["PeekableReadBuffer"]
        PB --> IF["CSVRowInputFormat (skipBOMIfExists)"]
        IF --> CH["Chunks → ORDER BY id"]
    end

    CD -->|"in-memory metadata → format_header"| IF
```

If the file was UTF-8 (with or without a BOM), everything worked.
 If it was UTF-16 or UTF-32, `skipBOMIfExists` didn't match `\xEF\xBB\xBF`, and the CSV parser tried to read raw bytes like `0xFF 0xFE 0x69 0x00 ...` straight as column names and values which resulted in error.


# Approach

Instead of putting the logic of identifying BOM in every text parser (`CSV`, `TSV`, `JSONEachRow`, `CustomSeparated`, etc.),
I pushed encoding detection and conversion down into a new `ReadBuffer` wrapper called `UTFConvertingReadBuffer`,
wired up centrally in `FormatFactory`.
This was also the approach Alexey Milovidov suggested on the original issue [here](https://github.com/ClickHouse/ClickHouse/issues/6476#issuecomment-1114234755).

I introduced a setting to enable or disable UTF BOM detection, `input_format_detect_utf_bom` which is enabled by default and the pipeline becomes:

```mermaid
flowchart LR
    subgraph P1["Pass 1: Schema Inference"]
        F1["ReadBufferFromFile"] --> U1["UTFConvertingReadBuffer"] --> SR["CSVSchemaReader"]
        SR --> CD["ColumnsDescription"]
    end

    subgraph P2["Pass 2: Reading Data"]
        F2["ReadBufferFromFile"] --> U2["UTFConvertingReadBuffer"] --> PB["PeekableReadBuffer"] --> IF["CSVRowInputFormat"]
    end

    CD -->|"in-memory metadata → format_header"| IF
```

The parsers themselves don't even have to know the input wasn't UTF-8.

## How `UTFConvertingReadBuffer` works

On the very first read (`nextImpl`), `UTFConvertingReadBuffer` calls `detectBOM` to peek at up to the first 4 bytes.

It only looks for UTF-16 and UTF-32 BOM prefixes (`0xFF`, `0xFE`, `0x00`).
For a normal ASCII file starting with `'i'` or a UTF-8 file with a BOM starting with `0xEF`,
it stops on the very first byte, rewinds it, switches to `Encoding::UTF8`, and passes the underlying `working_buffer` straight through with zero copying.
That also means `skipBOMIfExists` keeps handling the UTF-8 BOM `\xEF\xBB\xBF` at the format layer exactly like before.

When checking multi-byte BOMs, UTF-32 has to be checked before UTF-16 because `UTF-32LE` (`FF FE 00 00`) starts with the same two bytes as `UTF-16LE` (`FF FE`).

For UTF-16 and UTF-32 files, it decodes chunks on the fly into an internal UTF-8 buffer,
 one code unit or codepoint at a time.
 If a surrogate pair or a multi-byte code unit gets cut off at the end of a buffer, it saves the leftover state in `pending_high_surrogate` or `pending_bytes` and finishes it on the next read.
Invalid byte sequences are controlled by a second setting, `input_format_utf_replace_invalid_sequences` (default `true`, which replaces them with `U+FFFD`).

## Central wiring in `FormatFactory`

Also this BOM detection shouldn't be implemented for all Parsers,
 so I put field inside each parser if whether to detect BOM or not in this File format.
Binary formats must not opt in because random binary data can easily start with bytes that look like a BOM.
Both `FormatFactory::getSchemaReader` and `FormatFactory::getInputImpl` simply check `creators.is_text_input && format_settings.detect_utf_bom`.


With explicit marking, this covers `CSV`, `TSV`, `CustomSeparated`, and the `JSON` family, along with `TSKV`, `LineAsString`, `Regexp`, `Template`, `TemplateIgnoreSpaces`, `MySQLDump`, `Form`, `HiveText`, `Freeform`, and `GeoJSON`.

## An example of how it works now

Take a `UTF-16LE` CSV file created in Python:

```python
csv_content = "id,name\n1,Alice\n2,Bob"
with open("csv_with_utf16le-bom.csv", "wb") as f:
    f.write(b"\xff\xfe" + csv_content.encode("utf-16-le"))
```

Its first bytes on disk are:

```text
FF FE 69 00 64 00 2C 00 6E 00 61 00 6D 00 65 00 0A 00 ...
```

Now run:

```sql
SELECT * FROM file('csv_with_utf16le-bom.csv', CSVWithNames) ORDER BY id;
```

1. `FormatFactory::getSchemaReader` wraps the file buffer in `UTFConvertingReadBuffer`.
2. `detectBOM` reads `FF FE 69 00` (it peeks up to 4 bytes up front to rule out UTF-32 first), recognizes `UTF-16LE`, saves the extra `69 00` in `pending_bytes`, and switches to `Encoding::UTF16_LE`.
3. `convertFromUTF16` turns the stream into UTF-8: `id,name\n1,Alice\n2,Bob`.
4. `CSVSchemaReader` sees plain UTF-8 and infers `(id, name)`.
5. On the data pass, `FormatFactory::getInputImpl` wraps the fresh buffer the same way, `CSVRowInputFormat` parses the rows as usual, and `ORDER BY id` returns:

```text
1	Alice
2	Bob
```

And if you run the exact same query on `csv_with_utf8-bom.csv`, `detectBOM` sees `0xEF`,
stops immediately, rewinds 1 byte, hands back the original buffer zero-copy, and `skipBOMIfExists` strips `\xEF\xBB\xBF`.
UTF-8 pays basically no overhead.


# Issues

Although the approach was clear from the start, it took me more than a year to
get my PR merged. There were so many intricacies which only crept up when I ran the
test suite and faced failures because of my implementation.
Here are some of them:

1. **Double-wrapping and `PeekableReadBuffer` rollback bugs (async inserts)**
   Some formats (`CSVRowInputFormat`, `CustomSeparatedRowInputFormat`, `TabSeparatedRowInputFormat`, `RegexpRowInputFormat`, `TemplateRowInputFormat`, `FreeformRowInputFormat`, etc.) 
   can have `setReadBuffer` called again after construction,
   for example during async inserts. When both `FormatFactory` and `setReadBuffer` wrapped the buffer, you ended up with a stack like:

   ```text
   PeekableReadBuffer -> UTFConvertingReadBuffer -> UTFConvertingReadBuffer -> file
   ```

   That outer wrapper started at a non-zero offset,
   which exposed an offset calculation bug in `PeekableReadBuffer::rollbackToCheckpoint` and triggered `CANNOT_PARSE_INPUT_ASSERTION_FAILED`.
   The fix was to guard wrapping with `!typeid_cast<UTFConvertingReadBuffer *>(&in_)` inside `IInputFormat::wrapReadBufferForBOMIfNeeded` and have those formats call `setReadBufferWithoutBOMWrapping` right after wrapping.

2. **Format auto-detection rejects NUL bytes**
   `0x00` is also called `NUL` byte. 
   When you don't specify a format (`SELECT * FROM file('data.csv')`), 
   `readSchemaFromFormatImpl` scans the start of the file for `0x00` bytes so that it doesn't mistake a binary file for CSV or TSV.
   The catch is that plain ASCII text encoded in UTF-16 or UTF-32 is full of `0x00` bytes (`'i'` is `69 00`).
   In `ReadSchemaUtils.cpp`, if a file contains NUL bytes and starts with a UTF-16 or UTF-32 BOM,
   we now run the NUL byte check on the decoded UTF-8 prefix instead. Binary files still get rejected, and UTF-16/32 auto-detection works.

3. **Byte-count and `read_bytes` accounting across decoded buffers**
   Schema inference enforces `input_format_max_bytes_to_read_for_schema_inference` using `in.count()`, and query metrics and quotas track `read_bytes`.
   Once `UTFConvertingReadBuffer` decodes a whole chunk at once,
   its `count()` reflects UTF-8 output bytes,
   while the underlying file buffer has already moved ahead of what the parser actually consumed.

   To see why, imagine a `UTF-16LE` file with a 2-byte BOM followed by 100 bytes of ASCII text (50 characters).
   `UTFConvertingReadBuffer` decodes all 100 source bytes into 50 UTF-8 bytes.
   If the parser has only consumed 10 of those 50 UTF-8 bytes (20% of the chunk), reporting 10 bytes undercounts the file, and reporting 102 bytes overcounts it.

   Fixing this took a few pieces:
   - `UTFConvertingReadBuffer::getConvertedSourceOffset` linearly interpolates the source offset inside `[converted_source_begin, converted_source_end]`,
   charging the 2-byte or 4-byte BOM (`converted_source_skip`) with the first consumed byte.
   In the example above, reading 10 of 50 UTF-8 bytes estimates `2 + (10 / 50) * 100 = 22` source bytes.
   - In `WithFileSize.cpp`, `getDataOffsetMaybeCompressed` checks the cursor of an outer `PeekableReadBuffer` when it sits on top of a `UTFConvertingReadBuffer` (because reads through `PeekableReadBuffer` don't advance the inner buffer's cursor).
   At the same time, `canUseDirectCountForDataOffset` keeps plain UTF-8 passthrough on the fast `in.count()` path without doing per-row `dynamic_cast`s.
   - In `IRowInputFormat::read`, `offset_before_prefix` is saved before `readPrefix` so header and prefix bytes (plus any read-ahead consumed while decoding them) are counted in the first chunk's `read_bytes`.

4. **Streaming inserts must not block**
   During HTTP streaming inserts with `input_format_connection_handling`,
   rows that have already arrived need to be flushed before a timeout hits.
   Early on, `convertFromUTF16` and `convertFromUTF32` kept trying to pull the next code unit even after they already had decoded bytes ready.
   Returning early as soon as some output is produced and the next complete code unit isn't immediately available fixed those timeout flushes.

5. **Safe rewinding when peeking hits EOF or a buffer boundary**
   In `detectBOM`, rewinding with `impl->position() -= bytes_read` only works when all peeked bytes came from the same `working_buffer`.
   If peeking triggered a buffer refill or hit EOF, stepping backward would move past `working_buffer.begin`.
   Tracking `can_rewind_in_impl` and falling back to `pending_bytes` made tiny and short files safe.

6. **Windows macro clashes**
   Near the end, classic platform quirks showed up too: constant names like `HIGH_SURROGATE_START` collided with macros in `winnls.h` on Windows, so they got renamed with a `UTF16_` prefix.

# Closing thoughts

This particular PR took me more than a year to get it merged. In the process, I learnt a lot about encodings and how those should be handled, ClickHouse's handling of different files, and asynchronous insertions in ClickHouse. It also kind of
made me think that this is the second time that I am working on a
parsing related issue in a database, first was reading
`frm` files in `MariaDB` and now this. Also not to
forget I also had some feature fix at my organization
related to parsing.
I think universe is trying to tell me something XD.

Anyways, Happy New Year. Hopefully 2027 will be a bit more optimistic than 2026. We have begun to understand and realize the capability of agents, 2027 will be when they will become more accessible. 
> While I was writing this, I learnt that there is some Vuln in UTF-7 parsing in glibc which can grant root access, That is scary. AI is exposing issues like these a lot. Hopefully 2027 will be kinder to us.

To many more contributions...

>  hp77

---

# References

1. [The Absolute Minimum Every Software Developer Absolutely, Positively Needs To Know About Unicode](https://www.joelonsoftware.com/2003/10/01/the-absolute-minimum-every-software-developer-absolutely-positively-needs-to-know-about-unicode/)
2. https://stackoverflow.com/questions/2223882/whats-the-difference-between-utf-8-and-utf-8-with-bom
3. https://clickhouse.com/docs/concepts/features/operations/insert/asyncinserts
4. [Numberphile video on UTF-8](https://www.youtube.com/watch?v=MijmeoH9LT4&t=1s)