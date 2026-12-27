---
title: Remote Development Setup for ClickHouse
date: 2026-09-03
description: How to set up a cost-effective remote development environment using Hetzner Volumes, VS Code Remote-SSH, and AI tools for massive C++ codebases like ClickHouse.
visible: false
tags: cpp, clickhouse, remote-development, hetzner, vscode
---

# Remote Development Setup for ClickHouse (VS Code + Antigravity CLI)

Setting up a powerful remote server for ClickHouse compilation while using your 8GB local machine for development is an excellent approach. ClickHouse is a massive C++ project, and a 32GB server (like Hetzner CPX41/CX41 or an AX dedicated server) will give you a much faster build experience.

To save money, you can use a **Hetzner Volume** to persistently store your source code, build artifacts, and `ccache`. This allows you to completely delete your expensive 32GB compute server when you aren't working, and simply attach the volume to a new server when you resume.

Because Microsoft's official **Remote - SSH** extension is proprietary and sometimes blocked on non-Microsoft IDEs, the best workflow is to use standard VS Code for your editor, and the **Antigravity CLI (`agy`)** for your AI pair programmer directly in the remote terminal.

Here is a step-by-step guide to get everything running.

## 1. Provision the Hetzner Server
1. Create a server on Hetzner (Ubuntu 24.04 LTS is recommended). A cloud instance with 8+ vCPUs and 32GB RAM (e.g., CPX41 or CPX62) is a great choice.
2. Add your public SSH key to the server during creation so you can log in without a password.

## 2. Set Up a Persistent Volume
Create a Hetzner Volume (e.g., 50GB-100GB) to store your repository and cache.

1. In the Hetzner Cloud Console, go to **Volumes** and create a new volume. Attach it to your new server.
2. SSH into your server (`ssh root@<YOUR_HETZNER_IP>`).
3. Format and mount the volume (Hetzner provides the exact commands in their console, but it usually looks like this):
   ```bash
   # Format the volume (ONLY DO THIS THE VERY FIRST TIME!)
   mkfs.ext4 -F /dev/disk/by-id/scsi-0HC_Volume_1234567

   # Create a mount point and mount it
   mkdir -p /mnt/dev-volume
   mount -o discard,defaults /dev/disk/by-id/scsi-0HC_Volume_1234567 /mnt/dev-volume

   # Ensure it mounts automatically on boot (if you pause the server)
   echo "/dev/disk/by-id/scsi-0HC_Volume_1234567 /mnt/dev-volume ext4 discard,nofail,defaults 0 0" >> /etc/fstab
   ```
4. Create directories for your workspace and ccache:
   ```bash
   mkdir -p /mnt/dev-volume/workspace
   mkdir -p /mnt/dev-volume/ccache
   ```

## 3. Connect via Standard VS Code

1. Open **standard VS Code** on your local 8GB machine.
2. Install Microsoft's official **Remote - SSH** extension (`ms-vscode-remote.remote-ssh`).
3. Press `Cmd+Shift+P` (Mac) or `Ctrl+Shift+P` (Windows/Linux) and select **Remote-SSH: Open SSH Configuration File**.
4. Add your Hetzner server configuration:
   ```text
   Host clickhouse-dev
       HostName <YOUR_HETZNER_IP>
       User root # Or your created user (e.g., ubuntu)
       IdentityFile ~/.ssh/id_ed25519 # Path to your private key
   ```
5. Press `Cmd+Shift+P` again, select **Remote-SSH: Connect to Host...**, and choose `clickhouse-dev`.
6. Once connected, open a terminal (`Ctrl+~`).

## 4. Install Antigravity CLI on the Server
To get Antigravity's AI capabilities on your remote codebase, install the Antigravity CLI directly on the Hetzner server! 

In your VS Code terminal (which is running on the remote server):
```bash
# Install the Antigravity CLI tool globally on the server
# Start the CLI
agy
```
*When you start `agy`, it will give you a link to authenticate via your browser. Once authenticated, you have the full AI agent running directly on the 32GB server! You can ask it to read the ClickHouse code, run commands, and write files for you.*

## 5. Clone the Repository (Onto the Volume!)
Inside the IDE terminal on your server, make sure to clone into your persistent volume:

```bash
cd /mnt/dev-volume/workspace

# Clone the repository with submodules
git clone --recursive https://github.com/ClickHouse/ClickHouse.git
cd ClickHouse
```

