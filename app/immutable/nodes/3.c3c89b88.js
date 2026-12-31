import{S as V,i as X,s as Y,n as w,p as F,o as C,q as b,r as y,w as D,x as g,v as T,y as f,z as x,A as m,D as R,F as J,E as B,N as Q,B as M}from"../chunks/index.697d0c0e.js";const Z=`---
title: Mudlet through an open source contributor's eyes 
date: 2025-01-23
description: lessons on navigating a large C++ project and understanding it 
visible: false
tags: cpp 
----

Mudlet, it is an open source application which can be used to play multiplayer text games. It is written in C++ and uses Qt framework for its UI content. It uses raw pointers and is devoid of RAII(I am trying to fix some with this PR: https://github.com/Mudlet/Mudlet/pull/7642)

When you first visit Mudlet, you might feel excited to try it instantly, you can download it from here(insert link here) and if you want to contribute
to it then you will have to learn how to setup your environment, you can refere following guide to get started.

The project is very huge so there are multiple commands that you have to execute to get the application started. You can refer following script for that
\`\`\`shell
mkdir -p build && cd build && rm -rf *
cmake ../../Mudlet-go -DCMAKE_PREFIX_PATH=\`brew --prefix qt@5\` -DUSE_UPDATER=OFF
make -j \`sysctl -n hw.ncpu\`
src/mudlet.app/Contents/MacOS/mudlet
\`\`\`
Note: Make sure to run this script from inside the repo main directory or you might loose all of your changes.
I am currently looking to add feature to add support for voice-readers to read the found result, for more info: . The issue was that result was found
it was highlighted as well but the caret which is used by the voice-readers to get the context for their dictation was not setting up properly.
I fixed that and added a key shortcut to enable this setting. To integrate shortcut, I used the existing \`lua\` scripts and added option for the same.

In the process, I learned that there are some games that might have their own implementation for \`F3\` (key that I have configured to access the results) and that could mess up the search navigation.

If you want to run the program with \`address\` or \`leak\` sanitizers, you can use the following script to do that
I ran this on a MacOS system(specifically m2 air):
\`\`\`shell
#!/bin/bash

# Create and clean build directory
mkdir -p build && cd build && rm -rf *

# Configure with memory leak detection
cmake ../../Mudlet-go \\
    -DCMAKE_PREFIX_PATH=\`brew --prefix qt@5\` \\
    -DUSE_UPDATER=OFF \\
    -DCMAKE_BUILD_TYPE=Debug \\
    -DCMAKE_C_COMPILER="$(brew --prefix llvm)/bin/clang" \\
    -DCMAKE_CXX_COMPILER="$(brew --prefix llvm)/bin/clang++" \\
    -DCMAKE_CXX_FLAGS="-fsanitize=address -fno-omit-frame-pointer" \\
    -DCMAKE_C_FLAGS="-fsanitize=address -fno-omit-frame-pointer" \\
    -DCMAKE_EXE_LINKER_FLAGS="-fsanitize=address"

# Build using available cores
make -j \`sysctl -n hw.ncpu\`

# Run with memory leak detection
ASAN_OPTIONS=detect_leaks=1:leak_check_at_exit=1:verbosity=1 src/mudlet.app/Contents/MacOS/mudlet 2>&1 | tee asan_output.log
\`\`\`

When you build some C++ program, you have to first check the kind of build system project is using, most of the \`C++\` projects that I have come across \`cmake\` but there can be others like \`bazel\` and some custom ones ()[];

---- 

## References

- [Git remote branches](https://git-scm.com/book/en/v2/Git-Branching-Remote-Branches)
`,$=`---
title: Adding a FRM parser to MariaDB 
date: 2025-06-23
description: A GSoC project 
visible: false
tags: database, mariaDB, cpp 
---

In one of my previous posts, I had described my journey of how I compiled \`MariaDB\` on MacOS. It was a struggle and a lot of back and forth but in the process, I learnt about some dependencies that aren't really necessary to compile and run \`MariaDB\`. In this 
blog post, I will be talking about \`.frm\` (form) files and a parser that I am writing as part of this Google summer of Code.

Google Summer of Code is in motion, with this being a pen-ultimate week before mid evaluations, I am currently contributing in this
project (https://summerofcode.withgoogle.com/programs/2025/projects/vAVydntH).

In Community bonding period, members of MariaDB community had setup a call where we introduced ourselves and got to know about our mentors. Post that I connected with my mentors separately and they told me how I can approach this problem. I had researched at my end about the \`.frm\` files and where they are used in the \`MariaDB\`.

Through some jira comments mentioned on the raised issue(https://jira.mariadb.org/browse/MDEV-4637). In the comments, Sergei Golubchik describes how we can simply replace the data structures with \`printf\` and we can have a simple parser. I had thought of the similar approach. After my conversation with my mentors, Nikita Malyavin and Oleksandr Sanja Byelkin, we made this approach concrete, My first task was to create a separate utility which simply compile the \`init_from_binary_frm_image\` and works. 

I was given the KT on the process and different data structures by Nikita Malyavin and Oleksandr "Sanja" Byelkin in the discussion call, there I learnt about different \`handlers\` that are being used and the data structures like \`THD\`, \`TABLE\`, \`TABLE_SHARE\`.

In my time, I searched around the format of form files and different tools that are already there in the wild, one particular blog
that I came across and found helpful was this: https://dbsake.readthedocs.io/en/latest/appendix/frm_format.html#frm-format
But it was better to trust the implementation in the \`init_from_binary_frm_image\` function which is defined in \`table.cc\` 

\`TABLE_SHARE::init_from_binary_frm_image\`



Currently when MariaDB starts we have 

---- 

## References

- [MariaDB official Docs](https://mariadb.org/get-involved/getting-started-for-developers/get-code-build-test/)
- [ChatGPT](https://chatgpt.com/)
- [CFI directives](https://sourceware.org/binutils/docs/as/CFI-directives.html)
- [Configuration option](https://mariadb.com/kb/en/configuring-mariadb-with-option-files/)
- [Understanding MySQL internals](https://www.amazon.in/Understanding-MySQL-Internals-Sasha-Pachev/dp/0596009577)
`,ee=`---
title: Building and Running MariaDB on Macbook
date: 2025-02-02
description: letting out the Seal in M-series (sea-ries XD)
visible: true
tags: database, mariaDB, cpp, macOS 
---

## Building MariaDB

MariaDB is a fork of MySQL which has been in effect to provide users the flexibility to go with an open source version for a DB like MySQL which is owned by Oracle. 
It is written in C++. To build it on my system(macbook air M2) I followed these steps:
We are going to build the \`server\` which is where most of things happen for the DBMS

- Fork the official repo: [Github](https://github.com/MariaDB/server)
- Clone your forked repo: \`git clone https://github.com/YOUR-USERNAME/server\`
 First time the clone failed because of the following reason:
 \`\`\`shell
 git clone https://github.com/hp77-creator/my-maria-server.git
Cloning into 'my-maria-server'...
remote: Enumerating objects: 1391033, done.
remote: Counting objects: 100% (100/100), done.
remote: Compressing objects: 100% (69/69), done.
error: RPC failed; curl 92 HTTP/2 stream 5 was not closed cleanly: CANCEL (err 8)
error: 2491 bytes of body are still expected
fetch-pack: unexpected disconnect while reading sideband packet
fatal: early EOF
fatal: fetch-pack: invalid index-pack output
 \`\`\`
 Trying by increasing the buffer size:
 \`git config --global http.postBuffer 524288000\`
  The error persists, so I switched to \`ssh\`
  It got cloned.

- Enter into your cloned directory: \`cd my-maria-server\`
- Create a new build directory and change directory to that: \`mkdir -p build && cd build\`
- We will create a \`Debug\` build. To do that, run: \`cmake .. -DCMAKE_BUILD_TYPE=Debug\`
    During installation, I found out that \`bison\` was not installed properly, so I installed it with
    \`brew install bison\` and updated my \`$PATH\` to use or you can use
    \`\`\`
    -DBISON_EXECUTABLE=/opt/homebrew/opt/bison/bin/bison
    \`\`\`
    option when using cmake
- You can follow along this link: [MariaDB docs](https://mariadb.org/get-involved/getting-started-for-developers/get-code-build-test/)

I had read in the book \`Understanding MySQL Internals\` that \`MySQL\` works best with \`GCC\`, so I thought I will try with
that but before that I ran it with default compiler provided by Apple(Clang) there were lot of errors and I was trying to run following commands:
\`\`\`
cmake .. -DCMAKE_BUILD_TYPE=Debug
cmake --build . --parallel 5
\`\`\`
During \`--build\` it was giving a lot of errors. I looked up the meaning of different errors, those errors were because of strict nullability check by the compiler. To get over those, I added following options:

> Note before running the following command, ensure that you have cleared your existing build directory.

\`\`\`
cmake .. -DCMAKE_BUILD_TYPE=Debug \\
-DCMAKE_C_FLAGS="-Wno-nullability-completeness" \\
-DCMAKE_CXX_FLAGS="-Wno-nullability-completeness"
\`\`\`
Also if you like to log the errors, you can do the following during build:
\`\`\`
cmake --build . --parallel 5 2>&1 | tee build.log
\`\`\`
It failed again, this time it was unable to find the standard \`<stdint.h>\` header. I checked up online, If I can find options to provide these headers specifically and  I did the following:
\`\`\`
cmake .. -DCMAKE_BUILD_TYPE=Debug \\
-DCMAKE_C_COMPILER=/usr/bin/clang \\
-DCMAKE_CXX_COMPILER=/usr/bin/clang++ \\
-DCMAKE_CXX_FLAGS="-isystem /Library/Developer/CommandLineTools/SDKs/MacOSX.sdk/usr/include -isystem /Library/Developer/CommandLineTools/usr/include/c++/v1" \\
-DCMAKE_C_FLAGS="-isystem /Library/Developer/CommandLineTools/SDKs/MacOSX.sdk/usr/include"
\`\`\`

> \`isystem\` adds system include paths, although ideally it should be added in your \`CMakeLists.txt\` file: [StackOverflow answer](https://stackoverflow.com/a/3371528/7116645)

Using the system compiler didn't work again, I thought, maybe I should use \`Homebrew\`'s version of \`clang\` as from experience I had found it better for cross-platform support.

So, I did the following:
\`\`\`
cmake .. -DCMAKE_BUILD_TYPE=Debug \\
-DCMAKE_C_COMPILER=/opt/homebrew/opt/llvm/bin/clang \\
-DCMAKE_CXX_COMPILER=/opt/homebrew/opt/llvm/bin/clang++ \\
-DCMAKE_CXX_FLAGS="-Wno-nullability-completeness" \\
-DCMAKE_C_FLAGS="-Wno-nullability-completeness"
\`\`\`

> You need to have \`brew\` version of clang installed: \`brew install llvm\`

I felt maybe clang's libraries does not have \`stdint\` or maybe I am missing something but I thought, let's try with \`GCC\` as I had read it works fine elsewhere. so I installed gcc: \`brew install gcc\`
\`\`\`
cmake .. -DCMAKE_BUILD_TYPE=Debug \\
-DCMAKE_C_COMPILER=/opt/homebrew/opt/gcc/bin/gcc-14 \\
-DCMAKE_CXX_COMPILER=/opt/homebrew/opt/gcc/bin/g++-14
\`\`\`

There were some errors on about \`deined\` usage and its portability concerns, so I added some more options:
\`\`\`
cmake .. -DCMAKE_BUILD_TYPE=Debug \\
-DCMAKE_C_COMPILER=/opt/homebrew/opt/gcc/bin/gcc-13 \\
-DCMAKE_CXX_COMPILER=/opt/homebrew/opt/gcc/bin/g++-13 \\
-DCMAKE_CXX_FLAGS="-Wno-error=expansion-to-defined -Wno-error" \\
-DCMAKE_C_FLAGS="-Wno-error=expansion-to-defined -Wno-error" \\
-DWITH_DEBUG=1
\`\`\`

I started facing new errors now, something like:
\`\`\`
 3%] No configure step for 'libfmt'
In file included from /Users/himanshu.pandey/codes/gh-repos/my-maria-server/libmariadb/include/ma_global.h:152,
from /Users/himanshu.pandey/codes/gh-repos/my-maria-server/libmariadb/libmariadb/get_password.c:19:
/Library/Developer/CommandLineTools/SDKs/MacOSX15.sdk/usr/include/math.h:54:5: error: #error "Unsupported value of __FLT_EVAL_METHOD__."
54 | # error "Unsupported value of __FLT_EVAL_METHOD__."
| ^~~~~
\`\`\`

I guess, \`MariaDB\` is using some value of \`__FLT_EVAL_METHOD__\` which is not supported by MacOS, I was bit surprised that MacOS libraries were being used, when I had explicitly mentioned to use 
\`Homebrew\`'s \`gcc\` compiler. I tried some approach to use the libraries of \`gcc\` but that was also of no use.
I also set the values of these functions explicitly so that it is overriden during build stage. 
There was some progress but then there were some errors on \`CFI\` directives like following:
\`\`\`
/var/folders/95/n9tm7h4s46sdk134wgfzj8s40000gp/T//ccn7M7ep.s:36:2: error: this directive must appear between .cfi_startproc and .cfi_endproc directives
.cfi_escape 0x07, 30
^
make[2]: *** [libmariadb/libmariadb/CMakeFiles/mariadb_obj.dir/ma_context.c.o] Error 1
make[1]: *** [libmariadb/libmariadb/CMakeFiles/mariadb_obj.dir/all] Error 2
\`\`\`

I asked \`Chatgpt\` and it told this happens when we do relocation on \`ARM\` systems, I figured it could be the mismatch between the machine configuration,
> CFI directives are used by debuggers and unwinders to walk the call stack
I presented my script to it to suggest modifications, it gave the following with Default clang version:
\`\`\`
cmake .. -DCMAKE_BUILD_TYPE=Debug \\
-DCMAKE_C_COMPILER=/usr/bin/clang \\
-DCMAKE_CXX_COMPILER=/usr/bin/clang++ \\
-DCMAKE_CXX_FLAGS="-Wno-error -D__FLT_EVAL_METHOD__=0" \\
-DCMAKE_C_FLAGS="-Wno-error -D__FLT_EVAL_METHOD__=0" \\
-DWITH_DEBUG=1 \\
-DWITHOUT_TOKUDB=1 \\
-DWITH_UNIT_TESTS=OFF \\
-DWITH_SSL=system \\
-DWITH_ZLIB=system \\
-DCONC_WITH_EXTERNAL_ZLIB=ON \\
-DWITHOUT_MROONGA=1 \\
-DWITHOUT_ROCKSDB=1
\`\`\`

This script gave a lot of errors on \`OPENSSL\` casting. I added the flags to disable these warnings and disabled a lot of plugins that are by default enabled while building the server.

> Update: 3rd June, 2025 -- Add a new flag CMakeList version flag because of wsrep-lib CMake Version

At the end, I created a script with the commands that I had to type again and again and it came out to look like following:


\`\`\`
#!/bin/sh

# Set paths
MACOS_SDK=/Library/Developer/CommandLineTools/SDKs/MacOSX15.sdk

# Common flags for both C and C++ (all in one line)
COMMON_FLAGS="-w \\
-g \\
-fno-asynchronous-unwind-tables \\
-ffunction-sections \\
-fdata-sections \\
-fno-common \\
-mmacosx-version-min=14.0 \\
-arch arm64"

# Clean and create build directory
rm -rf cmake-build-debug
mkdir -p cmake-build-debug && cd cmake-build-debug

# Run cmake with Clang
cmake .. -DCMAKE_BUILD_TYPE=Debug \\
-DCMAKE_C_COMPILER=clang \\
-DCMAKE_CXX_COMPILER=clang++ \\
-DCMAKE_C_FLAGS="\${COMMON_FLAGS}" \\
-DCMAKE_CXX_FLAGS="\${COMMON_FLAGS}" \\
-DCMAKE_OSX_SYSROOT="\${MACOS_SDK}" \\
-DCMAKE_OSX_DEPLOYMENT_TARGET=14.0 \\
-DWITH_DEBUG=1 \\
-DWITHOUT_TOKUDB=1 \\
-DWITH_UNIT_TESTS=OFF \\
-DWITH_SSL=system \\
-DWITH_ZLIB=system \\
-DCONC_WITH_EXTERNAL_ZLIB=ON \\
-DWITHOUT_MROONGA=1 \\
-DWITHOUT_ROCKSDB=1 \\
-DPLUGIN_TOKUDB=NO \\
-DPLUGIN_ROCKSDB=NO \\
-DPLUGIN_MROONGA=NO \\
-DCONNECT_WITH_MONGO=OFF \\
-DCONNECT_WITH_BSON=OFF \\
-DMYSQL_MAINTAINER_MODE=OFF \\  
-DCMAKE_POLICY_VERSION_MINIMUM=3.5 \\
-G Ninja

# Build using ninja with parallel jobs and logging
cmake --build . --parallel 5 2>&1 | tee build.log
\`\`\`


## Running MariaDB locally

You can directly follow official [docs](https://mariadb.org/get-involved/getting-started-for-developers/get-code-build-test/);

I will just summarize what I did:

- Create a directory to store your data, I named it \`mariaddb_data\` and stored it in my
home directory
- Create a configuration file like following

\`\`\`
[client-server]
socket = path/to/mariadb.sock

[mariadb]
datadir = path/to/mariadb_data
\`\`\`

- Change directory to your build directory and run the following script
\`\`\`
/scripts/mariadb-install-db \\
--user=$(whoami) \\
--datadir=path/to/mariadb_data \\
--srcdir=path/to/server \\
--defaults-file=path/to/mariadb.conf
\`\`\`

- Open a new terminal session, \`cd\` to your build directory and start the server

\`\`\`
./sql/mariadbd --defaults-file=path/to/mariadb.conf
\`\`\`

- Start the client in new session
\`\`\`
./client/mariadb --defaults-file=path/to/mariadb.conf
\`\`\`

You can then run the following commands and verify your build:
\`\`\`
SHOW DATABASES;
CREATE DATABASE testdb;
USE testdb;
CREATE TABLE test (id INT, name VARCHAR(50));
INSERT INTO test VALUES (1, 'Test User');
SELECT * FROM test;
\`\`\`

> Building and running it took most of my day, will write about internals in another blog post


---- 

## References

- [MariaDB official Docs](https://mariadb.org/get-involved/getting-started-for-developers/get-code-build-test/)
- [ChatGPT](https://chatgpt.com/)
- [CFI directives](https://sourceware.org/binutils/docs/as/CFI-directives.html)
- [Configuration option](https://mariadb.com/kb/en/configuring-mariadb-with-option-files/)
- [Understanding MySQL internals](https://www.amazon.in/Understanding-MySQL-Internals-Sasha-Pachev/dp/0596009577)
`,ne='---\ntitle: Supporting UTF-16/32 in ClickHouse\ndate: 2026-12-31\ndescription: A year-long ClickHouse PR to support UTF-16/32 files, and the 6 sneaky buffer, streaming, and accounting bugs along the way\nvisible: true\ntags: database, clickhouse, cpp\n---\n\n> *AI disclosure: This post is AI-assisted. The narrative, learnings, and edits are my own; the technical breakdowns, Mermaid diagrams, and PR issue summaries were drafted and polished with AI.*\n\nI picked [this issue](https://github.com/ClickHouse/ClickHouse/issues/6476) after my PR for adding `conv` function was merged in ClickHouse. \nI was really excited to continue the journey of contribution in ClickHouse.\nLittle did I know that it will take me more than a year to bring it to closure.\nToday my [PR](https://github.com/ClickHouse/ClickHouse/pull/89360) is merged in the codebase and I thought I will write about the process and what I learnt during this journey.\n\n\n# Issue detail\n\nThis was a Github issue created by Alexey Milovidov himself to add support for UTF-16 in ClickHouse.\nIf you ever tried to use a CSV/TSV file with an encoding other than UTF-8 in ClickHouse, you would see something like the following:\n\n![error-on-utf-16-use (ClickHouse failing to parse a UTF-16 encoded CSV file)](https://res.cloudinary.com/ddq6sqvno/image/upload/v1798379836/WhatsApp_Image_2026-12-27_at_19.25.47_pskfrg.jpg)\n\nIt is a nice feature to have so people can load files encoded in something other than UTF-8 without converting them first at their end.\n\n\n## Aside on Unicode\n\nBefore going into the approach and implementation, I want to briefly gloss over Unicode and its significance.\n\nFor the full picture, refer to Joel Spolsky\'s classic blog post: [The Absolute Minimum Every Software Developer Absolutely, Positively Needs To Know About Unicode](https://www.joelonsoftware.com/2003/10/01/the-absolute-minimum-every-software-developer-absolutely-positively-needs-to-know-about-unicode/).\n\nUnicode assigns a unique number to every character. That number is called a `codepoint`, written as `U+XXXX` in hexadecimal.\n\nThere is one Unicode standard, but multiple ways to encode those codepoints into bytes: `UTF-8`, `UTF-16`, and `UTF-32`.\n\nFor plain ASCII characters(128 characters), the bytes look very similar. Take `A` (`U+0041`):\n- UTF-8: `0x41` (1 byte)\n- UTF-16: `0x0041` (2 bytes)\n- UTF-32: `0x00000041` (4 bytes)\n\nFor characters outside ASCII limit we see less zeroes in encoding. For example: take `é` (`U+00E9`):\n- UTF-8: `0xC3 0xA9` (2 bytes, using UTF-8\'s variable-length bit prefixes)\n- UTF-16: `0x00E9` (2 bytes)\n- UTF-32: `0x000000E9` (4 bytes)\n\nWhen a database (or any program reading text files) receives a file, it needs a way to know which encoding and byte order(or endianness) the file uses to correctly parse it.\n\nThat is what a **Byte Order Mark** (**BOM**) is for. It is simply the character `U+FEFF` placed at the start of a file, and its raw bytes tell you both the encoding and endianness:\n\n- **UTF-8:** doesn\'t really need a BOM since byte order doesn\'t apply(it\'s just a single byte :p ),\n though an optional `0xEF 0xBB 0xBF` BOM shows up in the wild (for example, in files exported by Excel).\n- **UTF-16:** `0xFF 0xFE` for Little Endian (LSB first, `UTF-16LE`), and `0xFE 0xFF` for Big Endian (MSB first, `UTF-16BE`).\n- **UTF-32:** `0xFF 0xFE 0x00 0x00` for Little Endian (`UTF-32LE`), and `0x00 0x00 0xFE 0xFF` for Big Endian (`UTF-32BE`).\n\nSo altogether, we have these encodings possible in Unicode for a file: `UTF-8`, `UTF-16LE`, `UTF-16BE`, `UTF-32LE`, and `UTF-32BE`.\n\nOne more thing with UTF-16 is that a single 16-bit unit can only hold values from `0x0000` to `0xFFFF` (65,536 values),\nwhile Unicode has more than 1 million codepoints. So, to fix this we have something known as **surrogate pairs**. It is a reserved range of `0xD800-0xDFFF` \nwhere two 16-bit code units denote one codepoint (high surrogate is from `0xD800-0xDBFF` range while low surrogate is from `0xDC00-0xDFFF`). \nEmojis are some of the characters which are outside typical UTF-16 range.\nUTF-8 avoids this with variable-length [1–4 byte sequences](https://www.youtube.com/watch?v=MijmeoH9LT4&t=1s), and UTF-32 avoids it by giving every codepoint a full 32 bits.\n\nYou can reconstruct the actual codepoint with:\n\n```text\n0x10000 + ((high_surrogate & 0x3FF) << 10) + (low_surrogate & 0x3FF)\n```\n\nFor example, `😀` (`U+1F600`) is stored in UTF-16 as `0xD83D` followed by `0xDE00`, which gives `0x10000 + (0x3D << 10) + 0x200 = 0x1F600`.\n\nWe saw how Unicode is represented in files but how does ClickHouse read them is something we should familiarize with before moving to seeing the fix.\n\n\n## How files are read in ClickHouse\n\nAny file when you pass in a query like following:\n\n```sql\nSELECT * FROM file(\'csv_with_utf8-bom.csv\', CSVWithNames) ORDER BY id\n```\ngoes through 2 passes. One is for inferring the schema and second is for reading\nthe input data.\n\nThere are three main pieces involved when ClickHouse reads a text file:\n- `ReadBuffer`\n   ClickHouse\'s replacement for `std::istream`. It uses optimization like SIMD to make stream ingestion fast. Examples include `PeekableReadBuffer`, `ParallelReadBuffer`\n- `FormatFactory`\n   Factory pattern inside ClickHouse wherein there are different implementations for various file formats like `CSV`, `TSV`, etc. \n- `ISchemaReader` / `IInputFormat` depending on which pass(inferring schema or reading data) ClickHouse is at. `ISchemaReader` infers column names and types when you don\'t specify a schema, and `IInputFormat` produces `Chunk`.\n\n> `Chunk` is columnar batch of rows which flows between stages of query execution pipeline\n\nContinuing the above SQL example. Let\'s say that the file contains \n`\\xEF\\xBB\\xBFid,name\\n1,Alice\\n2,Bob\\n`.\n\nBefore my fix for detection of UTF-16/32, Data was loaded in memory by following:\n\n1. **Schema inference:** Since no schema was given, `StorageFile` opens the file and asks `FormatFactory::getSchemaReader` for a `CSVSchemaReader`. You can see code to understand why directly `CSVSchemaReader` but TLDR; code also checks extensions. \nIt calls `skipBOMIfExists` to strip the 3-byte UTF-8 BOM (`\\xEF\\xBB\\xBF`) because we saw above already that `UTF-8` doesn\'t really need BOM, reads the header `id, name`, and samples the rows to guess column types.\nIt returns the inferred `ColumnsDescription` in memory (and also saves it to `SchemaCache` so future queries on the same unchanged file can skip this pass).\n2. **Reading data:** Next, `StorageFile` builds the read plan using that in-memory schema, opens a fresh file buffer, wraps it in a `PeekableReadBuffer`, and asks `FormatFactory::getInputImpl` for a `CSVRowInputFormat`.\nThat calls `skipBOMIfExists` again, reads the header row to map columns, and parses `1,Alice` and `2,Bob` into chunks for `ORDER BY id`.\n\nSo the pipeline looks like this:\n\n```mermaid\nflowchart LR\n    subgraph P1["Pass 1: Schema Inference"]\n        F1["ReadBufferFromFile"] --> SR["CSVSchemaReader (skipBOMIfExists)"]\n        SR --> CD["ColumnsDescription"]\n        CD -.->|"cached for future queries"| SC["SchemaCache"]\n    end\n\n    subgraph P2["Pass 2: Reading Data"]\n        F2["ReadBufferFromFile"] --> PB["PeekableReadBuffer"]\n        PB --> IF["CSVRowInputFormat (skipBOMIfExists)"]\n        IF --> CH["Chunks → ORDER BY id"]\n    end\n\n    CD -->|"in-memory metadata → format_header"| IF\n```\n\nIf the file was UTF-8 (with or without a BOM), everything worked.\n If it was UTF-16 or UTF-32, `skipBOMIfExists` didn\'t match `\\xEF\\xBB\\xBF`, and the CSV parser tried to read raw bytes like `0xFF 0xFE 0x69 0x00 ...` straight as column names and values which resulted in error.\n\n\n# Approach\n\nInstead of putting the logic of identifying BOM in every text parser (`CSV`, `TSV`, `JSONEachRow`, `CustomSeparated`, etc.),\nI pushed encoding detection and conversion down into a new `ReadBuffer` wrapper called `UTFConvertingReadBuffer`,\nwired up centrally in `FormatFactory`.\nThis was also the approach Alexey Milovidov suggested on the original issue [here](https://github.com/ClickHouse/ClickHouse/issues/6476#issuecomment-1114234755).\n\nI introduced a setting to enable or disable UTF BOM detection, `input_format_detect_utf_bom` which is enabled by default and the pipeline becomes:\n\n```mermaid\nflowchart LR\n    subgraph P1["Pass 1: Schema Inference"]\n        F1["ReadBufferFromFile"] --> U1["UTFConvertingReadBuffer"] --> SR["CSVSchemaReader"]\n        SR --> CD["ColumnsDescription"]\n    end\n\n    subgraph P2["Pass 2: Reading Data"]\n        F2["ReadBufferFromFile"] --> U2["UTFConvertingReadBuffer"] --> PB["PeekableReadBuffer"] --> IF["CSVRowInputFormat"]\n    end\n\n    CD -->|"in-memory metadata → format_header"| IF\n```\n\nThe parsers themselves don\'t even have to know the input wasn\'t UTF-8.\n\n## How `UTFConvertingReadBuffer` works\n\nOn the very first read (`nextImpl`), `UTFConvertingReadBuffer` calls `detectBOM` to peek at up to the first 4 bytes.\n\nIt only looks for UTF-16 and UTF-32 BOM prefixes (`0xFF`, `0xFE`, `0x00`).\nFor a normal ASCII file starting with `\'i\'` or a UTF-8 file with a BOM starting with `0xEF`,\nit stops on the very first byte, rewinds it, switches to `Encoding::UTF8`, and passes the underlying `working_buffer` straight through with zero copying.\nThat also means `skipBOMIfExists` keeps handling the UTF-8 BOM `\\xEF\\xBB\\xBF` at the format layer exactly like before.\n\nWhen checking multi-byte BOMs, UTF-32 has to be checked before UTF-16 because `UTF-32LE` (`FF FE 00 00`) starts with the same two bytes as `UTF-16LE` (`FF FE`).\n\nFor UTF-16 and UTF-32 files, it decodes chunks on the fly into an internal UTF-8 buffer,\n one code unit or codepoint at a time.\n If a surrogate pair or a multi-byte code unit gets cut off at the end of a buffer, it saves the leftover state in `pending_high_surrogate` or `pending_bytes` and finishes it on the next read.\nInvalid byte sequences are controlled by a second setting, `input_format_utf_replace_invalid_sequences` (default `true`, which replaces them with `U+FFFD`).\n\n## Central wiring in `FormatFactory`\n\nAlso this BOM detection shouldn\'t be implemented for all Parsers,\n so I put field inside each parser if whether to detect BOM or not in this File format.\nBinary formats must not opt in because random binary data can easily start with bytes that look like a BOM.\nBoth `FormatFactory::getSchemaReader` and `FormatFactory::getInputImpl` simply check `creators.is_text_input && format_settings.detect_utf_bom`.\n\n\nWith explicit marking, this covers `CSV`, `TSV`, `CustomSeparated`, and the `JSON` family, along with `TSKV`, `LineAsString`, `Regexp`, `Template`, `TemplateIgnoreSpaces`, `MySQLDump`, `Form`, `HiveText`, `Freeform`, and `GeoJSON`.\n\n## An example of how it works now\n\nTake a `UTF-16LE` CSV file created in Python:\n\n```python\ncsv_content = "id,name\\n1,Alice\\n2,Bob"\nwith open("csv_with_utf16le-bom.csv", "wb") as f:\n    f.write(b"\\xff\\xfe" + csv_content.encode("utf-16-le"))\n```\n\nIts first bytes on disk are:\n\n```text\nFF FE 69 00 64 00 2C 00 6E 00 61 00 6D 00 65 00 0A 00 ...\n```\n\nNow run:\n\n```sql\nSELECT * FROM file(\'csv_with_utf16le-bom.csv\', CSVWithNames) ORDER BY id;\n```\n\n1. `FormatFactory::getSchemaReader` wraps the file buffer in `UTFConvertingReadBuffer`.\n2. `detectBOM` reads `FF FE 69 00` (it peeks up to 4 bytes up front to rule out UTF-32 first), recognizes `UTF-16LE`, saves the extra `69 00` in `pending_bytes`, and switches to `Encoding::UTF16_LE`.\n3. `convertFromUTF16` turns the stream into UTF-8: `id,name\\n1,Alice\\n2,Bob`.\n4. `CSVSchemaReader` sees plain UTF-8 and infers `(id, name)`.\n5. On the data pass, `FormatFactory::getInputImpl` wraps the fresh buffer the same way, `CSVRowInputFormat` parses the rows as usual, and `ORDER BY id` returns:\n\n```text\n1	Alice\n2	Bob\n```\n\nAnd if you run the exact same query on `csv_with_utf8-bom.csv`, `detectBOM` sees `0xEF`,\nstops immediately, rewinds 1 byte, hands back the original buffer zero-copy, and `skipBOMIfExists` strips `\\xEF\\xBB\\xBF`.\nUTF-8 pays basically no overhead.\n\n\n# Issues\n\nAlthough the approach was clear from the start, it took me more than a year to\nget my PR merged. There were so many intricacies which only crept up when I ran the\ntest suite and faced failures because of my implementation.\nHere are some of them:\n\n1. **Double-wrapping and `PeekableReadBuffer` rollback bugs (async inserts)**\n   Some formats (`CSVRowInputFormat`, `CustomSeparatedRowInputFormat`, `TabSeparatedRowInputFormat`, `RegexpRowInputFormat`, `TemplateRowInputFormat`, `FreeformRowInputFormat`, etc.) \n   can have `setReadBuffer` called again after construction,\n   for example during async inserts. When both `FormatFactory` and `setReadBuffer` wrapped the buffer, you ended up with a stack like:\n\n   ```text\n   PeekableReadBuffer -> UTFConvertingReadBuffer -> UTFConvertingReadBuffer -> file\n   ```\n\n   That outer wrapper started at a non-zero offset,\n   which exposed an offset calculation bug in `PeekableReadBuffer::rollbackToCheckpoint` and triggered `CANNOT_PARSE_INPUT_ASSERTION_FAILED`.\n   The fix was to guard wrapping with `!typeid_cast<UTFConvertingReadBuffer *>(&in_)` inside `IInputFormat::wrapReadBufferForBOMIfNeeded` and have those formats call `setReadBufferWithoutBOMWrapping` right after wrapping.\n\n2. **Format auto-detection rejects NUL bytes**\n   `0x00` is also called `NUL` byte. \n   When you don\'t specify a format (`SELECT * FROM file(\'data.csv\')`), \n   `readSchemaFromFormatImpl` scans the start of the file for `0x00` bytes so that it doesn\'t mistake a binary file for CSV or TSV.\n   The catch is that plain ASCII text encoded in UTF-16 or UTF-32 is full of `0x00` bytes (`\'i\'` is `69 00`).\n   In `ReadSchemaUtils.cpp`, if a file contains NUL bytes and starts with a UTF-16 or UTF-32 BOM,\n   we now run the NUL byte check on the decoded UTF-8 prefix instead. Binary files still get rejected, and UTF-16/32 auto-detection works.\n\n3. **Byte-count and `read_bytes` accounting across decoded buffers**\n   Schema inference enforces `input_format_max_bytes_to_read_for_schema_inference` using `in.count()`, and query metrics and quotas track `read_bytes`.\n   Once `UTFConvertingReadBuffer` decodes a whole chunk at once,\n   its `count()` reflects UTF-8 output bytes,\n   while the underlying file buffer has already moved ahead of what the parser actually consumed.\n\n   To see why, imagine a `UTF-16LE` file with a 2-byte BOM followed by 100 bytes of ASCII text (50 characters).\n   `UTFConvertingReadBuffer` decodes all 100 source bytes into 50 UTF-8 bytes.\n   If the parser has only consumed 10 of those 50 UTF-8 bytes (20% of the chunk), reporting 10 bytes undercounts the file, and reporting 102 bytes overcounts it.\n\n   Fixing this took a few pieces:\n   - `UTFConvertingReadBuffer::getConvertedSourceOffset` linearly interpolates the source offset inside `[converted_source_begin, converted_source_end]`,\n   charging the 2-byte or 4-byte BOM (`converted_source_skip`) with the first consumed byte.\n   In the example above, reading 10 of 50 UTF-8 bytes estimates `2 + (10 / 50) * 100 = 22` source bytes.\n   - In `WithFileSize.cpp`, `getDataOffsetMaybeCompressed` checks the cursor of an outer `PeekableReadBuffer` when it sits on top of a `UTFConvertingReadBuffer` (because reads through `PeekableReadBuffer` don\'t advance the inner buffer\'s cursor).\n   At the same time, `canUseDirectCountForDataOffset` keeps plain UTF-8 passthrough on the fast `in.count()` path without doing per-row `dynamic_cast`s.\n   - In `IRowInputFormat::read`, `offset_before_prefix` is saved before `readPrefix` so header and prefix bytes (plus any read-ahead consumed while decoding them) are counted in the first chunk\'s `read_bytes`.\n\n4. **Streaming inserts must not block**\n   During HTTP streaming inserts with `input_format_connection_handling`,\n   rows that have already arrived need to be flushed before a timeout hits.\n   Early on, `convertFromUTF16` and `convertFromUTF32` kept trying to pull the next code unit even after they already had decoded bytes ready.\n   Returning early as soon as some output is produced and the next complete code unit isn\'t immediately available fixed those timeout flushes.\n\n5. **Safe rewinding when peeking hits EOF or a buffer boundary**\n   In `detectBOM`, rewinding with `impl->position() -= bytes_read` only works when all peeked bytes came from the same `working_buffer`.\n   If peeking triggered a buffer refill or hit EOF, stepping backward would move past `working_buffer.begin`.\n   Tracking `can_rewind_in_impl` and falling back to `pending_bytes` made tiny and short files safe.\n\n6. **Windows macro clashes**\n   Near the end, classic platform quirks showed up too: constant names like `HIGH_SURROGATE_START` collided with macros in `winnls.h` on Windows, so they got renamed with a `UTF16_` prefix.\n\n# Closing thoughts\n\nThis particular PR took me more than a year to get it merged. In the process, I learnt a lot about encodings and how those should be handled, ClickHouse\'s handling of different files, and asynchronous insertions in ClickHouse. It also kind of\nmade me think that this is the second time that I am working on a\nparsing related issue in a database, first was reading\n`frm` files in `MariaDB` and now this. Also not to\nforget I also had some feature fix at my organization\nrelated to parsing.\nI think universe is trying to tell me something XD.\n\nAnyways, Happy New Year. Hopefully 2027 will be a bit more optimistic than 2026. We have begun to understand and realize the capability of agents, 2027 will be when they will become more accessible. \n> While I was writing this, I learnt that there is some Vuln in UTF-7 parsing in glibc which can grant root access, That is scary. AI is exposing issues like these a lot. Hopefully 2027 will be kinder to us.\n\nTo many more contributions...\n\n>  hp77\n\n---\n\n# References\n\n1. [The Absolute Minimum Every Software Developer Absolutely, Positively Needs To Know About Unicode](https://www.joelonsoftware.com/2003/10/01/the-absolute-minimum-every-software-developer-absolutely-positively-needs-to-know-about-unicode/)\n2. https://stackoverflow.com/questions/2223882/whats-the-difference-between-utf-8-and-utf-8-with-bom\n3. https://clickhouse.com/docs/concepts/features/operations/insert/asyncinserts\n4. [Numberphile video on UTF-8](https://www.youtube.com/watch?v=MijmeoH9LT4&t=1s)',te=`---
title: mishap with git rebase, reflog to rescue
date: 2024-12-10
description: lesson on Git and what not to do 
visible: true
tags: git, debugging, tips
---

I was working on one Spring boot repo. The code was mix of spaghetti from around the world and I wanted to iron out some things.
Apply SOLID principles and make it more readable for myself. I did those changes but then I realized that on this same repo there has 
been work done by my colleague as well.

so like my habit, I simply did
\`git rebase origin main\` when I was on a \`feature\` branch and then I saw some conflicts, I expected those since there were some changes that were in common files. I used \`IntelliJ\` merge editor to resolve the conflicts but then I see that my branch is changed to \`main\`

![main-branch-pic](https://res.cloudinary.com/ddq6sqvno/image/upload/v1758413819/main-branch_ygzwj3.png)

Before observing this change, I had also done \`git add\` and was about to \`commit\`.

But now that my branch was switched to \`main\`, I was curious what did I do wrong and do I know rebase correctly. I searched for my mistake and observed that, when we do rebase
we should use

\`git rebase origin/main\` and not \`git rebase origin main\`

when you do \`git rebase origin/main\`

You are telling \`git\` to rebase your existing branch with \`main\` that is there in \`origin\`

and when you do \`git rebase origin main\` 

You are telling \`git\` to rebase your __main__ branch with \`origin\`'s \`main\` and it automatically switches your branch as well.

To see the history of the \`HEAD\` pointer of \`git\` to track which branch it switched to or from, you can use \`git reflog\`.

It will show you history of the branches and places it had originated from and had been, something like below:
![git-reflog](https://res.cloudinary.com/ddq6sqvno/image/upload/v1758413821/git-reflog_vwuqsc.png)






---- 

## References

- [Git remote branches](https://git-scm.com/book/en/v2/Git-Branching-Remote-Branches)
`,oe=`---
title: TIL - Git worktree & WCGW even after Server processes request sucessfully
date: 2025-03-28
description: Learning more on internals of Git & Web Server 
visible: true
tags: git, java, spring-boot
---

I am currently working on an internal tool where I am tasked with creating a microservice to interact with a client. Tech stack that we use in my organization
is mostly in Java(Spring-boot). Spring-boot is such a powerful and beautiful framework. You can create servers so easily. It's IOC(Inversion of
control) paradigm, it's autoconfiguration and dependency management all lead to a wonderful developer experience.

I mapped an endpoint in my controller like following:
\`\`\`java

@PostMapping("/post/text")
public ResponseEntity<Text> addText(@Valid @RequestBody RequestBody request) {
    return Response.ok(dependentService.addText(request));
}
\`\`\`
It was a pretty simple endpoint, and in the service implementation, I was simply saving whatever the user was sending from their end, ofc with validations.
I ran the server, It compiled and then executed without any error, Server was up. I hit my create request using an http client, 
I observed a strange thing, I see that server is returning me a \`500\` with some \`Internal Server Exception\`, I thought let's check the server logs, there might
be something that I missed.
To my shock, there was nothing in server logs, nada. It baffled me even more, I was like what went wrong here. I put some debugger points and checked with that, inside service, function is returning expected response, inside controller, If I execute the return statement separately, using \`Evaluate expression\` of IntelliJ, I see correct response, so I continue the execution and again same error.

Well, At this point, I was questioning my configuration, did I mess up anything there, I don't know, I looked around, took reference from other services, I was 
following what should be followed but I was getting error meanwhile other services were working fine and worst part, I didn't know from where the error was coming. I approached with this problem to my colleague, they mentioned they have seen this same issue before, they suggested to add a configuration for \`ObjectMapper\`, of course, the error must be happening in the serialization layer, logs for that are not shown by default. To see that, I added following lines in the 
\`application.properties\`
\`\`\`
logging.level.org.springframework.web=debug
logging.level.com.fasterxml.jackson.databind=debug
\`\`\`
And indeed, Error was occuring because of a model mismatch. I fixed that model and then the issue was resolved. This incident made me realize how much we take 
for granted different abstractions that frameworks provide, It prompted me to always think in terms of first principle whenever we get stuck and look beyond 
abstractions provided by your framework.

---

Git Worktree

Have you ever had a project, where you were working on a branch, you have some changes which are not committed but then you receive a requirement which needs a new branch from your \`main\`. What would you do in this case?

Before today, I would have done \`git stash\`, switch \`HEAD\` to \`main\` and then create another branch from there and work on the higher priority feature/fix. 
But Today I learned that there exists something like \`git worktree\` and it is such a wonderful command. Essentially it creates a new repo for you from your existing git objects from the branch that you mention, example:
\`\`\`shell
git worktree add -b emergency-fix ../temp master
\`\`\`
Above command will create a new repo in your parent directory with name \`temp\` and switch to \`emergency-fix\` branch and you can simply \`cd\` or (\`pushd\`) into it and start working on your fix, when 
done you can simply commit from the new directory and then switch back to your old directory.

This command legit helps you have multiple context for your project, It extends the concept of branch, I was reading more about it in \`Mastering Git\` and during
my read, I learnt that it has been there for long time and It was shock for me that during my entire college years and now dev years, I didn't see it being 
mentioned much. 
I am modifying my git workflow to include this command and have better separation for concern for different features. Features like this make you realize how much you don't know about some of the tools that you think you might be knowing a lot. Answer is to always \`Stay curious\`.

Workflow that I am switching to, if there's any feature that I need to work on, what I do is
\`\`\`shell
git worktree add -b account_api_fix ../api-fix main 
\`\`\`
\`-b\` creates a new branch, \`../api-fix\` creates a new worktree in the parent directory of current location, \`main\` is for from where it 
should branch the new branch and create the worktree.

After work is done, I simply do
\`\`\`shell
git worktree remove <worktree-name>
\`\`\`
above command removes the worktree from the \`git\` object and also removes the extra created directory.


Also, Would like to mention that when you change your directory, you might have to reinstall your dependencies which you normally ignore, example \`venv\` dir in \`python\` and \`node_modules\` in \`Javascript\`

---- 

## References

- [Mastering Git](https://www.amazon.in/Mastering-Git-Jakub-Narebski/dp/1783553758)
- [Git Worktree documentation](https://git-scm.com/docs/git-worktree)
`,ae=`---
title: My GSoC'24 Journey with eunomia-bpf
date: 2024-07-21
description: Sharing my experience and learnings from Google Summer of Code 2024 with eunomia-bpf
visible: true
tags: gsoc
---

# My GSoC'24 Journey with eunomia-bpf

I'm excited to share my experience as a Google Summer of Code contributor at eunomia-bpf. In this blog post, I'll walk through my journey, the challenges I faced, and what I learned along the way.

## About eunomia-bpf

[eunomia-bpf](https://eunomia.dev/) is an innovative project that brings eBPF technology to userspace. What makes it particularly interesting is that eBPF, traditionally a kernel-space technology, is now accessible in userspace through their runtime implementation.

## My Contribution

During my GSoC period, I worked on [describe your specific project/contribution]. Some key highlights include:

- bpftime can be compiled on macOS system with feature flags 
- Added tests for functionalities that weren't there before 
- Made registers architecture agnostic 

## Technical Challenges

Some of the interesting technical challenges I encountered were:

1. Testing:
 - I didn't have any non-macOS system with me so testing those changes was very difficult, even setting it up with UTM(QEMU) was not that fast. Once changes were done they needed to be synced with the code in my UTM system and then see the feedback
2. No support of libraries like libelf and libbpf on MacOS meant adding these libraries as your own header files

## What I Learned

This experience has taught me a lot about:

- Working with eBPF technology
- Contributing to open source
- Collaborating with a global team

## Future Plans

Moving forward, I plan to:

- Continue contributing to eunomia-bpf
- Explore more aspects of systems programming
- Share my knowledge with the community

## Conclusion

GSoC has been an incredible learning experience. I'm grateful for the opportunity to work with the eunomia-bpf team and contribute to such an innovative project.

Feel free to check out my contributions on [GitHub](https://github.com/eunomia-bpf/bpftime) and reach out if you have any questions about my GSoC experience!
`,ie=`---
title: My GSoC'25 Journey with MariaDB 
date: 2025-09-01
description: Sharing my experience and learnings from Google Summer of Code 2025 with MariaDB
visible: true
tags: gsoc, database
---

# Adding a standalone FRM Parser in MariaDB


## Prologue

MariaDB, is a very popular Relational Database Management System(DBMS). It was forked from MySQL and is currently the 14th Most used database according
to the [DB-Engines](https://db-engines.com/en/ranking). It also participates in Google Summer of Code(GSoC) and has been doing so since [2016](https://www.gsocorganizations.dev/organization/mariadb/). 

I have always wanted to contribute to a database and I have previously got a PR merged in [ClickHouse](https://github.com/ClickHouse/ClickHouse/pull/80228). I also have one open PR in [MariaDB](https://github.com/MariaDB/server/pull/3839).

Before discovering the organization that I wanted to contribute for GSoC, I looked around many databases and projects for my potential organizations
where I could invest time. I reached out to folks in MariaDB Zulip chat, I really liked the reception from folks in the organization.

First challenge was to run \`MariaDB\` locally on my system (Macbook Air M2), I faced some issues and I documented that in a blog [post](https://hp77-creator.github.io/blogs/building-understanding-mariaDB). I shared the same in the Zulip chat and there was some really good discussion on it. [Link to the thread](https://mariadb.zulipchat.com/#narrow/channel/118760-New-Members/topic/Blog.20on.20how.20to.20compile.20MariaDB.20on.20MacOS/with/497845761)

I really had a good impression of MariaDB after this incident and I wanted to start working on some issues for this org as soon as possible. I referred to a talk by one of the 
core contributors to MariaDB on how I can start and it helped me a lot in the journey. [Link to the talk](https://youtu.be/KJtTSVH_aXA?si=nQuyLsTIVkPc1LEI)

I picked up on one of the issues that I discovered on MariaDB's board and raised a PR for the same Then when the projects were announced I focussed on something related to processes and the project of creating a FRM utility parser caught my eye.

I looked on internet on the \`FRM\` file format and what it is. [This documentation](https://dbsake.readthedocs.io/en/latest/appendix/frm_format.html) which I guess was prepared after going through the code in \`MySQL\` or \`MariaDB\` gave me idea about the format.
![format info referenced from dbsake docs](https://res.cloudinary.com/ddq6sqvno/image/upload/v1758413755/frm-format_lsrcoo.png)

Anyway, only after I did my own comprehension of logic of \`.frm\` files and how they were
being used in \`MariaDB\` did I discover that \`frm\` is actually pronounced as 'form' and these 'form' files are basically what \`server\` creates whenever you do the following from a client:

\`\`\`sql
MariaDB[debugdb] > CREATE TABLE(id INT, name VARCHAR(10));
\`\`\`

\`server\` will create a \`.frm\` file in the data directory of your server. That's cool and everything but there are instances that some user may want to
recover some DDL commands which they were not able to backup properly. Currently, a tool called \`mysqlfrm\` exists but it has limitations, those are highlighted in [this](https://jira.mariadb.org/browse/MDEV-18827). I will note down those here as part of problem statement.

## Problem statement

Develop a FRM file parser which does not need to connect to a server and is able to print DDL statement for the Database Administrators. Currently existing tools work well but they will be difficult to maintain as many tools like [dbsake](https://github.com/abg/dbsake) and [go-frm-parser](https://github.com/zing22845/go-frm-parser) parse from the specification that they took out from code, there are some engines which create \`frm\` file bit differently(\`ARCHIVE\` engine is one such example).
So, It is really important to create a tool which is using similar methods that are being used by \`MariaDB\` server.


## Initial approach

I reached out to the org with an approach that we can create one common library something like \`libfrm\` which will be then used by both \`server\` and the new utility tool.
![initial approach](https://res.cloudinary.com/ddq6sqvno/image/upload/v1758413754/initial-approach_kzlx8m.png)
I had gone through jira comments mentioned on the raised [issue](https://jira.mariadb.org/browse/MDEV-4637). In the comments, Sergei Golubchik describes how we can simply replace the data structures with \`printf\` and we can have a simple parser. I had thought of the similar approach. After my conversation with my mentors, Nikita Malyavin and Oleksandr Byelkin, we made this approach concrete, My first task was to create a separate utility which simply compiles the \`init_from_binary_frm_image\` and works. 

## Coding phase

Adding the \`init_from_binary_frm_image\` was a very simple task, I had directly linked it with \`libsql\` and other libraries that are used to build the server.
Trying to make it work was the real challenge, In initial days of my attempts, I used to compile the whole server and then run my tool, I had named it \`frm-parser\`. 
Real challenge was resolving all the different errors that were now coming because linker was now getting duplicates from linked libraries and headers that are used.

### Learnings

MariaDB uses threads for supporting concurrency and to implement that there are various structures, one such element is \`THD\` or Thread descriptor
\`THD\` (Thread Descriptor) is a class for every thread that is created. 
It has lot of fields which are helpful and required for every request that comes
from a client into request. Nikita gave me an overview of all the changes and related file details:
![intro-kt](https://res.cloudinary.com/ddq6sqvno/image/upload/v1758413755/mentor-kt_itt7xe.png)

First challenge that I faced was creating a proper \`THD\` for the tool. Directly declaring it in the tool was leading to \`forward-declaration\` errors. So I had a 
discussion with my mentors on this and we decided we will use a small version of THD.
Well it seemed like a good idea at the time but as time progressed, with every iteration and run, it was clear that simply creating a small version of \`THD\` class
with minimal fields will not work, as the memory layout and variables that are 
expected by \`init_from_binary_frm_image\` from \`THD\` are too many. Nikita suggested to use the constructor which is available in \`sql_class.h\` for \`THD\`.
I went with that and it seemed to have worked. I have mentioned \`init_from_binary_frm_image\` too many times but have not really told what it does.

\`init_from_binary_frm_image\`

From the code
> populates TABLE_SHARE from the table description in the binary frm image.
> if 'write' is true, this frm image is also written into a corresponding frm file
> that serves as a persistent metadata cache to avoid discovering the table over
> and over again

As I mentioned in the \`Prologue\`, It is called whenever user does something like
following from client:
\`CREATE TABLE simple(id INT, name VARCHAR(255));\`

in server side:
\`\`\`
pfs_spawn_thread (pfs.cc) --> handle_one_connection (sql_connect.cc) -->
do_handle_one_connection (sql_connect.cc) --> do_command (sql_parse.cc) -->
dispatch_command(command=COM_QUERY, ..., packet="CREATE TABLE simple(id INT, name VARCHAR(255))) (sql_parse.cc) -->
mysql_parse(thd, rawbuf="CREATE TABLE...") (sql_parse.cc) --> mysql_execute_command (sql_parse.cc) --> Sql_cmd_create_table_like::execute (sql_table.cc) -->
mysql_create_table (sql_table.cc) --> mysql_create_table_no_lock (sql_table.cc) -->
create_table_impl (sql_table.cc) --> ha_create_table (handler.cc) -->
TABLE_SHARE::init_from_binary_frm_image (table.cc)

\`\`\`

So you can see there are lot of functions that a packet(DDL Query) hops before getting saved in
an \`.frm\` file.
During the introductory call, Nikita had told about the interaction and mentioned the importance of the \`handlerton\`
> \`handlerton\` is a singleton structure - one instance per storage engine
> to provide access to storage engine functionality that works on the 
> "global" level (unlike handler class that works on a per-table basis) 

I read more on this in \`Understanding MySQL internals\` book and learnt that handler is an interface between storage engines and query optimizer. Each storage
engines implement their own handler by inheriting from the \`handler\` i.e why 
all handlers are written as \`ha_blackhole\`, \`ha_archive\`, \`ha_connect\` and many more.

excerpt from the book
> The interface is implemented through an abstract class named handler, which provides
> methods for basic operations such as opening and closing a table, sequentially 
> scanning through the records, retrieving records based on the value of a key,
> storing a record, and deleting a record

This is all good but I am creating a standalone utility, why should I care for these structures?? Turns out
to use server functions you need server environment available and to make tool
work, I had to create initialization for following subsystems of the server:
\`\`\`
character sets
thread environment
global system variables
item initialization
\`\`\`

Tool needed character set because we are not just reading the frm files, we are
also printing them and to do that we are using \`open_table_from_share\` as the name
suggests this method, opens a table which is present in a \`TABLE_SHARE\` object.

Once table is opened, we use the \`show_create_table\` function to print the DDL query
\`show_create_table\` output is equivalent to running the following query in the 
client of your MariaDB instance:
\`\`\`
SHOW CREATE TABLE testdb;
\`\`\`
We wanted to initialize the tool without initializing the whole server subsystems, so I mocked a lot of functions where were there in our
functions but were not required or which were required to run but internally they were coupled with some other server functions, so I mocked 
all of those and created a \`frm_mocks.cc\` file. 

Even after mocks, parsing was not working properly because of some issues with \`handlerton\`, Nikita suggested one approach where he used
\`ha_blackhole\` and shared the patch for the same. I applied the patch, It fixed some functions but still there were issues in \`ha_default_handlerton\`
and \`ha_lock_engine\`. \`blackhole\` was a good alternative but it was not fully compatible with our use case. I referenced from the file 
and created a mock handler for our usecase and called it \`Frm_Mock_Handler\` inheriting from \`handler\` class and overriding all the functions
which were needed by our tool. 

Post this addition, Tool was working fine but it was crashing with segfault as I was using \`delete thd\` to destruct the thread object. In the
destructor there were lot of \`dereferencing\` and \`deletion\` of objects which I hadn't initialized when I did \`new THD(0, false)\`. In server
context, all the other members of \`THD\` are initialized and used properly but for our use-case we just wanted a Thread object to make our
function work. 
To fix this dereferencing and removing this destruction of objects, I am not deleting any object atm :) I know this can cause memory leak and stuff.
But \`mariadb-frm\` is a \`standalone\` utility and it parses one files at a time, so process starts and ends after processing one file, If we are 
leaking or not deleting any objects, OS will take care of that for us. \`¯\\_(ツ)_/¯\`


After adding the utility, I also had to add tests to verify if its working properly for different types of \`DDL\` commands, I created a
test which could be run by \`mtr\` (mariadb's test runner), I had to change that as well, It's a \`perl\` script, so there I had to 
mention which util will execute the frm file \`command\` 
During the review phase, it was decided, tool will be called \`mariadb-frm\` , So the command to run it on any frm file will look like
following:
\`\`\`
$MARIADB_FRM $MYSQL_TEST_DIR/std_data/frm/table_simple.frm
\`\`\`
where \`MARIADB_FRM\` is the path to the executable.

Making the CI job pass gave me lot of learning on the different CMake commands and their equivalents. In the \`*nix\` systems, we can use
following flags:
\`\`\`
--allow-multiple-definition, -ffunction-sections, --gc-sections
\`\`\`
These flags were suggested to me by Nikita when I was facing a lot of linker issues, Refer this [doc](https://docs.google.com/document/d/1JER0O5jXR6sCzZIPhMILd813tt-AbqRSnbchmumbgnU/edit?tab=t.0) for detailed explanation for each flag. Crux is that they remove those flags which
are not being used through a \`dead code elimination\` or \`garbage collection of sections\` 
These flags helped get over the linker issues and made tool work but now I needed something equivalent for \`MacOS\` \`AppleClang\` and \`ld\` linker.
I came across \`-multiply-defined\` but turns out it is obsolete, I looked around the \`man\` page of \`ld\` and scoured and asked \`ChatGPT\` for
some flags equivalent to it, but I found none for linking. I tried variants like:
\`\`\`
SET_TARGET_PROPERTIES(mariadb-frm PROPERTIES
    LINK_FLAGS "-Wl,-w, -Wl,-no_pie, -Wl,-dead_strip"
)
\`\`\`
Strangest thing was that the whole tool and every test was passing on my system with same \`compiler\` and \`linker\` config as was used in CI but
it was failing in cloud for some reason.
![meme](https://res.cloudinary.com/ddq6sqvno/image/upload/v1758413756/works-my-system_opqgxo.png)
I checked my install script that I was using to run the tool locally, I observed one flag which I was using but it was not part of \`CMakeLists.txt\`
and that was \`-fno-common\`, I thought let's also try this, so I did and it worked.
Turns out that when we use \`-fno-common\` the compiler will create each uninitialized global variables as a separate definition and \`-dead_strip\`
removes any unused code section. 

I also learned a lot things related to C++, for example this initialization method - \`Placement new\`:
\`\`\`
new(thd->mem_root) Frm_parse_item
\`\`\`
Above syntax basically creates a new object in the provided location where in when you simply use \`new Frm_parse_item\` object will be created in
heap wherever program gets free memory. [Reference](https://en.cppreference.com/w/cpp/language/new.html)










## Epilogue

Like how famously Kobe Bryant said:
![kobe-motivation](https://res.cloudinary.com/ddq6sqvno/image/upload/v1758413755/kobe_ovyb6r.png)
> Job's not finished. Job Finished? I don't think so.

Similarily the work here is not done, it's just the start, there are so many more features that can be incorporated in this tool, the initial idea of creating a separate
library can be flirted with. Adding a \`--sql\` option which outputs the DDL command in a \`.sql\` file. Fixing the error handling and so much more.
I feel the more people use it, the better it will get. That is why I am tagging it the \`v0.1\`. It needs a lot of iterations to get to \`v1.0\`.


## Acknowledgements
I am really grateful to Monty Widenius and Anna Widenius for giving folks like us this wonderful opportunity of contributing to a database like MariaDB.
I would like to thank Sergei Golubchik for his insights during the proposal phase and giving me the opportunity to work on this. I am really thankful to my mentors Nikita Malyavin and Oleksandr Byelkin for their constant guidance and support, I learnt a lot from our interactions and I hope to continue this. 



## TL;DR

\`mariadb-frm\` is a standalone utility that is created as part of this GSoC, It has following features:
- Parse FRM files
- Parse FRM files created in Engines like ARCHIVE, MEMORY, MyISAM, INNODB, CSV, ARIA
- Parse FRM files with default expressions like \`default(val)\`
- Parse FRM files that contain mathematical expressions like \`1 * 2 * 3\` 
- Parse FRM files containing sequences (exception are \`frm\` files of DDL expressions like \`CREATE SEQUENCE ...\`) 
- Parse FRM files for some plugin functions like JSON (exception: INET and complex geometric functions are not yet supported) 
- Provides a \`--debug\` option to stack trace in case of failures
- uses C++20 features

Features that can be supported in coming version of the tool
- Parse FRM files with Virtual columns
- Parse FRM files with Plugin functions of INET6 & JSON and other such plugins


PR [Link](https://github.com/MariaDB/server/pull/4094)

`,se=`---
title: Index of interesting java bits
date: 2026-03-13
description: One liners or links to posts on some interesting facts of Java 
visible: true
tags: technical-writing
---

1. Java Optional
We misuse it a lot and I have noted some rules which were shared by Stuart Marks from his yt video. [Stuart Marks yt video](https://youtu.be/Ej0sss6cq14?si=_ow_LeA3aznQyCnE)

2. Can't use null in collections
If you do \`.contains(null)\` on some \`Collection\` It will throw a NPE. This is totally opposite to how
those work in \`guava\` libraries. [Collections which allow null](https://stackoverflow.com/a/62820956/7116645), [Guava author's answer](https://stackoverflow.com/a/67956082/7116645)`,re=`---
title: India FOSS'25 - A weekend into learning
date: 2025-09-21
description: India FOSS is an annual conference where hackers from around India come and share their learnings 
visible: true
tags: technical-writing
---



> Disclaimer:
>
>I don't claim everything mentioned here will be correct or how the original speaker intended those to be.
>This is supposed to be a log of my experience at
>the conference. For exact details and info you can visit: https://fossunited.org/dashboard/schedule/indiafoss/2025
>
>For Videos of the conference: https://youtube.com/playlist?list=PLOGilj110olxij6kbNUlRdd3Ez8bWczny&si=hQ04NrjBhxT1IjDJ


# Day 1

We visited the location for the conference which was at NIMHANS convention center

I attended the Compilers and systems track which was organized in Devroom-2 

Lineup of talk was awesome, I had planned to sit through all the talks for this track which were planned till lunch. Post lunch
schedule was not decided

*First* talk was on Creating CLI tools in Go, It was a nice talk which told about different practices that we can use to make our
CLI better for our users

*Second* talk was on Cache eviction strategies, I learnt a lot about different methods, I only knew couple of them like FIFO, LRU, LFU
but Talk had a lot more like LFRU, Segmented LRU, Second Chance(or Clock) 
And at the end again FIFO but with lazy eviction and promotion, so it was all a circle, we started with FIFO and ended with FIFO
Speaker also mentioned that it is still a very actively researched topic and we all know that Cache invalidation is one of the 
hardest problem of the Computer Science

*Third* talk was on Packaging GPU packages for Debian ecosystem, This talk was given by Spaarsh, he had titled it \`Packaging: pain\` 
I really liked how he touched upon different components of Debian packages, which consist of Source files and a \`debian\` directory
He touched upon different GPU terms, I was aware of linking issues and packaging in CPU, it was new to learn that this issue is more
severe in GPU ecosystem, he shared his experience of packaging some library for rocxm (AMD's alternative to CuDA)

*Fourth* talk was on Wasm titled \`Your Next server might be browser\`, Speaker shared his project \`wasm-run\` which is like a \`node\` for
\`wasm\` ecosystem. I was really fascinated to see an alpine linux distro running in a browser, a freaking browser. This wasm thing is 
so under-used at this moment and this talk has excited me to look more around it. I will (hopefully)contribute something in this space

*Fifth* talk was titled \`Building a software language\`, here Speaker talked about his journey of creating a new language
which he named \`ASL\` (A Software Language), He compared it with different languages like Rust, Go
and their shortcomings.

*Sixth* talk was on \`ld\`, Speaker showed how you can link a C Program with a Python program which is then called by a Rust program,
He showed live demonstration by creating a pokemon-art generator, It was really awesome to see how powerful \`ld\` is, how your shared
libraries can be linked over different languages


*Seventh* talk was on \`JNI: Java native interface\`, this was really new to me, I had never heard of this before, You can use C library functions in your Java code thanks to this JNI, She also showed the new API which is part of Java 21 called FFM(Foreign Function and Memory), FFM really reduces a lot of effort for this interaction, earlier you had to change your library to adapt it to be called by a 
Java program but with FFM, your library can be how it is and you can use it in your Java, I really liked this and it has excited me to
explore this more.

I was also excited to know that there will be an Innovation in Compiler Technology conference on 27th-28th Sept in IISc, I registered for it instantly :) 
Looking forward to more talks like these

Then we went for lunch, I had pleasure of being in company of some really awesome folks from Thoughtworks, Akamai, fly.io, Jupiter. It was so exciting to learn about the work that they are doing at their respective companies. 

Post lunch, I attended a Panel discussion consisting of Chad Whitacre(Head of OSS, Sentry), Kailash Nadh(CTO of Zerodha), Monica(COO of Frappe), Panel was around sustainability of OSS and health of ecosystem in India and different initiatives that their respective
companies are taking to make OSS sustainable, some nice points were discussed.

I stayed in the same auditorium and next talk was on open source UPI app called \`librefin\`, Nemo was giving this talk with <> 
they spoke on how they are reverse engineering UPI to create something open, It was exciting to see how they are doing it,
They have also been able to do this thanks to 52(1)(ab) clause of Copyright infringement act, and this has also inspired them to
name their company 52-labs, 

After this, there was a talk on \`How's Javascript\` given by Ujjawal kumar, he showed how different features are added in JS ecosystem, 
He is one of the members of the TC39 committe which decides on new features for JS. 

This was the last talk that I attended and then I went out to network, I saw KC Sivaramakrishnan from IIT-Madras, who is also really active on Socials talking about OCaML, It was nice to learn that he is one of the speakers at ICT IISc. I had a chat with him, he 
mentioned about his startup and how they are deploying application on satellite, not your typical servers. It was so awesome to know
something like this being done in our Country.

Post this I got to talk with Ujjawal, I had discussion with him on JS and his work on JS engines, He shared how different vendors are really tackling performance for their engines, learnt a bit about Igalia.

I was also able to meet Kailash Nadh with my friends, I asked him questions on Databases, AI and his view on languages, It was a nice experience.
![Proof that I met Kailash XD](https://res.cloudinary.com/ddq6sqvno/image/upload/v1758770193/WhatsApp_Image_2025-09-21_at_20.00.16_ygosx5.jpg)
I also met Nemo and it was so refreshing to see folk like them in India, who are just hacking for the fun of it.
Seeing such wonderful people around me in this space just made me grateful for being in a city like Bengaluru and how fortunate I am to see them. It is inspiring and it makes you work towards your goal, so that you can inspire a new generation like how they are inspiring us.

Really wonderful session.

# Day 2

First talk that I attended today was by Hridesh and it was around contributing to Linux Kernel
He told about his journey how he joined the LFX mentorship for Linux kernel program and worked
around fixing some bugs that he saw in his laptop. I really liked the attitude that he brought
that curious mind to figure out what is wrong and then fixing it by sending the Patch to the Linux
Kernel source system. It was really cool to see someone doing what I wished I should have done as well XD. 

Second talk was on Ente's end to end video streaming platform, I learnt how streaming really works, so
there are two things, we have streaming data and playlist data(\`.m3u8\` format). Ente's providing end-to-end encrypted solution, so they encrypt the data before sending it to their server to store it.
Later on whenever client requests for those videos, they send the videos and that's decrypted at the
client side. They use AES encryption to encrypt/decrypt their data. 

Third talk was by \`wraft\` co-founder where he talked about \`wraft\` which is an open-source documentation
lifecycle management platform. Learnt that it is written in \`elixir\`. It was nice talk on how they
solved a problem that many companies face when they hire new people, there are many documents that
are generated and circulated for signing and everything but there isn't any one platform which stitches all different apps into one. \`wraft\` bridges this gap and resolves this problem.

Fourth talk was on \`Bootable containers\` and how you can now use containers as distro image for your system. Speaker mentioned about their effort and creating \`bluefin-lts\`

Fifth talk was on \`logchef\` an UI created to query logs being stored in \`Clickhouse\` at \`Zerodha\`. 
Speaker admitted that Grafana can also be used if provided RBAC auth support, to manage their usecase
for audit and security purpose they created this tool.

Post this, I went on lunch and networked with different people present in the conference. It was nice
meeting new people and talking about system and their companies and jobs.

I also attended some parts of Kailash Nadh's talk where he was showcasing \`huml\`, a new markup language which is oriented more towards human readability. It is a very opiniated language and it is 
still growing phase. You can check it out at \`huml.io\`

I went on to attend \`Sanchari-Kathegaara: Community Mesh Networks with Tribal Settlements in Karnataka\` talk, Speaker told us about their efforts connecting remote villages of Karnataka and their
challenges. It was so cool to see people doing efforts like this, They connected a network between different sections of the same village and hosted some open source program. This network was also source
for knowledge sharing about medicinal-practices, and other educational stuff. 

After this, I attended the talk on \`Proxmox\`, I hadn't heard of it before this conference but from the
audience, I got to know it's a really popular tool in this virtualization space. It uses \`Qemu\` and in demo,
Speaker showed how they are using Proxmox to manage their workstations including one workstation where they have setup Editing software and even GPUs.

Then I went out and had some knowledge gathering at the \`Zeiss\` booth, where I learnt about different
open source software that \`Zeiss\` uses, interesting was \`Conan\`, a C++ package manager and besides that
there were many more, you can maybe find that on their website.

Last talk that I attended was on \`Flavours of Zig language\`, Speaker demonstrated their journey of creating
a GPU library called \`cudaz\`, \`comptime\` was mentioned and how it helps improve developer experience.


It was one of the best conference that I have visited till date in terms of talks, meeting new people,
filling up my to-do list for stuff that I should check out/contribute to.

Really grateful to IndiaFOSS for organizing such a wonderful event. 

`,le=`---
title: Fixing a MacOS script issue in ClickHouse while installing it 
date: 2025-05-13
description: how a OS library update can break your DB 
visible: true
tags: database, clickhouse
---

So, Yesterday I was installing clickhouse from source on my system(macbook air M2), I am glad that \`Clickhouse\` has a very good
documentation on their site for this purpose.
I referred to it but I was facing an issue whenever I was doing
\`\`\`
cmake --build build
\`\`\`
Error was something that \`strchrnul\` is redefined, previously it was defined in \`MacOSX15.4\` system libraries and then it was again 
defined in some postgres header file, I checked github to find out if there is any open issue on this. I found one issue but it was closed:
https://github.com/ClickHouse/ClickHouse/issues/78804

In the issue comments it was mentioned that clang version is not supported, maybe because the author had specifically mentioned 
\`clang 17.0.0\` and \`Clickhouse\` only works on \`clang 19\` and that too non-apple one.
Our errors were similar though, so that prompted me to look up more on this issue and I got to know from a LLM that there is
a issue discovered in Postgres on this: 
https://www.postgresql.org/message-id/flat/407464.1743535559%40sss.pgh.pa.us#277a94029172f7d3de0048d46474ebf0

I checked the \`cmake\` file for \`Postgres\` and there was already a check regarding this. I wondered why then my build was failing.

I ran the command which was checking the version for my system, it was \`xcrun --sdk macosx --show-sdk-version\`. This command was returning me \`15.2\` but I checked in my error logs, library version which was being used was \`15.4\`. 

Because \`xcrun\` was returning a lower version, the cmake check was failing and \`strchrnul\` was also included, it wouldn't have failed
if we were getting \`15.4\`. 

I changed the way version was checked and re-ran the build commands, voila it worked.

I submitted my PR: https://github.com/ClickHouse/ClickHouse/pull/80228/files

It was interesting to know that how much an OS can change the stability of a system. MacOSX didn't come with their own \`strchrnul\` but in latest versions they are defining a constant for that.

Postgres had it declared when they were creating their software and now their changes were breaking. It was a nice reminder that unless you own everything in the stack, you can't be sure when and where your software can break.

Post this merge, it was easy to set up my system for Clickhouse, To run the database locally, we
just need to run the following commands, if you have recently taken a pull then you also need to 
update the submodules and then run these commands. These are taken from official [docs](https://clickhouse.com/docs/development/build-osx)

\`\`\`shell
export PATH=$(brew --prefix llvm)/bin:$PATH
cmake -S . -B build && cmake --build build
\`\`\`

if you have recently updated the git submodules, then you also need to do this:
\`\`\`
git submodule update --init --recursive
\`\`\`

`,he="---\ntitle: IntelliJ IDEA shortcuts\ndate: 2025-09-23\ndescription: Some cool shortcuts that I have learnt and am learning\nvisible: true\ntags: tips, technical-writing\n---\n\nIntelliJ is one of my favorite IDE's for Java. I work in a company where most of our codebase is in Java for Backend. We use\nIntelliJ as our IDE. It is really powerful and has some awesome shortcuts that I think one can add in their arsenal, below I am \nsharing couple of which I like a lot\n\n- `Shift + Shift` for Search Anywhere feature. This allows you to search anything in your project, be it in text, code or anywhere\n- `Cmd + Shift + A` for `Find Action`. If you want to do some Action like `Run Test`, `Open Terminal` or any other refactoring task, this command is handy\n- `Cmd + E` for checking out the `Recent Files` and accessing them without going over the project window\n- `Cmd + Shift + E` for switching between different locations of your `Recent Files`\n- `Ctrl + Tab` for directly switching between different files\n\nI like `Vim` keybindings so I have enabled that for my IDE and I navigate java files using that, I really like the comfort of home row key navigation.\n\nYou can also use `Zen Mode` by pressing 'Ctrl + \\`' and then Selecting `5. View Mode` and selecting `Zen Mode` out of it.\n\nWhen you are in Zen Mode, you can use all the above shortcut to search for things without distraction and have things at your fingertip.\n",de=`---
title: KubeCon + CloudNativeCon 2024, New Delhi 
date: 2024-12-10
description: Learnings from the first KubeCon in India 
visible: false
---

## Introduction

Kubecon is a conference conducted by Cloud Native Foundation

## What to expect

I'll be writing about:
- Software Development
- Web Technologies
- System Design
- Best Practices
- Personal Projects
- Technical Tutorials

## Why I started this blog

Writing is a great way to:
1. Solidify understanding
2. Share knowledge with others
3. Document learnings for future reference
4. Contribute to the developer community

Stay tuned for more posts!

## Technical Details

This blog is built with:
- SvelteKit for the framework
- Markdown for content
- TailwindCSS for styling
- Hosted on GitHub Pages

Feel free to check out the source code on my GitHub!
`,ce=`---
title: Notes on Competitive Programming
date: 2026-03-14
description: Things I found interesting while solving questions on codeforces 
visible: true
tags: technical-writing
---

1. If you want to know if a number is a power of \`2\`, just do \`(number) & (number-1) == 0\`, if 
this is true then that number is power of 2.

2. Sometimes, you might feel very overwhelmed with different number of ifs for a problem, try to
think more in those cases, think if you can leverage the constraints and generate all possible
formations and compare. An example of this advice is following [problem](https://codeforces.com/contest/479/problem/A) and [solution](https://codeforces.com/contest/479/submission/366622779).


`,ue=`---
title: Open Source Summit'26 at Mumbai
date: 2026-06-21
description: Report of talks and interactions I had in Mumbai Open Source Summit by LFX
tags: technical-writing, conference
visible: true
---

## Introduction

Opensource Summit is a conference conducted by Linux Foundation. I was really excited for this version because Linus Torvalds and
Greg KH were going to give keynotes and I didn't want to miss this opportunity. I booked tickets for the conference only a week earlier
when I got to know of their arrival in email.

I was really stoked to see Linus Torvalds and Greg. I hoped to also get a click with them if there was any chance of interaction. I reached
location from Bandra Terminus Station. Conference was being held at Jio World Convention Center.

## Day 1

Day started with registration where we were given our badges and T-Shirt. I took those and just wandered in hall looking around and soaking in
the vastness of India's open source community. I was not able to recognize anyone, this only proved how many different people are there that despite being active in communities in Bengaluru, I still wasn't able to see a recognizable face.
I saw Greg KH moving from keynote hall to outside and it fel so surreal, I became fan of Greg KH ever since I saw his talk on Google talks about Kernel development and then I had recently also watched his podcast on Pragmatic Programmer. I was really excited for the upcoming sessions.

### Keynote: From Consumption to Global Leadership by Arpit

In this keynote, Speaker mentioned the growth of Linux Foundation in India and how India is embracing open source with open arms. Some interesting bits from this talk that I noted was that LFX is now also creating section for AI, they have set up Agentic AI foundation. Arpit mentioned
about Goose and Tokenomics.
He mentioned the five layers of AI -- Hardware Infrastructure --> Software Infrastructure --> Intelligence --> Agentic AI --> End user Application & Verticals.
He then went in deep on the Layer-4 Agentic AI, here he mentioned, projects like [agentgateway](https://github.com/agentgateway/agentgateway) which is a Governance and control layer then we have AGENTS.md which is responsible for agentic runtime, I already mentioned [Goose](https://goose-docs.ai/) before which is like a AI agent for development.
He also mentioned something about OCUDU, I couldn't understand much about it and so probably can check it out later but it was something in telecom industry. Then there was a mention of India's growth in LF Decentralized Trust projects.


[Slides](https://hosted-files.sched.co/ossindia2026/0d/Arpit%20OSS%20Keynote%20-%20LF%20India%20June%202026%20FINAL.pdf)


### Keynote: Open source Runway


![Policies for agentic AI](https://res.cloudinary.com/ddq6sqvno/image/upload/v1782678589/WhatsApp_Image_2026-06-29_at_01.57.46_2_hewmwm.jpg)

This talk took us through the journey of AI from conversational bots to autonomous agents. Talk was centered around how we can reach this destination.
I learnt about Microsoft's current status on Agentic AI. Todd Mladenov also mentioned about the requirements of an agentic AI workflow which are
- Scale
- Security
- Cost-efficiency
I was also surprised when Todd mentioned that Linux is the OS of the internet. I am well aware that it is the case but seeing this admission
from a Microsoft spoke-person was something I hadn't heard before. I googled and saw that it has been quite sometime that Microsoft fully
embraced Linux and is now contributing back to it.
I learnt that Agents are also topology sensitive. I have to read more on it. I will probably write something if I learn anything interesting.
Agent runtime requires dynamic resource allocation.
Microsoft has also created something called as Agent governance toolkit ([link]( https://github.com/microsoft/agent-governance-toolkit)).
They have also created something called as Agent reference stack for k8s (KARS)


[Slides](https://hosted-files.sched.co/ossindia2026/9f/2.%20Toddy%20Mladenov.pdf)

### Keynote: Conversation between Linus Torvalds and Dirk Hohndel

Crowd gave a standing ovation to Linus and some even whistled in awe of seeing a living legend in front of their eyes. I was so happy seeing him on stage. I just wanted to save this moment and I hoped to reach atleast a 1 % of his level, such is his greatness.
Both sat on their respective seats on stage and then Dirk began asking him some set of questions.
Linus also told us why this format he prefers, he said that he is too lazy to prepare some talk in advance and said that it is best form of
talk that he can give, in this manner crowd can also listen to his views without him having to worry a lot about what to say. Questions are
not shown to Linus before so whatever he says is said on the spot.

I learnt that Linux 7.x version is launched. Interesting thing was learning that it has NTFS support and there has been many removals as well mostly of things which are not maintained or used rapidly.
x486 is one of those things.

Arpit also mentioned that Linus had just flew in to do the session and then he left back.

### Keynote Panel: Open source innovation powering India's Digital Public Infrastructure

This was a really interesting panel, CEO of DigiYatra, Network for Humanity were present, I learnt in this panel questions that DigiYatra uses
blockchain for their operations. So, in Arpit's keynote there was a mention of growing use of LF's Decentralized project in India, DigiYatra is one of those users
Also got to learn how they are going to enable DigiYatra globally, they have done some PoC and everyone's excited
to see it. It will use Passport to create a profile unlike Aadhaar which is just for Indian citizens. I found it interesting like a technology
which will be global and India is driving this innovation. I really liked how their overcame the risk of data security by simply putting the
onus on clients and leveraging blockchain technology. It was really interesting.

### Lunch

In lunch, I met some interesting folks, I met a guy who had written his own runtime for wasm in Java. I met a developer who was a maintainer in linux, she had pushed her own drivers and was working for some OS company now. I met some college students who were exploring the intersection of Electronics and AI.
I also met a developer who has open sourced his analytics application for Google Forms which works even if user hasn't submitted answers.
It was so cool meeting these people. I also learnt about LinBit, about how the developer's code was added in kernel by Linus Torvalds
even though the project was started as a college student project.

### Hey yocto, build me a custom embedded Linux

This was so interesting session, I had seen Kaiwan Billimoria's name on books of Linux Kernel development but seeing him in person and
him explaining about how we can use Yocto to do Linux development for embedded systems was really interesting.

Yocto is SI unit which means 10^-24 which is a very clever way to say it is built for small embedded systems.
Kaiwan mentioned to always use LTS versions whenever using any versions.

Every linux image should have following things:
- a bootloader image
- a kernel image
- device tree blob (DTB) image -- these are super common in embedded
- root filesystem(rootfs) image

yocto builds packages which are then extracted to make bootable images.


[Slides](https://hosted-files.sched.co/ossindia2026/c5/Hey%20Yocto%2C%20build%20me%20a%20custom%20embedded%20Linux%21%20Er%2C%20no%20-%20OSS%20Mumbai%20June2026.pdf)


### DTS 101: From roots to Trees

This was a really interesting session, like I had heard of DTS but never quite understood them, I remember there was one session in Kubecon'24 in Delhi where I just noted things but didn't quite understand
much. I was glad to participate in this session was able to understand the terminologies around DTS, what is their need and when they should be really added. It was really informative for me.

It is a data format to deescribe the non-discoverable hardware.
It is used by software like linux kernel or u-boot to understand the hardware it is running on.
ACPI based systems use ACPI tables for that
Devicetree bindings(DTB) - rules how DTS should be constructed and documenting the ABI

DT Binding define the ABI - it is a contract between the software ( Linux Kernel) & DTS(Device Tree Source)

you should only put hardware info in DTS
properties represent observable hardware characteristics or board wiring


[Slides](https://hosted-files.sched.co/ossindia2026/c6/DTS%20101%20From%20Roots%20to%20Trees%2C%20aka%20Devicetree%20for%20Beginners%20-%20Krzysztof%20Kozlowski%2C%20Qualcomm%20-%20OSS%20India%202026.pdf)


### Open Source is not the same Anymore

Session about recent changes in open source world where AI has contributd so much slop to codebases that many OS projects have disabled them for good. Also they talked about supply chain attacks that
are done by some danger actors.

### Ask the expert with Greg Kroah-Hartman

![Greg-KH in discussion](https://res.cloudinary.com/ddq6sqvno/image/upload/v1782678589/WhatsApp_Image_2026-06-29_at_01.57.46_kmqgke.jpg)

This was a roundtable discussion, where attendees had just surrounded Greg KH and asking questions to him. Question ranged from asking him about the increased use of AI for finding bugs in kernel.
Some people were raising questions of memory subsystems but Greg politely told them he is not aware of the intricacies of that ecosystem. There were also questions around his day to day, what tools
does he use, it was awesome to learn that he uses VIm as his daily driver editor and when asked about the distro that he uses, he mentioned, there are lot of them, He uses distros like Arch, Fedora
. He also talked about First person circle as another form of security which they are exploring.
There were also questions about his favorite programming language and he mentioned C, since he has been programming in it for most of his career. He also recommended others to try Rust as he was also
learning it. He told that he discovered joy of programming once again by learning to write programs in Rust.

### Guide to become Linux kernel maintainer

This session was again taken by Krystoff, He talked about how one should aim for maintainer role in Kernel. You need to be contributing for some time and then start with giving reviews to the
patch which come on the mailing list, you need to get trust from the maintainer which you can only build by doing contributions. You need to then nominate yourself and it is a job where in
you have to constantly keep reviewing changes that are sent to you and maintain your system. Becoming a maintainer is the easy part but staying a maintainer and maintaining is the real challenge.


[Slides](https://hosted-files.sched.co/ossindia2026/96/Guide%20to%20Becoming%20a%20Linux%20Kernel%20Maintainer%20-%20Krzysztof%20Kozlowski%2C%20Qualcomm%20-%20OSS%20India%202026.pdf)

### Recipes and Runtimes: Making sense of containers

This was a really good session on how to optimize container images and what are the latest technologies that are being used in the world at the moment. I learnt a lot from this. I even checked out
slides later on noted pointers on exploring more of some techs which the speaker mentioned.


[Slides](https://hosted-files.sched.co/ossindia2026/d0/Making%20Sense%20Of%20Containers%20in%202026.pdf)



## Day 2

### Keynote on Valkey

![Valkey](https://res.cloudinary.com/ddq6sqvno/image/upload/v1782678588/WhatsApp_Image_2026-06-29_at_01.57.45_1_fmncbw.jpg)

I already knew about Valkey since Redis had changed its license to a business friendly license over open source one, Open source community had forked it and created something
called as Valkey. It was a joint effort by major coporations like Amazon, Google and others. I learnt from this talk some best practices of where one should be using
Valkey. I learnt that Valkey has introduced something called as semantic search.
Speaker also told about some of the best practices of where one can use Valkey.


### Keynote Open by design

This was a talk given by IBM field CTO. Speaker mentioned how IBM loves Open source and what innovation they are doing in space of AI.
This talk was an intro to AI Risk Atlas which is being developed by IBM. I read about it, seems like they are creating an ontology for
trust in AI space.
"Open source is powering AI acceleration but trust gap is widening"
Trusted AI = Responsible + Reliant + Transparent
Goal of AI Risk Atlas is to embed trust in each lifecycle of, be it from Data --> Models --> Training --> Deployment --> Monitoring --> Governance


[Slides](https://hosted-files.sched.co/ossindia2026/60/5.%20Geeta%20Gurnani.pdf)



### Rust and Linux, Keynote by Greg KH

Greg KH was also given a standing ovation for his contribution to Linux Kernel. He spoke about Rust and how it can help in making kernel more secure.
He gave examples of some bugs where resources were not freed in some error conditions, some of those type of bugs stayed in kernel for more than 20 years.
He told that Rust will make identifying these bugs easy. It will also force them to document their APIs in a manner which is safe and secure.
And continuing on his yesterday's statement he did say that learning Rust is fun and we all should do it.



[Slides](https://hosted-files.sched.co/ossindia2026/c2/6.%20Greg%20Kroah-Hartman.pdf)

### Breaking Valkey on Purpose

This was a fun session. I saw speaker break valkey's consensus behaviour and interesting part was seeing how she was able to replicate the exact behaviour
So, if you patch up some fix you can again execute the scenarios which led to previous failure and observe if your patch really fixed the issue or not.
I liked how she had leveraged AI in planning what test should be done. Setting up the whole environment and then executing those queries and verifying
the guarantees which are presented by Valkey was a good demo. It looked like a Deterministic Simulation Testing (DST), I really liked this. And it is also
open source, so you can also test your version of Valkey [here](github.com/valkey-io/valkey-fuzzer).


[Slides](https://hosted-files.sched.co/ossindia2026/fa/OSSummit-ValkeyFuzzer.pdf)


![key-takeaway](https://res.cloudinary.com/ddq6sqvno/image/upload/v1782678588/WhatsApp_Image_2026-06-29_at_01.57.44_muniyb.jpg)

### Don't Trash it, Hack it: Reverse Engineering Secrets & Re-purposing ISP Routers

This was one of the best sessions of the whole event. I was so mind blown after this session, like cool people like Dheeraj exist around us. Speaker showed
us demonstration on how he was able to hack a router, he was able to figure out username and password by decompiling the binary and looking for keyword like
"password", he used Ghidra to map the exact lines. He showed how he analyzed the binary which is loaded in the router. How he remapped the CLI which was given
by default in router to his own shell script. It was so good. He mentioned if one wants to start in this space, they should be familiar with Kernel and some
instruction set, he was familiar with the instruction set of the microcontroller which was being used in the router and he learned more from MIPS related book.

He also mentions how one can avoid this thing, first is to never pack a UART port in your microcontroller when shipping to production, other thing is to add a passphrase
to avoid figuring out the password from decompiled binary. It was an awesome session. Highly recommended to check it out on youtube when it is up.


![intro](https://res.cloudinary.com/ddq6sqvno/image/upload/v1782678898/WhatsApp_Image_2026-06-29_at_01.57.44_1_artn1d.jpg)

[Slides](https://hosted-files.sched.co/ossindia2026/d4/OSS_India_2026_Dont_Trash_it_Hack%20it_Dheeraj_Jonnalagadda.pdf)

### The Next Evolution of Java: Achieving Hyper Performance and Efficiency in Cloud Native Workloads

Daniel Oh spoke to us about Quarkus in this session. He told us about evolution of cloud and how Java framework's fared in this changing ecosystem.
He told us about one use case of an ecommerce company which faced issue when their java system was unable to scale when traffic increased. Reason for that being
Java images take a lot of time to load up in containers because they have to load initial OS then JVM then application code and run that code. All of this takes
significant time and in case of high traffic it can take even more time, k8s healthcheck failed for the company and their system crashed because of this delay
in start up of the service. He mentioned how GraalVM can help in solving this issue, GraalVM creates a native image for the java applications so loading of JVM and
other things are not required. It is Ahead of Time (AOT) compilation compared to Just-in-Time(JIT) compilation of JVM. This has its benefit that start up time is
reduced but it also has a con on cases where there is too many computations in the code, those will not be optimized in subsequent usages while in JIT, computations will be optimized.
It is a trade-off and it totally depends on what you want to use it for. If you think that your services require faster boot up times then you can go ahead with GraalVM based solution, but if you want better optimization over the duration of your codebase execution then JVM is the way to go. With GraalVM you also loose the ability to
debug your application while developing because it generates a binary and that is to be run, so there are some trade-offs like these. Pick your poison ;)

[Slides](https://hosted-files.sched.co/ossindia2026/eb/oss_in26_The%20Next%20Evolution%20of%20Java_%20%E2%98%95%EF%B8%8F%20Achieving%20Hyper%20Performance%20and%20Efficiency%20in%20Cloud%20Native%20Workloads.pdf)


### Operators live in the Past: Designing Reliable Kubernetes Controllers

This was a really good session. I finally understood what operators are in k8s, now I can understand some of the sessions that I attended in Kubecon in 2024 (XD).
Someshwaran is from ElasticSearch, so he showed how one can run operators and what is their use. Operators are like custom workflow that you create for your stateful
services, example of Stateful service is ElasticSearch. How k8s can maintain the pod on the basis of operator and what stuff does an operator need to do all of that was discussed. This also reminded me of PlanetScale's blog on how they have created operator for their deployments and I read that blog again and I could make more sense of it.
Highly recommended to check out this [blog](https://planetscale.com/blog/the-feedback-loops-behind-kubernetes).

[Slides](https://hosted-files.sched.co/ossindia2026/3b/Operators-Designing-Reliable-Kubernetes-Controllers.pdf)


### Confidently Wrong: When AI Cannot catch its own bugs

Speaker talks about how using same model for verifying its own generated output can lead to failures. She gave examples of some failures that AI did on logical questions.
She mentioned we can leverage code based guarantees over model judgement for guaging model output. She talked about Mellea.ai which is something IBM has created to do the same.


![session-img](https://res.cloudinary.com/ddq6sqvno/image/upload/v1782678588/WhatsApp_Image_2026-06-29_at_01.57.43_a6wazi.jpg)

### Writing for Machines: How to Capture your Project's "Vibe" and Survive AI Slop

This was a good session on how to maintain an Open source project in this changing ecosystem where every other day you are receiving too many PRs. Speakers shared thier
experience which they gained from maintaining fossology. They also shared how we can use AI in a better way to generate less slop and more code which can be merged.
They shared their experience where they once received a 100% coverage but when tests were checked it was just assert true. so horror stories like those were shared.


![end-slide](https://res.cloudinary.com/ddq6sqvno/image/upload/v1782678898/WhatsApp_Image_2026-06-29_at_01.57.43_1_dbmuo1.jpg)


## Epilogue

This was such a learning experience. I learnt so many things, got to see some of my favorite programmers. I felt ecstatic by the time session ended. Seeing so many people
doing such exciting things in the space of Open source and coming in this Summit and talking about them also motivated me to do something similar and it is an inspiration
to keep giving out to the community which is teaching us so much. I am grateful to Linux Foundation for hosting this and organizing such a wonderful event. To many more...




`,me=`---
title: Outing near a lakehouse 
date: 2025-05-13
description: what I learned about Datawarehouses, Delta-lakes and Lakehouses 
visible: false
tags: database, blog
---
This sunday there was an interesting meetup organized by \`e6data(https://www.e6data.com/)\`, called Lakehouse days(https://lu.ma/m593968s?tk=5dBS7S).
Theme for this week was around \`Apache Iceberg\` before coming to this meetup, I had only heard of \`Datawarehouses\`, \`Delta lakes\` and \`Lakehouses\` courtesy reading some parts of \`Apache Iceberg: The definitive Guide\`(https://www.amazon.in/Apache-Iceberg-Functionality-Performance-Scalability/dp/1098148622).
I went in with an open mind, to learn more about this ecosystem, to really understand how those terms are defined and used in Industry.
First talk was titled \`Design a lakehouse brick by brick using pyarrow, pyberg & DuckDB\`

It was pretty interesting, really cleared up a lot of things for me before jumping into details of DWH, Delta Lake & Lakehouse, I would like to talk about Data platforms.

Data platforms consist of following:
- Storage (Cloud/Disk)
- File formats (Parquet, Avro, ORC)
- Table format (Apache Iceberg)
- Storage engine
- Compute engine (e6data is one example) 
- Catalog 

### **Storage**
It is basically where your data resides, it can be in a disk or in object storage.

### **File formats**
These are formats in which data are stored, storing data the way it is received will be very space inefficient and will be difficult
in certain operations.

### **Table formats**
These are formats to make your data files queryable with some language, it can be SQL or something else, Apache Hive was the first
to provide one interface on top of HDFS(Hadoop File System).

### **Storage engine**
These are what controls the flow of data, like which page to put data into and how to store, everything is handled by these, they are an abstraction over filesystem.

### **Compute engine**
Processing data files & table formats is done with the help of compute engine, some famous ones are like \`Apache Spark\`, \`DuckDB\`, \`Apache Flink\` and many more.

### **Catalog**
Storing metadata about different components of your data and 

Datawarehouses, Delta Lakes & Lakehouses all have these components, difference lies in how these components are assembled.

In a Datawarehouse, data is pretty structured and all the components are well packaged into one software component. As a user you
are stuck with one solution and if you want to try some new File format or add a new table format to your data, you will have to
switch your DB, Another issue with DWH is that they are not good in storing unstructured data, in production systems, there is 
always an ETL(Extract-Transform-Load) step before data is added into these DBs.

Delta Lakes provide one step better clarity and support unstructured or semi-structured data but they also lack the modularity 
`,ge=`---
title: Remote Development Setup for ClickHouse
date: 2026-09-03
description: How to set up a cost-effective remote development environment using Hetzner Volumes, VS Code Remote-SSH, and AI tools for massive C++ codebases like ClickHouse.
visible: false
tags: cpp, clickhouse, remote-development, hetzner, vscode
---

# Remote Development Setup for ClickHouse (VS Code + Antigravity CLI)

Setting up a powerful remote server for ClickHouse compilation while using your 8GB local machine for development is an excellent approach. ClickHouse is a massive C++ project, and a 32GB server (like Hetzner CPX41/CX41 or an AX dedicated server) will give you a much faster build experience.

To save money, you can use a **Hetzner Volume** to persistently store your source code, build artifacts, and \`ccache\`. This allows you to completely delete your expensive 32GB compute server when you aren't working, and simply attach the volume to a new server when you resume.

Because Microsoft's official **Remote - SSH** extension is proprietary and sometimes blocked on non-Microsoft IDEs, the best workflow is to use standard VS Code for your editor, and the **Antigravity CLI (\`agy\`)** for your AI pair programmer directly in the remote terminal.

Here is a step-by-step guide to get everything running.

## 1. Provision the Hetzner Server
1. Create a server on Hetzner (Ubuntu 24.04 LTS is recommended). A cloud instance with 8+ vCPUs and 32GB RAM (e.g., CPX41 or CPX62) is a great choice.
2. Add your public SSH key to the server during creation so you can log in without a password.

## 2. Set Up a Persistent Volume
Create a Hetzner Volume (e.g., 50GB-100GB) to store your repository and cache.

1. In the Hetzner Cloud Console, go to **Volumes** and create a new volume. Attach it to your new server.
2. SSH into your server (\`ssh root@<YOUR_HETZNER_IP>\`).
3. Format and mount the volume (Hetzner provides the exact commands in their console, but it usually looks like this):
   \`\`\`bash
   # Format the volume (ONLY DO THIS THE VERY FIRST TIME!)
   mkfs.ext4 -F /dev/disk/by-id/scsi-0HC_Volume_1234567

   # Create a mount point and mount it
   mkdir -p /mnt/dev-volume
   mount -o discard,defaults /dev/disk/by-id/scsi-0HC_Volume_1234567 /mnt/dev-volume

   # Ensure it mounts automatically on boot (if you pause the server)
   echo "/dev/disk/by-id/scsi-0HC_Volume_1234567 /mnt/dev-volume ext4 discard,nofail,defaults 0 0" >> /etc/fstab
   \`\`\`
4. Create directories for your workspace and ccache:
   \`\`\`bash
   mkdir -p /mnt/dev-volume/workspace
   mkdir -p /mnt/dev-volume/ccache
   \`\`\`

## 3. Connect via Standard VS Code

1. Open **standard VS Code** on your local 8GB machine.
2. Install Microsoft's official **Remote - SSH** extension (\`ms-vscode-remote.remote-ssh\`).
3. Press \`Cmd+Shift+P\` (Mac) or \`Ctrl+Shift+P\` (Windows/Linux) and select **Remote-SSH: Open SSH Configuration File**.
4. Add your Hetzner server configuration:
   \`\`\`text
   Host clickhouse-dev
       HostName <YOUR_HETZNER_IP>
       User root # Or your created user (e.g., ubuntu)
       IdentityFile ~/.ssh/id_ed25519 # Path to your private key
   \`\`\`
5. Press \`Cmd+Shift+P\` again, select **Remote-SSH: Connect to Host...**, and choose \`clickhouse-dev\`.
6. Once connected, open a terminal (\`Ctrl+~\`).

## 4. Install Antigravity CLI on the Server
To get Antigravity's AI capabilities on your remote codebase, install the Antigravity CLI directly on the Hetzner server! 

In your VS Code terminal (which is running on the remote server):
\`\`\`bash
# Install the Antigravity CLI tool globally on the server
# Start the CLI
agy
\`\`\`
*When you start \`agy\`, it will give you a link to authenticate via your browser. Once authenticated, you have the full AI agent running directly on the 32GB server! You can ask it to read the ClickHouse code, run commands, and write files for you.*

## 5. Clone the Repository (Onto the Volume!)
Inside the IDE terminal on your server, make sure to clone into your persistent volume:

\`\`\`bash
cd /mnt/dev-volume/workspace

# Clone the repository with submodules
git clone --recursive https://github.com/ClickHouse/ClickHouse.git
cd ClickHouse
\`\`\`

> [!TIP]
> Now in your IDE, click **Open Folder** and select the \`/mnt/dev-volume/workspace/ClickHouse\` directory. The editor will reload, and you'll have full IDE features powered by the 32GB server!

## 6. Build ClickHouse

You have two main options for building ClickHouse on the remote server: **Native Compilation** (best developer experience for IDE tooling) or **Docker/Praktika** (easiest to ensure correct dependencies).

### Option A: Native Compilation (Recommended)

This allows IDE extensions like \`clangd\` to easily index the code and provide autocomplete.

1. **Install Prerequisites**:
   \`\`\`bash
   sudo apt-get update
   sudo apt-get install build-essential git cmake ccache python3 ninja-build nasm yasm gawk lsb-release wget software-properties-common gnupg
   \`\`\`

2. **Install Clang 21+**:
   \`\`\`bash
   wget https://apt.llvm.org/llvm.sh
   chmod +x llvm.sh
   sudo ./llvm.sh 21
   \`\`\`

3. **Configure Ccache to use the Volume**:
   This is critical so your compiled objects survive server deletion.
   \`\`\`bash
   export CCACHE_DIR=/mnt/dev-volume/ccache
   # Add this to your bashrc so it's always set
   echo "export CCACHE_DIR=/mnt/dev-volume/ccache" >> ~/.bashrc
   \`\`\`

4. **Configure and Build**:
   \`\`\`bash
   mkdir build && cd build
   
   # Set compiler
   export CC=clang-21
   export CXX=clang++-21
   
   # Configure (Debug build is recommended for development)
   cmake -D CMAKE_BUILD_TYPE=Debug ..
   
   # Build ClickHouse (Ninja handles parallelization automatically)
   ninja clickhouse
   \`\`\`
   *Note: Your first build will take some time. Subsequent builds (even on a brand new server) will be blazing fast because \`ccache\` will pull the cached objects from \`/mnt/dev-volume/ccache\`!*

## 7. C++ IDE Tooling (clangd)
To get syntax highlighting, auto-completion, and code navigation:
1. Install the **clangd** extension in standard VS Code (ensure it installs on the remote server side).
2. When you ran CMake in Option A, it generated a \`compile_commands.json\` file in the \`build/\` directory.
3. Symlink it to the root of the project so \`clangd\` can find it:
   \`\`\`bash
   ln -s build/compile_commands.json .
   \`\`\`
4. Reload the IDE window. 

## 8. Cost-Saving Workflow (The "Ephemeral Server" strategy)

When you are done working for the day:
1. Commit and push any unpushed code just to be safe.
2. In the Hetzner Cloud Console, **detach the Volume** from your server.
3. **Delete the server entirely.** (You will no longer be billed for the expensive compute).
4. You will only be billed pennies for the Volume storage.

When you want to work again:
1. Spin up a new 32GB Hetzner server.
2. Attach your existing Volume to the new server.
3. SSH into the new server, install the prerequisites (you can write a quick bash script to do this in 10 seconds: \`apt update && apt install ...\`).
4. Mount the volume to \`/mnt/dev-volume\` (do **not** format it!).
5. Open VS Code, connect to the new IP, start \`agy\`, set \`CCACHE_DIR\`, and run \`ninja clickhouse\`. Thanks to the volume and \`ccache\`, it will resume exactly where you left off!

---

## 9. Quick Reference & Cheatsheet

Here are the important troubleshooting and setup commands we discussed, so you have them in one place!

### Fixing Interrupted Git Submodules
If you click "Open Folder" while \`git clone --recursive\` is running, your terminal is killed. To finish downloading the submodules:
\`\`\`bash
cd /mnt/HC_Volume_106785840/workspace/ClickHouse
git submodule update --init --recursive
\`\`\`

### Changing "Origin" to your Personal Fork
If you accidentally cloned the official repository, you can swap it to point to your GitHub fork without redownloading:
\`\`\`bash
# Rename the official remote to 'upstream'
git remote rename origin upstream

# Add your personal fork as 'origin'
git remote add origin https://github.com/<YOUR_USERNAME>/ClickHouse.git

# Fetch your fork and link your local master branch to it
git fetch origin
git branch --set-upstream-to=origin/master master
\`\`\`

### Configuring Ccache to use your Volume
To ensure your massive compile cache survives when you delete your CPX62 server, point it to the volume and give it a max size limit:
\`\`\`bash
# Tell ccache where to store the cache
export CCACHE_DIR=/mnt/HC_Volume_106785840/ccache
echo "export CCACHE_DIR=/mnt/HC_Volume_106785840/ccache" >> ~/.bashrc

# Tell ccache it is allowed to grow up to 30 GB
ccache -M 30G
\`\`\`

### Saving Local RAM on your Mac
If your Mac's 8GB RAM is running out, make sure you **close the Antigravity Desktop App** and **close Arc Browser tabs**. When using standard VS Code with Remote-SSH, the Antigravity extension runs on the server, so you do not need the heavy desktop app running locally!
`,fe=`---
title: mishap with git rebase, reflog to rescue
date: 2024-12-10
description: lesson on Git and what not to do 
visible: false
tags: git, debugging, tips
---

I was working on one Spring boot repo. The code was mix of spaghetti from around the world and I wanted to iron out some things.
Apply SOLID principles and make it more readable for myself. I did those changes but then I realized that on this same repo there has 
been work done by my colleague as well.

so like my habit, I simply did
\`git rebase origin main\` when I was on a \`feature\` branch and then I saw some conflicts, I expected those since there were some changes that were in common files. I used \`IntelliJ\` merge editor to resolve the conflicts but then I see that my branch is changed to \`main\`

![main-branch-pic](/blog-pic/main-branch.png)

Before observing this change, I had also done \`git add\` and was about to \`commit\`.

But now that my branch was switched to \`main\`, I was curious what did I do wrong and do I know rebase correctly. I searched for my mistake and observed that, when we do rebase
we should use

\`git rebase origin/main\` and not \`git rebase origin main\`

when you do \`git rebase origin/main\`

You are telling \`git\` to rebase your existing branch with \`main\` that is there in \`origin\`

and when you do \`git rebase origin main\` 

You are telling \`git\` to rebase your __main__ branch with \`origin\`'s \`main\` and it automatically switches your branch as well.

To see the history of the \`HEAD\` pointer of \`git\` to track which branch it switched to or from, you can use \`git reflog\`.

It will show you history of the branches and places it had originated from and had been, something like below:
![git-reflog](/blog-pic/git-reflog.png)






---- 

## References

- [Git remote branches](https://git-scm.com/book/en/v2/Git-Branching-Remote-Branches)
`,pe=`---
title: Remapping essential button on Nothing phone 
date: 2026-03-15
description: Description of how I remapped Essential button on my nothing phone 
visible: true
tags: technical-writing, hacks
---

Recently, I bought a [Nothing CMF phone pro 2](https://in.nothing.tech/products/cmf-phone-2-pro?Colour=Orange&Capacity=8+256GB), It is a really cool phone, I upgraded it from my Samsung A22 5G phone.
It has good specifications but there is this one issue where they have provided one extra button
but when that button is clicked, it opens something called \`Essential Space\`. This feature is cool
and everything, only problem is that it is really close to power button. so when I want to just
switch off my screen, I reach out to press \`power\` button but I press the \`Essential Space\` button. Now it opens its own view where in it asks if you want to save the screenshot to your \`Essential Space\`
and I don't.

I looked out on internet and came across a community post where someone had the same [issue](https://nothing.community/en/d/39888-the-unessential-key-how-to-make-it-essential). There was one mention by some user, how they remapped their key. I looked on \`reddit\` and some an interesting [guide](https://www.reddit.com/r/NothingTech/comments/1jv36f1/how_to_remap_the_essential_key_full_tutorial/).
It was an interesting read but I was happy to know that it was possible. I talked to Gemini on which approach will be best and it suggested me some ways. I am documenting my steps which hopefully will be used by some other AI and shown to Nothing users around(XD).

1. First install Shizuku app for your phone. You can get it from here: [Releases](https://github.com/RikkaApps/Shizuku/releases)
2. Once you open, there are guides on the app on which way you can use Shizuku, I went with wireless debugging, In this method you don't need to connect your device with your laptop or computer.
3. I turned on \`Developers Mode\` on my phone and paired Shizuku app with it.
4. I installed \`termux\` on my phone to be able to run commands to disable the feature
5. \`Shizuku\` has something called \`rish\` which can help to execute \`adb\` commands directly in \`termux\`. You need to export files from \`Shizuku\` and link with \`termux\`.
6. When you export files, your device will ask for a folder where \`Shizuku\` can store it, open those files from a file explorer and open with \`termux\`.
7. Files will be copied in \`~/downloads\` in \`termux\` home directory, you could also try following commands, if your phone is rooted:
\`\`\`sh
cp /storage/emulated/0/Download/rish /data/data/com.termux/files/usr/bin/
cp /storage/emulated/0/Download/rish_shizuku.dex /data/data/com.termux/files/usr/bin/

chmod +x /data/data/com.termux/files/usr/bin/rish
\`\`\`
8. But if your phone is not rooted then you can go with \`6\` and \`8\`, execute following commands:
\`\`\`sh
cp ~/downloads/rish /data/data/com.termux/files/usr/bin/
cp ~/downloads/rish_shizuku.dex /data/data/com.termux/files/usr/bin/
chmod +x /data/data/com.termux/files/usr/bin/rish
\`\`\`
9. Then execute the following command to disable the feature:
\`rish -c "pm disable-user --user 0 com.nothing.ntessentialrecorder" \`

10. Then I used \`Button Mapper\` from [play store](https://play.google.com/store/apps/details?id=flar2.homebutton&hl=en_IN&pli=1) to register the essential space button and remap it to \`search\`

11. (Optional) If you feel that you want to re-enable the setting, run the following command:
\`\`\`sh
rish -c "pm enable-user --user 0 com.nothing.ntessentialrecorder"
\`\`\`

In this process, I was again shown how open android system is, you can literally change a propreitary behaviour to what you want for your device.
I don't think we can do this in \`iphone\` without jailbreaking it and that is not easy.
Customizations like these are boon for tinkerers who go the distance and present such beautiful ways to make our life more convenient.
Thanks to Nothing, I came across \`Shizuku\` and \`pm\`. I am excited to learn more about them.
I have starred it on \`github\` and I request you to do the same. [To star](https://github.com/RikkaApps/Shizuku)


Recently, Android has proposed some [plans](https://android-developers.googleblog.com/2025/08/elevating-android-security.html) to avoid user from installing any 3rd party apps if their account is not registered, as much as this move is focussed for safety, it also kills this
kind of creativity which enabled above changes. I hope that Android stays open and lets us use
phone the way we want to. 

I also created this flow diagram to make sense of the interaction between \`Shizuku\`, \`termux\`, \`rish\`, \`pm\`

\`\`\`mermaid
graph TD
    subgraph Computer / Wireless Setup
        ADB[ADB]
    end

    subgraph Android Device
        subgraph Standard App Sandbox
            Termux[Termux App]
            Rish[rish script]
        end

        subgraph Elevated System Level
            Shizuku[Shizuku Server]
            PM[Package Manager pm]
        end

        subgraph Target System App
            NothingRecorder[com.nothing.ntessentialrecorder]
        end
    end

    %% The Execution Flow
    ADB -->|1. Starts and grants shell privileges| Shizuku
    Termux -->|2. User types command| Rish
    Rish -->|3. Forwards command out of sandbox| Shizuku
    Shizuku -->|4. Executes command using ADB powers| PM
    PM -->|5. Forcibly disables| NothingRecorder
    
    %% Styling
    classDef sandbox fill:#f9f9f9,stroke:#333,stroke-width:2px;
    classDef elevated fill:#d4edda,stroke:#28a745,stroke-width:2px;
    classDef target fill:#f8d7da,stroke:#dc3545,stroke-width:2px;
    
    class Termux,Rish sandbox;
    class Shizuku,PM elevated;
    class NothingRecorder target;
\`\`\`
`,we=`---
title: Welcome to my blog
date: 2024-01-20
description: Introduction to my technical blog and what to expect
visible: true
tags: technical-writing
---

# Welcome to my blog

Hello! Welcome to my technical blog where I'll be sharing my thoughts, experiences, and learnings in software development.

## What to expect

I'll be writing about:
- Software Development
- Web Technologies
- System Design
- Best Practices
- Personal Projects
- Technical Tutorials

## Why I started this blog

Writing is a great way to:
1. Solidify understanding
2. Share knowledge with others
3. Document learnings for future reference
4. Contribute to the developer community

Stay tuned for more posts!

## Technical Details

This blog is built with:
- SvelteKit for the framework
- Markdown for content
- TailwindCSS for styling
- Hosted on GitHub Pages

Feel free to check out the source code on my GitHub!
`;async function be(){var o;const s=[],e=Object.assign({"/src/content/blogs/about-mudlet.md":Z,"/src/content/blogs/adding-frm-parser-part-1.md":$,"/src/content/blogs/building-understanding-mariaDB.md":ee,"/src/content/blogs/clickhouse-utf-bom-support.md":ne,"/src/content/blogs/git-rebase.md":te,"/src/content/blogs/git-worktree-debug.md":oe,"/src/content/blogs/gsoc24.md":ae,"/src/content/blogs/gsoc25.md":ie,"/src/content/blogs/index-java-learning.md":se,"/src/content/blogs/india-foss-2025.md":re,"/src/content/blogs/installing-clickhouse-fixing-a-macos-issue.md":le,"/src/content/blogs/intellij-shortcuts.md":he,"/src/content/blogs/kubecon-cloudnativecon.md":de,"/src/content/blogs/notes-competitive-programming.md":ce,"/src/content/blogs/open-source-summit-mumbai-2026.md":ue,"/src/content/blogs/outing-near-a-lakehouse.md":me,"/src/content/blogs/remote-development-setup.md":ge,"/src/content/blogs/support-jetstream-proton.md":fe,"/src/content/blogs/switch-button-nothing-phone.md":pe,"/src/content/blogs/welcome.md":we});for(const t in e)try{const n=e[t];if(!n||n.trim()===""){console.warn(`Empty blog post file found: ${t}`);continue}const i=(o=t.split("/").pop())==null?void 0:o.replace(".md","");if(i){const a=ke(n,i);a&&s.push(a)}}catch(n){console.error(`Error processing blog post ${t}:`,n);continue}return s.sort((t,n)=>new Date(n.date).getTime()-new Date(t.date).getTime())}async function ye(){return(await be()).filter(e=>e.visible!==!1)}function ke(s,e){try{const o=s.split(`---
`);if(o.length<3)return console.warn(`Invalid frontmatter format in post: ${e}`),null;const t=o[1];if(!t)return console.warn(`Missing frontmatter in post: ${e}`),null;const n=Ie(t),i=n.title,a=n.date;if(!i||!a)return console.warn(`Missing required frontmatter fields in post: ${e}`),null;const r=n.visible,l=r?r.toLowerCase()==="true":!0,u=n.tags,h=o.slice(2).join(`---
`),c=n.image||ve(h);return{slug:e,title:i,date:a,description:n.description||"",content:h,visible:l,tags:u,image:c}}catch(o){return console.error(`Error parsing blog post ${e}:`,o),null}}function ve(s){const e=s.match(/!\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/);return e?e[1]:void 0}function Ie(s){const e={};try{s.split(`
`).forEach(o=>{const[t,...n]=o.split(":");if(t&&n.length){const i=t.trim(),a=n.join(":").trim();i&&a&&(i==="tags"?e[i]=a.split(",").map(r=>r.trim()):e[i]=a)}})}catch(o){console.error("Error parsing frontmatter:",o)}return e}function U(s,e,o){const t=s.slice();return t[8]=e[o],t}function j(s,e,o){const t=s.slice();return t[11]=e[o],t}function N(s,e,o){const t=s.slice();return t[11]=e[o],t}function G(s){let e,o,t,n,i,a=Array.from(s[2]),r=[];for(let l=0;l<a.length;l+=1)r[l]=q(N(s,a,l));return{c(){e=w("aside"),o=w("h2"),t=F("Tags"),n=C(),i=w("div");for(let l=0;l<r.length;l+=1)r[l].c();this.h()},l(l){e=b(l,"ASIDE",{class:!0});var u=y(e);o=b(u,"H2",{class:!0});var h=y(o);t=D(h,"Tags"),h.forEach(g),n=T(u),i=b(u,"DIV",{class:!0});var d=y(i);for(let c=0;c<r.length;c+=1)r[c].l(d);d.forEach(g),u.forEach(g),this.h()},h(){f(o,"class","text-sm font-semibold text-neutral-700 mb-3 uppercase tracking-wide"),f(i,"class","flex flex-wrap gap-2"),f(e,"class","sidebar svelte-7se9gg")},m(l,u){x(l,e,u),m(e,o),m(o,t),m(e,n),m(e,i);for(let h=0;h<r.length;h+=1)r[h]&&r[h].m(i,null)},p(l,u){if(u&21){a=Array.from(l[2]);let h;for(h=0;h<a.length;h+=1){const d=N(l,a,h);r[h]?r[h].p(d,u):(r[h]=q(d),r[h].c(),r[h].m(i,null))}for(;h<r.length;h+=1)r[h].d(1);r.length=a.length}},d(l){l&&g(e),B(r,l)}}}function q(s){let e,o=s[11]+"",t,n,i,a,r;function l(){return s[6](s[11])}return{c(){e=w("button"),t=F(o),n=C(),this.h()},l(u){e=b(u,"BUTTON",{class:!0});var h=y(e);t=D(h,o),n=T(h),h.forEach(g),this.h()},h(){f(e,"class",i="px-3 py-1 rounded-full text-sm transition-colors "+(s[0]===s[11]?"bg-blue-600 text-white":"bg-neutral-100 text-neutral-700 hover:bg-neutral-200"))},m(u,h){x(u,e,h),m(e,t),m(e,n),a||(r=Q(e,"click",l),a=!0)},p(u,h){s=u,h&4&&o!==(o=s[11]+"")&&M(t,o),h&5&&i!==(i="px-3 py-1 rounded-full text-sm transition-colors "+(s[0]===s[11]?"bg-blue-600 text-white":"bg-neutral-100 text-neutral-700 hover:bg-neutral-200"))&&f(e,"class",i)},d(u){u&&g(e),a=!1,r()}}}function _e(s){let e,o=s[3],t=[];for(let n=0;n<o.length;n+=1)t[n]=W(U(s,o,n));return{c(){e=w("div");for(let n=0;n<t.length;n+=1)t[n].c();this.h()},l(n){e=b(n,"DIV",{class:!0});var i=y(e);for(let a=0;a<t.length;a+=1)t[a].l(i);i.forEach(g),this.h()},h(){f(e,"class","space-y-12")},m(n,i){x(n,e,i);for(let a=0;a<t.length;a+=1)t[a]&&t[a].m(e,null)},p(n,i){if(i&8){o=n[3];let a;for(a=0;a<o.length;a+=1){const r=U(n,o,a);t[a]?t[a].p(r,i):(t[a]=W(r),t[a].c(),t[a].m(e,null))}for(;a<t.length;a+=1)t[a].d(1);t.length=o.length}},d(n){n&&g(e),B(t,n)}}}function Se(s){let e,o=s[0]?`No posts found with tag "${s[0]}"`:"No blog posts found.",t;return{c(){e=w("p"),t=F(o),this.h()},l(n){e=b(n,"P",{class:!0});var i=y(e);t=D(i,o),i.forEach(g),this.h()},h(){f(e,"class","text-neutral-600")},m(n,i){x(n,e,i),m(e,t)},p(n,i){i&1&&o!==(o=n[0]?`No posts found with tag "${n[0]}"`:"No blog posts found.")&&M(t,o)},d(n){n&&g(e)}}}function Ce(s){let e,o;return{c(){e=w("p"),o=F("Loading posts..."),this.h()},l(t){e=b(t,"P",{class:!0});var n=y(e);o=D(n,"Loading posts..."),n.forEach(g),this.h()},h(){f(e,"class","text-neutral-600")},m(t,n){x(t,e,n),m(e,o)},p:R,d(t){t&&g(e)}}}function z(s){let e,o=s[8].tags,t=[];for(let n=0;n<o.length;n+=1)t[n]=K(j(s,o,n));return{c(){e=w("div");for(let n=0;n<t.length;n+=1)t[n].c();this.h()},l(n){e=b(n,"DIV",{class:!0});var i=y(e);for(let a=0;a<t.length;a+=1)t[a].l(i);i.forEach(g),this.h()},h(){f(e,"class","flex flex-wrap gap-2 mb-2")},m(n,i){x(n,e,i);for(let a=0;a<t.length;a+=1)t[a]&&t[a].m(e,null)},p(n,i){if(i&8){o=n[8].tags;let a;for(a=0;a<o.length;a+=1){const r=j(n,o,a);t[a]?t[a].p(r,i):(t[a]=K(r),t[a].c(),t[a].m(e,null))}for(;a<t.length;a+=1)t[a].d(1);t.length=o.length}},d(n){n&&g(e),B(t,n)}}}function K(s){let e,o=s[11]+"",t,n;return{c(){e=w("span"),t=F(o),n=C(),this.h()},l(i){e=b(i,"SPAN",{class:!0});var a=y(e);t=D(a,o),n=T(a),a.forEach(g),this.h()},h(){f(e,"class","text-sm px-2 py-0.5 bg-neutral-100 text-neutral-600 rounded")},m(i,a){x(i,e,a),m(e,t),m(e,n)},p(i,a){a&8&&o!==(o=i[11]+"")&&M(t,o)},d(i){i&&g(e)}}}function W(s){var O;let e,o,t,n=s[8].title+"",i,a,r,l=s[8].description+"",u,h,d,c,p=new Date(s[8].date).toLocaleDateString("en-US",{year:"numeric",month:"long",day:"numeric"})+"",A,S,E,k=((O=s[8].tags)==null?void 0:O.length)&&z(s);return{c(){e=w("article"),o=w("a"),t=w("h2"),i=F(n),a=C(),r=w("p"),u=F(l),h=C(),k&&k.c(),d=C(),c=w("time"),A=F(p),E=C(),this.h()},l(v){e=b(v,"ARTICLE",{class:!0});var I=y(e);o=b(I,"A",{href:!0,class:!0});var _=y(o);t=b(_,"H2",{class:!0});var L=y(t);i=D(L,n),L.forEach(g),a=T(_),r=b(_,"P",{class:!0});var H=y(r);u=D(H,l),H.forEach(g),h=T(_),k&&k.l(_),d=T(_),c=b(_,"TIME",{class:!0});var P=y(c);A=D(P,p),P.forEach(g),_.forEach(g),E=T(I),I.forEach(g),this.h()},h(){f(t,"class","text-2xl font-semibold text-neutral-900 group-hover:text-blue-600 transition-colors"),f(r,"class","text-neutral-600 leading-relaxed"),f(c,"class","text-sm text-neutral-500 block"),f(o,"href",S=`/blogs/${s[8].slug}`),f(o,"class","block space-y-3"),f(e,"class","group svelte-7se9gg")},m(v,I){x(v,e,I),m(e,o),m(o,t),m(t,i),m(o,a),m(o,r),m(r,u),m(o,h),k&&k.m(o,null),m(o,d),m(o,c),m(c,A),m(e,E)},p(v,I){var _;I&8&&n!==(n=v[8].title+"")&&M(i,n),I&8&&l!==(l=v[8].description+"")&&M(u,l),(_=v[8].tags)!=null&&_.length?k?k.p(v,I):(k=z(v),k.c(),k.m(o,d)):k&&(k.d(1),k=null),I&8&&p!==(p=new Date(v[8].date).toLocaleDateString("en-US",{year:"numeric",month:"long",day:"numeric"})+"")&&M(A,p),I&8&&S!==(S=`/blogs/${v[8].slug}`)&&f(o,"href",S)},d(v){v&&g(e),k&&k.d()}}}function Te(s){let e,o,t,n,i,a,r,l=!s[1]&&s[2].size>0&&G(s);function u(c,p){return c[1]?Ce:c[3].length===0?Se:_e}let h=u(s),d=h(s);return{c(){e=w("div"),o=w("h1"),t=F("Blog Posts"),n=C(),i=w("div"),l&&l.c(),a=C(),r=w("main"),d.c(),this.h()},l(c){e=b(c,"DIV",{class:!0});var p=y(e);o=b(p,"H1",{class:!0});var A=y(o);t=D(A,"Blog Posts"),A.forEach(g),n=T(p),i=b(p,"DIV",{class:!0});var S=y(i);l&&l.l(S),a=T(S),r=b(S,"MAIN",{class:!0});var E=y(r);d.l(E),E.forEach(g),S.forEach(g),p.forEach(g),this.h()},h(){f(o,"class","text-3xl font-bold mb-8"),f(r,"class","content svelte-7se9gg"),f(i,"class","blog-layout svelte-7se9gg"),f(e,"class","layout-md py-8")},m(c,p){x(c,e,p),m(e,o),m(o,t),m(e,n),m(e,i),l&&l.m(i,null),m(i,a),m(i,r),d.m(r,null)},p(c,[p]){!c[1]&&c[2].size>0?l?l.p(c,p):(l=G(c),l.c(),l.m(i,a)):l&&(l.d(1),l=null),h===(h=u(c))&&d?d.p(c,p):(d.d(1),d=h(c),d&&(d.c(),d.m(r,null)))},i:R,o:R,d(c){c&&g(e),l&&l.d(),d.d()}}}function Fe(s,e,o){let t,n=[],i=!0,a=null,r=new Set;function l(){const d=window.location.hash.slice(1);o(0,a=d?decodeURIComponent(d):null)}J(async()=>(o(5,n=await ye()),n.forEach(d=>{var c;(c=d.tags)==null||c.forEach(p=>r.add(p))}),o(2,r),l(),window.addEventListener("hashchange",l),o(1,i=!1),()=>{window.removeEventListener("hashchange",l)}));function u(d){a===d?window.location.hash="":window.location.hash=encodeURIComponent(d)}const h=d=>u(d);return s.$$.update=()=>{s.$$.dirty&33&&o(3,t=a?n.filter(d=>{var c;return(c=d.tags)==null?void 0:c.includes(a)}):n)},[a,i,r,t,u,n,h]}class xe extends V{constructor(e){super(),X(this,e,Fe,Te,Y,{})}}export{xe as component};