> [!TIP]
> Now in your IDE, click **Open Folder** and select the `/mnt/dev-volume/workspace/ClickHouse` directory. The editor will reload, and you'll have full IDE features powered by the 32GB server!

## 6. Build ClickHouse

You have two main options for building ClickHouse on the remote server: **Native Compilation** (best developer experience for IDE tooling) or **Docker/Praktika** (easiest to ensure correct dependencies).

### Option A: Native Compilation (Recommended)

This allows IDE extensions like `clangd` to easily index the code and provide autocomplete.

1. **Install Prerequisites**:
   ```bash
   sudo apt-get update
   sudo apt-get install build-essential git cmake ccache python3 ninja-build nasm yasm gawk lsb-release wget software-properties-common gnupg
   ```

2. **Install Clang 21+**:
   ```bash
   wget https://apt.llvm.org/llvm.sh
   chmod +x llvm.sh
   sudo ./llvm.sh 21
   ```

3. **Configure Ccache to use the Volume**:
   This is critical so your compiled objects survive server deletion.
   ```bash
   export CCACHE_DIR=/mnt/dev-volume/ccache
   # Add this to your bashrc so it's always set
   echo "export CCACHE_DIR=/mnt/dev-volume/ccache" >> ~/.bashrc
   ```

4. **Configure and Build**:
   ```bash
   mkdir build && cd build
   
   # Set compiler
   export CC=clang-21
   export CXX=clang++-21
   
   # Configure (Debug build is recommended for development)
   cmake -D CMAKE_BUILD_TYPE=Debug ..
   
   # Build ClickHouse (Ninja handles parallelization automatically)
   ninja clickhouse
   ```
   *Note: Your first build will take some time. Subsequent builds (even on a brand new server) will be blazing fast because `ccache` will pull the cached objects from `/mnt/dev-volume/ccache`!*

## 7. C++ IDE Tooling (clangd)
To get syntax highlighting, auto-completion, and code navigation:
1. Install the **clangd** extension in standard VS Code (ensure it installs on the remote server side).
2. When you ran CMake in Option A, it generated a `compile_commands.json` file in the `build/` directory.
3. Symlink it to the root of the project so `clangd` can find it:
   ```bash
   ln -s build/compile_commands.json .
   ```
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
3. SSH into the new server, install the prerequisites (you can write a quick bash script to do this in 10 seconds: `apt update && apt install ...`).
4. Mount the volume to `/mnt/dev-volume` (do **not** format it!).
5. Open VS Code, connect to the new IP, start `agy`, set `CCACHE_DIR`, and run `ninja clickhouse`. Thanks to the volume and `ccache`, it will resume exactly where you left off!

---

## 9. Quick Reference & Cheatsheet

Here are the important troubleshooting and setup commands we discussed, so you have them in one place!

### Fixing Interrupted Git Submodules
If you click "Open Folder" while `git clone --recursive` is running, your terminal is killed. To finish downloading the submodules:
```bash
cd /mnt/HC_Volume_106785840/workspace/ClickHouse
git submodule update --init --recursive
```

### Changing "Origin" to your Personal Fork
If you accidentally cloned the official repository, you can swap it to point to your GitHub fork without redownloading:
```bash
# Rename the official remote to 'upstream'
git remote rename origin upstream

# Add your personal fork as 'origin'
git remote add origin https://github.com/<YOUR_USERNAME>/ClickHouse.git

# Fetch your fork and link your local master branch to it
git fetch origin
git branch --set-upstream-to=origin/master master
```

### Configuring Ccache to use your Volume
To ensure your massive compile cache survives when you delete your CPX62 server, point it to the volume and give it a max size limit:
```bash
# Tell ccache where to store the cache
export CCACHE_DIR=/mnt/HC_Volume_106785840/ccache
echo "export CCACHE_DIR=/mnt/HC_Volume_106785840/ccache" >> ~/.bashrc

# Tell ccache it is allowed to grow up to 30 GB
ccache -M 30G
```

### Saving Local RAM on your Mac
If your Mac's 8GB RAM is running out, make sure you **close the Antigravity Desktop App** and **close Arc Browser tabs**. When using standard VS Code with Remote-SSH, the Antigravity extension runs on the server, so you do not need the heavy desktop app running locally!
